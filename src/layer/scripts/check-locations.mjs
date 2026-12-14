// Checks the visitor's-location runtime with no build, server or studio
// (docs/locations.md, TIM-97):
//   node layer/scripts/check-locations.mjs
// - The list: two or more locations or none at all, public fields only.
// - Consent: nothing is written until Remember; tb_loc is first-party, the
//   whole site, 6 months, SameSite=Lax, Secure on https; Forget deletes it
//   (and Undo puts it back); no localStorage or sessionStorage, ever.
// - The head check puts a remembered choice on <html data-loc> before paint.
// - Open now and today on each location's own clock: a Denver location next
//   to Chicago ones, a members-only note, a closed day and special hours,
//   closes soon.
// - The nearest: haversine, the soft edge hint (never set), "Use my location".
// - The endpoints: shape, caching headers, never a cookie.
// - A one-location site: no list, no head script, no runtime, no request.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const layer = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(layer, path), 'utf8');
const U = await import('../app/utils/locations.js');
const { createLocationRuntime, LOCATION_EVENT } = await import('../app/locations/runtime.js');
const { locationsReply, nearestReply } = await import('../server/utils/locations.js');
const ok = (what) => console.log(`  ok  ${what}`);

// ── A 4-location fixture, "North Wall" from the TIM-94 design ──
// Monday 2026-12-14, 11:20 in Chicago (UTC-6) is 10:20 in Denver (UTC-7).
const week = (open, close, notes = {}) => Array.from({ length: 7 }, (_, day) => ({ closed: false, open, close, ...(notes[day] ? { note: notes[day] } : {}) }));
const NORTH_WALL = [
 { id: 'l1', slug: 'logan-square', name: 'North Wall Logan Square', primary: true, street: '2650 N Milwaukee Ave', city: 'Chicago', region: 'IL', postal: '60647', country: 'US', phone: '(773) 555-0101', email: 'logan@example.com', timezone: 'America/Chicago', hours: week('06:00', '22:00'), closedDays: [{ from: '2026-12-24', to: '2026-12-25', note: 'Christmas' }], holidays: [], lat: 41.9289, lng: -87.7074, amenities: ['Bouldering', 'Yoga'] },
 { id: 'l2', slug: 'evanston', name: 'North Wall Evanston', primary: false, street: '1620 Oak Ave', city: 'Evanston', region: 'IL', postal: '60201', country: 'US', phone: '(847) 555-0102', email: '', timezone: 'America/Chicago', hours: week('06:00', '22:00', { 0: 'Members only 6–9am', 2: 'Members only 6–9am' }), closedDays: [], holidays: [], lat: 42.0451, lng: -87.6877, amenities: [] },
 { id: 'l3', slug: 'oak-park', name: 'North Wall Oak Park', primary: false, street: '1040 Lake St', city: 'Oak Park', region: 'IL', postal: '60301', country: 'US', phone: '', email: '', timezone: 'America/Chicago', hours: week('12:00', '22:00'), closedDays: [{ from: '2026-12-14', to: '2026-12-14', note: 'Short day', open: '12:00', close: '16:00' }], holidays: [], lat: 41.8885, lng: -87.7845, amenities: [] },
 { id: 'l4', slug: 'denver', name: 'North Wall Denver', primary: false, street: '3501 Walnut St', city: 'Denver', region: 'CO', postal: '80205', country: 'US', phone: '(303) 555-0104', email: '', timezone: 'America/Denver', hours: week('10:30', '21:00'), closedDays: [], holidays: [], lat: 39.7686, lng: -104.9724, amenities: ['Kids'] },
];
const at = (local, offset = '-06:00') => new Date(`2026-12-14T${local}:00${offset}`);
const NOON20 = at('11:20');

