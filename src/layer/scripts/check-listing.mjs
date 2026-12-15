// Checks the structured data (JSON-LD) the site's pages carry, without a build:
//   node layer/scripts/check-listing.mjs
// Prints one line per case, or the first problem and exits 1.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { businessNode, jsonLdText, listingGraph, listingLocations, listingType, locationNode, openingHours, organizationNode, pageLocation, specialHours } from '../app/utils/listing.js';
import { NOW as LOC_NOW, NW_ORIGIN, northWall, singleFixtures } from './fixtures/listing-locations.mjs';

const GOLD = JSON.parse(readFileSync(new URL('./fixtures/listing-single.gold.json', import.meta.url), 'utf8'));
const said = (graph) => (graph.length ? jsonLdText(graph.length === 1 ? graph[0] : graph) : '');

// What Google's local business guidelines ask of a location, and what
// schema.org allows, checked on every LocalBusiness node: a name and an
// address (Google's two required fields), its own page as url, hours in
// HH:MM on real day names, special days as dates in order, closed as
// 00:00–00:00, a map point in range.
const DAYS = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
function validPlace(node, origin) {
 assert.equal(node['@context'], 'https://schema.org');
 assert.match(node['@type'], /^[A-Z][A-Za-z]+$/);
 assert.ok(node.name, 'name');
 assert.equal(node.address?.['@type'], 'PostalAddress', `${node.name}: address`);
 assert.ok(node.address.streetAddress && node.address.addressLocality, `${node.name}: street and city`);
 assert.ok(node.url.startsWith(`${origin}/locations/`), node.url);
 assert.equal(node['@id'], `${node.url}#business`);
 for (const spec of node.openingHoursSpecification ?? []) {
  assert.equal(spec['@type'], 'OpeningHoursSpecification');
  assert.ok(spec.dayOfWeek.length && spec.dayOfWeek.every((day) => DAYS.has(day)), 'day names');
  assert.ok(HHMM.test(spec.opens) && HHMM.test(spec.closes), 'times');
  assert.equal(Object.keys(spec).some((key) => key === 'note'), false, 'no notes');
 }
 for (const spec of node.specialOpeningHoursSpecification ?? []) {
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(spec.validFrom) && spec.validFrom <= spec.validThrough, 'dates');
  assert.ok(HHMM.test(spec.opens) && HHMM.test(spec.closes), 'special times');
 }
 if (node.geo) {
  assert.equal(node.geo['@type'], 'GeoCoordinates');
  assert.ok(Math.abs(node.geo.latitude) <= 90 && Math.abs(node.geo.longitude) <= 180);
 }
 JSON.parse(jsonLdText(node));
}

const ORIGIN = 'https://harbourbakery.com';
const NOW = new Date('2026-12-20T16:00:00Z'); // Sunday Dec 20 in Chicago
const open = (from, to) => ({ closed: false, open: from, close: to });
const closed = { closed: true, open: '09:00', close: '17:00' };
const week = [open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('08:00', '14:00'), closed];
const details = {
 phone: '(815) 555-0142',
 email: 'hello@harbourbakery.com',
 street: '214 Main Street',
 city: 'Galena',
 region: 'IL',
 postal: '61036',
 country: 'US',
 timezone: 'America/Chicago',
 priceRange: '$$',
 hours: week,
 social: { instagram: 'https://instagram.com/harbourbakery' },
 closedDays: [
  { from: '2026-12-01', to: '2026-12-02', note: 'past' },
  { from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '09:00', close: '14:00' },
  { from: '2026-12-25', to: '2026-12-26', note: 'Christmas' },
 ],
};
const site = { name: 'Harbour Bakery', listing: { type: 'Bakery' }, details, brand: { logo: { src: '/media/logo.png' } }, nav: [{ label: 'About', to: '/about' }] };

