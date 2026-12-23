<script setup>
 // Bar Pool Tables' sold archive (blocks/bpt_sold_wall.js). A night-felt head:
 // how many tables have sold as one big number, then a bar for each size under
 // a hairline, each bar as wide as its share of the counts. Under it, on the
 // page's own ground, a wall of the most recent sold tables.
 //
 // A bar is a button that narrows the wall to its size (pressed again, every
 // tile is back); the line over the wall says how many show, and "Show all"
 // appears while it's narrowed. A tile is a link to its photo, so it works
 // with scripts off; with them on it opens large in a <dialog> (focus stays
 // inside, Esc closes, the page behind doesn't scroll, focus goes back to the
 // tile). A tile with no photo is an empty well and doesn't open.
 //
 // The head is the showpiece: the rail's sights, the number at its largest in
 // brass with its label in the italic beside it, and bars whose tracks are
 // cloth. A tile is a print in a thin mat, rubber-stamped SOLD across its
 // corner; opened large it is the same print on felt.
 //
 // Motion (only where script runs and less motion wasn't asked for, never on
 // the canvas): once the head is seen the number counts up from 0, the bars
 // grow from the left in turn and their counts fade in after; once the wall
 // itself is seen (it is watched apart from the head, which is seen first)
 // the tiles rise in a stagger and SOLD is thumped onto each just after it
 // lands; a press on a bar brings the tiles it leaves in with a fade; a tile
 // opened large scales in.
 //
 // In the studio's editor nothing opens, narrows or locks: the bars are plain
 // rows and every tile shows, so their words can be typed in place.
 //
 // The shares, the count line and the viewer's line are in
 // app/utils/bpt-sold-wall.js.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const uid = useId();

 const level = computed(() => (props.data.level === 'h2' ? 'h2' : 'h1'));
 const tiles = computed(() => props.data.tiles ?? []);
 // On the site a bar with neither a label nor a count is left out.
 const bars = computed(() => bptSwBars(props.data.bars).filter((bar) => canvas || bar.label || bar.count));
 const hasNumber = computed(() => shows('number', props.data.number) || shows('number_label', props.data.number_label));

 // ── Narrowing the wall by a bar ──
 const picked = ref('');
 const pickedBar = computed(() => (canvas ? null : (bars.value.find((bar) => bar.key && bar.key === bptSwNorm(picked.value)) ?? null)));
 const pickable = (bar) => !canvas && tiles.value.length > 0 && Boolean(bar.key);
 const shown = computed(() => bptSwShown(tiles.value, pickedBar.value?.label ?? '', props.data.bars));
 const countLine = computed(() => bptSwCountLine({ all: props.data.count_all, some: props.data.count_some }, { shown: shown.value.length, total: tiles.value.length, group: pickedBar.value?.label ?? '' }));
 const showAll = computed(() => bptSwFill(props.data.show_all || 'Show all {total}', { n: tiles.value.length, total: tiles.value.length, group: pickedBar.value?.label ?? '' }));

 const wall = ref(null);
 const count = ref(null);
 const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function toggle(bar) {
  const off = pickedBar.value?.index === bar.index;
  swapped.value = true;
  picked.value = off ? '' : bar.label;
  // The wall is under the head: bring it up when most of it is out of sight.
  const top = wall.value?.getBoundingClientRect().top ?? 0;
  if (!off && top > window.innerHeight * 0.6) wall.value.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
 }
 async function reset() {
  swapped.value = true;
  picked.value = '';
  // The button that was pressed is gone: the count line takes the focus.
  await nextTick();
  count.value?.focus({ preventScroll: true });
 }

 // ── Motion ──
 // The wall counts as seen on the canvas, after a press on a bar, and where
 // nothing can watch it.
 const lead = ref(null);
 const wallSeen = ref(Boolean(canvas));
 const swapped = ref(false);
 let wallWatcher = null;
 let stops = [];
 onMounted(() => {
  if (canvas) return;
  if (!wall.value || typeof IntersectionObserver === 'undefined') wallSeen.value = true;
  else {
   wallWatcher = new IntersectionObserver(
    (entries) => {
     if (!entries.some((entry) => entry.isIntersecting)) return;
     wallSeen.value = true;
     wallWatcher?.disconnect();
    },
    { rootMargin: '0px 0px -8% 0px' },
   );
   wallWatcher.observe(wall.value);
  }
  // The big number counts up once, holding its width so its label stays put.
  const number = lead.value?.querySelector('.bpt-sw-num__n');
  if (!number || !bptMoves()) return;
  stops.push(
   bptWhenSeen(lead.value.closest('.bpt-k'), () => {
    number.style.minWidth = `${Math.ceil(number.getBoundingClientRect().width)}px`;
    stops.push(bptCountUp(number, { duration: 1400, delay: 200 }));
    const timer = setTimeout(() => (number.style.minWidth = ''), 2200);
    stops.push(() => {
     clearTimeout(timer);
     number.style.minWidth = '';
    });
   }),
  );
 });
 onBeforeUnmount(() => {
  wallWatcher?.disconnect();
  stops.forEach((stop) => stop());
  stops = [];
 });

 // ── A tile opened large ──
 const dialog = ref(null);
 const open = ref(false);
 const at = ref(-1);
 const current = computed(() => (open.value ? (tiles.value[at.value] ?? null) : null));
 const photo = (tile) => (safeSrc(tile?.image?.src) ? { ...tile.image, alt: String(tile.image.alt ?? '').trim() || String(tile.name ?? '').trim() } : null);
 const opens = (tile) => !canvas && Boolean(photo(tile));

 // "Order one like it": the wall's words and the tile's own link. On the
 // canvas it shows (not a link) wherever both are filled.
 const NuxtLink = resolveComponent('NuxtLink');
 const orders = (tile) => hasWords(props.data.order_label) && Boolean(safeHref(tile?.order_to));
 function orderLink(tile) {
  const href = safeHref(tile?.order_to);
  if (!href || canvas) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href };
 }
 let opener = null;
 let overflowWas = null;

 async function show(index, event) {
  if (canvas || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) gets the photo itself.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  opener = event.currentTarget;
  at.value = index;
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
 onBeforeUnmount(unlock);
</script>

<template>
 <BptKitBlock pad="none" class="bpt-sw">
  <div class="bpt-felt bpt-sw-head">
   <div class="bpt-wrap bpt-sw-head__in">
    <div ref="lead" class="bpt-sw-lead">
     <span class="bpt-sights" aria-hidden="true"><i /><i /><i /></span>
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
     <component :is="level" v-if="hasNumber" class="bpt-sw-num" data-bpt-rise :style="{ '--i': 1 }">
      <TbText v-if="shows('number', data.number)" :data="data" field="number" class="bpt-sw-num__n" />
      <TbText v-if="shows('number_label', data.number_label)" :data="data" field="number_label" class="bpt-em bpt-sw-num__l" />
     </component>
     <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede bpt-sw-lede" data-bpt-rise :style="{ '--i': 3 }" />
    </div>

    <div v-if="bars.length || shows('bars_heading', data.bars_heading)" class="bpt-sw-sizes">
     <TbText v-if="shows('bars_heading', data.bars_heading)" :id="`${uid}-bars`" :data="data" field="bars_heading" tag="p" class="bpt-meta" data-bpt-rise :style="{ '--i': 2 }" />
     <ul v-if="bars.length" class="bpt-sw-bars" role="list" :aria-labelledby="shows('bars_heading', data.bars_heading) ? `${uid}-bars` : undefined">
      <li v-for="(bar, n) in bars" :key="bar.index" :style="{ '--i': n }">
       <component
        :is="pickable(bar) ? 'button' : 'div'"
        class="bpt-sw-bar"
        :class="{ 'bpt-sw-bar--dim': pickedBar && pickedBar.index !== bar.index }"
        :type="pickable(bar) ? 'button' : undefined"
        :aria-pressed="pickable(bar) ? (pickedBar?.index === bar.index ? 'true' : 'false') : undefined"
        :aria-controls="pickable(bar) ? `${uid}-wall` : undefined"
        v-on="pickable(bar) ? { click: () => toggle(bar) } : {}"
       >
        <span class="bpt-sw-bar__top">
         <TbText :data="data" :field="`bars.${bar.index}.label`" class="bpt-sw-bar__l" />
         <span class="bpt-sw-bar__r">
          <span class="bpt-sw-bar__n">{{ bar.written }}</span>
          <span class="bpt-sw-bar__p">{{ bar.share }}%</span>
         </span>
        </span>
        <span class="bpt-sw-bar__track"><span class="bpt-sw-bar__fill" data-bpt-grow :style="{ width: `${bar.width}%` }" /></span>
       </component>
      </li>
     </ul>
    </div>
   </div>
  </div>

  <div v-if="tiles.length || shows('note', data.note) || canvas" :id="`${uid}-wall`" ref="wall" class="bpt-sw-wall" :class="{ 'bpt-sw-wall--in': wallSeen || swapped }">
   <div class="bpt-wrap bpt-sw-wall__in">
    <template v-if="tiles.length">
     <div class="bpt-sw-count">
      <p ref="count" class="bpt-sw-count__line" aria-live="polite" tabindex="-1">{{ countLine }}</p>
      <button v-if="pickedBar" type="button" class="bpt-btn bpt-btn--link bpt-sw-count__all" @click="reset">{{ showAll }}</button>
     </div>
     <ul :key="swapped ? `picked-${pickedBar?.index ?? 'all'}` : 'first'" class="bpt-sw-tiles" :class="{ 'bpt-sw-tiles--swap': swapped }" role="list">
      <li v-for="({ tile, index }, n) in shown" :key="index" class="bpt-sw-item" :style="{ '--i': Math.min(n, 11) }">
       <component :is="opens(tile) ? 'a' : 'div'" class="bpt-sw-tile" :href="opens(tile) ? safeSrc(tile.image.src) : undefined" :aria-haspopup="opens(tile) ? 'dialog' : undefined" v-on="opens(tile) ? { click: (event) => show(index, event) } : {}">
        <span class="bpt-sw-tile__img">
         <span class="bpt-sw-tile__ph">
          <TbImage v-if="photo(tile) || canvas" :image="photo(tile) ?? tile.image" :field="`tiles.${index}.image`" ratio="4 / 3" sizes="(min-width: 900px) 25vw, (min-width: 640px) 33vw, 50vw" />
         </span>
         <span class="bpt-sw-stamp bpt-sw-tile__stamp">Sold</span>
        </span>
        <TbText :data="data" :field="`tiles.${index}.name`" class="bpt-sw-tile__name" />
        <TbText v-if="shows(`tiles.${index}.meta`, tile.meta)" :data="data" :field="`tiles.${index}.meta`" class="bpt-meta bpt-sw-tile__meta" />
       </component>
       <component :is="orderLink(tile).is" v-if="orders(tile)" v-bind="orderLink(tile)" class="bpt-more bpt-sw-order"><TbText :data="data" field="order_label" /></component>
      </li>
     </ul>
    </template>
    <p v-else-if="canvas" class="bpt-sw-hint">Add sold tables in the panel: a photo, a name, and when it was listed and for how much.</p>
    <TbText v-if="shows('note', data.note)" :data="data" field="note" tag="p" class="bpt-sw-note" />
   </div>
  </div>

  <dialog v-if="!canvas && tiles.length" ref="dialog" class="bpt-felt bpt-sw-view" :aria-labelledby="`${uid}-name`" @close="onClose" @click="onBackdrop">
   <div v-if="current" class="bpt-sw-view__card">
    <div v-if="photo(current)" class="bpt-well bpt-sw-view__well">
     <TbImage :key="at" :image="photo(current)" ratio="4 / 3" eager sizes="(min-width: 760px) 720px, 100vw" />
     <span class="bpt-sw-stamp bpt-sw-view__stamp" aria-hidden="true">Sold</span>
    </div>
    <div class="bpt-sw-view__words">
     <span class="bpt-sights" aria-hidden="true"><i /><i /><i /></span>
     <p :id="`${uid}-name`" class="bpt-sw-view__name">{{ current.name || 'Sold table' }}</p>
     <p v-if="bptSwLine(current)" class="bpt-sw-view__meta">{{ bptSwLine(current) }}</p>
    </div>
    <div class="bpt-sw-view__x">
     <component :is="orderLink(current).is" v-if="orders(current)" v-bind="orderLink(current)" class="bpt-btn bpt-btn--brass bpt-btn--wide bpt-sw-view__order">{{ data.order_label }}</component>
     <button type="button" class="bpt-btn bpt-btn--ghost bpt-btn--wide" autofocus @click="close">Close</button>
    </div>
   </div>
  </dialog>
 </BptKitBlock>
</template>

<style>
 /* ── The head: night felt, under the lamp ── */
 .bpt-sw-head {
  padding-block: var(--site-space-above, 32px) 32px;
 }

 .bpt-sw-head__in {
  display: flex;
  flex-direction: column;
  gap: 24px;
 }

 .bpt-sw-lead {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
 }

 .bpt-sw-lead .bpt-sights {
  margin-bottom: 4px;
 }

 /* The number at its largest, its label in the italic beside it. */
 .bpt-sw-num {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px 16px;
  margin: 6px 0 2px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  color: var(--bpt-felt-ink);
 }

 .bpt-sw-num__n {
  font-size: calc(var(--bpt-t-3xl) * 2.4);
  line-height: 0.78;
  letter-spacing: -0.05em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-brass);
 }

 .bpt-sw-head .bpt-sw-num .bpt-sw-num__l {
  max-width: 7ch;
  padding-bottom: 0.08em;
  font-size: var(--bpt-t-2xl);
  line-height: 0.98;
  color: var(--bpt-felt-ink);
 }

 .bpt-sw-lede {
  text-wrap: pretty;
 }

 /* The bars, under a hairline. */
 .bpt-sw-sizes {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 20px;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-sw-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-sw-bar {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 9px;
  width: 100%;
  min-height: 48px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--bpt-r-thumb);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  appearance: none;
 }

 button.bpt-sw-bar {
  cursor: pointer;
 }

 .bpt .bpt-sw-bar:focus-visible,
 .bpt .bpt-sw-view .bpt-btn:focus-visible {
  outline-color: var(--bpt-brass);
  outline-offset: 4px;
 }

 .bpt-sw-bar__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
 }

 .bpt-sw-bar__l {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-felt-ink);
 }

 .bpt-sw-bar__r {
  display: flex;
  align-items: baseline;
  gap: 12px;
 }

 .bpt-sw-bar__n {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-brass);
 }

 /* The percent: a small-caps label beside the count. */
 .bpt-sw-bar__p {
  min-width: 42px;
  text-align: right;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--bpt-felt-muted);
 }

 /* A track of cloth: the nap of the felt, a shade up, inside a hairline. */
 .bpt-sw-bar__track {
  display: block;
  height: 16px;
  border-radius: 4px;
  background:
   repeating-linear-gradient(118deg, color-mix(in srgb, var(--bpt-felt-ink) 7%, transparent) 0 1px, transparent 1px 4px),
   var(--bpt-felt-raised);
  box-shadow: inset 0 0 0 1px var(--bpt-felt-line);
  overflow: hidden;
 }

 .bpt-sw-bar__fill {
  display: block;
  height: 100%;
  border-radius: 4px 2px 2px 4px;
  background:
   repeating-linear-gradient(118deg, color-mix(in srgb, var(--bpt-brass-ink) 9%, transparent) 0 1px, transparent 1px 4px),
   var(--bpt-brass);
 }

 button.bpt-sw-bar[aria-pressed='true'] .bpt-sw-bar__track {
  box-shadow: 0 0 0 2px var(--bpt-brass);
 }

 /* Another bar is picked: this one steps back, its words still easy to read. */
 .bpt-sw-bar--dim .bpt-sw-bar__fill {
  opacity: 0.4;
 }

 .bpt-sw-bar--dim .bpt-sw-bar__n {
  color: var(--bpt-felt-muted);
 }

 button.bpt-sw-bar:hover .bpt-sw-bar__l {
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 5px;
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-sw-bar__fill {
   transition: opacity 0.15s ease;
  }
 }

 /* ── The wall ── */
 .bpt-sw-wall {
  padding-block: calc(var(--bpt-space) * 0.72) var(--site-space-below, var(--bpt-space));
  scroll-margin-top: 64px;
 }

 .bpt-sw-wall__in {
  display: flex;
  flex-direction: column;
  gap: 24px;
 }

 .bpt-sw-count {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  margin-bottom: -12px;
 }

 .bpt-sw-count__line {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.4;
  color: var(--bpt-ink);
 }

 .bpt-sw-count__line:focus {
  outline: none;
 }

 .bpt-sw-count__all {
  flex: none;
  font-size: var(--bpt-t-sm);
 }

 .bpt-sw-tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-sw-item {
  min-width: 0;
 }

 .bpt-sw-tile {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-radius: var(--bpt-r-thumb);
  color: inherit;
  text-decoration: none;
 }

 /* A print in a thin mat. */
 .bpt-sw-tile__img {
  position: relative;
  display: block;
  margin-bottom: 8px;
  padding: 4px;
  border: 1px solid var(--bpt-line);
  border-radius: calc(var(--bpt-r-thumb) + 4px);
  background: var(--bpt-card);
 }

 .bpt-sw-tile__ph {
  display: block;
  aspect-ratio: 4 / 3;
  border-radius: var(--bpt-r-thumb);
  overflow: hidden;
  background: var(--bpt-sunk);
 }

 .bpt-sw-tile .bpt-sw-tile__ph .tb-image {
  width: 100%;
  height: 100%;
  border-radius: 0;
  object-fit: cover;
 }

 /* No photo yet, in the studio's editor: the well, with the hint in it. */
 .bpt-sw-tile__ph .tb-image--empty {
  background: var(--bpt-sunk);
 }

 .bpt-sw-tile__ph .tb-image__hint {
  color: var(--bpt-muted);
 }

 /* SOLD, rubber-stamped across the print's corner: an outlined box and a
    second line around it, tilted, the ink not quite solid. */
 .bpt-sw-stamp {
  position: absolute;
  right: 14px;
  bottom: 16px;
  padding: 4px 6px 4px 9px;
  border: 2px solid currentColor;
  border-radius: 5px;
  outline: 1px solid currentColor;
  outline-offset: 2px;
  background: color-mix(in srgb, var(--bpt-heading) 36%, transparent);
  color: var(--bpt-card);
  font-family: var(--site-font-body);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.24em;
  text-transform: uppercase;
  line-height: 1;
  opacity: 0.92;
  transform: rotate(-8deg);
  pointer-events: none;
 }

 a.bpt-sw-tile:hover .bpt-sw-tile__img {
  border-color: var(--bpt-line-strong);
 }

 /* Two lines are kept for the name, so a row's dates line up. */
 .bpt-sw-tile__name {
  display: block;
  min-height: 2.5em;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-base);
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
  overflow-wrap: break-word;
 }

 .bpt-sw-tile__meta {
  display: block;
 }

 a.bpt-sw-tile:hover .bpt-sw-tile__name {
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 3px;
 }

 .bpt-sw-note {
  margin: 0;
  max-width: 60ch;
  font-weight: 500;
  line-height: 1.55;
  color: var(--bpt-body);
  text-wrap: pretty;
 }

 .bpt-sw-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── A tile opened large: the same print, on felt ── */
 .bpt-sw-view {
  width: min(calc(100% - 32px), 720px, max(300px, calc((100dvh - 260px) * 4 / 3)));
  max-width: none;
  max-height: calc(100dvh - 24px);
  padding: 0;
  border: 0;
  border-radius: calc(var(--bpt-r-card) + 6px);
  overflow: auto;
  overscroll-behavior: contain;
 }

 .bpt-sw-view::backdrop {
  background: color-mix(in srgb, var(--bpt-felt, CanvasText) 72%, transparent);
 }

 .bpt-sw-view__card {
  display: flex;
  flex-direction: column;
 }

 .bpt-sw-view__well {
  position: relative;
  margin: 10px 10px 0;
 }

 .bpt-sw-view .bpt-sw-view__well .tb-image {
  width: 100%;
  height: auto;
  object-fit: cover;
  background-color: var(--bpt-felt-raised);
 }

 .bpt-sw-view__stamp {
  right: 26px;
  bottom: 28px;
  padding: 6px 8px 6px 12px;
  font-size: var(--bpt-t-sm);
 }

 .bpt-sw-view__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 20px 18px 0;
 }

 .bpt-sw-view__words .bpt-sights {
  margin-bottom: 4px;
 }

 .bpt-sw-view__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--bpt-felt-ink);
 }

 .bpt-sw-view__meta {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.5;
  color: var(--bpt-felt-muted);
 }

 .bpt-sw-view__x {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 18px 18px;
 }

 /* Under a tile: the quiet link to order one like it. */
 .bpt .bpt-sw-order {
  margin-top: 6px;
  font-size: var(--bpt-t-sm);
 }

 /* ── Wider: three, then four across; the bars beside the number ── */
 @media (min-width: 640px) {
  .bpt-sw-tiles {
   grid-template-columns: repeat(3, minmax(0, 1fr));
   gap: 28px 16px;
  }
 }

 @media (min-width: 900px) {
  .bpt-sw-head {
   padding-block: var(--site-space-above, 72px) 72px;
  }

  .bpt-sw-head__in {
   display: grid;
   grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
   align-items: end;
   gap: clamp(40px, 6vw, 88px);
  }

  .bpt-sw-lead {
   gap: 18px;
  }

  .bpt-sw-sizes {
   padding-top: 0;
   padding-left: clamp(32px, 4vw, 56px);
   border-top: 0;
   border-left: 1px solid var(--bpt-felt-line);
  }

  .bpt-sw-bars {
   gap: 18px;
  }

  .bpt-sw-tiles {
   grid-template-columns: repeat(4, minmax(0, 1fr));
   gap: 36px 20px;
  }

  .bpt-sw-tile__img {
   padding: 5px;
   border-radius: calc(var(--bpt-r-thumb) + 5px);
  }

  .bpt-sw-view__well {
   margin: 14px 14px 0;
  }

  .bpt-sw-view__words {
   padding: 24px 26px 0;
  }

  .bpt-sw-view__x {
   flex-direction: row;
   flex-wrap: wrap;
   padding: 20px 26px 26px;
  }

  .bpt-sw-view__x .bpt-btn--wide {
   display: inline-flex;
   width: auto;
   min-width: 160px;
  }
 }

 /* ── Motion ── */
 /* A bar's count and percent fade in once it has grown; a bar that steps
    back still dims quickly. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sw-bar__r {
  opacity: 0;
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-sw-bar__r {
  transition: opacity 0.6s ease calc(var(--i, 0) * 120ms + 950ms);
 }

 .bpt-js .bpt-k .bpt-sw-bar__fill[data-bpt-grow] {
  transition:
   transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 120ms + 150ms),
   opacity 0.15s ease;
 }

 /* The tiles rise in turn the first time the wall is seen. */
 .bpt-js .bpt-sw-wall:not(.bpt-sw-wall--in) .bpt-sw-item {
  opacity: 0;
  transform: translateY(22px);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-sw-item {
  transition:
   opacity 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 70ms),
   transform 0.85s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 70ms);
 }

 /* SOLD is thumped on just after its tile lands: from large and askew to
    its place, the stamp's own tilt untouched. */
 .bpt-js .bpt-sw-wall:not(.bpt-sw-wall--in) .bpt-sw-tile__stamp {
  opacity: 0;
  scale: 1.6;
  rotate: -12deg;
  animation: bpt-sw-failsafe-stamp 0s 4s forwards;
 }

 .bpt-js .bpt-sw-tile__stamp {
  transition:
   opacity 0.16s ease calc(var(--i, 0) * 70ms + 520ms),
   scale 0.42s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--i, 0) * 70ms + 520ms),
   rotate 0.42s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--i, 0) * 70ms + 520ms);
 }

 @keyframes bpt-sw-failsafe-stamp {
  to {
   opacity: 0.92;
   scale: 1;
   rotate: 0deg;
  }
 }

 /* A bar was pressed: the tiles it leaves fade in rather than snap. */
 .bpt-js .bpt-sw-tiles--swap {
  animation: bpt-sw-swap 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both;
 }

 @keyframes bpt-sw-swap {
  from {
   opacity: 0;
   transform: translateY(10px);
  }
 }

 /* A tile opened large scales in over a backdrop that fades in. */
 .bpt-js .bpt-sw-view[open] {
  animation: bpt-sw-view-in 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-js .bpt-sw-view[open]::backdrop {
  animation: bpt-sw-backdrop-in 0.3s ease;
 }

 @keyframes bpt-sw-view-in {
  from {
   opacity: 0;
   transform: translateY(14px) scale(0.96);
  }
 }

 @keyframes bpt-sw-backdrop-in {
  from {
   opacity: 0;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-sw-bar__r,
  .bpt-k .bpt-sw-bar__fill,
  .bpt-sw-item,
  .bpt-sw-tile__stamp {
   transition: none;
  }

  .bpt-sw-tiles--swap,
  .bpt-sw-view[open],
  .bpt-sw-view[open]::backdrop {
   animation: none;
  }
 }
</style>
