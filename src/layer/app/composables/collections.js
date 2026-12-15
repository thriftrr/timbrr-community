import { locationFollow, locationListParams } from '../utils/location-lists.js';

// What the studio sends its canvas to draw collection blocks with (the studio's
// docs/collections.md, "In the page builder"), or null anywhere else:
//  lists  { '<block id>:<field key>': a list, exactly as /__timbrr/collections
//         answers }; a studio from before field keys sends '<block id>'
//  raw    { <block id>: the block's data as it's kept }, for a block whose
//         words the studio filled tokens into: what's drawn is the filled
//         copy, and what's typed into is the kept one
// The canvas page sets it; a live page never does, and asks the site itself.
export function useTimbrrCollections() {
 return useState('timbrr-collections', () => null);
}

// A field's value as it's kept, for typing into: from the studio's raw copy
// of this block when it sent one, or what the block was drawn with (which
// is also where a field the kept copy leaves out gets its default).
export function useKeptValue(props) {
 const sent = useTimbrrCollections();
 const scope = useBlockScope();
 return computed(() => valueAt(sent.value?.raw?.[scope?.id], props.field) ?? valueAt(props.data, props.field));
}

const KEY = /^[a-z][a-z0-9_]{0,39}$/;

// A `collection` field's value as the site's /__timbrr/collections reads it
// (docs/README.md § Collections, "Collection-aware blocks"). `answers` are a visitor's
// picks for the list's choices ({ field: value }); `meta` asks for the collection's
// fields beside the entries. An answer of several values ('a|b') is "one of
// them", sent as a filter: the studio's own answers hold one value. `loc` is
// the visitor's chosen location (a slug), for a list that follows it
// (source.location, docs/locations.md § Filtered lists): `loc` and `lf`.
export function collectionQuery(source, { page = 1, answers = {}, meta = false, loc = '' } = {}) {
 const s = source && typeof source === 'object' ? source : {};
 const related = s.related === true ? 'points_here' : typeof s.related === 'string' ? s.related : 'none';
 const rk = { points_here: 'points_here', same_dimension_value: s.relatedSet ? `same_dimension_value.${s.relatedSet}` : '', linked: s.relatedField ? `linked.${s.relatedField}` : '' }[related] ?? '';
 const many = (field) => (typeof answers[field] === 'string' && answers[field].includes('|') ? answers[field].split('|').filter(Boolean).slice(0, 8) : null);
 const picked = (Array.isArray(s.choices) ? s.choices : []).map((choice) => choice?.field).filter((field) => KEY.test(field ?? '') && many(field));
 const filters = [...(Array.isArray(s.filters) ? s.filters : []), ...(s.filter?.field ? [s.filter] : []), ...picked.map((field) => ({ field, op: 'in', value: many(field) }))].slice(0, 5);
 const choices = (Array.isArray(s.choices) ? s.choices : []).map((choice) => choice?.field).filter((field) => KEY.test(field ?? '')).slice(0, 3);
 const query = {
  collection: s.collection ?? '',
  sort: s.sort ?? 'published',
  dir: s.dir ?? 'desc',
  limit: s.limit ?? 12,
  p: page,
 };
 if (filters.length) query.f = filters.map((one) => `${one.field}:${one.op}:${[one.value ?? ''].flat().join('|')}`);
 if (s.show?.length) query.show = s.show.join(',');
 if (s.dimensionValue) Object.assign(query, { bs: s.dimensionValue.set, br: s.dimensionValue.slug });
 if (rk) Object.assign(query, { rk, rel: s.relatedTo || '-' });
 if (choices.length) query.facets = choices.join(',');
 for (const field of choices) if (typeof answers[field] === 'string' && answers[field] && !many(field)) query[`c.${field}`] = answers[field].slice(0, 200);
 if (meta) query.meta = '1';
 Object.assign(query, locationListParams(s, loc));
 return query;
}

