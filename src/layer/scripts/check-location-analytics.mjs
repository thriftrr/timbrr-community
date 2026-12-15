// Timbrr Analytics by location (TIM-103; docs/analytics.md § Locations, the
// studio's docs/analytics.md "Locations"). With no build, server or studio:
//  - the hit route takes `location_chosen` and a location on views, clicks
//    and events, and writes it as double6 only when the owner picked the
//    question; a data point with no location is exactly what it was before;
//  - the page script counts a pick made this visit and puts it on the events
//    after it, never a location remembered from an earlier visit, and Forget
//    ends it;
//  - the runtime says how a location was picked (list, nearest, page);
//  - /how-we-count says it, only for a site that counts it.
//   node layer/scripts/check-location-analytics.mjs
import { deepEqual, equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { runInNewContext } from 'node:vm';

const lib = await import('../server/utils/analytics.js');
const script = (await import('../server/utils/analytics-script.js')).default;
const { createLocationRuntime } = await import('../app/locations/runtime.js');
const { countedLines } = await import('../app/utils/how-we-count.js');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const EVANSTON = '7f3c2a10-9b4e-4c1d-8e2f-0a1b2c3d4e5f';
const DENVER = 'c0ffee12-3456-4789-abcd-ef0123456789';

// ── The number a location travels as ──
equal(lib.locationKey(EVANSTON), 0x7f3c2a109b4e, 'a location id is its first 48 bits');
equal(lib.locationKey(EVANSTON.toUpperCase()), 0x7f3c2a109b4e, 'upper or lower case, the same number');
ok(Number.isSafeInteger(lib.locationKey('ffffffff-ffff-ffff-ffff-ffffffffffff')), 'the biggest key is exact in a double');
for (const bad of ['', 'main', 'xyz', null, undefined, '12345']) equal(lib.locationKey(bad), 0, `${JSON.stringify(bad)} is no location (0)`);
deepEqual(lib.LOCATION_HOWS, ['list', 'nearest', 'page']);
equal(lib.DOUBLES.at(-1), 'loc', 'loc is double6, after the five there were');
deepEqual(lib.DOUBLES.slice(0, 5), ['seconds', 'depth', 'x', 'y', 'button'], 'the first five doubles did not move');
equal(lib.BLOBS.length, 20, 'still 20 blobs (the Analytics Engine most)');

// ── What the script may send ──
const at = (e) => ({ p: '/classes', g: 'page-1', ...e });
const valid = (...events) => lib.validateHit(JSON.stringify(events.map(at)));
ok(valid({ e: 'location_chosen', l: EVANSTON, k: 'list' }), 'a pick from the list');
ok(valid({ e: 'location_chosen', l: EVANSTON, k: 'nearest' }) && valid({ e: 'location_chosen', l: EVANSTON, k: 'page' }), 'nearest and page');
ok(valid({ e: 'view', w: 1280, l: EVANSTON }) && valid({ e: 'click', b: 'b1', i: 0, k: 'link', l: EVANSTON }) && valid({ e: 'event', n: 'form_sent', l: EVANSTON }), 'a view, a click and an event may carry the location');
for (const [what, e] of [
 ['a pick without how', { e: 'location_chosen', l: EVANSTON }],
 ['a pick without a location', { e: 'location_chosen', k: 'list' }],
 ['a pick some other way', { e: 'location_chosen', l: EVANSTON, k: 'gps' }],
 ['a location that is a slug', { e: 'location_chosen', l: 'evanston', k: 'list' }],
 ['a location on a scroll', { e: 'leave', s: 3, d: 50, l: EVANSTON }],
 ['a location on a heat click', { e: 'heat', b: 'b1', x: 1, y: 1, l: EVANSTON }],
 ['a location with text in it', { e: 'view', l: `${EVANSTON} <script>` }],
]) equal(valid(e), null, `${what}: the whole request is refused`);

// ── What is written ──
const who = { visitor: 'v'.repeat(32), country: 'US', browser: 'Safari', os: 'macOS' };
const ALL = ['referrer', 'utm', 'country', 'device', 'agent'];
const view = at({ e: 'view', w: 1280 });
const before = lib.dataPoint('site_1', view, who, ALL);
equal(before.doubles.length, 5, 'a view with no location: five doubles, the layout every point had before');
deepEqual(lib.dataPoint('site_1', view, who, [...ALL, 'location']), before, 'with the question picked but nothing picked by the visitor: the same point, byte for byte');
deepEqual(lib.dataPoint('site_1', { ...view, l: EVANSTON }, who, ALL), before, 'a location sent to a site that does not count locations is not written');
const located = lib.dataPoint('site_1', { ...view, l: EVANSTON }, who, [...ALL, 'location']);
deepEqual(located.doubles, [0, 0, 0, 0, 0, 0x7f3c2a109b4e], 'with the question picked, the location is double6');
deepEqual(located.blobs, before.blobs, 'and nothing else about the point changes');
const pick = lib.dataPoint('site_1', at({ e: 'location_chosen', l: DENVER, k: 'nearest' }), who, ['location']);
equal(pick.blobs[lib.BLOBS.indexOf('event')], 'location_chosen');
equal(pick.blobs[lib.BLOBS.indexOf('kind')], 'nearest', 'how it was picked is in `kind`');
equal(pick.doubles[5], lib.locationKey(DENVER));
ok(!JSON.stringify([located, pick]).includes(EVANSTON) && !JSON.stringify(pick).includes(DENVER), 'the id itself is never written, only its number');

// The route: only what the owner picked.
const HEADERS = { host: 'example.test', origin: 'https://example.test', 'user-agent': 'Mozilla/5.0 (Macintosh) Safari/605.1.15' };
const post = async (events, config) => {
 const writes = [];
 await lib.handleHit({ binding: { writeDataPoint: (p) => writes.push(p) }, site: 'north-wall', headers: HEADERS, ip: '203.0.113.7', body: JSON.stringify(events.map(at)), getSalt: async () => 'a'.repeat(64), getConfig: async () => ({ on: true, id: 'site_1', ...config }) });
 return writes;
};
const both = [{ e: 'location_chosen', l: EVANSTON, k: 'list' }, { e: 'view', w: 1280, l: EVANSTON }];
const off = await post(both, { events: ['view'], fields: [] });
equal(off.length, 1, 'a site without the question: the pick is dropped');
equal(off[0].doubles.length, 5, 'and its view is written without the location');
const on = await post(both, { events: ['view', 'location_chosen'], fields: ['location'] });
deepEqual(on.map((p) => [p.blobs[0], p.doubles[5]]), [['location_chosen', 0x7f3c2a109b4e], ['view', 0x7f3c2a109b4e]], 'with it: the pick and the located view');

// ── The page script ──
// A stand-in browser: its document's listeners are kept so the check can fire
// the location runtime's events at the script.
function page({ events = 'view,leave,seen,click,heat,event,location_chosen', code = script } = {}) {
 const sent = [];
 const listeners = {};
 const html = { dataset: { tbA: events, tbP: '/classes page-1' }, scrollHeight: 2000 };
 const on = (type, fn) => ((listeners[type] ??= []).push(fn));
 const window = { innerWidth: 1280, innerHeight: 800, scrollY: 0, addEventListener: on };
 const document = { documentElement: html, referrer: '', hidden: false, addEventListener: on, querySelectorAll: () => [] };
 let observer = null;
 const sandbox = {
  window,
  document,
  navigator: { sendBeacon: (url, body) => sent.push(...JSON.parse(body)) },
  location: { hostname: 'example.test', search: '' },
  performance: { now: () => 0 },
  MutationObserver: class {
   constructor(fn) {
    observer = fn;
   }
   observe() {}
  },
  URL,
  URLSearchParams,
  setTimeout: (fn) => (fn(), 1),
  clearTimeout: () => {},
 };
  runInNewContext(code, sandbox);
 const fire = (type, detail) => (listeners[type] ?? []).forEach((fn) => fn({ detail }));
 const go = (path) => {
  html.dataset.tbP = `${path} page-2`;
  observer();
 };
 return { sent, location: (detail) => fire('timbrr:location', detail), go, fire, raw: (type, event) => (listeners[type] ?? []).forEach((fn) => fn(event)) };
}
const evanston = { id: EVANSTON, slug: 'evanston', name: 'North Wall Evanston' };

let p = page();
equal(p.sent[0].e, 'view');
equal(p.sent[0].l, undefined, 'a page view before any pick carries no location');
p.location({ source: 'init', slug: 'evanston', location: evanston, remembered: true });
p.go('/prices');
equal(p.sent.at(-1).l, undefined, 'a location remembered from an earlier visit (the cookie) is never put on a view');
p.location({ source: 'choose', slug: 'evanston', location: evanston, how: 'nearest' });
deepEqual(p.sent.at(-1), { l: EVANSTON, k: 'nearest', e: 'location_chosen', p: '/prices', g: 'page-2' }, 'a pick is sent at once, with how');
p.go('/events');
equal(p.sent.at(-1).e, 'view');
equal(p.sent.at(-1).l, EVANSTON, 'the views after a pick carry it');
p.location({ source: 'remember', slug: 'evanston', location: evanston, remembered: true });
p.location({ source: 'tick', slug: 'evanston', location: evanston, remembered: true });
p.go('/visit');
equal(p.sent.at(-1).l, EVANSTON, 'Remember and the minute tick change nothing');
equal(p.sent.filter((e) => e.e === 'location_chosen').length, 1, 'only a pick is counted as a pick');
p.location({ source: 'forget', slug: null, location: null, remembered: false });
p.go('/');
equal(p.sent.at(-1).l, undefined, 'after Forget, views carry no location');
p.location({ source: 'undo', slug: 'evanston', location: evanston, remembered: true });
p.go('/about');
equal(p.sent.at(-1).l, EVANSTON, 'Undo puts this visit’s pick back');
p.location({ source: 'gone', slug: null, location: null });
p.go('/team');
equal(p.sent.at(-1).l, undefined, 'a location that went (removed, add-on off) is no longer sent');
p.location({ source: 'choose', slug: 'x', location: { slug: 'x', name: 'X' } });
equal(p.sent.at(-1).e, 'view', 'a pick with no id sends nothing');

p = page();
p.location({ source: 'init', slug: 'evanston', location: evanston, remembered: true });
p.location({ source: 'forget', slug: null, location: null });
p.location({ source: 'undo', slug: 'evanston', location: evanston, remembered: true });
p.go('/x');
equal(p.sent.at(-1).l, undefined, 'Undo of a Forget never puts back a location remembered from an earlier visit');

p = page({ events: 'view,leave' });
p.location({ source: 'choose', slug: 'evanston', location: evanston, how: 'list' });
p.go('/y');
ok(!p.sent.some((e) => e.e === 'location_chosen'), 'a site that does not count locations sends no pick');
ok(p.sent.some((e) => e.l === EVANSTON), 'the script may still label a view (the Worker drops it unless the question is picked)');

// A one-location site never fires timbrr:location (the runtime isn't loaded): the new script sends
// exactly what the script before TIM-103 sent, event for event (the old one, frozen in fixtures/).
const oldScript = (await import('./fixtures/analytics-script-before-tim103.js')).default;
const session = (code) => {
 const s = page({ events: 'view,leave,seen,click,heat,event', code });
 const link = { protocol: 'tel:', hostname: '', pathname: '', dataset: {}, hasAttribute: () => false };
 s.raw('click', { target: { closest: (sel) => (sel === 'a[href]' ? link : null) }, detail: 1 });
 s.go('/prices');
 s.raw('pagehide', {});
 return s.sent;
};
deepEqual(session(script), session(oldScript), 'one-location site: the same events, field for field, as before TIM-103');
ok(session(script).length >= 4, 'and the session really sent views, a phone tap and a leave');

const size = gzipSync(script, { level: 9 }).length;
ok(size < 3072, `the script is still under 3 KB gzipped (${size} bytes)`);

// ── The runtime says how ──
const doc = { cookie: '', documentElement: { setAttribute() {}, removeAttribute() {} }, querySelectorAll: () => [], dispatchEvent() {} };
const LOCS = [
 { id: EVANSTON, slug: 'evanston', name: 'North Wall Evanston', hours: null },
 { id: DENVER, slug: 'denver', name: 'North Wall Denver', hours: null },
];
const rt = createLocationRuntime({ locations: LOCS, doc, win: { location: { protocol: 'https:' } }, fetcher: async () => null });
const seen = [];
rt.on((detail) => seen.push(detail));
rt.choose('denver');
rt.choose('evanston', 'nearest');
rt.choose('denver', 'page');
rt.choose('evanston', 'something else');
deepEqual(
 seen.map((d) => [d.source, d.how, d.location.id]),
 [
  ['choose', 'list', DENVER],
  ['choose', 'nearest', EVANSTON],
  ['choose', 'page', DENVER],
  ['choose', 'list', EVANSTON],
 ],
 'choose(slug, how): list by default, nearest, page; anything else is list',
);
rt.remember();
equal(seen.at(-1).how, undefined, 'only a pick says how');
equal(doc.cookie.includes('tb_loc='), true);

// Who says which way.
const bar = read('../app/components/loc/LocationBar.vue');
ok(/async function pick\(slug, how = sorted\.value \? 'nearest' : 'list'\)/.test(bar), 'the picker: a row after Use my location is a nearest pick, otherwise the list');
ok(/@click="pick\(hint\.location\.slug, 'nearest'\)"/.test(bar), 'the Nearest hint’s Set is a nearest pick');
ok(/choose\(slug, from === 'location-page' \? 'page' : 'list'\)/.test(read('../app/utils/location-blocks.js')), 'a block on a location’s own page picks it as page');
ok(/locationPick\(loc, location\.value\.slug, 'location-page'\)/.test(read('../app/components/blocks/LocationPage.global.vue')), 'the location page block says so');

// ── /how-we-count ──
const lines = (events, fields = []) => countedLines({ events, fields }).map(([bold]) => bold);
ok(!lines(['view', 'leave', 'seen', 'click', 'heat', 'event'], ['referrer', 'utm', 'country', 'device', 'agent']).some((line) => /location/i.test(line)), 'a site that does not count locations says nothing about them');
ok(lines(['view', 'location_chosen'], ['location']).includes('Which of our locations you pick'), 'a site that does, says so');

console.log('ok  location analytics: picks and located views written only when asked, this visit only, single-location points unchanged');