console.log('The list');
{
 const list = U.locationList(NORTH_WALL);
 assert.equal(list.length, 4);
 assert.deepEqual(list.map((one) => one.slug), ['logan-square', 'evanston', 'oak-park', 'denver'], "the owner's order");
 assert.deepEqual(Object.keys(list[0]), ['id', 'slug', 'name', 'primary', 'street', 'city', 'region', 'postal', 'country', 'phone', 'email', 'timezone', 'hours', 'closedDays', 'lat', 'lng', 'amenities'], 'public fields only');
 assert.equal(list[1].hours[0].note, 'Members only 6–9am', "a day's note is kept");
 assert.ok(!('note' in list[1].hours[1]), 'and only where set');
 assert.deepEqual(U.locationList([NORTH_WALL[0]]), [], 'one location is none: nothing happens on a one-location site');
 assert.deepEqual(U.locationList(undefined), []);
 assert.deepEqual(U.locationList([NORTH_WALL[0], { ...NORTH_WALL[1], slug: 'logan-square' }]), [], 'a repeated slug counts once');
 assert.deepEqual(U.locationList([NORTH_WALL[0], { name: 'No slug' }, { slug: 'Bad Slug', name: 'x' }]), []);
 const odd = U.locationFrom({ ...NORTH_WALL[3], lat: 95, timezone: 'not a zone!', hours: [1, 2], secret: 'x', amenities: ['', 'Kids'] });
 assert.deepEqual([odd.lat, odd.lng, odd.timezone, odd.hours, odd.secret, odd.amenities], [null, null, '', null, undefined, ['Kids']]);
 assert.equal(U.locationWord('Gym'), 'gym');
 assert.equal(U.locationWord(''), 'location');
 assert.equal(U.locationWord('<b>'), 'location');
 assert.equal(U.locationAddressLine(list[1]), '1620 Oak Ave, Evanston');
 ok('two or more or none, the owner’s order, public fields, notes, the visitor word');
}

console.log('Open now and today, on each location’s own clock');
{
 const [logan, evanston, oakPark, denver] = U.locationList(NORTH_WALL);
 // 11:20 Chicago: Logan open; Denver (10:20 there) not open yet. On Chicago's clock it would be.
 assert.equal(U.locationStatus(logan, NOON20).label, 'Open until 10:00 pm');
 const den = U.locationStatus(denver, NOON20);
 assert.equal(den.open, false, 'Denver keeps Mountain time: 10:20 there, opens 10:30');
 assert.equal(den.label, 'Closed · opens 10:30 am');
 assert.equal(U.locationStatus({ ...denver, timezone: 'America/Chicago' }, NOON20).open, true, 'on the site’s clock it would wrongly be open');
 assert.equal(U.locationStatus(denver, at('11:31')).open, true, '10:31 in Denver: open');
 assert.equal(U.locationZoneWords(denver, logan.timezone, NOON20), 'Mountain time');
 assert.equal(U.locationZoneWords(evanston, logan.timezone, NOON20), '', 'the site’s own zone isn’t said');
 // Members only: the day's note rides on today's line.
 const ev = U.locationStatus(evanston, at('07:00'));
 assert.equal(ev.open, true);
 assert.equal(ev.today.line, 'Today 6 am – 10 pm · Members only 6–9am');
 assert.equal(ev.today.note, 'Members only 6–9am');
 assert.equal(U.locationToday(evanston, at('07:00', '-06:00')).special, false);
 // Special hours today at Oak Park: 12–4, not the week's 12–10.
 const oak = U.locationStatus(oakPark, at('13:00'));
 assert.equal(oak.label, 'Open until 4:00 pm');
 assert.equal(oak.today.line, 'Today 12 pm – 4 pm · Short day');
 assert.equal(oak.today.special, true);
 assert.equal(U.locationStatus(oakPark, at('15:30')).soon, true, 'closes within the hour');
 assert.equal(U.locationStatus(oakPark, at('15:30')).label, 'Closes soon · 4:00 pm');
 assert.equal(U.locationStatus(oakPark, at('16:30')).label, 'Closed · opens Tue 12:00 pm');
 assert.equal(U.locationStatus(oakPark, at('13:00')).soon, false);
 // A closed day: Christmas Eve at Logan Square.
 const xmas = new Date('2026-12-24T12:00:00-06:00');
 assert.equal(U.locationStatus(logan, xmas).label, 'Closed today · Christmas');
 assert.equal(U.locationStatus(logan, xmas).today.line, 'Closed today · Christmas');
 // The same instant, two zones, two dates: 23:30 in Chicago on Dec 23 is 22:30 in Denver; 00:30 Dec 24 Chicago is still Dec 23 in Denver.
 const late = new Date('2026-12-24T06:30:00Z');
 assert.equal(U.locationToday(logan, late).date, '2026-12-24');
 assert.equal(U.locationToday(denver, late).date, '2026-12-23');
 assert.equal(U.locationStatus({ ...logan, hours: null }, NOON20), null, 'no hours: nothing said');
 ok('Denver on Mountain time, members-only note, special hours, closes soon, a closed day, dates per zone');
}

