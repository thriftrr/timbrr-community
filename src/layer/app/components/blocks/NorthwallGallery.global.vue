<script setup>
 // North Wall's photo gallery (blocks/northwall_gallery.js): every photo in a
 // collection, lead photos first, then the newest. Chips narrow it to one
 // area; a photo opens large in a lightbox. Photos come through
 // app/utils/northwall-gallery.js; an entry with no picture is left out.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const route = useRoute();

 // What's asked of the site: the block's own source with the fields it
 // draws, and Area as a choice, so the site filters by area and counts every
 // area (facets, counted without the visitor's own pick).
 const base = computed(() => ({ ...nwSource(props.data.source, NW_GALLERY_FIELDS), choices: [{ field: 'area', ui: 'buttons' }] }));

 // The pick lives in the address (?area=people), so a chip is a plain link.
 // On the canvas nothing navigates: a chip just changes what's drawn, from
 // the list the studio sent (it doesn't filter by a visitor's pick).
 // A click answers at once (`picked`); the address catches up a moment later and takes over.
 const picked = ref(null);
 const wanted = computed(() => (canvas || picked.value !== null ? (picked.value ?? '') : String(route.query.area ?? '').toLowerCase()));
 watch(
  () => route.query.area,
  () => {
   if (!canvas) picked.value = null;
  },
 );

 // The areas and their counts: one entry is enough to ask for them.
 const opts = canvas ? null : await useEntries(() => ({ ...base.value, limit: 1, show: [] }), { field: 'options' });
 const ORDER = ['bouldering', 'auto-belay', 'training', 'classes', 'events', 'the-gym', 'outdoors'];
 const siteAreas = computed(() => nwFacetAreas(opts?.facets.value?.area, ORDER));
 const pickedId = computed(() => siteAreas.value.find((one) => one.slug === wanted.value)?.id ?? '');
 const answers = computed(() => (pickedId.value ? { area: pickedId.value } : {}));

 const { list, entries, more, pending, standIn } = await useEntries(base, { field: 'source', answers });
 // Lead photos on their own, so one past the first page still comes first.
 const leadList = canvas ? null : await useEntries(() => ({ ...base.value, limit: 12, filters: [...(base.value.filters ?? []), { field: 'lead', op: 'eq', value: 'true' }] }), { field: 'leads', answers });

 // Which pick the photos in hand belong to ('' for all), the list and its
 // lead photos each. A new pick shows empty squares (as many as the pick
 // holds, so the page is its final height at the click) until both are in
 // for it; then the photos fill those squares where they stand.
 const answerKey = computed(() => answers.value.area ?? '');
 const listFor = ref(answerKey.value);
 const leadsFor = ref(answerKey.value);
 watch(list, () => (listFor.value = answerKey.value));
 if (leadList) watch(leadList.list, () => (leadsFor.value = answerKey.value));
 const settled = computed(() => listFor.value === answerKey.value && (!leadList || leadsFor.value === answerKey.value));

 // Stand-ins while the canvas waits for the studio's copy of the list.
 const STAND_INS = ['Bouldering', 'Events', 'Bouldering', 'Training', 'The gym', 'Bouldering', 'Classes'].map((name, i) => ({
  id: `s${i}`,
  image: null,
  caption: '',
  alt: '',
  area: { slug: nwSlug(name), name },
  credit: '',
  lead: i === 0,
  at: i,
 }));
 const photos = computed(() => {
  if (standIn.value) return STAND_INS;
  const leads = leadList ? nwPhotos(leadList.entries.value) : [];
  return nwPhotos([...(leadList?.entries.value ?? []), ...entries.value.filter((entry) => !leads.some((lead) => lead.id === String(entry.id)))]);
 });

 // The chips: the site's own counts; on the canvas, counted from what it was sent.
 const areas = computed(() => (canvas ? nwAreas(photos.value, ORDER) : siteAreas.value));
 const known = computed(() => areas.value.some((one) => one.slug === wanted.value));
 // The pick filters what's already here at once (so tiles that don't fit
 // leave straight away), and the site's answer fills in the rest.
 // On the site, once its answer is in, that answer is what shows.
 const shown = computed(() => {
  if (canvas) return nwInArea(photos.value, known.value ? wanted.value : '');
  return settled.value ? photos.value : [];
 });
 const allCount = computed(() => (canvas ? photos.value.length : known.value ? areas.value.reduce((sum, one) => sum + one.count, 0) : Math.max(opts?.total.value ?? 0, photos.value.length)));
 const chipTo = (slug) => ({ query: { ...route.query, area: slug || undefined, more: undefined } });
 const pick = (slug, event) => {
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) leaves this one as it is.
  if (!canvas && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)) return;
  if (canvas) event.preventDefault();
  picked.value = slug;
  extra.value = 0;
 };
 const chips = computed(() => props.data.chips !== false && areas.value.length > 1);

 // ── How many photos, and room for them before they come. ──
 // Nothing on the page may move without the visitor asking (no layout
 // shift): the number of photos the view holds is known before they're
 // loaded (the area's count, or the whole collection's), so the grid lays
 // out a square for each from the start and photos fill them in place.
 // The wall, whose rows depend on each photo's shape, keeps a button.
 const STEP = 12;
 const first = computed(() => Math.min(50, Math.max(4, Number(props.data.first) || 13)));
 const LOOKS = ['grid', 'wall'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'grid'));
 const auto = computed(() => props.data.auto_more !== false && !canvas);
 // Every square laid out at once: the grid, loading as you scroll.
 const reserve = computed(() => auto.value && look.value === 'grid');
 const slots = computed(() => {
  if (canvas) return shown.value.length;
  const area = areas.value.find((one) => one.slug === wanted.value);
  const count = known.value ? (area?.count ?? 0) : (opts?.total.value ?? 0);
  return Math.max(count, shown.value.length);
 });
 const allIn = computed(() => canvas || shown.value.length >= slots.value);

 // The button's steps (`?more=n`, a plain link with scripts off).
 const asked = Math.max(0, Math.min(40, Number.parseInt(String(route.query.more ?? '0'), 10) || 0));
 const extra = ref(canvas ? 0 : asked);
 const limit = computed(() => (reserve.value ? Number.POSITIVE_INFINITY : first.value + extra.value * STEP));
 // How many squares are laid out: every one (grid), or up to the button.
 const laid = computed(() => Math.min(slots.value, limit.value));
 const visible = computed(() => shown.value.slice(0, laid.value));
 // Squares laid out for photos that aren't in yet, each a spinner while they load.
 const waiting = computed(() => Math.max(0, laid.value - visible.value.length));
 const hasMore = computed(() => laid.value < slots.value);
 const totalShown = computed(() => slots.value);
 const moreTo = computed(() => ({ query: { ...route.query, more: String(extra.value + 1) } }));

 // Fetch a page at a time until `want` photos are in (or all are).
 let fetching = false;
 async function fetchTo(want) {
  if (canvas || fetching) return;
  fetching = true;
  try {
   for (let guard = 0; guard < 12 && !allIn.value && shown.value.length < want; guard += 1) {
    const before = entries.value.length;
    await more();
    if (entries.value.length === before) break;
   }
  } finally {
   fetching = false;
  }
 }
 // With scripts off, ?more=n draws that many on the server.
 if (!canvas && extra.value) await fetchTo(reserve.value ? 50 * (extra.value + 1) : first.value + extra.value * STEP);

 // The button: the next twelve are fetched ahead of the click, so a click
 // shows them at once; until they're in, it spins.
 const ready = computed(() => shown.value.length >= Math.min(slots.value, laid.value + STEP) || allIn.value);
 function showMore(event) {
  event?.preventDefault();
  if (canvas || !ready.value) return;
  extra.value += 1;
 }

 // ── Fetching as you go (scripts on). ──
 const sentinel = ref(null);
 let watcher = null;
 const below = (el, margin) => {
  const box = el?.getBoundingClientRect();
  return Boolean(box) && box.top < window.innerHeight + margin;
 };
 // Grid: the first empty square nearing the screen fetches the next page.
 // Wall: the next twelve are revealed only while the button is still below
 // the screen (so nothing in view moves); in view, it's a click.
 async function onNear() {
  if (reserve.value) {
   for (let guard = 0; guard < 6 && !allIn.value && below(target(), 900); guard += 1) {
    await fetchTo(shown.value.length + 1);
    await nextTick();
   }
   return;
  }
  if (auto.value && ready.value && hasMore.value && sentinel.value) {
   const box = sentinel.value.getBoundingClientRect();
   if (box.top > window.innerHeight) extra.value += 1;
  }
 }
 // What scrolling watches: the first empty square (grid), or the button.
 const target = () => (reserve.value ? (listRef.value?.$el?.querySelector?.('.nw-gal__slot') ?? null) : sentinel.value);
 let watched = null;
 function rewatch() {
  if (!watcher) return;
  const el = target();
  if (el === watched) return;
  if (watched) watcher.unobserve(watched);
  if (el) watcher.observe(el);
  watched = el;
 }
 onMounted(() => {
  // Keep the next batch in hand for the button.
  watch([laid, () => shown.value.length, slots], () => !reserve.value && hasMore.value && fetchTo(laid.value + STEP), { immediate: true });
  if (typeof IntersectionObserver === 'undefined') return;
  watcher = new IntersectionObserver((seen) => seen.some((one) => one.isIntersecting) && onNear(), { rootMargin: '0px 0px 900px 0px' });
  rewatch();
 });
 onUpdated(rewatch);
 onBeforeUnmount(() => watcher?.disconnect());
 // The page markup for scripts off: empty squares go, the link to more shows.
 const router = useRouter();
 const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
 const noscript = computed(() => {
  if (canvas || !reserve.value || !waiting.value) return '';
  const href = router.resolve({ query: { ...route.query, more: String(extra.value + 1) } }).href;
  return `<style>.nw-gal__slot{display:none}</style><p class="nw-gal__more"><a class="tb-button tb-button--outline" href="${esc(href)}"><span class="tb-spread" data-spread="${esc(props.data.more_label || 'Show more photos')}"><span class="tb-button__label">${esc(props.data.more_label || 'Show more photos')}</span></span></a></p>`;
 });


 // ── Tiles leaving (a chip pick) fade out where they stood, so the rest can
 // slide into place under them (TransitionGroup's move). ──
 // Where each tile stood, read before the list changes (each leaving tile
 // taken out of the flow moves the next one, so they can't be read as they go).
 const listRef = ref(null);
 const stood = new WeakMap();
 onBeforeUpdate(() => {
  for (const li of listRef.value?.$el?.children ?? []) stood.set(li, { offsetLeft: li.offsetLeft, offsetTop: li.offsetTop, offsetWidth: li.offsetWidth, offsetHeight: li.offsetHeight });
 });
 function beforeLeave(el) {
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = stood.get(el) ?? el;
  Object.assign(el.style, { position: 'absolute', left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px`, height: `${offsetHeight}px`, margin: '0' });
 }
 // New tiles arrive one after another, a beat apart.
 const enterDelay = (i) => `${(i % STEP) * 30}ms`;

 // A photo's own shape, for the wall: width over height, 3:2 when unknown.
 const shape = (photo) => {
  const w = Number(photo.image?.width);
  const h = Number(photo.image?.height);
  return w > 0 && h > 0 ? Math.min(2.4, Math.max(0.5, w / h)) : 1.5;
 };
 // The first square is the large one once there are five, or when it's the only one (fixed by the count, not by what's loaded).
 const big = (i) => look.value === 'grid' && i === 0 && (laid.value >= 5 || laid.value === 1);
 const sizes = (i) => (big(i) ? '(min-width: 760px) 50vw, 100vw' : look.value === 'wall' ? '(min-width: 760px) 33vw, 50vw' : '(min-width: 760px) 25vw, 50vw');

 // ── The lightbox: a <dialog>, so focus stays inside and Esc closes it. ──
 const lightbox = computed(() => props.data.lightbox !== false && !canvas);
 const dialog = ref(null);
 const open = ref(false);
 const at = ref(0);
 let opener = null;
 const current = computed(() => shown.value[at.value] ?? null);
 // The big photo's box is sized from its width and height before it loads; a spinner shows until it has.
 const bigLoaded = ref(false);
 watch(current, () => (bigLoaded.value = false));
 const bigSize = computed(() => {
  const w = Number(current.value?.image?.width);
  const h = Number(current.value?.image?.height);
  return w > 0 && h > 0 ? { width: w, height: h } : { width: 1600, height: 1067 };
 });
 async function show(i, event) {
  if (!lightbox.value) return;
  event?.preventDefault();
  opener = event?.currentTarget ?? null;
  at.value = i;
  open.value = true;
  // Drawn first, so showModal finds the close button to focus.
  await nextTick();
  dialog.value?.showModal?.();
 }
 function close() {
  dialog.value?.close?.();
 }
 // The list changing under an open lightbox (Back, a lead arriving): keep
 // showing the same photo, or close if it's gone.
 watch(shown, (list, old) => {
  if (!open.value) return;
  const id = old?.[at.value]?.id;
  const i = list.findIndex((photo) => photo.id === id);
  if (i >= 0) at.value = i;
  else close();
 });
 function onClose() {
  open.value = false;
  opener?.focus?.();
  opener = null;
 }
 // Past the last photo that's in, the next ones are fetched first; it wraps round only once all are in.
 // Presses while the next ones are on their way are let go.
 let stepping = false;
 async function step(by) {
  if (stepping) return;
  if (by > 0 && at.value >= shown.value.length - 1 && !allIn.value) {
   stepping = true;
   try {
    await fetchTo(shown.value.length + 1);
   } finally {
    stepping = false;
   }
   if (at.value < shown.value.length - 1) {
    at.value += 1;
    return;
   }
   // Still on its way (or nothing came): stay put rather than wrap round.
   if (!allIn.value) return;
  }
  at.value = nwStep(at.value, by, shown.value.length);
 }
 function onKey(event) {
  if (event.key === 'ArrowRight') {
   event.preventDefault();
   step(1);
  } else if (event.key === 'ArrowLeft') {
   event.preventDefault();
   step(-1);
  }
 }
 // A swipe left or right on a phone steps too.
 let touchX = null;
 const onTouch = (event) => (touchX = event.changedTouches?.[0]?.clientX ?? null);
 function onSwipe(event) {
  const x = event.changedTouches?.[0]?.clientX;
  if (touchX === null || x === undefined) return;
  const dx = x - touchX;
  touchX = null;
  if (Math.abs(dx) > 48 && shown.value.length > 1) step(dx < 0 ? 1 : -1);
 }
 // A click on the dark around the photo (not the photo, a button or the words) closes it.
 const onBackdrop = (event) => {
  const t = event.target;
  if (t === dialog.value || t?.classList?.contains('nw-gal__stage') || t?.classList?.contains('nw-gal__boxtop')) close();
 };

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 // What a tile's link and the lightbox are called.
 const label = (photo) => photo.caption || photo.alt || photo.area?.name || 'Photo';
</script>

<template>
 <section class="tb-section nw-gal" :class="[`nw-gal--${look}`, { 'nw-gal--solo': laid === 1 }]" :hidden="!canvas && !pending && !photos.length ? true : undefined">
  <div class="tb-wrap">
   <header v-if="hasHead || chips" class="nw-gal__head">
    <div v-if="hasHead" class="nw-gal__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-gal__title" />
    </div>
    <nav v-if="chips" class="nw-gal__chips" aria-label="Photos by area">
     <NuxtLink :to="chipTo('')" class="nw-gal__chip" :aria-current="!known ? 'true' : undefined" @click="pick('', $event)">
      <span>{{ data.all_label || 'All' }}</span><span v-if="data.counts !== false" class="nw-gal__count">{{ allCount }}</span>
     </NuxtLink>
     <NuxtLink v-for="one in areas" :key="one.slug" :to="chipTo(one.slug)" class="nw-gal__chip" :aria-current="wanted === one.slug ? 'true' : undefined" @click="pick(one.slug, $event)">
      <span>{{ one.name }}</span><span v-if="data.counts !== false" class="nw-gal__count">{{ one.count }}</span>
     </NuxtLink>
    </nav>
   </header>

   <TransitionGroup v-if="photos.length || waiting" ref="listRef" tag="ul" name="nw-gal-t" class="nw-gal__photos" role="list" :aria-busy="pending && waiting ? 'true' : undefined" @before-leave="beforeLeave">
    <li v-for="(photo, i) in visible" :key="photo.id" class="nw-gal__photo" :class="{ 'nw-gal__photo--big': big(i) }" :style="{ ...(look === 'wall' ? { '--r': shape(photo) } : {}), '--in': enterDelay(i) }">
     <component
      :is="lightbox && photo.image ? 'a' : 'div'"
      class="nw-gal__open"
      :href="lightbox && photo.image ? photo.image.src : undefined"
      :aria-label="lightbox && photo.image ? `Open: ${label(photo)}` : undefined"
      @click="show(i, $event)"
     >
      <TbImage v-if="photo.image" :image="photo.image" :ratio="look === 'wall' ? String(shape(photo)) : '1 / 1'" :sizes="sizes(i)" class="nw-gal__image" />
      <span v-else class="nw-gal__blank" aria-hidden="true" />
     </component>
    </li>
    <li v-for="n in waiting" :key="`slot-${visible.length + n - 1}`" class="nw-gal__photo nw-gal__slot" :class="{ 'nw-gal__photo--big': big(visible.length + n - 1) }" :style="look === 'wall' ? { '--r': 1.5 } : undefined" aria-hidden="true">
     <span v-if="pending || n <= STEP" class="nw-gal__spin" />
    </li>
   </TransitionGroup>
   <noscript v-if="noscript" v-html="noscript" />
   <p v-if="!photos.length && !pending && canvas" class="nw-gal__empty">No photos in the collection yet. Publish a few and they show here.</p>

   <div v-if="hasMore" ref="sentinel" class="nw-gal__more">
    <p class="nw-gal__tally">{{ laid }} of {{ totalShown }} photos</p>
    <NuxtLink :to="moreTo" class="tb-button tb-button--outline nw-gal__morebtn" :aria-disabled="ready ? undefined : 'true'" :aria-busy="ready ? undefined : 'true'" @click="showMore">
     <span v-if="!ready" class="tb-button__icon tb-button__icon--arrow nw-gal__spin nw-gal__spin--btn" aria-hidden="true" />
     <svg v-else class="tb-button__icon tb-button__icon--arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in BUTTON_ICONS.arrow" :key="d" :d="d" /></svg>
     <span class="tb-spread" :data-spread="data.more_label || 'Show more photos'"><span class="tb-button__label">{{ data.more_label || 'Show more photos' }}</span></span>
    </NuxtLink>
   </div>
  </div>

  <dialog v-if="lightbox" ref="dialog" class="nw-gal__box" :aria-label="current ? label(current) : 'Photo'" :aria-describedby="current?.description ? 'nw-gal-desc' : undefined" @close="onClose" @keydown="onKey" @click="onBackdrop" @touchstart.passive="onTouch" @touchend="onSwipe">
   <template v-if="open && current">
    <div class="nw-gal__boxtop">
     <p class="nw-gal__boxat" aria-live="polite">{{ at + 1 }} / {{ slots }}</p>
     <button type="button" class="nw-gal__btn" aria-label="Close" autofocus @click="close">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
     </button>
    </div>
    <div class="nw-gal__stage">
     <button v-if="shown.length > 1" type="button" class="nw-gal__btn nw-gal__btn--prev" aria-label="Previous photo" @click="step(-1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" /></svg>
     </button>
     <div class="nw-gal__frame" :style="{ aspectRatio: `${bigSize.width} / ${bigSize.height}` }">
      <span v-if="!bigLoaded" class="nw-gal__spin nw-gal__spin--light" role="status" aria-label="Loading photo" />
      <img :key="current.id" :src="current.image.src" :alt="current.alt" :width="bigSize.width" :height="bigSize.height" class="nw-gal__big" :class="{ 'is-in': bigLoaded }" @load="bigLoaded = true" @error="bigLoaded = true" />
     </div>
     <button v-if="shown.length > 1" type="button" class="nw-gal__btn nw-gal__btn--next" aria-label="Next photo" @click="step(1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
     </button>
    </div>
    <div class="nw-gal__boxcap">
     <p class="nw-gal__boxline">
      <span v-if="current.area" class="nw-gal__tag">{{ current.area.name }}</span>
      <b v-if="current.caption">{{ current.caption }}</b>
     </p>
     <p v-if="current.description" id="nw-gal-desc" class="nw-gal__desc">{{ current.description }}</p>
     <p v-if="current.credit" class="nw-gal__credit">{{ current.credit }}</p>
    </div>
   </template>
  </dialog>
 </section>
</template>

<style>
 .nw-gal__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  margin-bottom: clamp(24px, 2.8vw, 32px);
 }

 .nw-gal__words .tb-heading {
  margin: 0;
 }

 .nw-gal__title {
  font-size: calc(clamp(30px, 3.2vw, 46px) * var(--site-heading-scale));
 }

 /* The same chips as the program index (/programs). */
 .nw-gal__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .nw-gal__chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--site-heading);
  text-decoration: none;
  white-space: nowrap;
  background: transparent;
 }

 .nw-gal__chip:hover {
  background: color-mix(in srgb, var(--site-heading) 8%, transparent);
 }

 .nw-gal__chip[aria-current='true'] {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .nw-gal__count {
  font-size: 0.75rem;
  opacity: 0.7;
 }

 .nw-gal__photos {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-gal__photo {
  position: relative;
  min-width: 0;
  overflow: hidden;
  border-radius: var(--site-radius);
  background: var(--site-surface);
 }

 .nw-gal__open {
  display: block;
  position: relative;
  width: 100%;
  height: 100%;
  color: inherit;
 }

 .nw-gal__open:focus-visible {
  outline: 3px solid var(--site-accent);
  outline-offset: -3px;
 }

 .nw-gal .nw-gal__image {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 .nw-gal__blank {
  display: block;
  aspect-ratio: 1;
  background: color-mix(in srgb, var(--site-heading) 10%, var(--site-surface));
 }

 /* ── Grid: square tiles four across, the first large. ── */
 .nw-gal--grid .nw-gal__photos {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
 }

 .nw-gal--grid .nw-gal__photo {
  aspect-ratio: 1;
 }

 .nw-gal--grid .nw-gal__photo--big {
  grid-column: span 2;
  grid-row: span 2;
 }

 .nw-gal--grid.nw-gal--solo .nw-gal__photo--big {
  grid-column: 1 / -1;
  grid-row: auto;
  aspect-ratio: 16 / 9;
 }

 .nw-gal[hidden] {
  display: none;
 }

 .nw-gal--grid .nw-gal__image {
  position: absolute;
  inset: 0;
  aspect-ratio: auto;
 }

 /* ── Wall: rows of photos at their own shape. ── */
 .nw-gal--wall .nw-gal__photos {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
 }

 .nw-gal--wall .nw-gal__photos::after {
  content: '';
  flex-grow: 999;
 }

 .nw-gal--wall .nw-gal__photo {
  flex-grow: var(--r);
  flex-basis: calc(var(--r) * 230px);
 }

 /* ── Squares waiting for their photo, and the spinner. ── */
 .nw-gal__slot {
  display: grid;
  place-items: center;
  background: color-mix(in srgb, var(--site-heading) 7%, var(--site-surface));
 }

 .nw-gal--wall .nw-gal__slot {
  aspect-ratio: var(--r);
 }

 .nw-gal__spin {
  box-sizing: border-box;
  width: 26px;
  height: 26px;
  border: 3px solid color-mix(in srgb, var(--site-heading) 22%, transparent);
  border-top-color: var(--site-accent);
  border-radius: 50%;
  animation: nw-gal-spin 0.8s linear infinite;
 }

 .nw-gal__spin--light {
  position: absolute;
  inset: 0;
  margin: auto;
  border-color: color-mix(in srgb, var(--site-dark-ink) 25%, transparent);
  border-top-color: var(--site-dark-ink);
 }

 /* The button's spinner sits where its arrow does, at the arrow's size. */
 .nw-gal__spin--btn {
  width: 1.1em;
  height: 1.1em;
  border-width: 2px;
  flex: none;
 }

 .nw-gal__morebtn[aria-disabled='true'] {
  cursor: progress;
 }

 @keyframes nw-gal-spin {
  to {
   transform: rotate(360deg);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-gal__spin {
   animation-duration: 2.4s;
  }
 }

 .nw-gal__empty {
  margin: 0;
  padding: 32px 0;
  color: var(--site-muted);
 }

 .nw-gal__more {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px 24px;
  margin-top: clamp(28px, 3vw, 40px);
 }

 .nw-gal__tally {
  margin: 0;
  font-size: 14px;
  color: var(--site-muted);
 }

 /* ── The lightbox. ── */
 .nw-gal__box {
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: color-mix(in srgb, var(--site-dark) 97%, transparent);
  color: var(--site-dark-ink);
 }

 .nw-gal__box[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
 }

 .nw-gal__box::backdrop {
  background: color-mix(in srgb, var(--site-dark) 70%, transparent);
 }

 .nw-gal__boxtop {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px clamp(14px, 2.4vw, 32px);
 }

 .nw-gal__boxat {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 14px;
  letter-spacing: 0.04em;
 }

 .nw-gal__stage {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 0;
  padding: 0 clamp(10px, 2vw, 22px);
 }

 /* The big photo's box: its own shape, as large as the stage allows, set before it loads. */
 .nw-gal__frame {
  grid-column: 2;
  position: relative;
  justify-self: center;
  align-self: center;
  max-width: 100%;
  max-height: 100%;
  height: 100%;
  min-height: 0;
 }

 .nw-gal__big {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 0.2s ease;
 }

 .nw-gal__big.is-in {
  opacity: 1;
 }

 .nw-gal__btn {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 2px solid color-mix(in srgb, var(--site-dark-ink) 60%, transparent);
  border-radius: var(--site-control-radius);
  background: transparent;
  color: var(--site-dark-ink);
  cursor: pointer;
 }

 .nw-gal__btn:hover,
 .nw-gal__btn:focus-visible {
  border-color: var(--site-dark-ink);
  background: var(--site-accent);
 }

 .nw-gal__btn svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
 }

 .nw-gal__btn--prev {
  grid-column: 1;
 }

 .nw-gal__btn--next {
  grid-column: 3;
 }

 .nw-gal__boxcap {
  display: grid;
  justify-items: center;
  gap: 8px;
  min-height: 64px;
  padding: 12px 20px 22px;
  font-size: 15px;
  text-align: center;
 }

 .nw-gal__boxcap p {
  margin: 0;
 }

 .nw-gal__boxline {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px 14px;
 }

 .nw-gal__boxline:empty {
  display: none;
 }

 .nw-gal__desc {
  max-width: 62ch;
  font-size: 16px;
  line-height: 1.5;
  color: color-mix(in srgb, var(--site-dark-ink) 86%, transparent);
 }

 .nw-gal__boxcap b {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 18px;
 }

 .nw-gal__tag {
  padding: 5px 9px;
  border: 1px solid color-mix(in srgb, var(--site-dark-ink) 45%, transparent);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
 }

 .nw-gal__credit {
  font-size: 13px;
  color: color-mix(in srgb, var(--site-dark-ink) 72%, transparent);
 }

 /* ── Tiles coming and going: a chip pick, or more loading. ── */
 .nw-gal__photos {
  position: relative;
 }

 .nw-gal-t-enter-active {
  transition:
   opacity 0.36s ease var(--in, 0ms),
   transform 0.36s cubic-bezier(0.2, 0.7, 0.2, 1) var(--in, 0ms);
 }

 .nw-gal-t-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.98);
 }

 .nw-gal-t-leave-active {
  z-index: 0;
  pointer-events: none;
  transition:
   opacity 0.22s ease,
   transform 0.22s ease;
 }

 .nw-gal-t-leave-to {
  opacity: 0;
  transform: scale(0.94);
 }

 .nw-gal-t-move {
  transition: transform 0.42s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-gal-t-enter-active,
  .nw-gal-t-leave-active,
  .nw-gal-t-move {
   transition: none;
  }
 }

 /* ── A phone: two across, the large one full width; arrows under the photo. ── */
 @media (max-width: 759px) {
  .nw-gal--grid .nw-gal__photos {
   grid-template-columns: 1fr 1fr;
  }

  .nw-gal--grid .nw-gal__photo--big {
   grid-column: 1 / -1;
   grid-row: auto;
  }

  .nw-gal__chips {
   flex-wrap: nowrap;
   overflow-x: auto;
   width: 100%;
   padding-bottom: 4px;
   scrollbar-width: none;
  }

  .nw-gal--wall .nw-gal__photo {
   flex-basis: calc(var(--r) * 140px);
  }

  .nw-gal__stage {
   grid-template-columns: 1fr 1fr;
   grid-template-rows: minmax(0, 1fr) auto;
   padding: 0 10px;
  }

  .nw-gal__frame {
   grid-column: 1 / -1;
   grid-row: 1;
  }

  .nw-gal__btn--prev,
  .nw-gal__btn--next {
   grid-row: 2;
   grid-column: auto;
   justify-self: center;
  }
 }

</style>
