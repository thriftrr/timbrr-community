// A site's locations, the visitor's side (docs/locations.md): the list the
// studio sends (`site.locations` on a page, /__timbrr/locations), the
// `tb_loc` cookie that remembers a visitor's choice once they say so, each
// location's open-now and today's hours on its own clock, and distances.
// Plain functions with no clock or browser of their own, so all of it is
// checked by scripts/check-locations.mjs; the runtime
// (app/locations/runtime.js) and the server's /__timbrr/locations routes use
// them. The hours rules are utils/hours.js's: nothing here reads hours any
// other way. (Nuxt auto-imports app/utils, so every name says "location".)
import { closedOn, formatTime, openNow, shortTime, siteToday, specialOn } from './hours.js';

// A location's page address, as the studio makes them (its LOCATION_SLUG).
export const LOCATION_SLUG = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+){0,2}$/;
const MAX = 100; // a site has at most 100 locations, the Trash included

const text = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const coordinate = (value, limit) => (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit ? value : null);

// One day of the week as Site details keep it: { closed, open, close,
// note? }. Anything else is a closed day with no note.
function hoursRow(row) {
 const note = text(row?.note, 60);
 const base = row?.closed !== true && TIME.test(row?.open ?? '') && TIME.test(row?.close ?? '') ? { closed: false, open: row.open, close: row.close } : { closed: true, open: '', close: '' };
 return note ? { ...base, note } : base;
}

function specialDay(span) {
 if (!DATE.test(span?.from ?? '') || !DATE.test(span?.to ?? '') || span.from > span.to) return null;
 const day = { from: span.from, to: span.to, note: text(span.note, 120) };
 return TIME.test(span.open ?? '') && TIME.test(span.close ?? '') ? { ...day, open: span.open, close: span.close } : day;
}

// One location as the studio sends it, tidied, or null when it can't be one
// (no slug or name). Only the public fields the studio sends are kept.
export function locationFrom(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
 const slug = typeof value.slug === 'string' && LOCATION_SLUG.test(value.slug) ? value.slug : '';
 const name = text(value.name, 80);
 if (!slug || !name) return null;
 const lat = coordinate(value.lat, 90);
 const lng = coordinate(value.lng, 180);
 const hours = Array.isArray(value.hours) && value.hours.length === 7 ? value.hours.map(hoursRow) : null;
 return {
  id: text(value.id, 64),
  slug,
  name,
  primary: value.primary === true,
  street: text(value.street),
  city: text(value.city),
  region: text(value.region),
  postal: text(value.postal),
  country: /^[A-Z]{2}$/.test(value.country ?? '') ? value.country : '',
  phone: text(value.phone),
  email: text(value.email),
  timezone: ZONE.test(value.timezone ?? '') ? value.timezone : '',
  hours,
  closedDays: Array.isArray(value.closedDays) ? value.closedDays.map(specialDay).filter(Boolean).slice(0, 40) : [],
  lat: lat === null || lng === null ? null : lat,
  lng: lat === null || lng === null ? null : lng,
  amenities: Array.isArray(value.amenities) ? value.amenities.map((one) => text(one, 40)).filter(Boolean).slice(0, 20) : [],
 };
}

// The site's locations as a visitor's choice needs them: in the owner's
// order, each slug once, and only when there are two or more. A
// one-location site (or one whose studio sends none) is [] and nothing
// about locations happens on it.
export function locationList(value) {
 if (!Array.isArray(value)) return [];
 const seen = new Set();
 const list = [];
 for (const one of value.slice(0, MAX)) {
  const location = locationFrom(one);
  if (!location || seen.has(location.slug)) continue;
  seen.add(location.slug);
  list.push(location);
 }
 return list.length >= 2 ? list : [];
}