console.log('Distances and the nearest');
{
 const list = U.locationList(NORTH_WALL);
 const boulder = { latitude: '40.0150', longitude: '-105.2705', city: 'Boulder' };
 const hint = U.locationNearestHint(NORTH_WALL, boulder);
 assert.equal(hint.slug, 'denver');
 assert.ok(hint.km > 30 && hint.km < 45, `Boulder–Denver about 38 km, got ${hint.km}`);
 assert.equal(hint.city, 'Boulder');
 assert.deepEqual(Object.keys(hint), ['id', 'slug', 'name', 'km', 'mi', 'city']);
 assert.equal(U.locationNearestHint(NORTH_WALL, { latitude: '42.06', longitude: '-87.69' }).slug, 'evanston');
 assert.equal(U.locationNearestHint(NORTH_WALL, boulder, { on: false }), null, 'the owner turned the suggestion off');
 assert.equal(U.locationNearestHint([NORTH_WALL[0]], boulder), null, 'one location: no hint');
 assert.equal(U.locationNearestHint(NORTH_WALL, {}), null, 'no guess from the edge');
 assert.equal(U.locationNearestHint(NORTH_WALL, { latitude: '', longitude: '' }), null);
 assert.equal(U.locationNearestHint(NORTH_WALL.map((one) => ({ ...one, lat: null, lng: null })), boulder), null, 'no map points: no hint');
 const sorted = U.locationsByDistance(list, { lat: 41.89, lng: -87.79 });
 assert.deepEqual(sorted.map((one) => one.location.slug), ['oak-park', 'logan-square', 'evanston', 'denver'], 'nearest first from Oak Park');
 const unplaced = U.locationsByDistance([{ ...list[0], lat: null, lng: null }, list[3]], { lat: 41.89, lng: -87.79 });
 assert.deepEqual(unplaced.map((one) => [one.location.slug, one.km === null]), [['denver', false], ['logan-square', true]], 'no map point goes last');
 assert.ok(Math.abs(U.locationDistanceKm({ lat: 41.8781, lng: -87.6298 }, { lat: 39.7392, lng: -104.9903 }) - 1474) < 10, 'Chicago–Denver ≈ 1474 km');
 assert.equal(U.locationDistanceWords(4.8, 'US'), '3 mi');
 assert.equal(U.locationDistanceWords(4.8, 'DE'), '5 km');
 assert.equal(U.locationDistanceWords(0.4, 'CA'), 'under 1 km');
 ok('haversine, the edge hint (off, one location, no guess), sorted by distance');
}

// ── A browser with a cookie jar, and storage that must never be touched ──
function browser({ cookie = '', https = true, geo = null, answers = {} } = {}) {
 const jar = new Map();
 for (const part of cookie.split(';')) {
  const at = part.indexOf('=');
  if (at > 0) jar.set(part.slice(0, at).trim(), part.slice(at + 1).trim());
 }
 const writes = [];
 const attributes = new Map();
 const events = [];
 const root = { setAttribute: (name, value) => attributes.set(name, String(value)), removeAttribute: (name) => attributes.delete(name), getAttribute: (name) => attributes.get(name) ?? null };
 const parts = [];
 const doc = {
  documentElement: root,
  get cookie() {
   return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
  },
  set cookie(line) {
   writes.push(line);
   const [pair, ...rest] = line.split(';');
   const name = pair.slice(0, pair.indexOf('=')).trim();
   const age = rest.map((one) => one.trim()).find((one) => one.startsWith('Max-Age='));
   if (age === 'Max-Age=0') jar.delete(name);
   else jar.set(name, pair.slice(pair.indexOf('=') + 1).trim());
  },
  querySelectorAll: () => parts,
  dispatchEvent: (event) => events.push(event),
 };
 const forbidden = () => {
  throw new Error('storage was touched');
 };
 const win = {
  location: { protocol: https ? 'https:' : 'http:' },
  CustomEvent: class {
   constructor(type, { detail }) {
    Object.assign(this, { type, detail });
   }
  },
  navigator: geo ? { geolocation: geo } : {},
 };
 Object.defineProperty(win, 'localStorage', { get: forbidden });
 Object.defineProperty(win, 'sessionStorage', { get: forbidden });
 const part = (field, words = 'Choose your gym', tagName = 'SPAN') => {
  const element = { tagName, textContent: words, attributes: new Map([['data-loc', field]]), getAttribute: (name) => element.attributes.get(name) ?? null, setAttribute: (name, value) => element.attributes.set(name, String(value)), removeAttribute: (name) => element.attributes.delete(name) };
  parts.push(element);
  return element;
 };
 const fetched = [];
 const fetcher = async (url) => (fetched.push(url), answers[url] ?? null);
 return { doc, win, jar, writes, attributes, events, part, fetched, fetcher };
}
const start = (b, more = {}) => createLocationRuntime({ locations: NORTH_WALL, word: 'gym', doc: b.doc, win: b.win, fetcher: b.fetcher, now: () => NOON20, ...more });

