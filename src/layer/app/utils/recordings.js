// Session recordings, the browser's side (docs/recordings.md): what the
// studio's `recordings` answer says, tidied, and the small decisions the
// recorder (app/recordings/record.js) makes from it. Plain functions, checked
// by scripts/check-recordings.mjs.

export const RECORDING_ID = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_SKIP = 200; // paths in the skip list
const MAX_PATH = 300;

// The studio's { on, maskText, skip }, or anything else (an older studio
// sends nothing): null unless `on` is true and the rest is the right shape.
// A malformed answer is off, never a guess.
export function recordingSettings(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value) || value.on !== true) return null;
 if (value.maskText !== undefined && typeof value.maskText !== 'boolean') return null;
 if (value.skip !== undefined && !Array.isArray(value.skip)) return null;
 const skip = value.skip ?? [];
 if (skip.length > MAX_SKIP || skip.some((path) => typeof path !== 'string' || !path.startsWith('/') || path.length > MAX_PATH)) return null;
 return { on: true, maskText: value.maskText === true, skip };
}

// The address as the skip list compares it: no trailing slash but the
// home page's, and no query or hash.
const plain = (path) => {
 const bare = String(path ?? '').split(/[?#]/)[0] || '/';
 return bare.length > 1 ? bare.replace(/\/+$/, '') || '/' : bare;
};

// Whether the page at `path` is one the owner said not to record. An entry
// ending in `*` covers every address that starts with what comes before it
// (`/members*` is /members, /members/ and /members/anything); any other entry
// is that one page.
export function recordingSkipped(path, skip = []) {
 const here = plain(path);
 return skip.some((entry) => (entry.endsWith('*') ? here.startsWith(entry.slice(0, -1)) || `${here}/` === entry.slice(0, -1) : here === plain(entry)));
}

// The studio's answer to a start, tidied, or null when it isn't one:
//   { ask: 'consent' }               the visitor must say yes first: record
//                                    nothing and show the consent banner
//   { id, flushMs, maxMs, notice }   a recording; `notice` true says show
//                                    the notice banner as well
// Missing or odd timings take the defaults.
export function recordingStart(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
 if (value.ask === 'consent') return { ask: 'consent' };
 if (typeof value.id !== 'string' || !RECORDING_ID.test(value.id)) return null;
 const within = (n, min, max, fallback) => (Number.isFinite(n) && n >= min && n <= max ? n : fallback);
 return { id: value.id, flushMs: within(value.flushMs, 1000, 120_000, 10_000), maxMs: within(value.maxMs, 10_000, 4 * 3600_000, 30 * 60_000), notice: value.notice === true };
}

// The visitor's answer to the consent or notice banner, kept in the
// `timbrr_rec` cookie: 'yes', 'no', or '' when they haven't answered (or the
// cookie holds anything else). The cookie holds only that answer. `cookie`
// is document.cookie.
export const RECORDING_COOKIE = 'timbrr_rec';
const COOKIE_DAYS = 180;
export function recordingCookie(cookie) {
 for (const part of String(cookie ?? '').split(';')) {
  const at = part.indexOf('=');
  if (at < 0 || part.slice(0, at).trim() !== RECORDING_COOKIE) continue;
  const value = part.slice(at + 1).trim();
  if (value === 'yes' || value === 'no') return value;
 }
 return '';
}

// What to set document.cookie to for an answer: the whole site, 180 days,
// sent only on same-site requests, and only over https on an https page.
// Anything but 'yes' is 'no'.
export function recordingCookieLine(answer, secure) {
 return `${RECORDING_COOKIE}=${answer === 'yes' ? 'yes' : 'no'}; Path=/; Max-Age=${COOKIE_DAYS * 86400}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

// One console line as it's kept, the way the studio keeps its own (the
// studio's shared/utils/recordings.js): its level and its words, cut to 500
// characters. Anything that isn't text is said plainly rather than
// serialized: an object in the console can hold anything.
export function recordingConsoleLine(level, parts) {
 const text = parts
  .map((part) => {
   if (typeof part === 'string') return part;
   if (part instanceof Error) return `${part.name}: ${part.message}`;
   if (part == null || typeof part === 'number' || typeof part === 'boolean') return String(part);
   return Array.isArray(part) ? '[list]' : '[object]';
  })
  .join(' ')
  .replace(/\s+/g, ' ')
  .trim();
 return { level: level === 'warn' ? 'warn' : 'error', text: text.slice(0, 500) };
}

// An address with its query and hash taken off, for rrweb's Meta event: a
// query can carry a sign-in code or a visitor's email.
export function recordingHref(href) {
 try {
  const url = new URL(href);
  return `${url.origin}${url.pathname}`;
 } catch {
  return '';
 }
}
