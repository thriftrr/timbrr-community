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
 const picked = ref('');
 const wanted = computed(() => (canvas ? picked.value : String(route.query.area ?? '').toLowerCase()));

 // The areas and their counts: one entry is enough to ask for them.
 const opts = canvas ? null : await useEntries(() => ({ ...base.value, limit: 1, show: [] }), { field: 'options' });
 const ORDER = ['bouldering', 'auto-belay', 'training', 'classes', 'events', 'the-gym', 'outdoors'];
 const siteAreas = computed(() => nwFacetAreas(opts?.facets.value?.area, ORDER));
 const pickedId = computed(() => siteAreas.value.find((one) => one.slug === wanted.value)?.id ?? '');
 const answers = computed(() => (pickedId.value ? { area: pickedId.value } : {}));

 const { entries, total, more, pending, standIn } = await useEntries(base, { field: 'source', answers });
 // Lead photos on their own, so one past the first page still comes first.
 const leadList = canvas ? null : await useEntries(() => ({ ...base.value, limit: 12, filters: [...(base.value.filters ?? []), { field: 'lead', op: 'eq', value: 'true' }] }), { field: 'leads', answers });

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
 const shown = computed(() => (canvas ? nwInArea(photos.value, known.value ? wanted.value : '') : photos.value));
 const allCount = computed(() => (canvas ? photos.value.length : known.value ? areas.value.reduce((sum, one) => sum + one.count, 0) : Math.max(total.value, photos.value.length)));
 const chipTo = (slug) => ({ query: { ...route.query, area: slug || undefined, more: undefined } });
 const pick = (slug, event) => {
  if (canvas) {
   event.preventDefault();
   picked.value = slug;
  }
  extra.value = 0;
 };
 const chips = computed(() => props.data.chips !== false && areas.value.length > 1);

 // The first `first` photos, then twelve more a click. The button is a link
 // to ?more=n, so with scripts off the server draws that many.
 const first = computed(() => Math.min(50, Math.max(4, Number(props.data.first) || 13)));
 const STEP = 12;
 const asked = Math.max(0, Math.min(40, Number.parseInt(String(route.query.more ?? '0'), 10) || 0));
 const extra = ref(canvas ? 0 : asked);
 const limit = computed(() => first.value + extra.value * STEP);
 // How many photos there are to show: the site's total (filtered by the pick), plus leads it pulled forward.
 const totalShown = computed(() => (canvas ? shown.value.length : Math.max(total.value, shown.value.length)));
 const loadedAll = computed(() => canvas || entries.value.length >= total.value);
 // Fetch pages until `limit` photos are in (or there are no more).
 async function fill() {
  for (let guard = 0; guard < 8 && !loadedAll.value && shown.value.length < limit.value; guard += 1) {
   const before = entries.value.length;
   await more();
   if (entries.value.length === before) break;
  }
 }
 if (!canvas && extra.value) await fill();
 const visible = computed(() => shown.value.slice(0, limit.value));
 const hasMore = computed(() => visible.value.length < shown.value.length || !loadedAll.value);
 const moreTo = computed(() => ({ query: { ...route.query, more: String(extra.value + 1) } }));
 async function showMore(event) {
  event.preventDefault();
  if (canvas) return;
  extra.value += 1;
  await fill();
 }

 const LOOKS = ['grid', 'wall'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'grid'));
 // A photo's own shape, for the wall: width over height, 3:2 when unknown.
 const shape = (photo) => {
  const w = Number(photo.image?.width);
  const h = Number(photo.image?.height);
  return w > 0 && h > 0 ? Math.min(2.4, Math.max(0.5, w / h)) : 1.5;
 };
 const big = (i) => look.value === 'grid' && i === 0 && (visible.value.length >= 5 || visible.value.length === 1);
 const sizes = (i) => (big(i) ? '(min-width: 760px) 50vw, 100vw' : look.value === 'wall' ? '(min-width: 760px) 33vw, 50vw' : '(min-width: 760px) 25vw, 50vw');

 // ── The lightbox: a <dialog>, so focus stays inside and Esc closes it. ──
 const lightbox = computed(() => props.data.lightbox !== false && !canvas);
 const dialog = ref(null);
 const open = ref(false);
 const at = ref(0);
 let opener = null;
 const current = computed(() => shown.value[at.value] ?? null);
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
 function onClose() {
  open.value = false;
  opener?.focus?.();
  opener = null;
 }
 const step = (by) => (at.value = nwStep(at.value, by, shown.value.length));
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
 <section class="tb-section nw-gal" :class="[`nw-gal--${look}`, { 'nw-gal--solo': visible.length === 1 }]" :hidden="!canvas && !pending && !photos.length ? true : undefined">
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

   <ul v-if="visible.length" class="nw-gal__photos" role="list">
    <li v-for="(photo, i) in visible" :key="photo.id" class="nw-gal__photo" :class="{ 'nw-gal__photo--big': big(i) }" :style="look === 'wall' ? { '--r': shape(photo) } : undefined">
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
   </ul>
   <p v-else-if="!pending && canvas" class="nw-gal__empty">No photos in the collection yet. Publish a few and they show here.</p>

   <div v-if="hasMore" class="nw-gal__more">
    <p class="nw-gal__tally">{{ visible.length }} of {{ totalShown }} photos</p>
    <NuxtLink :to="moreTo" class="tb-button tb-button--outline" @click="showMore">
     <svg class="tb-button__icon tb-button__icon--arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in BUTTON_ICONS.arrow" :key="d" :d="d" /></svg>
     <span class="tb-button__label">{{ data.more_label || 'Show more photos' }}</span>
    </NuxtLink>
   </div>
  </div>

  <dialog v-if="lightbox" ref="dialog" class="nw-gal__box" :aria-label="current ? label(current) : 'Photo'" @close="onClose" @keydown="onKey" @click="onBackdrop" @touchstart.passive="onTouch" @touchend="onSwipe">
   <template v-if="open && current">
    <div class="nw-gal__boxtop">
     <p class="nw-gal__boxat" aria-live="polite">{{ at + 1 }} / {{ shown.length }}</p>
     <button type="button" class="nw-gal__btn" aria-label="Close" autofocus @click="close">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
     </button>
    </div>
    <div class="nw-gal__stage">
     <button v-if="shown.length > 1" type="button" class="nw-gal__btn nw-gal__btn--prev" aria-label="Previous photo" @click="step(-1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" /></svg>
     </button>
     <img :key="current.id" :src="current.image.src" :alt="current.alt" class="nw-gal__big" />
     <button v-if="shown.length > 1" type="button" class="nw-gal__btn nw-gal__btn--next" aria-label="Next photo" @click="step(1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
     </button>
    </div>
    <p class="nw-gal__boxcap">
     <span v-if="current.area" class="nw-gal__tag">{{ current.area.name }}</span>
     <b v-if="current.caption">{{ current.caption }}</b>
     <span v-if="current.credit" class="nw-gal__credit">{{ current.credit }}</span>
    </p>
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
  outline: 3px solid var(--site-link);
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
  background: rgb(30 24 26 / 0.96);
  color: #fff;
 }

 .nw-gal__box[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
 }

 .nw-gal__box::backdrop {
  background: rgb(30 24 26 / 0.6);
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

 .nw-gal__big {
  grid-column: 2;
  justify-self: center;
  max-width: 100%;
  max-height: 100%;
  min-height: 0;
  object-fit: contain;
 }

 .nw-gal__btn {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 2px solid rgb(255 255 255 / 0.6);
  border-radius: var(--site-control-radius);
  background: transparent;
  color: #fff;
  cursor: pointer;
 }

 .nw-gal__btn:hover,
 .nw-gal__btn:focus-visible {
  border-color: #fff;
  background: var(--site-link);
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
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px 14px;
  min-height: 64px;
  margin: 0;
  padding: 12px 20px 20px;
  font-size: 15px;
  text-align: center;
 }

 .nw-gal__boxcap b {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 18px;
 }

 .nw-gal__tag {
  padding: 5px 9px;
  border: 1px solid rgb(255 255 255 / 0.45);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
 }

 .nw-gal__credit {
  color: rgb(255 255 255 / 0.7);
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

  .nw-gal__big {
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
