// Fixtures for check-listing.mjs (TIM-102): one-location sites, whose
// structured data must stay byte for byte what it was before locations
// (listing-single.gold.json holds that, made from the layer before TIM-102),
// and North Wall, a six-gym climbing chain with a gym on Mountain time.
export const ORIGIN = 'https://harbourbakery.com';
export const NW_ORIGIN = 'https://northwallclimbing.com';
// 06:30 UTC on Dec 24: already Thursday Dec 24 in Chicago, still Wednesday Dec 23 in Denver.
export const NOW = new Date('2026-12-24T06:30:00Z');

const open = (from, to, note) => ({ closed: false, open: from, close: to, ...(note ? { note } : {}) });
const closed = { closed: true, open: '09:00', close: '17:00' };
const bakeryWeek = [open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('07:30', '16:00'), open('08:00', '14:00'), closed];
const bakeryDetails = {
 phone: '(815) 555-0142',
 email: 'hello@harbourbakery.com',
 street: '214 Main Street',
 city: 'Galena',
 region: 'IL',
 postal: '61036',
 country: 'US',
 timezone: 'America/Chicago',
 priceRange: '$$',
 hours: bakeryWeek,
 social: { instagram: 'https://instagram.com/harbourbakery' },
 closedDays: [
  { from: '2026-12-01', to: '2026-12-02', note: 'past' },
  { from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '09:00', close: '14:00' },
  { from: '2026-12-25', to: '2026-12-26', note: 'Christmas' },
 ],
};
const bakery = { name: 'Harbour Bakery', listing: { type: 'Bakery' }, details: bakeryDetails, brand: { logo: { src: '/media/logo.png' } }, nav: [{ label: 'About', to: '/about' }] };

// Each as the layer's page.js hands it over: a one-location site has `locations: []`.
export function singleFixtures() {
 const one = { ...bakery, locations: [] };
 const base = { origin: ORIGIN, now: NOW };
 return {
  home: { ...base, site: one, path: '/', title: 'Home', image: 'https://media.timbrr.app/a/b/share.webp' },
  visit: { ...base, site: one, path: '/about/visit', title: 'Visit us', blocks: [{ type: 'visit' }] },
  other: { ...base, site: one, path: '/menu', title: 'Menu', blocks: [{ type: 'hero' }] },
  'no type': { ...base, site: { ...one, listing: null }, path: '/', title: 'Home' },
  organization: { ...base, site: { name: 'Friends of the Park', details: { email: 'hi@park.org', timezone: 'America/Chicago' }, locations: [] }, path: '/', title: 'Home' },
  // An older studio sends no `locations` at all.
  'older studio': { ...base, site: bakery, path: '/', title: 'Home' },
  // A one-location site whose address happens to look like a location page.
  'locations address': { ...base, site: one, path: '/locations/main', title: 'Main', blocks: [{ type: 'location_page', data: { location: 'main' } }] },
 };
}

const gymWeek = (from, to, note) => Array.from({ length: 7 }, (_, day) => open(from, day === 6 ? '18:00' : to, day === 0 && note ? note : undefined));
const gym = (slug, name, street, city, region, postal, extra = {}) => ({
 id: `loc-${slug}`,
 slug,
 name,
 primary: false,
 street,
 city,
 region,
 postal,
 country: 'US',
 phone: '',
 email: '',
 timezone: 'America/Chicago',
 hours: gymWeek('06:00', '22:00'),
 closedDays: [],
 holidays: {},
 lat: null,
 lng: null,
 amenities: [],
 ...extra,
});

// North Wall: six gyms, the primary first, as publishedLocations sends them
// (holiday rules already folded into closedDays, `regular: true` for one said out loud).
export function northWall() {
 const christmas = { from: '2026-12-25', to: '2026-12-25', note: 'Christmas Day', holiday: 'us-christmas' };
 const locations = [
  gym('logan-square', 'North Wall Logan Square', '2650 N Milwaukee Ave', 'Chicago', 'IL', '60647', { primary: true, phone: '(773) 555-0101', email: 'logan@northwallclimbing.com', lat: 41.92829, lng: -87.70776, closedDays: [christmas] }),
  gym('evanston', 'North Wall Evanston', '1620 Oak Ave', 'Evanston', 'IL', '60201', { phone: '(847) 555-0102', hours: gymWeek('06:00', '22:00', 'Members only 6–9am'), closedDays: [christmas], lat: 42.04771, lng: -87.68733 }),
  gym('oak-park', 'North Wall Oak Park', '1040 Lake St', 'Oak Park', 'IL', '60301', { phone: '(708) 555-0103', closedDays: [christmas] }),
  gym('denver', 'North Wall Denver', '3501 Walnut St', 'Denver', 'CO', '80205', {
   phone: '(303) 555-0104',
   timezone: 'America/Denver',
   hours: gymWeek('10:00', '21:00'),
   lat: 39.76712,
   lng: -104.97245,
   closedDays: [
    { from: '2026-12-23', to: '2026-12-23', note: 'Routesetting', open: '16:00', close: '21:00' },
    { from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '10:00', close: '15:00', holiday: 'us-christmas-eve' },
    christmas,
    { from: '2027-01-01', to: '2027-01-01', note: "New Year's Day", open: '10:00', close: '21:00', holiday: 'us-new-year', regular: true },
   ],
  }),
  gym('minneapolis', 'North Wall Minneapolis', '2540 Nicollet Ave', 'Minneapolis', 'MN', '55404', { phone: '(612) 555-0105', closedDays: [christmas], lat: 44.95468, lng: -93.27791 }),
  gym('bloomington', 'North Wall Bloomington', '9201 Penn Ave S', 'Bloomington', 'MN', '55431', { phone: '(952) 555-0106', closedDays: [christmas], photo: { id: 'p1', src: 'https://media.timbrr.app/AbCdEfGhIjKlMnOp/0a1b2c3d/master.webp', alt: '' } }),
 ];
 const primary = locations[0];
 return {
  name: 'North Wall Rock Climbing',
  listing: { type: 'ExerciseGym' },
  details: { ...primary, priceRange: '$$', social: { instagram: 'https://instagram.com/northwallclimbing' } },
  brand: { logo: { src: '/media/nw-logo.png' } },
  nav: [{ label: 'Gyms', to: '/locations' }],
  locations,
  locationWord: 'gym',
 };
}
