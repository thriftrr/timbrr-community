// Checks the location-aware blocks with no build, server or studio
// (docs/locations.md § The blocks, TIM-99):
//   node layer/scripts/check-location-blocks.mjs
// - Where a block's location comes from: none or 'site' is the site's own
//   details, as before; the visitor's choice, one, all; a one-location site
//   is always 'site'.
// - What they say: the week (a day's note, today on its own line, special
//   days ahead on the location's own clock), short names, the site's word,
//   the drawn map's pins, the room kept for the chosen state.
// - The picker and Remember are asked for with cancelable events (TIM-98's
//   to take); with nobody to take them, nothing is written.
// - The blocks in the manifest: Visit's Location source first and with no
//   default (a new block's data is what it was), Your location and
//   Locations list only for sites with two or more, the location page
//   built in.
// - One-location sites: Visit hands over only with a source and 2+
//   locations, the hand-over is a global component named by a string (no
//   code or styles on a plain Visit's page), and the footer imports nothing.
//   The proof that their pages are byte for byte the same is a build of
//   main and of this branch, served side by side (docs/locations.md).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const layer = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(layer, path), 'utf8');
const ok = (what) => console.log(`  ok  ${what}`);
const B = await import('../app/utils/location-blocks.js');
const U = await import('../app/utils/locations.js');

// The North Wall fixture from the TIM-94 design: Monday 2026-12-14, 11:20 in Chicago.
const week = (open, close, notes = {}) => Array.from({ length: 7 }, (_, day) => (notes[day] === 'closed' ? { closed: true, open: '', close: '' } : { closed: false, open, close, ...(notes[day] ? { note: notes[day] } : {}) }));
const RAW = [
 { id: 'l1', slug: 'logan-square', name: 'North Wall Logan Square', primary: true, street: '2650 N Milwaukee Ave', city: 'Chicago', region: 'IL', postal: '60647', country: 'US', phone: '(773) 555-0142', timezone: 'America/Chicago', hours: week('06:00', '22:00'), closedDays: [{ from: '2026-12-25', to: '2026-12-25', note: 'Christmas' }], lat: 41.9289, lng: -87.7074, amenities: ['Bouldering', 'Yoga room'], photo: { id: 'p1', src: 'https://media.example/p1/v1/master.webp', alt: 'The wall', width: 1200, height: 900 } },
 { id: 'l2', slug: 'evanston', name: 'North Wall Evanston', primary: false, street: '1620 Oak Ave', city: 'Evanston', region: 'IL', postal: '60201', country: 'US', phone: '(847) 555-0188', timezone: 'America/Chicago', hours: week('06:00', '22:00', { 0: 'Members only 6–9am', 1: 'Members only 6–9am' }), closedDays: [], lat: 42.0451, lng: -87.6877, amenities: [] },
 { id: 'l3', slug: 'oak-park', name: 'North Wall Oak Park', primary: false, street: '1040 Lake St', city: 'Oak Park', region: 'IL', postal: '60301', country: 'US', phone: '', timezone: 'America/Chicago', hours: week('12:00', '22:00'), closedDays: [], lat: 41.8885, lng: -87.7845, amenities: [] },
 { id: 'l4', slug: 'denver', name: 'North Wall Denver', primary: false, street: '3501 Walnut St', city: 'Denver', region: 'CO', postal: '80205', country: 'US', phone: '(720) 555-0117', timezone: 'America/Denver', hours: week('10:00', '21:00', { 2: 'Lead wall from 2pm', 6: 'closed' }), closedDays: [{ from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '10:00', close: '15:00' }, { from: '2026-12-25', to: '2026-12-26', note: 'Christmas' }, { from: '2027-03-01', to: '2027-03-01', note: 'Too far ahead' }, { from: '2026-12-01', to: '2026-12-02', note: 'Already over' }], lat: 39.7686, lng: -104.9724, amenities: ['Bouldering', 'Auto belays', 'Yoga room', 'Showers', 'Free parking'] },
];
const LIST = U.locationList(RAW);
const NOW = new Date('2026-12-14T11:20:00-06:00');