console.log('Consent: no cookie before Remember');
{
 const b = browser({ cookie: 'other=1' });
 const name = b.part('name');
 const status = b.part('status', 'Hours');
 const phone = b.part('phone', 'Call us', 'A');
 const loc = start(b);
 assert.equal(loc.chosen, null, 'nobody chosen on a first visit');
 assert.equal(b.attributes.has('data-loc'), false);
 assert.equal(b.events[0].type, LOCATION_EVENT);
 assert.equal(b.events[0].detail.source, 'init');
 const picked = loc.choose('evanston');
 assert.equal(picked.ask, true, 'picking asks “Remember … on this device?”');
 assert.equal(b.writes.length, 0, 'and writes nothing');
 assert.equal(b.attributes.get('data-loc'), 'evanston', 'the page follows the choice at once');
 assert.equal(name.textContent, 'North Wall Evanston');
 assert.equal(status.textContent, 'Open until 10:00 pm');
 assert.equal(status.getAttribute('data-open'), 'yes');
 assert.equal(phone.getAttribute('href'), 'tel:8475550102');
 loc.justThisVisit();
 assert.equal(b.writes.length, 0, '“Just this visit” writes nothing');
 assert.equal(loc.choose('oak-park').ask, true, 'picking again asks again');
 assert.equal(b.writes.length, 0);
 // A reload: page memory is gone, nothing was kept.
 const again = start({ ...b, attributes: b.attributes, doc: b.doc });
 assert.equal(again.chosen, null, 'after a reload, nobody chosen');
 ok('choose and Just this visit write nothing; a reload forgets');
}

console.log('Remember, read it back, change it, Forget, Undo');
{
 const b = browser();
 const loc = start(b);
 loc.choose('denver');
 assert.equal(loc.remember(), true);
 assert.equal(b.writes.length, 1);
 assert.equal(b.writes[0], 'tb_loc=denver; Path=/; Max-Age=15552000; SameSite=Lax; Secure', 'first-party, site-wide, 180 days, Lax, Secure');
 assert.equal(loc.remembered, true);
 // The next page load reads it, and the head check agrees before paint.
 const next = browser({ cookie: b.doc.cookie });
 const head = U.locationHeadScript(NORTH_WALL.map((one) => one.slug));
 new Function('document', head)(next.doc);
 assert.equal(next.attributes.get('data-loc'), 'denver', 'the head check sets <html data-loc> before paint');
 const back = start(next);
 assert.equal(back.chosen.slug, 'denver');
 assert.equal(back.remembered, true);
 assert.equal(next.writes.length, 0, 'reading it writes nothing');
 // Picking another while remembered updates the cookie without asking.
 assert.equal(back.choose('logan-square').ask, false);
 assert.equal(next.jar.get('tb_loc'), 'logan-square');
 // Forget: the cookie goes, nobody chosen; Undo puts both back.
 const undo = back.forget();
 assert.equal(next.writes.at(-1), 'tb_loc=; Path=/; Max-Age=0; SameSite=Lax; Secure');
 assert.equal(next.jar.has('tb_loc'), false);
 assert.equal(back.chosen, null);
 assert.equal(next.attributes.has('data-loc'), false);
 undo();
 assert.equal(next.jar.get('tb_loc'), 'logan-square');
 assert.equal(back.chosen.slug, 'logan-square');
 // http (this computer): no Secure.
 const local = browser({ https: false });
 const plain = start(local);
 plain.choose('evanston');
 plain.remember();
 assert.equal(local.writes[0], 'tb_loc=evanston; Path=/; Max-Age=15552000; SameSite=Lax');
 // A remembered location that's gone: deleted, nobody chosen; the head check ignores it.
 const stale = browser({ cookie: 'tb_loc=closed-gym' });
 new Function('document', head)(stale.doc);
 assert.equal(stale.attributes.has('data-loc'), false);
 assert.equal(start(stale).chosen, null);
 assert.equal(stale.jar.has('tb_loc'), false, 'a stale cookie is deleted');
 // The site drops the chosen location (removed, or the add-on went off).
 const drop = browser({ cookie: 'tb_loc=denver' });
 const dropped = start(drop);
 dropped.update({ locations: NORTH_WALL.slice(0, 3) });
 assert.equal(dropped.chosen, null);
 assert.equal(drop.jar.has('tb_loc'), false);
 // A bad value never reaches the cookie or the head script.
 assert.equal(U.locationCookie('tb_loc=<script>'), '');
 assert.equal(U.locationCookieLine('x;y', true), 'tb_loc=; Path=/; Max-Age=0; SameSite=Lax; Secure');
 assert.ok(!U.locationHeadScript(['ok', '"];alert(1)//']).includes('alert'), 'only slugs reach the head script');
 ok('Remember writes tb_loc, read back before paint, updated on a new pick, Forget + Undo, stale ones deleted');
}

