// The visitor's location, in the browser (docs/locations.md): which of the
// site's locations they chose, kept in page memory, and in the first-party
// `tb_loc` cookie only after they tap Remember. Its own chunk: only a page
// of a site with two or more locations ever fetches it (app/locations/load.js),
// so a one-location site loads nothing new.
//
//   - Picking a location (choose) keeps it in memory for this visit: the
//     tab, across the site's pages, gone on a reload. It answers whether to
//     ask "Remember {name} on this device?" (yes until they've said
//     Remember). Remember writes tb_loc; "Just this visit" writes nothing.
//     Picking again while remembered updates the cookie without asking.
//   - Forget deletes tb_loc and goes back to nobody chosen, and hands back
//     an undo.
//   - Nothing else is stored: no localStorage, no sessionStorage, and the
//     visitor's position ("Use my location") is used for one sort and never
//     kept or sent anywhere.
//   - <html data-loc="<slug>"> while a location is chosen (the head check in
//     composables/page.js sets it before the first paint for a remembered
//     one), and parts a block marks with data-loc="name|status|today|
//     address|phone|word" are filled in (fill).
//   - Every change is a `timbrr:location` event on document, detail
//     { slug, location, remembered, source }; and once a minute, while the
//     page shows, `source: 'tick'` so open-now stays true. A pick (`source:
//     'choose'`) also says `how`: 'list', 'nearest' (after Use my location or
//     the Nearest hint) or 'page' (on that location's own page). Timbrr
//     Analytics counts picks from it (analytics/a.src.js, TIM-103).
//
// createLocationRuntime has no browser of its own (doc, win, fetcher and now
// are handed in) so scripts/check-locations.mjs runs it as it is.
import { LOCATION_SLUG, locationAddressLine, locationCookie, locationCookieLine, locationList, locationStatus, locationWord, locationsByDistance } from '../utils/locations.js';

export const LOCATION_EVENT = 'timbrr:location';
const FIELDS = new Set(['name', 'status', 'today', 'address', 'phone', 'word']);