console.log('Where a block’s location comes from');
{
 assert.deepEqual(B.locationSource(undefined, LIST), { source: 'site', slug: '', before: 'ask' }, 'a block saved before locations: the site’s own details');
 assert.deepEqual(B.locationSource({ source: 'site' }, LIST).source, 'site');
 assert.deepEqual(B.locationSource({ source: 'visitor' }, LIST), { source: 'visitor', slug: '', before: 'ask' });
 assert.deepEqual(B.locationSource({ source: 'visitor', before: 'primary' }, LIST).before, 'primary');
 assert.deepEqual(B.locationSource({ source: 'one', slug: 'denver' }, LIST), { source: 'one', slug: 'denver', before: 'ask' });
 assert.equal(B.locationSource({ source: 'one', slug: 'gone' }, LIST).slug, 'logan-square', 'a location that’s gone: the primary');
 assert.equal(B.locationSource({ source: 'all' }, LIST).source, 'all');
 assert.equal(B.locationSource({ source: 'nonsense' }, LIST).source, 'site');
 for (const source of ['visitor', 'one', 'all']) assert.equal(B.locationSource({ source, slug: 'denver' }, []).source, 'site', `${source} on a one-location site: the site’s own details`);
 assert.equal(B.locationPrimary(LIST).slug, 'logan-square');
 assert.deepEqual(B.locationsOf({ locations: RAW }).map((one) => one.slug), ['logan-square', 'evanston', 'oak-park', 'denver']);
 assert.deepEqual(B.locationsOf({ locations: [RAW[0]] }), [], 'one location is none');
 ok('none or site = as before; visitor (ask | primary), one (falls back to the primary), all; one location is always the site');
}

console.log('What the blocks say');
{
 assert.equal(B.locationWords('Your {word}', 'gym'), 'Your gym');
 assert.equal(B.locationWords('Our {words} · {Word} page · {Words}', 'gym'), 'Our gyms · Gym page · Gyms');
 assert.equal(B.locationWords('Your {word}', ''), 'Your location');
 assert.equal(B.locationSpan('06:00', '22:00'), '6am–10pm');
 assert.equal(B.locationSpan('10:30', '21:00'), '10:30am–9pm');
 const denver = LIST.find((one) => one.slug === 'denver');
 const evanston = LIST.find((one) => one.slug === 'evanston');
 const w = B.locationWeek(denver);
 assert.equal(w.length, 7);
 assert.deepEqual(w[2], { day: 'Wed', index: 2, closed: false, hours: '10am–9pm', note: 'Lead wall from 2pm' }, 'a day’s note');
 assert.deepEqual([w[6].hours, w[6].closed], ['Closed', true]);
 assert.deepEqual(B.locationWeek({ hours: [1, 2] }), [], 'no seven rows: nothing');
 // Today (Monday) on its own line, days with the same hours and note sharing one.
 assert.deepEqual(B.locationWeekGroups(evanston, 0).map((g) => [g.day, g.note]), [['Today', 'Members only 6–9am'], ['Tue', 'Members only 6–9am'], ['Wed–Sun', '']]);
 assert.deepEqual(B.locationWeekGroups(evanston, -1).map((g) => g.day), ['Mon–Tue', 'Wed–Sun'], 'no today: plain runs');
 // Denver's clock: 10:20 there when it's 11:20 in Chicago.
 assert.equal(B.locationWeekday(denver, NOW), 0, 'Monday in Denver');
 assert.equal(B.locationWeekday(denver, new Date('2026-12-15T06:30:00Z')), 0, 'still Monday in Denver at 11:30 pm');
 assert.equal(B.locationWeekday(evanston, new Date('2026-12-15T06:30:00Z')), 1, 'already Tuesday in Chicago');
 assert.equal(B.locationWeekday({ timezone: 'Mars/Base', hours: week('06:00', '07:00') }, NOW), -1);
 const specials = B.locationSpecialDays(denver, NOW, 60);
 assert.deepEqual(specials.map((d) => [d.when, d.note, d.hours]), [['Thu, Dec 24', 'Christmas Eve', '10am–3pm'], ['Fri, Dec 25 – Sat, Dec 26', 'Christmas', 'Closed']], 'the next 60 days, soonest first, past and far ones left out');
 assert.deepEqual(B.locationSpecialOn(denver, '2026-12-25'), { note: 'Christmas', hours: 'Closed', closed: true });
 assert.deepEqual(B.locationSpecialOn(denver, '2026-12-24'), { note: 'Christmas Eve', hours: '10am–3pm', closed: false });
 assert.equal(B.locationSpecialOn(denver, '2026-12-23'), null);
 assert.equal(B.locationFullAddress(denver), '3501 Walnut St, Denver, CO 80205');
 assert.equal(B.locationPlace(denver), 'Denver, CO');
 assert.equal(B.locationMapHref(denver), 'https://www.google.com/maps/search/?api=1&query=3501%20Walnut%20St%2C%20Denver%2C%20CO%2080205');
 assert.equal(B.locationMapHref({ lat: 1.5, lng: 2 }), 'https://www.google.com/maps/search/?api=1&query=1.5,2');
 assert.equal(B.locationPagePath(denver), '/locations/denver', 'the studio’s location page');
 assert.deepEqual(B.locationShortNames(LIST), { 'logan-square': 'Logan Square', evanston: 'Evanston', 'oak-park': 'Oak Park', denver: 'Denver' });
 assert.deepEqual(B.locationShortNames([{ slug: 'a', name: 'Cafe' }, { slug: 'b', name: 'Cafe' }]), { a: 'Cafe', b: 'Cafe' }, 'nothing left: the whole name');
 const pins = B.locationPins(LIST);
 assert.deepEqual(pins.denver, { x: 18, y: 82 }, 'west and south: left, bottom');
 assert.deepEqual(pins.evanston.y, 18, 'north: top');
 assert.ok(new Set(Object.values(pins).map((p) => `${p.x},${p.y}`)).size === 4, 'four gyms, four places, even with three in one city');
 assert.deepEqual(B.locationPins([LIST[0]]), { 'logan-square': { x: 50, y: 50 } }, 'one: the middle');
 const room = B.locationRoom(LIST);
 assert.deepEqual(room, { rows: 6, noted: 2, week: 7, weekNoted: 2, chips: 2 }, 'the most any location needs (Denver on a Friday: Mon–Tue, Wed, Thu, Today, Sat, Sun)');
 assert.deepEqual(B.locationPhotos({ locations: RAW }), { 'logan-square': RAW[0].photo }, 'photos from the studio’s list');
 assert.deepEqual(B.locationPhotos({ locations: [{ slug: 'x', photo: { src: 5 } }] }), {});
 ok('the week, notes, today, special days ahead (each clock), words, short names, pins, room, photos');
}

