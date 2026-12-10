// Session recordings of visitors (docs/recordings.md): rrweb turns the page
// and what happens on it into events, sent every few seconds through the
// site's own /__timbrr/rec to the studio, where the owner watches them. Only
// plugins/recordings.client.js loads this, and only when the page says the
// owner turned recordings on; rrweb is a chunk of its own, fetched once the
// first page that may be recorded is shown.
//
// What is never recorded: anything typed (every field is masked), the
// page's words too when the owner asked (maskText), anything marked
// `data-tb-private` or `rr-block` (the chat, the members' sign-in and account
// screens), and the pages the owner listed in `skip`. Moving into a skipped
// page stops rrweb before it is drawn; moving out starts it again with a fresh
// snapshot, in the same recording.
//
// The console's errors and warnings ride along as rrweb custom events, the
// way the studio's own recorder does it (the studio's
// app/composables/recorder.js): only their words, cut short and at most 30 a
// minute; an object logged to the console is never serialized. Each page the
// visit sees is a custom `page` event too, its path only.
//
// It never gets in the way: everything is caught, a failed send is retried
// next time, and after five failures in a row, or any refusal, recording stops
// until the next page load.
import { recordingConsoleLine, recordingHref, recordingSkipped, recordingStart } from '../utils/recordings.js';

const KEEPALIVE_BYTES = 60_000; // browsers refuse a bigger keepalive body
const SOON_BYTES = 400_000; // past this much waiting, send now
const MAX_FAILURES = 5;
const CONSOLE_PER_MINUTE = 30;
const META = 4; // rrweb's event type for the page's address and size

const realError = console.error;
const fail = (what, error) => {
 try {
  realError.call(console, `[recordings] ${what}`, error);
 } catch {
  // Nothing left to tell.
 }
};