export function createLocationRuntime({ locations = [], word = 'location', nearest = true, doc, win, fetcher, now = () => new Date() }) {
 let list = locationList(locations);
 let said = locationWord(word);
 let suggest = nearest !== false;
 let chosen = null; // slug
 let remembered = false;
 let hint = null; // the nearest hint's promise, asked once
 const listeners = new Set();
 const original = new WeakMap(); // a part's own words, for when nobody is chosen
 const secure = () => win?.location?.protocol === 'https:';
 const find = (slug) => list.find((location) => location.slug === slug) ?? null;
 const writeCookie = (slug) => (doc.cookie = locationCookieLine(slug, secure()));

 function snapshot(source, how) {
  return { slug: chosen, location: find(chosen), remembered, source, ...(how ? { how } : {}) };
 }

 function emit(source, how) {
  apply();
  const detail = snapshot(source, how);
  for (const listener of listeners) {
   try {
    listener(detail);
   } catch (error) {
    console.error('[locations] a listener failed:', error);
   }
  }
  try {
   doc.dispatchEvent(new win.CustomEvent(LOCATION_EVENT, { detail }));
  } catch {
   // a document without events (the checks) only has the listeners
  }
  return detail;
 }

 // <html data-loc> and the marked parts.
 function apply() {
  const root = doc.documentElement;
  if (root) {
   if (chosen) root.setAttribute('data-loc', chosen);
   else root.removeAttribute('data-loc');
  }
  fill();
 }

 // A part's words for the chosen location, or null to put its own back.
 function partText(field, location, at) {
  if (field === 'word') return said;
  if (!location) return null;
  if (field === 'name') return location.name;
  if (field === 'address') return locationAddressLine(location);
  if (field === 'phone') return location.phone;
  const status = locationStatus(location, at);
  if (field === 'status') return status?.label ?? '';
  if (field === 'today') return status?.today?.line ?? '';
  return null;
 }

 // Fill every [data-loc] part under `root` (not <html>, whose data-loc is
 // the choice itself). A part's own words come back when nobody is chosen.
 function fill(root = doc) {
  const parts = root?.querySelectorAll?.('[data-loc]') ?? [];
  const location = find(chosen);
  const at = now();
  for (const part of parts) {
   const field = part.getAttribute('data-loc');
   if (part === doc.documentElement || !FIELDS.has(field)) continue;
   if (!original.has(part)) original.set(part, part.textContent);
   const words = partText(field, location, at);
   part.textContent = words ?? original.get(part);
   if (location) part.setAttribute('data-loc-set', location.slug);
   else part.removeAttribute('data-loc-set');
   if (field === 'status') {
    const status = location ? locationStatus(location, at) : null;
    if (status) part.setAttribute('data-open', status.open ? (status.soon ? 'soon' : 'yes') : 'no');
    else part.removeAttribute('data-open');
   }
   if (field === 'phone' && part.tagName === 'A') {
    if (location?.phone) part.setAttribute('href', `tel:${location.phone.replace(/[^+\d]/g, '')}`);
   }
  }
 }

 const api = {
  // Everything about the visitor's choice, as it is now.
  get locations() {
   return list;
  },
  get word() {
   return said;
  },
  get chosen() {
   return find(chosen);
  },
  get remembered() {
   return remembered;
  },
  get suggestNearest() {
   return suggest;
  },
  location: find,
  // Open now and today's hours at a location (a slug or one of the list), on its own clock.
  status(location, at = now()) {
   const one = typeof location === 'string' ? find(location) : location;
   return one ? locationStatus(one, at) : null;
  },
  // Pick a location. { ask } says whether to ask "Remember … on this device?".
  // `how` it was picked: 'list' (the default), 'nearest' or 'page'.
  choose(slug, how = 'list') {
   const location = find(slug);
   if (!location) return { ask: false, location: null };
   chosen = location.slug;
   if (remembered) writeCookie(chosen);
   emit('choose', how === 'nearest' || how === 'page' ? how : 'list');
   return { ask: !remembered, location };
  },
  // The visitor tapped Remember: tb_loc holds the choice from now on.
  remember() {
   if (!chosen) return false;
   writeCookie(chosen);
   remembered = true;
   emit('remember');
   return true;
  },
  // "Just this visit": nothing is written; the choice lasts until a reload.
  justThisVisit() {
   emit('visit');
  },
  // Forget: tb_loc goes and nobody is chosen. The answer puts both back (Undo).
  forget() {
   const was = { chosen, remembered };
   if (remembered || locationCookie(doc.cookie)) writeCookie('');
   chosen = null;
   remembered = false;
   emit('forget');
   return () => {
    if (!was.chosen || !find(was.chosen)) return;
    chosen = was.chosen;
    remembered = was.remembered;
    if (remembered) writeCookie(chosen);
    emit('undo');
   };
  },
  // "Use my location": the browser asks the visitor, then the list sorts by
  // distance: { ok: true, sorted: [{ location, km }] } or { ok: false,
  // reason: 'denied' | 'unavailable' | 'unsupported' }. Only ever on a tap.
  // The position isn't kept.
  useMyLocation({ timeout = 10_000 } = {}) {
   const geo = win?.navigator?.geolocation;
   if (!geo?.getCurrentPosition) return Promise.resolve({ ok: false, reason: 'unsupported' });
   return new Promise((resolve) => {
    geo.getCurrentPosition(
     (position) => resolve({ ok: true, sorted: locationsByDistance(list, { lat: position.coords.latitude, lng: position.coords.longitude }) }),
     (error) => resolve({ ok: false, reason: error?.code === 1 ? 'denied' : 'unavailable' }),
     { enableHighAccuracy: false, maximumAge: 300_000, timeout },
    );
   });
  },
  // The soft "Nearest: …" suggestion from /__timbrr/locations/nearest:
  // { location, km, mi, city } or null. Asked once a page load, only while
  // the owner allows it and nobody is chosen. Never chooses anything.
  nearestHint() {
   if (!suggest || chosen) return Promise.resolve(null);
   hint ??= Promise.resolve()
    .then(() => fetcher('/__timbrr/locations/nearest'))
    .then((answer) => {
     const found = answer?.nearest && LOCATION_SLUG.test(answer.nearest.slug ?? '') ? find(answer.nearest.slug) : null;
     return found ? { location: found, km: answer.nearest.km, mi: answer.nearest.mi, city: typeof answer.nearest.city === 'string' ? answer.nearest.city : '' } : null;
    })
    .catch(() => null);
   return hint;
  },
  // Listen for changes: the answer stops listening.
  on(listener) {
   listeners.add(listener);
   return () => listeners.delete(listener);
  },
  fill,
  // A new page's site (between pages, or the studio changed the list).
  update({ locations: next, word: nextWord, nearest: nextNearest } = {}) {
   if (Array.isArray(next)) list = locationList(next);
   if (nextWord !== undefined) said = locationWord(nextWord);
   if (nextNearest !== undefined) suggest = nextNearest !== false;
   if (chosen && !find(chosen)) {
    // The chosen location is gone (removed, or the add-on is off): back to nobody chosen.
    if (remembered) writeCookie('');
    chosen = null;
    remembered = false;
    return emit('gone');
   }
   apply();
   return snapshot('update');
  },
  // Once a minute: open-now moves on.
  tick() {
   return emit('tick');
  },
 };

 // What the visitor remembered, if it's still one of the site's. A cookie
 // naming a location that's gone is deleted.
 const kept = locationCookie(doc.cookie);
 if (kept && find(kept)) {
  chosen = kept;
  remembered = true;
 } else if (kept || /(?:^|;\s*)tb_loc=/.test(String(doc.cookie ?? ''))) {
  writeCookie('');
 }
 api.ready = emit('init');
 return api;
}

// The page's runtime, made once per page load: started by the site's pages
// (composables/page.js) and the location composable alike. `site` is the
// page's site ({ locations, locationWord, locationNearest }). Ticks on the
// minute while the page shows, fills marked parts after each page change,
// and is window.timbrrLocation for code that isn't a Vue component.
let runtime = null;
export function startLocations(site, nuxtApp) {
 const settings = { locations: site?.locations ?? [], word: site?.locationWord, nearest: site?.locationNearest };
 if (runtime) {
  runtime.update(settings);
  return runtime;
 }
 runtime = createLocationRuntime({ ...settings, doc: document, win: window, fetcher: (url) => fetch(url, { headers: { accept: 'application/json' } }).then((res) => (res.ok ? res.json() : null)) });
 window.timbrrLocation = runtime;
 let timer = null;
 const schedule = () => {
  clearTimeout(timer);
  if (document.hidden) return;
  timer = setTimeout(() => {
   runtime.tick();
   schedule();
  }, 60_000 - (Date.now() % 60_000) + 50);
 };
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden) runtime.tick();
  schedule();
 });
 schedule();
 nuxtApp?.hook?.('page:finish', () => runtime.fill());
 return runtime;
}