console.log('The picker and Remember are asked for, never drawn');
{
 const doc = (claim) => {
  const seen = [];
  return {
   seen,
   dispatchEvent(event) {
    seen.push([event.type, event.detail]);
    if (claim) event.preventDefault();
    return !event.defaultPrevented;
   },
  };
 };
 const nobody = doc(false);
 assert.equal(B.locationOpenPicker('spotlight', nobody), false, 'no picker on the page');
 assert.deepEqual(nobody.seen, [['timbrr:location-picker', { from: 'spotlight' }]]);
 const picker = doc(true);
 assert.equal(B.locationOpenPicker('visit', picker), true, 'the picker took it');
 assert.equal(B.locationAskRemember({ slug: 'denver' }, picker), true);
 // A block's Choose: the runtime keeps it; Remember is asked for only when it says so.
 const chosen = [];
 const fake = (ask) => ({ choose: async (slug) => (chosen.push(slug), { ask, location: { slug } }) });
 const asked = doc(false);
 const was = globalThis.document;
 globalThis.document = asked;
 try {
  await B.locationPick(fake(true), 'denver', 'visit');
  await B.locationPick(fake(false), 'evanston', 'visit');
 } finally {
  globalThis.document = was;
 }
 assert.deepEqual(chosen, ['denver', 'evanston']);
 assert.deepEqual(asked.seen, [['timbrr:location-remember', { slug: 'denver', location: { slug: 'denver' }, from: 'visit' }]], 'asked once, only when the runtime said to');
 // Nothing here writes a cookie or storage: only the runtime's remember() does (check-locations.mjs).
 const code = read('app/utils/location-blocks.js') + read('app/components/TbVisitLocations.global.vue') + read('app/components/blocks/YourLocation.global.vue') + read('app/components/blocks/Locations.global.vue') + read('app/components/blocks/LocationPage.global.vue');
 assert.ok(!/document\.cookie|localStorage|sessionStorage/.test(code), 'no cookie or storage of their own');
 ok('cancelable events; unclaimed is a no; Remember asked only when the runtime says; no storage');
}

