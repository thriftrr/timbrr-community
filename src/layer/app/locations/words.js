// The location bar's few words (components/loc/LocationBar.vue, TIM-98),
// plain functions so scripts/check-location-bar.mjs runs them as they are.
// Only the bar's own chunk imports this.

// "gyms", "stores", "branches", "pharmacies": the visitor word, more than one.
export function locationPlural(word) {
 const one = String(word ?? '').trim() || 'location';
 if (/(s|x|z|ch|sh)$/i.test(one)) return `${one}es`;
 if (/[^aeiou]y$/i.test(one)) return `${one.slice(0, -1)}ies`;
 return `${one}s`;
}

// Each location's name without the words every name starts with, for
// phones: "North Wall Evanston" → "Evanston". Only when each keeps at least
// one word of its own; else the names as they are. Map slug → short name.
export function locationShortNames(locations) {
 const list = Array.isArray(locations) ? locations : [];
 const names = list.map((one) => String(one?.name ?? '').trim().split(/\s+/));
 // The words all the names start with; nothing is cut when that would leave
 // a name with none ("North Wall" beside "North Wall Denver").
 let same = 0;
 while (names.length > 1 && names.every((parts) => parts.length > same && parts[same] === names[0][same])) same++;
 if (names.some((parts) => parts.length <= same)) same = 0;
 return new Map(list.map((one, at) => [one.slug, names[at].slice(same).join(' ')]));
}

// "MT": a location's zone in short, for the phone's one-line status, only
// where the bar already says its zone isn't the site's (`differs`).
export function locationZoneShort(location, differs, now = new Date()) {
 if (!differs || !location?.timezone) return '';
 try {
  return new Intl.DateTimeFormat('en-US', { timeZone: location.timezone, timeZoneName: 'shortGeneric' }).formatToParts(now).find((part) => part.type === 'timeZoneName')?.value ?? '';
 } catch {
  return '';
 }
}
