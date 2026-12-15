// What the location blocks draw (docs/locations.md § The blocks, TIM-99):
// Visit with a Location source, the "Your location" spotlight, the Locations
// list and the built-in location page. Plain functions over the tidied list
// (utils/locations.js locationFrom), with no clock or browser of their own,
// so scripts/check-location-blocks.mjs runs them as they are. The hours
// rules are utils/hours.js's (closedOn, specialOn, siteToday, shortTime):
// this only says them the way these blocks show them. (Nuxt auto-imports
// app/utils, so every name says "location".)
import { closedOn, isSpecialHours, shortTime, siteToday, specialOn } from './hours.js';
import { locationList } from './locations.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// ── Where a block's location comes from ──
// A block's `location` ({ source, slug, before }, the `location` widget):
//   'site'    (or none: every block saved before locations) the site's own
//             details, exactly as before
//   'visitor' the one the visitor chose; nobody chosen until the browser
//             knows, drawn as `before` says ('ask': every location with
//             Choose; 'primary': the primary)
//   'one'     the location `slug` names (the primary when it's gone)
//   'all'     every location, in the owner's order
// On a site that acts as one location (no list), always 'site'.
export function locationSource(value, list) {
 const source = ['visitor', 'one', 'all'].includes(value?.source) ? value.source : 'site';
 if (source === 'site' || !list?.length) return { source: 'site', slug: '', before: 'ask' };
 const named = source === 'one' && list.some((one) => one.slug === value.slug) ? value.slug : '';
 const primary = list.find((one) => one.primary) ?? list[0];
 return { source, slug: source === 'one' ? named || primary.slug : '', before: value?.before === 'primary' ? 'primary' : 'ask' };
}

// The site's primary location (the first when none says so), or null.
export function locationPrimary(list) {
 return list?.find((one) => one.primary) ?? list?.[0] ?? null;
}

// Words with the site's word for one put in: 'Your {word}' → 'Your gym',
// '{Word} page' → 'Gym page', '{words}' → 'gyms'.
export function locationWords(text, word = 'location') {
 const one = String(word || 'location');
 const cap = (value) => value.charAt(0).toUpperCase() + value.slice(1);
 return String(text ?? '')
  .replaceAll('{words}', `${one}s`)
  .replaceAll('{Words}', cap(`${one}s`))
  .replaceAll('{word}', one)
  .replaceAll('{Word}', cap(one));
}

// '6am–10pm', '10:30am–9pm': a span the way these blocks say it.
export function locationSpan(open, close) {
 const said = (time) => shortTime(time).replace(' ', '');
 return `${said(open)}–${said(close)}`;
}

// The week, one row a day, Monday first: [{ day: 'Mon', index, closed,
// hours: '10am–9pm' | 'Closed', note }]. Empty without seven good rows.
export function locationWeek(location) {
 const hours = location?.hours;
 if (!Array.isArray(hours) || hours.length !== 7) return [];
 return hours.map((row, index) => ({
  day: DAYS[index],
  index,
  closed: Boolean(row?.closed) || !row?.open || !row?.close,
  hours: row?.closed || !row?.open || !row?.close ? 'Closed' : locationSpan(row.open, row.close),
  note: typeof row?.note === 'string' ? row.note : '',
 }));
}

// The week as a short list: days in a row with the same hours and note
// share a line ('Tue–Fri'), and today (a weekday index, Monday 0, or -1)
// has its own line, said "Today". [{ day, hours, note, closed, today, days }].
export function locationWeekGroups(location, today = -1) {
 const rows = locationWeek(location);
 const out = [];
 for (const row of rows) {
  const last = out.at(-1);
  const isToday = row.index === today;
  if (last && !last.today && !isToday && last.hours === row.hours && last.note === row.note) {
   last.to = row.index;
   continue;
  }
  out.push({ from: row.index, to: row.index, hours: row.hours, note: row.note, closed: row.closed, today: isToday });
 }
 return out.map(({ from, to, today: isToday, ...rest }) => ({ ...rest, today: isToday, days: to - from + 1, day: isToday ? 'Today' : from === to ? DAYS[from] : `${DAYS[from]}–${DAYS[to]}` }));
}