console.log('The blocks in the manifest');
{
 const { buildManifest } = await import('../schema/manifest.js');
 const { WIDGETS } = await import('../schema/define.js');
 assert.ok(WIDGETS.includes('location'));
 const files = readdirSync(join(layer, 'blocks')).filter((file) => file.endsWith('.js'));
 const definitions = await Promise.all(files.map(async (file) => ({ def: (await import(pathToFileURL(join(layer, 'blocks', file)))).default, layer: { name: '@timbrr/community', tier: 'community' } })));
 const manifest = buildManifest('check', [], definitions);
 const of = (type) => manifest.blocks.find((block) => block.type === type);
 const visit = of('visit');
 assert.equal(visit.fields[0].key, 'location', 'Visit’s Location source comes first');
 assert.equal(visit.fields[0].widget, 'location');
 assert.ok(!('location' in visit.defaults), 'no default: a new Visit’s data is what it always was');
 assert.ok(!visit.schema.required?.includes('location'));
 const def = definitions.find((d) => d.def.type === 'visit').def;
 assert.ok(def.schema.safeParse({ ...visit.defaults }).success, 'a block saved before parses');
 assert.equal(def.schema.parse({ location: { source: 'visitor' } }).location.before, 'ask');
 assert.ok(!def.schema.safeParse({ location: { source: 'mine' } }).success);
 assert.equal(of('your_location').needs, 'locations');
 assert.equal(of('locations').needs, 'locations');
 assert.deepEqual([of('location_page').needs, of('location_page').builtin], ['locations', true], 'the location page: built in, never in the tray');
 assert.throws(() => buildManifest('x', [], [{ def: { ...of('locations'), ...definitions.find((d) => d.def.type === 'locations').def, needs: 'shops' }, layer: { name: 'x', tier: 'community' } }]), /needs is 'locations'/);
 assert.ok(of('your_location').loads.includes('google_maps') && of('location_page').loads.includes('google_maps'), 'Directions opens Google Maps');
 ok('Visit’s source first, no default; 2+ only; the location page built in; loads declared');
}

console.log('One-location sites are as they were');
{
 const visit = read('app/components/blocks/Visit.global.vue');
 assert.match(visit, /const located = computed\(\(\) => \['visitor', 'one', 'all'\]\.includes\(props\.data\.location\?\.source\) && Array\.isArray\(site\?\.value\?\.locations\) && site\.value\.locations\.length >= 2\);/, 'Visit hands over only with a source and 2+ locations');
 assert.match(visit, /const LOCATED = 'TbVisitLocations';/);
 assert.match(visit, /<component :is="LOCATED" v-if="located" :data="data" \/>\n <section v-else class="tb-section tb-visit">/, 'by name, as a global component: no code or styles on a plain Visit’s page');
 assert.ok(!/location-blocks|useTimbrrLocation|locationSource/.test(visit), 'Visit itself imports none of it');
 const footer = read('app/components/TbSiteFooter.vue');
 assert.ok(!/useTimbrrLocation|utils\/locations/.test(footer), 'the footer imports nothing for it');
 assert.match(footer, /props\.site\.locations\.length < 2\) return;/, 'and listens only on a site with 2+');
 for (const file of ['YourLocation', 'Locations']) assert.match(read(`app/components/blocks/${file}.global.vue`), /v-if="list\.length"/, `${file}: nothing without locations`);
 assert.match(read('app/components/blocks/LocationPage.global.vue'), /v-if="location \|\| canvas"/);
 const { wantsH1 } = await import('../app/composables/canvas.js');
 assert.ok(wantsH1({ type: 'location_page' }), 'the location page’s name is the page’s h1');
 // The canvas gets the studio's list (the builder sends it) and never shows a choice or the loading state.
 assert.match(read('app/pages/__timbrr/canvas.vue'), /locations: locationSlugs\(value\.locations\)\.length \? value\.locations : \[\],/);
 for (const file of ['TbVisitLocations.global.vue', 'blocks/YourLocation.global.vue']) assert.match(read(`app/components/${file}`), /'is-ready': ready \|\| Boolean\(canvas\)/, `${file}: never the loading state on the canvas`);
 ok('hand-over gated, by name; footer imports nothing; new blocks draw nothing without 2+; h1; the canvas');
}

console.log('Wiring');
{
 const docs = readFileSync(join(layer, '../../docs/locations.md'), 'utf8');
 assert.match(docs, /## The blocks/);
 assert.match(docs, /timbrr:location-picker/);
 assert.match(readFileSync(join(layer, '../../docs/manifest.md'), 'utf8'), /`location`/);
 assert.match(readFileSync(join(layer, '../../.github/workflows/checks.yml'), 'utf8'), /check-location-blocks\.mjs/);
 assert.match(readFileSync(join(layer, '../../makefile'), 'utf8'), /check-location-blocks\.mjs/);
 ok('docs, manifest docs, CI, make check');
}

console.log('check-location-blocks: ok');