// What the site's visitors call a location: the owner's word ("gym",
// "store"), lower case as it's used mid-sentence, or "location".
export function locationWord(value) {
 const word = text(value, 24).toLowerCase();
 return /^[\p{L}][\p{L} '-]*$/u.test(word) ? word : 'location';
}

// "1620 Oak Ave, Evanston": the address line a picker row shows.
export function locationAddressLine(location) {
 return [location?.street, location?.city].filter(Boolean).join(', ');
}

// ── The visitor's choice, remembered: the tb_loc cookie ──
// Written only after the visitor taps Remember (TIM-92: consent at the
// pick), first-party, the whole site, six months, sent only on same-site
// requests and only over https on an https page. It holds the location's
// slug and nothing else. Nothing goes in localStorage or sessionStorage.
export const LOCATION_COOKIE = 'tb_loc';
export const LOCATION_COOKIE_DAYS = 180;

// The slug in `cookie` (document.cookie), or ''.
export function locationCookie(cookie) {
 for (const part of String(cookie ?? '').split(';')) {
  const at = part.indexOf('=');
  if (at < 0 || part.slice(0, at).trim() !== LOCATION_COOKIE) continue;
  const value = part.slice(at + 1).trim();
  return LOCATION_SLUG.test(value) ? value : '';
 }
 return '';
}

// What to set document.cookie to: remember `slug`, or with no slug, forget.
export function locationCookieLine(slug, secure) {
 const keep = typeof slug === 'string' && LOCATION_SLUG.test(slug);
 return `${LOCATION_COOKIE}=${keep ? slug : ''}; Path=/; Max-Age=${keep ? LOCATION_COOKIE_DAYS * 86400 : 0}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

// The page head's check before the first paint: app/locations/head.js.
export { locationHeadScript } from '../locations/head.js';

// ── Open now and today, on each location's own clock ──
const CLOSES_SOON = 60; // minutes

// The location's hours on a date ('2026-12-14'): a closed span shuts it,
// special hours replace the week's, else the week's row for that weekday.
// { closed, open?, close?, note, special }.
function dayOf(location, date) {
 const shut = closedOn(location.closedDays, date);
 if (shut) return { closed: true, note: shut.note ?? '', special: true };
 const special = specialOn(location.closedDays, date);
 if (special) return { closed: false, open: special.open, close: special.close, note: special.note ?? '', special: true };
 const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday is 0
 const row = location.hours?.[weekday];
 if (!row || row.closed) return { closed: true, note: row?.note ?? '', special: false };
 return { closed: false, open: row.open, close: row.close, note: row.note ?? '', special: false };
}

// Today at a location, on its own clock: { date, closed, open, close, note,
// special, line } with line 'Today 6 am – 10 pm · Members only 6–9am',
// 'Closed today · Christmas' or 'Closed today'. null without hours or a
// zone this browser knows.
export function locationToday(location, now = new Date()) {
 const date = location?.hours ? siteToday(location.timezone, now) : '';
 if (!date) return null;
 const day = dayOf(location, date);
 const said = day.closed ? 'Closed today' : `Today ${shortTime(day.open)} – ${shortTime(day.close)}`;
 return { date, ...day, line: day.note ? `${said} · ${day.note}` : said };
}

// Whether a location is open now, on its own clock, as utils/hours.js says
// it (openNow): { open, until, opens, label }, plus `soon` when it closes
// within the hour, and `today` (locationToday). null when it can't be said.
export function locationStatus(location, now = new Date()) {
 if (!location?.hours) return null;
 const status = openNow(location.hours, location.timezone, now, location.closedDays);
 if (!status) return null;
 const later = status.open && status.until ? openNow(location.hours, location.timezone, new Date(now.getTime() + CLOSES_SOON * 60_000), location.closedDays) : null;
 const soon = Boolean(later && !later.open);
 return { ...status, soon, label: soon ? `Closes soon · ${formatTime(status.until)}` : status.label, today: locationToday(location, now) };
}

// "Mountain time": a location's zone in words, said only where it isn't
// the site's (the picker's "Mountain time" under Denver). '' when it's the
// same zone or the browser can't name it.
export function locationZoneWords(location, siteZone, now = new Date()) {
 const zone = location?.timezone;
 if (!zone || !siteZone || zone === siteZone) return '';
 try {
  const said = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longGeneric' }).formatToParts(now).find((part) => part.type === 'timeZoneName')?.value ?? '';
  return said.replace(/ Time$/, ' time');
 } catch {
  return '';
 }
}

// ── Distances ──
const EARTH_KM = 6371.0088;
const radians = (degrees) => (degrees * Math.PI) / 180;

// A point the visitor gave (browser geolocation) or the edge guessed:
// { lat, lng } numbers in range, or null.
export function locationPoint(lat, lng) {
 const number = (value) => (typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN);
 const a = coordinate(number(lat), 90);
 const b = coordinate(number(lng), 180);
 return a === null || b === null ? null : { lat: a, lng: b };
}

// Kilometres between two points, along the earth (haversine).
export function locationDistanceKm(from, to) {
 const dLat = radians(to.lat - from.lat);
 const dLng = radians(to.lng - from.lng);
 const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
 return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// The locations nearest first from `point`: [{ location, km }]. Those
// without a map point keep the owner's order after the rest, with km null.
export function locationsByDistance(locations, point) {
 const placed = [];
 const rest = [];
 for (const location of locations ?? []) {
  if (point && location.lat !== null && location.lng !== null) placed.push({ location, km: locationDistanceKm(point, location) });
  else rest.push({ location, km: null });
 }
 placed.sort((a, b) => a.km - b.km);
 return [...placed, ...rest];
}

// Miles where people measure in miles, else kilometres, rounded the way a
// guess deserves: '3 mi', '12 km', 'under 1 mi'.
const MILES = new Set(['US', 'GB', 'LR', 'MM']);
export function locationDistanceWords(km, country) {
 if (typeof km !== 'number' || !Number.isFinite(km)) return '';
 const miles = MILES.has(country);
 const amount = miles ? km * 0.621371 : km;
 const unit = miles ? 'mi' : 'km';
 return amount < 1 ? `under 1 ${unit}` : `${Math.round(amount)} ${unit}`;
}

// The soft "Nearest: …" hint from the edge's rough guess at where the
// visitor is (Cloudflare's request.cf latitude, longitude and city): the
// nearest location with a map point, and roughly how far, or null. It
// sets nothing; the visitor taps it or not. Off when the owner turned the
// suggestion off, for a one-location site, or with no guess.
export function locationNearestHint(locations, cf, { on = true } = {}) {
 const list = locationList(locations);
 const point = cf ? locationPoint(cf.latitude, cf.longitude) : null;
 if (!on || !list.length || !point) return null;
 const [first] = locationsByDistance(list, point);
 if (!first || first.km === null) return null;
 const km = Math.max(1, Math.round(first.km));
 return { id: first.location.id, slug: first.location.slug, name: first.location.name, km, mi: Math.max(1, Math.round(first.km * 0.621371)), city: text(cf.city, 80) };
}
