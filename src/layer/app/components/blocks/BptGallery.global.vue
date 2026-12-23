<script setup>
 // Bar Pool Tables' photo prints (blocks/bpt_gallery.js): a table's photos,
 // each in a thin mat, laid out like prints on a table.
 //
 // "One large" sets the first photo big and the rest as small 4:3 prints. A
 // phone gets the large one full width and the prints three across under it.
 // From 900px they share one ten-column grid: the large print takes six
 // columns and three rows, the small ones two columns each, so six of them
 // stand beside it in a block two wide and exactly as tall as it is, and any
 // more run on underneath five across at the same size. The small prints sit
 // a hair off straight, as laid down by hand. "Even grid" is every photo the
 // same size, two then three across, each with its caption.
 //
 // Photo shape: 4:3 crops about the focal point. "Whole photo" never crops:
 // the large print keeps its own shape, and a print in the even grid shows
 // whole inside its 4:3 frame. Small prints beside the large one stay 4:3.
 //
 // A print is a link to its full picture, so it works with scripts off. With
 // them on it opens large in a <dialog> on night felt: focus stays inside,
 // Esc closes, the arrow keys, the buttons or a swipe step through the
 // others, the caption and "3 of 6" are read out as they change, the page
 // behind doesn't scroll, and focus goes back to the print.
 //
 // On the site a row with no photo is left out, and with no photos at all
 // the block draws nothing. In the studio's editor nothing opens: every row
 // shows, each photo a TbImage to click, and an empty block shows where the
 // prints will go.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const layout = computed(() => (props.data.layout === 'grid' ? 'grid' : 'lead'));
 const natural = computed(() => props.data.ratio === 'natural');
 const hasSrc = (item) => Boolean(safeSrc(item?.image?.src));
 // What's drawn: every row in the editor, the rows with a photo on the site.
 const shown = computed(() => (props.data.images ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasSrc(item)));
 const total = computed(() => shown.value.length);
 // An empty block in the editor: blank prints, to show the layout.
 const blanks = computed(() => (canvas && !total.value ? (layout.value === 'lead' ? 7 : 3) : 0));
 const countTag = computed(() => (props.data.count_tag !== false && total.value ? `${total.value} ${total.value === 1 ? 'photo' : 'photos'}` : ''));

 const isLead = (at) => layout.value === 'lead' && at === 0;
 // A link has to say what it opens: the photo's own description, else its caption.
 const altFor = (item, at) => String(item.image?.alt ?? '').trim() || String(item.caption ?? '').trim() || `Photo ${at + 1} of ${total.value}`;
 // "Whole photo" leaves out a crop zoom kept from before.
 const photo = (item, at) => ({ ...item.image, alt: altFor(item, at), ...(natural.value ? { zoom: undefined } : {}) });
 const ratioFor = (item, at) => (isLead(at) && natural.value && hasSrc(item) ? 'auto' : '4 / 3');
 const sizesFor = (at) => {
  if (layout.value === 'grid') return '(min-width: 1120px) 360px, (min-width: 640px) 33vw, 50vw';
  return isLead(at) ? '(min-width: 1120px) 680px, (min-width: 900px) 60vw, 100vw' : '(min-width: 1120px) 220px, (min-width: 900px) 20vw, (min-width: 640px) 25vw, 33vw';
 };
 const captioned = (at) => layout.value === 'grid' || at === 0;
 const opens = (item) => !canvas && hasSrc(item);

 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
 const viewerName = computed(() => [props.data.headline, props.data.headline_em].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ') || 'Photos');

 // ── A print opened large ──
 const dialog = ref(null);
 const open = ref(false);
 const at = ref(0);
 const current = computed(() => (open.value ? (shown.value[at.value] ?? null) : null));
 const large = computed(() => (current.value ? { ...current.value.item.image, alt: altFor(current.value.item, at.value), zoom: undefined } : null));
 let opener = null;
 let overflowWas = null;

 async function show(position, event) {
  if (canvas || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) gets the photo itself.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  opener = event.currentTarget;
  at.value = position;
  open.value = true;
  // Drawn first, so showModal finds the Close button to focus.
  await nextTick();
  if (!dialog.value || dialog.value.open) return;
  dialog.value.showModal();
  overflowWas = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
 }
 function unlock() {
  if (overflowWas === null) return;
  document.documentElement.style.overflow = overflowWas;
  overflowWas = null;
 }
 function close() {
  dialog.value?.close();
 }
 function onClose() {
  open.value = false;
  unlock();
  opener?.focus?.();
  opener = null;
 }
 // A press on the dark around the card (the dialog's own box is the card's).
 const onBackdrop = (event) => {
  if (event.target === dialog.value) close();
 };
 // Round and round: after the last comes the first.
 function step(by) {
  if (total.value < 2) return;
  at.value = (at.value + by + total.value) % total.value;
 }
 function onKey(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (move) {
   event.preventDefault();
   step(move);
  } else if (event.key === 'Home' || event.key === 'End') {
   event.preventDefault();
   at.value = event.key === 'Home' ? 0 : total.value - 1;
  }
 }
 // A swipe across the photo: mostly sideways, and far enough to be meant.
 let touch = null;
 function onTouchStart(event) {
  const point = event.changedTouches?.[0];
  touch = point && event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
 }
 function onTouchEnd(event) {
  const point = event.changedTouches?.[0];
  if (!touch || !point) return;
  const dx = point.clientX - touch.x;
  const dy = point.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
 }
 // A photo taken away while the viewer is open (it can't be on the site, but nothing should break).
 watch(total, (count) => {
  if (at.value >= count) at.value = Math.max(0, count - 1);
 });
 onBeforeUnmount(unlock);
</script>

<template>
 <BptKitBlock v-if="canvas || total" class="bpt-gl" :class="[`bpt-gl--${layout}`, natural ? 'bpt-gl--natural' : 'bpt-gl--cover', { 'bpt-gl--single': total === 1 }]">
  <div class="bpt-wrap">
   <div v-if="hasHead || countTag" class="bpt-gl-top">
    <header v-if="hasHead" class="bpt-head bpt-gl-head">
     <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
     <h2 v-if="hasHeadline" class="bpt-h2">
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
     </h2>
     <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
    </header>
    <p v-if="countTag" class="bpt-tag bpt-gl-count" data-bpt-pop>{{ countTag }}</p>
   </div>

   <ul v-if="total" class="bpt-gl-list" role="list">
    <li v-for="({ item, index }, position) in shown" :key="index" class="bpt-gl-item" :class="{ 'bpt-gl-item--lead': isLead(position) }" data-bpt-rise :style="{ '--i': Math.min(position, 9) }">
     <figure class="bpt-gl-fig">
      <component
       :is="opens(item) ? 'a' : 'div'"
       class="bpt-well bpt-gl-well"
       :href="opens(item) ? safeSrc(item.image.src) : undefined"
       :aria-haspopup="opens(item) ? 'dialog' : undefined"
       v-on="opens(item) ? { click: (event) => show(position, event) } : {}"
      >
       <span class="bpt-gl-ph">
        <TbImage :image="photo(item, position)" :field="`images.${index}.image`" :ratio="ratioFor(item, position)" :sizes="sizesFor(position)" />
       </span>
      </component>
      <TbText v-if="captioned(position) && shows(`images.${index}.caption`, item.caption)" :data="data" :field="`images.${index}.caption`" tag="figcaption" class="bpt-gl-cap" />
     </figure>
    </li>
   </ul>

   <!-- The studio's editor, before any photo: where the prints will go -->
   <template v-else>
    <ul class="bpt-gl-list" role="presentation" aria-hidden="true">
     <li v-for="n in blanks" :key="n" class="bpt-gl-item" :class="{ 'bpt-gl-item--lead': isLead(n - 1) }">
      <div class="bpt-gl-fig"><div class="bpt-well bpt-gl-well"><span class="bpt-gl-ph bpt-gl-ph--blank"></span></div></div>
     </li>
    </ul>
    <p class="bpt-gl-hint">Add this table’s photos in the panel. The first one is the large print.</p>
   </template>
  </div>

  <dialog v-if="!canvas && total" ref="dialog" class="bpt-felt bpt-gl-view" :aria-label="viewerName" @close="onClose" @click="onBackdrop" @keydown="onKey">
   <div v-if="current" class="bpt-gl-view__card">
    <div class="bpt-gl-view__bar">
     <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
     <p class="bpt-gl-view__count" aria-live="polite" aria-atomic="true">{{ at + 1 }} of {{ total }}</p>
     <button type="button" class="bpt-btn bpt-btn--ghost bpt-gl-view__x" autofocus @click="close">Close</button>
    </div>
    <div class="bpt-well bpt-gl-view__well" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
     <TbImage :key="at" :image="large" ratio="auto" eager sizes="(min-width: 1120px) 1060px, 100vw" />
    </div>
    <div class="bpt-gl-view__foot">
     <p class="bpt-gl-view__cap" aria-live="polite">{{ current.item.caption }}</p>
     <div v-if="total > 1" class="bpt-gl-view__nav">
      <button type="button" class="bpt-btn bpt-btn--ghost bpt-gl-view__go" @click="step(-1)">
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
       <span>Previous</span>
      </button>
      <button type="button" class="bpt-btn bpt-btn--ghost bpt-gl-view__go" @click="step(1)">
       <span>Next</span>
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
     </div>
    </div>
   </div>
  </dialog>
 </BptKitBlock>
</template>

<style>
 /* ── The head, and how many photos ── */
 .bpt-gl-top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  margin-bottom: clamp(24px, 3vw, 40px);
 }

 .bpt-gl .bpt-gl-head {
  margin-bottom: 0;
 }

 .bpt-gl-count {
  flex: none;
  margin: 0 0 4px;
 }

 /* ── The prints ── */
 .bpt-gl-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-gl--grid .bpt-gl-list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 12px;
 }

 .bpt-gl-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
 }

 .bpt-gl-item--lead {
  grid-column: 1 / -1;
 }

 .bpt-gl-fig {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  margin: 0;
 }

 /* A small print's mat is thinner than the kit's. */
 .bpt-gl .bpt-gl-well {
  display: block;
  padding: 4px;
  border-radius: calc(var(--bpt-r-thumb) + 4px);
  color: inherit;
  text-decoration: none;
 }

 a.bpt-gl-well {
  cursor: zoom-in;
 }

 .bpt-gl-ph {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  border-radius: var(--bpt-r-thumb);
  overflow: hidden;
  background: var(--bpt-sunk);
 }

 /* Cropped to the frame, never stretched. */
 .bpt-gl .bpt-gl-ph .tb-image {
  width: 100%;
  height: 100%;
  border-radius: 0;
  object-fit: cover;
 }

 /* Whole photo, in the even grid: all of it, inside its 4:3 frame. */
 .bpt-gl--grid.bpt-gl--natural .bpt-gl-ph .tb-image {
  object-fit: contain;
 }

 /* The large print: the kit's mat. */
 .bpt-gl .bpt-gl-item--lead .bpt-gl-well {
  padding: 6px;
  border-radius: calc(var(--bpt-r-card) + 6px);
 }

 .bpt-gl-item--lead .bpt-gl-ph {
  border-radius: var(--bpt-r-card);
 }

 /* Whole photo: the large print at its own shape. A very tall one stops
    short of the screen's height and shows whole inside that. */
 .bpt-gl--lead.bpt-gl--natural .bpt-gl-item--lead .bpt-gl-ph:not(.bpt-gl-ph--blank) {
  aspect-ratio: auto;
 }

 .bpt-gl--lead.bpt-gl--natural .bpt-gl-item--lead .bpt-gl-ph .tb-image {
  height: auto;
  max-height: min(86vh, 860px);
  object-fit: contain;
 }

 /* No photo yet, in the studio's editor. */
 .bpt-gl-ph .tb-image--empty,
 .bpt-gl-ph--blank {
  background: var(--bpt-sunk);
 }

 .bpt-gl-ph .tb-image__hint {
  color: var(--bpt-muted);
 }

 .bpt-gl-well:has(.bpt-gl-ph--blank) {
  border-style: dashed;
  border-color: var(--bpt-line-strong);
 }

 a.bpt-gl-well:hover {
  border-color: var(--bpt-line-strong);
 }

 .bpt-gl-cap {
  display: block;
  margin-top: 10px;
  padding-inline: 4px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
  overflow-wrap: break-word;
 }

 .bpt-gl-hint {
  margin: 16px 0 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── A print opened large: the same print, on felt ── */
 .bpt-gl-view {
  width: min(calc(100% - 24px), 1100px);
  max-width: none;
  max-height: calc(100dvh - 24px);
  padding: 0;
  border: 0;
  border-radius: calc(var(--bpt-r-card) + 6px);
  overflow: auto;
  overscroll-behavior: contain;
 }

 .bpt-gl-view::backdrop {
  background: color-mix(in srgb, var(--bpt-felt, CanvasText) 78%, transparent);
 }

 .bpt-gl-view__card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
 }

 .bpt-gl-view__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-left: 6px;
 }

 .bpt-gl-view__count {
  flex: 1;
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--bpt-brass);
 }

 .bpt-gl-view .bpt-gl-view__x {
  min-height: 44px;
  padding: 0 18px;
  font-size: var(--bpt-t-sm);
 }

 /* The photo whole, whatever its shape, inside what the screen has left. */
 .bpt-gl-view__well {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 160px;
  touch-action: pan-y pinch-zoom;
 }

 .bpt-gl-view .bpt-gl-view__well .tb-image {
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: calc(100dvh - 232px);
  margin-inline: auto;
  object-fit: contain;
  background-color: var(--bpt-felt-raised);
 }

 .bpt-gl-view__foot {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 6px 4px;
 }

 .bpt-gl-view__cap {
  margin: 0;
  min-height: 1.45em;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.45;
  color: var(--bpt-felt-ink);
  text-wrap: pretty;
 }

 .bpt-gl-view__nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
 }

 .bpt-gl-view .bpt-gl-view__go {
  min-height: 48px;
  padding: 0 18px;
 }

 .bpt .bpt-gl-view .bpt-btn:focus-visible {
  outline-color: var(--bpt-brass);
  outline-offset: 3px;
 }

 /* ── Motion: the viewer fades and settles in, a new photo fades up, and a
    print answers the pointer. None of it for less motion. ── */
 @media (prefers-reduced-motion: no-preference) {
  .bpt-gl-view[open] {
   animation: bpt-gl-in 0.3s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-gl-view[open]::backdrop {
   animation: bpt-gl-fade 0.3s ease;
  }

  .bpt-gl-view__well .tb-image {
   animation: bpt-gl-fade 0.25s ease;
  }

  .bpt-gl-well {
   transition:
    transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
    border-color 0.2s ease;
  }

  .bpt-gl-ph .tb-image {
   transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  a.bpt-gl-well:hover .bpt-gl-ph .tb-image {
   transform: scale(1.03);
  }
 }

 @keyframes bpt-gl-in {
  from {
   opacity: 0;
   transform: scale(0.96);
  }
 }

 @keyframes bpt-gl-fade {
  from {
   opacity: 0;
  }
 }

 /* ── Wider ── */
 @media (min-width: 640px) {
  .bpt-gl-list {
   grid-template-columns: repeat(4, minmax(0, 1fr));
   gap: 12px;
  }

  .bpt-gl--grid .bpt-gl-list {
   grid-template-columns: repeat(3, minmax(0, 1fr));
   gap: 28px 16px;
  }

  .bpt-gl-view__card {
   gap: 14px;
   padding: 16px;
  }

  .bpt-gl-view__foot {
   flex-direction: row;
   align-items: center;
   justify-content: space-between;
   gap: 24px;
  }

  .bpt-gl-view__nav {
   flex: none;
   grid-template-columns: repeat(2, auto);
  }

  .bpt-gl-view .bpt-gl-view__well .tb-image {
   max-height: calc(100dvh - 196px);
  }
 }

 /* Prints on a table: the large one takes six of ten columns and three
    rows; the small ones, two columns each, stand two wide beside it and
    run on five across beneath. */
 @media (min-width: 900px) {
  .bpt-gl--lead .bpt-gl-list {
   grid-template-columns: repeat(10, minmax(0, 1fr));
   gap: 16px;
  }

  .bpt-gl--lead .bpt-gl-item {
   grid-column: span 2;
  }

  .bpt-gl--lead .bpt-gl-item--lead {
   grid-column: span 6;
   grid-row: span 3;
  }

  /* Cropped 4:3: the large print grows the little it takes to end level
     with the third row of small ones (the photo fills it, still cropped). */
  .bpt-gl--lead.bpt-gl--cover .bpt-gl-item--lead .bpt-gl-well {
   display: flex;
   flex: 1 1 auto;
   flex-direction: column;
  }

  .bpt-gl--lead.bpt-gl--cover .bpt-gl-item--lead .bpt-gl-ph {
   flex: 1 1 auto;
  }

  .bpt-gl--lead.bpt-gl--cover .bpt-gl-item--lead .bpt-gl-ph .tb-image {
   position: absolute;
   inset: 0;
  }

  /* One photo: a single print, not a banner. */
  .bpt-gl--single .bpt-gl-list {
   grid-template-columns: minmax(0, 820px);
  }

  .bpt-gl--single .bpt-gl-item--lead {
   grid-column: 1 / -1;
   grid-row: auto;
  }

  /* Laid down by hand: each small print a hair off straight, and straight
     again under the pointer or the keyboard. */
  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead):nth-child(4n + 2) .bpt-gl-well {
   transform: rotate(-0.7deg);
  }

  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead):nth-child(4n + 3) .bpt-gl-well {
   transform: rotate(0.5deg);
  }

  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead):nth-child(4n) .bpt-gl-well {
   transform: rotate(0.8deg);
  }

  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead):nth-child(4n + 1) .bpt-gl-well {
   transform: rotate(-0.4deg);
  }

  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead) a.bpt-gl-well:hover,
  .bpt-gl--lead .bpt-gl-item:not(.bpt-gl-item--lead) a.bpt-gl-well:focus-visible {
   transform: none;
  }
 }
</style>