console.log('Use my location and the nearest hint');
{
 const geo = { getCurrentPosition: (yes) => yes({ coords: { latitude: 39.75, longitude: -105.0 } }) };
 const b = browser({ geo, answers: { '/__timbrr/locations/nearest': { nearest: { slug: 'denver', km: 38, mi: 24, city: 'Boulder' } } } });
 const loc = start(b);
 const mine = await loc.useMyLocation();
 assert.equal(mine.ok, true);
 assert.equal(mine.sorted[0].location.slug, 'denver');
 assert.equal(loc.chosen, null, 'sorting never chooses');
 const hint = await loc.nearestHint();
 assert.equal(hint.location.slug, 'denver');
 assert.equal(hint.city, 'Boulder');
 await loc.nearestHint();
 assert.deepEqual(b.fetched, ['/__timbrr/locations/nearest'], 'asked once a page load');
 assert.equal(loc.chosen, null, 'the hint never chooses');
 assert.equal(b.writes.length, 0);
 const denied = start(browser({ geo: { getCurrentPosition: (_yes, no) => no({ code: 1 }) } }));
 assert.deepEqual(await denied.useMyLocation(), { ok: false, reason: 'denied' });
 assert.deepEqual(await start(browser()).useMyLocation(), { ok: false, reason: 'unsupported' });
 const off = browser({ answers: { '/__timbrr/locations/nearest': { nearest: { slug: 'denver' } } } });
 assert.equal(await start(off, { nearest: false }).nearestHint(), null);
 assert.deepEqual(off.fetched, [], 'suggestion off: never asked');
 ok('geolocation sorts and never chooses; the hint is asked once, never sets, off when the owner says');
}