// Today's weekday at a location, Monday 0, on its own clock; -1 when it
// can't be said (no zone this browser knows).
export function locationWeekday(location, now = new Date()) {
 const date = siteToday(location?.timezone, now);
 return date ? (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7 : -1;
}

// The days that aren't the week's, from today (on the location's own
// clock) through `within` days, soonest first: [{ from, to, when: 'Thu,
// Dec 24' | 'Thu, Dec 24 – Sat, Dec 26', note, hours: '10am–3pm' | 'Closed',
// closed }]. Holiday rules are already days in the list the studio sends.
export function locationSpecialDays(location, now = new Date(), within = 60) {
 const today = siteToday(location?.timezone, now);
 const spans = Array.isArray(location?.closedDays) ? location.closedDays : [];
 if (!today) return [];
 const last = new Date(`${today}T00:00:00Z`);
 last.setUTCDate(last.getUTCDate() + within);
 const end = last.toISOString().slice(0, 10);
 const words = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
 return spans
  .filter((span) => DATE.test(span?.from ?? '') && DATE.test(span?.to ?? '') && span.from <= span.to && span.to >= today && span.from <= end)
  .sort((a, b) => a.from.localeCompare(b.from))
  .map((span) => {
   const special = isSpecialHours(span);
   return {
    from: span.from,
    to: span.to,
    when: span.from === span.to ? words(span.from) : `${words(span.from)} – ${words(span.to)}`,
    note: typeof span.note === 'string' ? span.note : '',
    hours: special ? locationSpan(span.open, span.close) : 'Closed',
    closed: !special,
   };
  });
}

// Whether `date` ('2026-12-24') at a location is a special day: { note,
// hours, closed } or null. For a week row that falls on one this week.
export function locationSpecialOn(location, date) {
 const shut = closedOn(location?.closedDays, date);
 if (shut) return { note: shut.note ?? '', hours: 'Closed', closed: true };
 const special = specialOn(location?.closedDays, date);
 return special ? { note: special.note ?? '', hours: locationSpan(special.open, special.close), closed: false } : null;
}

// The whole address on one line: '3501 Walnut St, Denver, CO 80205'.
export function locationFullAddress(location) {
 const place = [location?.city, [location?.region, location?.postal].filter(Boolean).join(' ')].filter(Boolean).join(', ');
 return [location?.street, place].filter(Boolean).join(', ');
}

// 'DENVER, CO' as the location page's eyebrow says it (drawn in capitals by CSS).
export function locationPlace(location) {
 return [location?.city, location?.region].filter(Boolean).join(', ');
}

// Google Maps for a location: its address, else its map point.
export function locationMapHref(location) {
 const place = locationFullAddress(location);
 if (place) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
 if (typeof location?.lat === 'number' && typeof location?.lng === 'number') return `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`;
 return '';
}

// A location's own page (the studio's location-pages.js): /locations/<slug>.
export function locationPagePath(location) {
 return location?.slug ? `/locations/${location.slug}` : '';
}

// Each location's name without what every name starts with, for a short
// button: 'North Wall Evanston' → 'Evanston' when every location is "North
// Wall …". { slug: short }. A name that would be left empty keeps itself.
export function locationShortNames(list) {
 const names = (list ?? []).map((one) => String(one.name ?? '').split(/\s+/));
 let shared = 0;
 if (names.length >= 2) {
  while (names.every((words) => words.length > shared + 1 && words[shared] === names[0][shared])) shared += 1;
 }
 return Object.fromEntries((list ?? []).map((one, index) => [one.slug, names[index].slice(shared).join(' ') || one.name]));
}

// Where each location's pin goes on a drawn map, as percentages of the box
// ({ slug: { x, y } }). It's a sketch, not a map: west to east and north to
// south keep their order, spread evenly, so four gyms in one city and one
// across the country all show. Locations without a point, or a list of one,
// sit in the middle.
export function locationPins(list, margin = 18) {
 const placed = (list ?? []).filter((one) => typeof one.lat === 'number' && typeof one.lng === 'number');
 const out = Object.fromEntries((list ?? []).map((one) => [one.slug, { x: 50, y: 50 }]));
 if (placed.length < 2) return out;
 const room = 100 - margin * 2;
 const rank = (key, flip) => {
  const order = [...placed].sort((a, b) => (flip ? b[key] - a[key] : a[key] - b[key]));
  return new Map(order.map((one, index) => [one.slug, margin + (index / (order.length - 1)) * room]));
 };
 const xs = rank('lng', false);
 const ys = rank('lat', true);
 for (const one of placed) out[one.slug] = { x: Math.round(xs.get(one.slug) * 10) / 10, y: Math.round(ys.get(one.slug) * 10) / 10 };
 return out;
}

// How much room the chosen state of a block needs, whichever location is
// chosen, so it's reserved before anyone has: the most hours lines (the
// short week with Today on its own line), the most amenity rows and the
// lines with a note (on phones a note takes a line of its own). The server
// knows the list, so the page is the same for everyone and nothing below
// moves when the browser fills it in (CLS 0). { rows, noted, week,
// weekNoted, chips }: the short week's lines and those with a note, the
// whole week's (7) and its days with a note, rows of amenities.
export function locationRoom(list) {
 let rows = 0;
 let noted = 0;
 let weekNoted = 0;
 let chips = 0;
 for (const one of list ?? []) {
  // The longest short week: each day could be today, so count the worst.
  for (let day = 0; day < 7; day += 1) {
   const groups = locationWeekGroups(one, day);
   rows = Math.max(rows, groups.length);
   noted = Math.max(noted, groups.filter((group) => group.note).length);
  }
  weekNoted = Math.max(weekNoted, locationWeek(one).filter((day) => day.note).length);
  const words = (one.amenities ?? []).join(' ').length;
  chips = Math.max(chips, one.amenities?.length ? Math.min(3, Math.ceil((words + one.amenities.length * 6) / 48)) : 0);
 }
 return { rows, noted, week: 7, weekNoted, chips };
}

// The raw list a page's site carries, for what the tidied list leaves out:
// each location's photo (the studio sends it as a picked picture). `site` is
// useTimbrrSite()'s value. { slug: photo }.
export function locationPhotos(site) {
 const out = {};
 for (const one of Array.isArray(site?.locations) ? site.locations : []) {
  const src = typeof one?.photo?.src === 'string' ? one.photo.src : '';
  if (typeof one?.slug === 'string' && src) out[one.slug] = { ...one.photo };
 }
 return out;
}

// The site's locations, tidied, as every block reads them: [] for a site
// that acts as one location.
export function locationsOf(site) {
 return locationList(site?.locations);
}

// ── Asking the header's picker (TIM-98) ──
// The blocks never draw a picker or the "Remember … on this device?" step:
// they ask for them with cancelable events on document, and the picker
// calls preventDefault() to say it took them (docs/locations.md § The blocks).

// "Choose your {word}", "Change {word}": open the picker. True when it did;
// false when there's no picker on the page to ask.
export function locationOpenPicker(from, doc = globalThis.document) {
 if (!doc?.dispatchEvent) return false;
 const event = new CustomEvent('timbrr:location-picker', { detail: { from }, cancelable: true });
 return !doc.dispatchEvent(event);
}

// After a block chose a location and the runtime answered { ask: true }:
// ask whether to remember it. Without a prompt to ask, the choice stays for
// this visit only (nothing written).
export function locationAskRemember(detail, doc = globalThis.document) {
 if (!doc?.dispatchEvent) return false;
 const event = new CustomEvent('timbrr:location-remember', { detail, cancelable: true });
 return !doc.dispatchEvent(event);
}

// Choose a location from a block: the runtime keeps it (page memory), then
// the Remember step is asked for when it should be.
export async function locationPick(loc, slug, from) {
 // On a location's own page it was picked there (Timbrr Analytics counts how, TIM-103).
 const answer = await loc.choose(slug, from === 'location-page' ? 'page' : 'list');
 if (answer?.ask && answer.location) locationAskRemember({ slug, location: answer.location, from });
 return answer;
}
