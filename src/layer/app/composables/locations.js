// The visitor's chosen location for a Vue block (docs/locations.md): the
// header's location bar and picker (TIM-98), Visit, the "Your location"
// spotlight. Reactive, and the same on the server and the first browser
// render (nobody chosen, `ready` false), so a page stays one cacheable page
// and hydrates cleanly; the runtime then fills in the visitor's choice.
// Reserve the space the chosen state takes (CLS 0). A one-location site
// has `locations` [] and loads nothing.
//
//   const loc = useTimbrrLocation();
//   loc.locations.value     every location, the owner's order (public fields)
//   loc.word.value          what visitors call one: 'gym', or 'location'
//   loc.chosen.value        the chosen location, or null
//   loc.remembered.value    tb_loc holds it (they tapped Remember)
//   loc.ready.value         the runtime has read the visitor's choice
//   loc.status(location)    { open, soon, until, opens, label, today: { line, note, … } } on
//                           its own clock, kept current once a minute
//   loc.zoneWords(location) 'Mountain time' when it isn't the site's zone
//   loc.choose(slug)        → { ask }: ask "Remember … on this device?" when true
//   loc.remember(), loc.justThisVisit(), loc.forget() → undo
//   loc.useMyLocation()     → { ok, sorted: [{ location, km }] } | { ok: false, reason }
//   loc.nearestHint()       → { location, km, mi, city } | null (soft, never sets)
import { locationList, locationStatus, locationWord, locationZoneWords } from '../utils/locations.js';
import { loadLocations } from '../locations/load.js';
import { TIMBRR_SITE_KEY } from './canvas.js';

export function useTimbrrLocation() {
 const site = inject(TIMBRR_SITE_KEY, null);
 const nuxtApp = useNuxtApp();
 const locations = computed(() => locationList(toValue(site)?.locations));
 const word = computed(() => locationWord(toValue(site)?.locationWord));
 const ready = shallowRef(false);
 const slug = shallowRef(null);
 const remembered = shallowRef(false);
 const now = shallowRef(new Date());
 const chosen = computed(() => locations.value.find((location) => location.slug === slug.value) ?? null);
 let runtime = null;
 let stop = null;
 const sync = (detail) => {
  slug.value = detail.slug;
  remembered.value = detail.remembered;
  now.value = new Date();
 };
 const start = () => (locations.value.length ? loadLocations({ locations: locations.value, locationWord: toValue(site)?.locationWord, locationNearest: toValue(site)?.locationNearest }, nuxtApp) : Promise.resolve(null));
 onMounted(async () => {
  runtime = await start();
  if (!runtime) return;
  stop = runtime.on(sync);
  sync({ slug: runtime.chosen?.slug ?? null, remembered: runtime.remembered });
  ready.value = true;
 });
 onBeforeUnmount(() => stop?.());
 const later = async () => runtime ?? (runtime = await start());
 return {
  locations,
  word,
  chosen,
  remembered,
  ready,
  now,
  status: (location) => locationStatus(location, now.value),
  zoneWords: (location) => locationZoneWords(location, locations.value.find((one) => one.primary)?.timezone ?? locations.value[0]?.timezone, now.value),
  choose: async (pick, how) => (await later())?.choose(pick, how) ?? { ask: false, location: null },
  remember: async () => (await later())?.remember() ?? false,
  justThisVisit: async () => (await later())?.justThisVisit(),
  forget: async () => (await later())?.forget() ?? (() => {}),
  useMyLocation: async () => (await later())?.useMyLocation() ?? { ok: false, reason: 'unsupported' },
  nearestHint: async () => (await later())?.nearestHint() ?? null,
 };
}