const cases = {
 'the studio picks the type': () => {
  assert.equal(listingType(site), 'Bakery');
  assert.equal(listingType({ ...site, listing: { type: 'bad type<' } }), 'LocalBusiness');
 },
 'without a type: LocalBusiness with a place, Organization without': () => {
  assert.equal(listingType({ name: 'x', details: { phone: '1' } }), 'LocalBusiness');
  assert.equal(listingType({ name: 'x', details: { street: '', city: '' } }), 'Organization');
  assert.equal(listingType({ name: 'x' }), 'Organization');
 },
 'the week groups days with the same hours': () => {
  assert.deepEqual(openingHours(week), [
   { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '07:30', closes: '16:00' },
   { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '08:00', closes: '14:00' },
  ]);
  assert.deepEqual(openingHours(Array.from({ length: 7 }, () => open('00:00', '00:00')))[0], { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' });
  assert.deepEqual(openingHours([]), []);
  assert.deepEqual(openingHours([open('nine', '17:00'), ...week.slice(1)]), []);
 },
 'special days that are not over': () => {
  assert.deepEqual(specialHours(details.closedDays, '2026-12-20'), [
   { '@type': 'OpeningHoursSpecification', validFrom: '2026-12-24', validThrough: '2026-12-24', opens: '09:00', closes: '14:00' },
   { '@type': 'OpeningHoursSpecification', validFrom: '2026-12-25', validThrough: '2026-12-26', opens: '00:00', closes: '00:00' },
  ]);
 },
 'the business, whole': () => {
  const node = businessNode({ site, origin: ORIGIN, image: 'https://media.timbrr.app/a/b/share.webp', now: NOW });
  assert.equal(node['@type'], 'Bakery');
  assert.equal(node.url, `${ORIGIN}/`);
  assert.equal(node.logo, `${ORIGIN}/media/logo.png`);
  assert.equal(node.image, 'https://media.timbrr.app/a/b/share.webp');
  assert.equal(node.telephone, '(815) 555-0142');
  assert.deepEqual(node.address, { '@type': 'PostalAddress', streetAddress: '214 Main Street', addressLocality: 'Galena', addressRegion: 'IL', postalCode: '61036', addressCountry: 'US' });
  assert.deepEqual(node.sameAs, ['https://instagram.com/harbourbakery']);
  assert.equal(node.priceRange, '$$');
  assert.equal(node.openingHoursSpecification.length, 2);
  assert.equal(node.specialOpeningHoursSpecification.length, 2);
 },
 'an Organization gets no hours or price': () => {
  const node = businessNode({ site: { name: 'Friends of the Park', details: { email: 'hi@park.org', timezone: 'America/Chicago', priceRange: '$', closedDays: details.closedDays } }, origin: ORIGIN, now: NOW });
  assert.equal(node['@type'], 'Organization');
  assert.equal(node.openingHoursSpecification, undefined);
  assert.equal(node.specialOpeningHoursSpecification, undefined);
  assert.equal(node.priceRange, undefined);
  assert.equal(node.email, 'hi@park.org');
  assert.equal(node.address, undefined, 'nothing without data');
 },
 'the home page: business and WebSite': () => {
  const graph = listingGraph({ site, path: '/', title: 'Home', origin: ORIGIN, now: NOW });
  assert.deepEqual(graph.map((node) => node['@type']), ['Bakery', 'WebSite']);
 },
 'a page with Visit: the business and a breadcrumb': () => {
  const graph = listingGraph({ site, path: '/about/visit', title: 'Visit us', origin: ORIGIN, blocks: [{ type: 'visit' }], now: NOW });
  assert.deepEqual(graph.map((node) => node['@type']), ['Bakery', 'BreadcrumbList']);
  assert.deepEqual(graph[1].itemListElement.map((item) => item.name), ['Harbour Bakery', 'About', 'Visit us']);
 },
 'another page: only a breadcrumb': () => {
  const graph = listingGraph({ site, path: '/menu', title: 'Menu', origin: ORIGIN, blocks: [{ type: 'hero' }], now: NOW });
  assert.deepEqual(graph.map((node) => node['@type']), ['BreadcrumbList']);
  assert.deepEqual(graph[0].itemListElement[1], { '@type': 'ListItem', position: 2, name: 'Menu', item: `${ORIGIN}/menu` });
 },
 'nothing can close the script': () => {
  const graph = listingGraph({ site: { ...site, name: 'Bad</script><script>alert(1)</script> \u2028& co' }, path: '/', origin: ORIGIN, now: NOW });
  const said = jsonLdText(graph);
  assert.ok(!/[<>&\u2028\u2029]/.test(said), said);
  assert.equal(JSON.parse(said)[0].name, 'Bad</script><script>alert(1)</script> \u2028& co');
 },
 'one location: byte for byte what it was (gold from the layer before TIM-102)': () => {
  const fixtures = singleFixtures();
  assert.deepEqual(Object.keys(fixtures), Object.keys(GOLD));
  for (const [name, args] of Object.entries(fixtures)) assert.equal(said(listingGraph(args)), GOLD[name], name);
  assert.deepEqual(listingLocations({ locations: [northWall().locations[0]] }), [], 'a list of one is no list');
 },
 'six locations: the home page is the Organization, each gym a subOrganization': () => {
  const site = northWall();
  const graph = listingGraph({ site, path: '/', title: 'Home', origin: NW_ORIGIN, image: 'https://media.timbrr.app/x/y/share.webp', now: LOC_NOW });
  assert.deepEqual(graph.map((node) => node['@type']), ['Organization', 'WebSite']);
  const [org] = graph;
  assert.equal(org['@id'], `${NW_ORIGIN}/#business`);
  assert.equal(org.logo, `${NW_ORIGIN}/media/nw-logo.png`);
  assert.deepEqual(org.sameAs, ['https://instagram.com/northwallclimbing']);
  for (const key of ['address', 'telephone', 'email', 'openingHoursSpecification', 'specialOpeningHoursSpecification', 'priceRange']) assert.equal(org[key], undefined, `no ${key}: those are each gym's`);
  assert.equal(org.subOrganization.length, 6);
  assert.deepEqual(org.subOrganization[3], { '@type': 'ExerciseGym', '@id': `${NW_ORIGIN}/locations/denver#business`, name: 'North Wall Denver', url: `${NW_ORIGIN}/locations/denver`, address: { '@type': 'PostalAddress', streetAddress: '3501 Walnut St', addressLocality: 'Denver', addressRegion: 'CO', postalCode: '80205', addressCountry: 'US' }, telephone: '(303) 555-0104' });
  assert.equal(new Set(org.subOrganization.map((one) => one['@id'])).size, 6, 'one @id each');
  // A Visit page says the same Organization.
  assert.deepEqual(listingGraph({ site, path: '/visit', title: 'Visit', origin: NW_ORIGIN, blocks: [{ type: 'visit' }], now: LOC_NOW })[0].subOrganization, org.subOrganization);
 },
 'six locations: every gym page validates': () => {
  const site = northWall();
  for (const location of site.locations) {
   const blocks = [{ type: 'location_page', data: { location: location.slug } }];
   assert.equal(pageLocation(site, blocks), location);
   const graph = listingGraph({ site, path: `/locations/${location.slug}`, title: location.name, origin: NW_ORIGIN, blocks, now: LOC_NOW });
   assert.deepEqual(graph.map((node) => node['@type']), ['ExerciseGym', 'BreadcrumbList'], location.slug);
   validPlace(graph[0], NW_ORIGIN);
   assert.deepEqual(graph[0].parentOrganization, { '@type': 'Organization', '@id': `${NW_ORIGIN}/#business`, name: 'North Wall Rock Climbing', url: `${NW_ORIGIN}/` });
   assert.deepEqual(graph[1].itemListElement.map((item) => item.name), ['North Wall Rock Climbing', 'Gyms', location.name]);
   assert.equal(graph[0].priceRange, '$$');
   assert.equal(graph[0].sameAs, undefined, "the social links are the business's");
  }
 },
 'Denver: its own clock, its special days, its map point': () => {
  const site = northWall();
  const denver = site.locations[3];
  const node = locationNode({ site, location: denver, origin: NW_ORIGIN, now: LOC_NOW });
  assert.deepEqual(node.geo, { '@type': 'GeoCoordinates', latitude: 39.76712, longitude: -104.97245 });
  assert.deepEqual(node.openingHoursSpecification, [
   { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '10:00', closes: '21:00' },
   { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '10:00', closes: '18:00' },
  ]);
  // Still Dec 23 in Denver (it's Dec 24 in Chicago): today's routesetting hours are there.
  assert.deepEqual(node.specialOpeningHoursSpecification, [
   { '@type': 'OpeningHoursSpecification', validFrom: '2026-12-23', validThrough: '2026-12-23', opens: '16:00', closes: '21:00' },
   { '@type': 'OpeningHoursSpecification', validFrom: '2026-12-24', validThrough: '2026-12-24', opens: '10:00', closes: '15:00' },
   { '@type': 'OpeningHoursSpecification', validFrom: '2026-12-25', validThrough: '2026-12-25', opens: '00:00', closes: '00:00' },
   { '@type': 'OpeningHoursSpecification', validFrom: '2027-01-01', validThrough: '2027-01-01', opens: '10:00', closes: '21:00' },
  ]);
  // On the site's clock the routesetting day would be gone already.
  const chicagoClock = locationNode({ site, location: { ...denver, timezone: 'America/Chicago' }, origin: NW_ORIGIN, now: LOC_NOW });
  assert.equal(chicagoClock.specialOpeningHoursSpecification[0].validFrom, '2026-12-24');
  // No zone of its own: the site's.
  assert.equal(locationNode({ site, location: { ...denver, timezone: '' }, origin: NW_ORIGIN, now: LOC_NOW }).specialOpeningHoursSpecification[0].validFrom, '2026-12-24');
 },
 'a gym with no map point has no geo; its photo is its picture': () => {
  const site = northWall();
  const oak = locationNode({ site, location: site.locations[2], origin: NW_ORIGIN, now: LOC_NOW });
  assert.equal(oak.geo, undefined);
  assert.equal(oak.image, `${NW_ORIGIN}/media/nw-logo.png`, 'no photo: the logo');
  assert.equal(locationNode({ site, location: { ...site.locations[2], lat: 91, lng: 10 }, origin: NW_ORIGIN }).geo, undefined, 'out of range');
  assert.equal(locationNode({ site, location: { ...site.locations[2], lat: '41.9', lng: '-87.7' }, origin: NW_ORIGIN }).geo, undefined, 'numbers only');
  const bloomington = locationNode({ site, location: site.locations[5], origin: NW_ORIGIN, image: 'https://media.timbrr.app/x/y/share.webp', now: LOC_NOW });
  assert.equal(bloomington.image, 'https://media.timbrr.app/AbCdEfGhIjKlMnOp/0a1b2c3d/master.webp');
 },
 'an Organization or NGO site: each location is a LocalBusiness': () => {
  for (const type of [null, { type: 'NGO' }]) {
   const site = { ...northWall(), listing: type, details: {} };
   assert.equal(locationNode({ site, location: site.locations[1], origin: NW_ORIGIN, now: LOC_NOW })['@type'], 'LocalBusiness');
   assert.equal(organizationNode({ site, origin: NW_ORIGIN }).subOrganization[0]['@type'], 'LocalBusiness');
  }
 },
 'an unknown slug, or no Location page block: no location': () => {
  const site = northWall();
  assert.equal(pageLocation(site, [{ type: 'location_page', data: { location: 'nowhere' } }]), null);
  assert.equal(pageLocation(site, [{ type: 'hero' }]), null);
  assert.deepEqual(listingGraph({ site, path: '/locations/nowhere', title: 'x', origin: NW_ORIGIN, blocks: [], now: LOC_NOW }).map((node) => node['@type']), ['BreadcrumbList']);
 },
 'a gym name cannot close the script': () => {
  const site = northWall();
  site.locations[1] = { ...site.locations[1], name: 'Evanston</script><script>alert(1)</script>' };
  const text = said(listingGraph({ site, path: '/', origin: NW_ORIGIN, now: LOC_NOW }));
  assert.ok(!/[<>&\u2028\u2029]/.test(text));
 },
 'no name, no business': () => {
  assert.equal(businessNode({ site: { details }, origin: ORIGIN }), null);
  assert.deepEqual(listingGraph({ site: {}, path: '/', origin: ORIGIN }), []);
 },
};

try {
 for (const [name, check] of Object.entries(cases)) {
  check();
  console.log(`ok  ${name}`);
 }
} catch (error) {
 console.error(`FAIL ${error.message}`);
 process.exit(1);
}