console.log('The endpoints');
{
 const studio = { status: 200, data: { site: { slug: 'northwall' }, locations: NORTH_WALL, word: 'Gym', nearest: true } };
 const reply = locationsReply(studio);
 assert.equal(reply.status, 200);
 assert.deepEqual(Object.keys(reply.body), ['locations', 'word', 'nearest']);
 assert.equal(reply.body.locations.length, 4);
 assert.equal(reply.body.word, 'gym');
 assert.ok(reply.body.locations.every((one) => !('holidays' in one)), 'public fields only');
 assert.deepEqual(reply.headers, { 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex' }, 'kept a minute at the edge, like a page');
 assert.equal(locationsReply(studio, { preview: true }).headers['Cache-Control'], 'no-store', 'a dev or staging address is never kept');
 assert.deepEqual(locationsReply({ status: 200, data: { site: {}, locations: [NORTH_WALL[0]], word: 'location', nearest: true } }).body, { locations: [], word: 'location', nearest: true }, 'one location: []');
 assert.equal(locationsReply({ status: 502 }).status, 502);
 assert.equal(locationsReply({ status: 502 }).headers['Cache-Control'], 'no-store');
 assert.equal(locationsReply({ status: 404 }).status, 404);
 const near = nearestReply(studio, { latitude: '40.0150', longitude: '-105.2705', city: 'Boulder' });
 assert.equal(near.body.nearest.slug, 'denver');
 assert.equal(near.headers['Cache-Control'], 'private, no-store', 'the hint is this visitor’s alone');
 assert.deepEqual(nearestReply({ status: 502 }, { latitude: '40', longitude: '-105' }).body, { nearest: null });
 assert.deepEqual(nearestReply({ ...studio, data: { ...studio.data, nearest: false } }, { latitude: '40', longitude: '-105' }).body, { nearest: null });
 for (const one of [reply, near]) assert.ok(!Object.keys(one.headers).some((name) => /cookie/i.test(name)), 'never a cookie');
 const index = read('server/routes/__timbrr/locations/index.get.js');
 assert.match(index, /fetchPublished\(event, 'locations'\)/, 'the studio read, kept by epoch at the edge');
 assert.match(index, /preview: Boolean\(event\.context\.timbrrPreview\)/);
 const nearest = read('server/routes/__timbrr/locations/nearest.get.js');
 assert.match(nearest, /event\.context\.cloudflare\?\.request\?\.cf/);
 assert.ok(![index, nearest, read('server/utils/locations.js')].some((text) => /setCookie|set-cookie/i.test(text)));
 ok('/__timbrr/locations shape + a minute at the edge (no-store on dev/staging and failures), /nearest no-store, no cookies');
}

console.log('A one-location site: nothing new');
{
 const page = read('app/composables/page.js');
 assert.match(page, /locations: locationSlugs\(value\.locations\)\.length \? value\.locations : \[\],/, 'the page’s site has [] for one location');
 const { locationSlugs } = await import('../app/locations/head.js');
 assert.deepEqual(locationSlugs([NORTH_WALL[0]]), []);
 assert.deepEqual(locationSlugs(undefined), []);
 assert.deepEqual(locationSlugs(NORTH_WALL), ['logan-square', 'evanston', 'oak-park', 'denver']);
 // The page carries only the head check, never the hours code: utils/locations.js loads with the runtime or a location block.
 assert.ok(!/from '\.\.\/utils\/locations\.js'/.test(page), 'page.js doesn’t import utils/locations.js');
 assert.ok(!/from '\.\.\/utils\//.test(read('app/locations/head.js')) && !/from '\.\.\/utils\//.test(read('app/locations/load.js')), 'nor do head.js and load.js');
 assert.match(page, /useHead\(\{ script: \(\) => \(slugs\.value\.length \? \[\{ key: 'timbrr-loc-head'/, 'the head check only with 2+');
 assert.match(page, /if \(site\.value\.locations\.length\) loadLocations\(site\.value, nuxtApp\);/, 'the runtime only with 2+');
 const { loadLocations } = await import('../app/locations/load.js');
 globalThis.window = {};
 assert.equal(await loadLocations({ locations: [] }), null, 'no runtime for none');
 assert.equal(await loadLocations({ locations: [NORTH_WALL[0]] }), null, 'nor for one');
 delete globalThis.window;
 // The runtime is its own chunk: nothing imports it but the loader, and only dynamically.
 const importers = ['app/composables/page.js', 'app/composables/locations.js', 'app/locations/load.js'].filter((path) => /from ['"][^'"]*locations\/runtime\.js['"]/.test(read(path)));
 assert.deepEqual(importers, [], 'no static import of the runtime');
 assert.match(read('app/locations/load.js'), /import\('\.\/runtime\.js'\)/);
 // No storage anywhere in the visitor's-location code.
 for (const path of ['app/locations/runtime.js', 'app/locations/load.js', 'app/utils/locations.js', 'app/composables/locations.js']) assert.ok(!/localStorage|sessionStorage|indexedDB/.test(read(path).replace(/^\s*\/\/.*$/gm, '')), `${path}: no storage`);
 ok('no list, no head script, no runtime chunk, no storage for one location');
}

console.log('Wiring');
{
 assert.match(readFileSync(join(layer, '../../makefile'), 'utf8'), /node layer\/scripts\/check-locations\.mjs/, 'make check runs this');
 assert.ok(existsSync(join(layer, '../../docs/locations.md')), 'docs/locations.md');
 assert.match(readFileSync(join(layer, '../../.github/workflows/checks.yml'), 'utf8'), /node layer\/scripts\/check-locations\.mjs/, 'and CI');
 assert.match(read('app/utils/hours.js'), /export function shortTime/, 'today’s line uses hours.js’s own clock words');
 ok('make check, CI, docs');
}

console.log('check-locations: ok');