//   settings  recordingSettings(): { maskText, skip }
//   router    the app's router;  nuxtApp: for the page:finish hook
export function startRecording({ settings, router, nuxtApp }) {
 let rrweb = null; // the module, once loaded
 let session = null; // { id, flushMs, maxMs } once the studio said yes
 let stopRecord = null; // rrweb's stop, while it runs
 let over = false; // stopped for good this page load
 let starting = false;
 let waiting = false; // a page that may be recorded is on its way: start once it's drawn
 let buffer = []; // events, each already JSON
 let bufferBytes = 0;
 let bufferPath = '';
 let seq = 0;
 let sending = false;
 let failures = 0;
 let timer = null;
 let limit = null;
 let said = [];

 const skipped = (path) => recordingSkipped(path, settings.skip);

 // ── rrweb ──
 function emit(event) {
  try {
   if (over) return;
   if (event?.type === META && event.data?.href) event.data.href = recordingHref(event.data.href);
   const text = JSON.stringify(event);
   if (!buffer.length) bufferPath = location.pathname;
   buffer.push(text);
   bufferBytes += text.length + 1;
   if (bufferBytes > SOON_BYTES) flush();
  } catch (error) {
   fail("couldn't keep an event:", error);
  }
 }

 function custom(tag, payload) {
  try {
   if (stopRecord) rrweb.record.addCustomEvent(tag, payload);
  } catch {
   // Recording never gets in the way.
  }
 }

 function begin() {
  if (over || stopRecord || !rrweb || !session) return;
  try {
   stopRecord =
    rrweb.record({
     emit,
     // Nothing typed is recorded, only that something was.
     maskAllInputs: true,
     maskTextSelector: settings.maskText ? '*' : undefined,
     blockClass: 'rr-block',
     blockSelector: '[data-tb-private], .tb-chat',
     sampling: { mousemove: 100, scroll: 150, input: 'last' },
     checkoutEveryNms: 5 * 60_000,
     recordCanvas: false,
     collectFonts: false,
     inlineImages: false,
    }) ?? null;
   custom('page', { path: location.pathname });
  } catch (error) {
   fail("rrweb didn't start:", error);
   stopRecord = null;
  }
 }

 function pause() {
  try {
   stopRecord?.();
  } catch (error) {
   fail("rrweb didn't stop:", error);
  }
  stopRecord = null;
 }

 // ── The console ──
 function note(level, parts) {
  if (!stopRecord) return;
  try {
   const now = Date.now();
   said = said.filter((at) => now - at < 60_000);
   if (said.length >= CONSOLE_PER_MINUTE) return;
   said.push(now);
   custom('console', recordingConsoleLine(level, parts));
  } catch {
   // Recording never gets in the way.
  }
 }
 const real = { error: console.error, warn: console.warn };
 const onError = (event) => note('error', [event.message || 'Script error', event.filename ? `(${String(event.filename).split('/').pop()}:${event.lineno})` : '']);
 const onRejection = (event) => note('error', ['Unhandled rejection:', event.reason instanceof Error ? event.reason : String(event.reason ?? '')]);
 function hook() {
  console.error = function (...parts) {
   note('error', parts);
   return real.error.apply(console, parts);
  };
  console.warn = function (...parts) {
   note('warn', parts);
   return real.warn.apply(console, parts);
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
 }
 function unhook() {
  console.error = real.error;
  console.warn = real.warn;
  window.removeEventListener('error', onError);
  window.removeEventListener('unhandledrejection', onRejection);
 }

 // ── Stopping for good ──
 function giveUp() {
  if (over) return;
  over = true;
  try {
   unhook();
   pause();
   buffer = [];
   bufferBytes = 0;
   clearInterval(timer);
   clearTimeout(limit);
   document.removeEventListener('visibilitychange', onHidden);
   window.removeEventListener('pagehide', onLeave);
  } catch (error) {
   fail("didn't stop cleanly:", error);
  }
 }

 // ── Sending ──
 async function flush({ leaving = false } = {}) {
  if (sending || !session || !buffer.length || (over && !leaving)) return;
  const events = buffer;
  const bytes = bufferBytes;
  const path = bufferPath || location.pathname;
  buffer = [];
  bufferBytes = 0;
  sending = true;
  try {
   const body = `{"seq":${seq},"path":${JSON.stringify(path)},"events":[${events.join(',')}]}`;
   const response = await fetch(`/__timbrr/rec/${session.id}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: leaving && body.length < KEEPALIVE_BYTES,
    credentials: 'same-origin',
   });
   if (response.status >= 400 && response.status < 500) return giveUp();
   if (!response.ok) throw new Error(`the site answered ${response.status}`);
   seq += 1;
   failures = 0;
  } catch (error) {
   failures += 1;
   if (failures >= MAX_FAILURES) {
    fail(`stopped after ${MAX_FAILURES} failed sends:`, error);
    return giveUp();
   }
   // Back in front of anything newer, for the next tick.
   if (!over) {
    buffer = events.concat(buffer);
    bufferBytes += bytes;
    bufferPath = path;
   }
  } finally {
   sending = false;
  }
 }

 const onHidden = () => document.visibilityState === 'hidden' && flush({ leaving: true });
 const onLeave = () => flush({ leaving: true });

 // ── Starting ──
 async function open() {
  if (over || starting || session) return;
  starting = true;
  try {
   rrweb = await import('rrweb');
   if (over || skipped(location.pathname)) return;
   const response = await fetch('/__timbrr/rec', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ path: location.pathname, w: window.innerWidth, h: window.innerHeight }),
    credentials: 'same-origin',
   });
   const answer = response.status === 200 ? recordingStart(await response.json().catch(() => null)) : null;
   if (!answer) {
    over = true;
    return;
   }
   session = answer;
   hook();
   timer = setInterval(() => flush(), session.flushMs);
   limit = setTimeout(() => {
    pause();
    flush().finally(giveUp);
   }, session.maxMs);
   document.addEventListener('visibilitychange', onHidden);
   window.addEventListener('pagehide', onLeave);
   // The page may have moved on to a skipped one while this was asked.
   if (!skipped(location.pathname)) begin();
  } catch (error) {
   over = true;
   fail("couldn't start:", error);
  } finally {
   starting = false;
  }
 }

 // ── Moving between pages ──
 // Into a skipped page: rrweb stops here, before that page is drawn, and
 // what it had is sent. Out of one: rrweb starts again once the new page is
 // drawn (page:finish), so its first snapshot never holds the skipped page.
 router.afterEach((to) => {
  try {
   if (over) return;
   if (skipped(to.path)) {
    waiting = false;
    if (stopRecord) {
     pause();
     flush();
    }
    return;
   }
   if (stopRecord) custom('page', { path: location.pathname });
   else waiting = true;
  } catch (error) {
   fail('lost track of a page change:', error);
  }
 });
 nuxtApp.hook('page:finish', () => {
  try {
   if (!waiting || over || skipped(location.pathname)) return;
   waiting = false;
   if (session) begin();
   else open();
  } catch (error) {
   fail("couldn't start again:", error);
  }
 });

 if (!skipped(location.pathname)) open();
}