// The entries a `collection` field names, for a block of the site's own code:
//  const { entries, total, pages, page, facets, pending, more } = await useEntries(props.data.source)
// On a live page it asks the site's /__timbrr/collections (kept a minute at the
// edge); on the studio's canvas it reads what the studio sent for this
// block's field (`field`, 'source' unless said). `page` is a ref or a number;
// `answers` a ref of { field: value } for the list's choices. `more()` adds
// the next page under what's there (Load more).
//
// A list that follows the visitor's location (source.location.source
// 'visitor', docs/locations.md § Filtered lists) is asked for every entry on
// the server, so the page is the same for everyone; in the browser it then
// asks again for the visitor's location once the runtime says which
// (window.timbrrLocation, the timbrr:location event: nothing of the
// runtime's is imported, so a one-location site's code is what it was).
// `following` says it does, `chosen` is their location's slug, `location`
// the studio's { slug, name } for the list it sent, `waiting` that the
// visitor's own list hasn't come yet (a remembered visitor's, from the first
// paint: <html data-loc>), and `everyEntry` (a ref the block may set)
// switches this list back to every entry for this view.
export async function useEntries(source, { field = 'source', page = 1, answers = {}, meta = false } = {}) {
 const sent = useTimbrrCollections();
 const canvas = useCanvas();
 const scope = useBlockScope();
 const following = locationFollow(toValue(source)) === 'visitor' && !sent.value && !canvas;
 const chosen = ref('');
 const everyEntry = ref(false);
 const loc = computed(() => (following && !everyEntry.value ? chosen.value : ''));
 const at = ref(toValue(page));
 watch(
  () => toValue(page),
  (value) => (at.value = value),
 );
 const studio = computed(() => (sent.value || canvas ? (sent.value?.lists?.[`${scope?.id}:${field}`] ?? sent.value?.lists?.[scope?.id]) : undefined));
 const query = computed(() => collectionQuery(toValue(source), { page: at.value, answers: toValue(answers), meta, loc: loc.value }));
 const asks = Boolean(toValue(source)?.collection) && !sent.value && !canvas;
 // Following the visitor: which location the list on screen was asked for
 // (the server's: none), and whether theirs is still to come. The hooks are
 // set before the await below: after it there's no component to hang them on.
 const answered = ref('');
 const heard = ref(!following);
 const gaveUp = ref(false);
 const remembered = ref(false);
 // The server's copy and the first render in the browser are "waiting":
 // only CSS under <html data-loc> (a remembered visitor) acts on it.
 const mounted = ref(false);
 let stopListening = null;
 let stopWatching = null;
 if (following) {
  let timer = null;
  onMounted(() => {
   mounted.value = true;
   remembered.value = Boolean(document.documentElement.dataset.loc);
   const take = (slug) => {
    heard.value = true;
    chosen.value = typeof slug === 'string' ? slug : '';
   };
   const onLocation = (event) => take(event.detail?.slug ?? null);
   document.addEventListener('timbrr:location', onLocation);
   stopListening = () => document.removeEventListener('timbrr:location', onLocation);
   if (window.timbrrLocation) take(window.timbrrLocation.chosen?.slug ?? null);
   // A remembered visitor whose runtime never answers sees every entry after all.
   else if (remembered.value) timer = setTimeout(() => (gaveUp.value = true), 4000);
  });
  onBeforeUnmount(() => {
   stopListening?.();
   stopWatching?.();
   clearTimeout(timer);
  });
 }
 const { data, pending, refresh } = await useFetch('/__timbrr/collections', {
  key: `tb-entries-${scope?.id ?? toValue(source)?.collection}-${field}`,
  query,
  immediate: asks,
  watch: asks ? undefined : false,
  default: () => null,
 });
 // Which location the list on screen is for, once each ask comes back.
 if (following) {
  stopWatching = watch(pending, (now, before) => {
   if (before && !now) answered.value = loc.value;
  });
 }
 const waiting = computed(() => following && !gaveUp.value && (!mounted.value || (remembered.value && !heard.value) || answered.value !== loc.value));
 const list = computed(() => (sent.value || canvas ? (studio.value ?? null) : data.value));
 // Load more: the pages after the first, fetched one at a time and kept
 // under it. `added` counts pages (not entries), and a page that comes back
 // after the list was asked again (a new pick, a new sort) is dropped.
 const extra = ref([]);
 const added = ref(0);
 watch(
  query,
  () => {
   extra.value = [];
   added.value = 0;
  },
  { deep: true },
 );
 const loading = ref(false);
 async function more() {
  if (!asks || loading.value) return;
  const next = (list.value?.page ?? 1) + added.value + 1;
  if (next > (list.value?.pages ?? 1)) return;
  const asked = JSON.stringify(query.value);
  loading.value = true;
  try {
   const got = await $fetch('/__timbrr/collections', { query: collectionQuery(toValue(source), { page: next, answers: toValue(answers), loc: loc.value }) });
   if (JSON.stringify(query.value) !== asked) return;
   extra.value = [...extra.value, ...(got?.entries ?? [])];
   added.value += 1;
  } finally {
   loading.value = false;
  }
 }
 return {
  list,
  entries: computed(() => [...(list.value?.entries ?? []), ...extra.value]),
  total: computed(() => list.value?.total ?? 0),
  pages: computed(() => list.value?.pages ?? 1),
  page: at,
  shown: computed(() => (list.value?.entries?.length ?? 0) + extra.value.length),
  facets: computed(() => list.value?.facets ?? {}),
  collection: computed(() => list.value?.collection ?? null),
  fields: computed(() => list.value?.fields ?? []),
  // Whether the canvas is waiting for the studio's copy (draw stand-ins).
  standIn: computed(() => Boolean(sent.value || canvas) && studio.value === undefined),
  pending: computed(() => pending.value || loading.value),
  refresh,
  more,
  following,
  chosen,
  everyEntry,
  waiting,
  location: computed(() => (loc.value && data.value?.location?.slug === loc.value ? data.value.location : null)),
 };
}

// A collection's name and fields, for a block of the site's own code that lists
// it its own way: const { collection, fields, pending } = await useCollection('events').
export async function useCollection(key) {
 const { collection, fields, pending } = await useEntries(
  computed(() => ({ collection: toValue(key), limit: 1 })),
  { field: `collection:${toValue(key)}`, meta: true },
 );
 return { collection, fields, pending };
}
