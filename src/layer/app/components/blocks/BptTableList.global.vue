<script setup>
 // Bar Pool Tables' tables for sale (blocks/bpt_table_list.js): every table in
 // a collection, sorted into the block's size groups. Each group is a band
 // across the page (page ground, then sunk, in turn) opened by a heading that
 // says the size once; each table is a card that links to its own page.
 //
 // The chips narrow the list to one group. They are links to the group's id,
 // so with scripts off they jump to it; with scripts on a press shows that
 // group alone. The pick is kept here, not in the address.
 //
 // The chips are one segmented rail, the picked size filled in and marked with
 // a rail diamond. A group opens with the rail's sights and its size as one
 // big numeral ("7′" large, "tables" in the italic beside it: the heading's
 // own words, split where the size ends), its measure set beside it from
 // 900px. In the studio's editor the heading is one piece, to type into.
 //
 // A card is a print in its mat (.bpt-well): the photo, the table's number as
 // its stamped tag, the name, and the price in display type over the link.
 // On a phone the first card of a group is stacked (a 4:3 photo over the
 // words) and the rest are compact rows with the photo on the left. From
 // 640px every card is stacked, two across, and from 900px three across.
 //
 // Motion (only where script runs and less motion wasn't asked for, never on
 // the canvas): the picked chip's fill is one pill that slides along the
 // rail to the chip that's pressed; a group's heading and cards rise in a
 // stagger the first time that group is seen (each group is watched by
 // itself, the list being far taller than a screen); a press on a chip
 // brings the new list in with a quick fade; a card lifts a little under a
 // pointer and its arrow slides.
 //
 // The entry's fields are read by app/utils/bpt-table-list.js, as text: never
 // as markup. In the studio's editor, stand-in cards hold the block's place
 // until its list arrives.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const Link = resolveComponent('NuxtLink');
 const navId = `bpt-tl-${useId()}`;

 const { entries, pending, standIn } = await useEntries(() => bptTlSource(props.data.source, props.data.read), { field: 'source' });

 const tables = computed(() => (standIn.value ? bptTlStandIns(props.data.groups) : bptTlTables(entries.value, props.data.read, { sold: props.data.sold_value, hold: props.data.hold_value })));
 const groups = computed(() => bptTlGroups(tables.value, props.data.groups));

 // The chip that's on: a group's anchor, '' for all.
 const picked = ref('');
 // A group's heading in two parts when it opens with its size: "7′ tables" is
 // the numeral "7′" and the word "tables". Any other heading stays whole.
 function sizeParts(group) {
  const size = group.index >= 0 ? group.label : '';
  if (!size || !group.title.startsWith(size)) return null;
  return { size, word: group.title.slice(size.length).trim() };
 }
 const shown = computed(() => bptTlPicked(groups.value, picked.value).map((group) => ({ ...group, parts: sizeParts(group) })));
 // In the studio's editor the heading is typed into, so it stays one piece.
 const typing = computed(() => Boolean(canvas?.editable?.value));
 const on = computed(() => (shown.value.length === 1 && groups.value.length > 1 ? shown.value[0].anchor : ''));
 function pick(anchor, event) {
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) leaves this one as it is.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  // From the first press on, the list changes with a fade and nothing waits to be seen.
  swapped.value = true;
  picked.value = anchor;
  // With the filter stuck under the header, the new list starts right below it.
  // Measured in layout offsets, which the list's rise-in transform doesn't move.
  // (Two frames on: the list is drawn afresh for the new pick first.)
  requestAnimationFrame(() =>
   requestAnimationFrame(() => {
    const nav = document.getElementById(navId);
    if (!nav || !list.value) return;
    let y = 0;
    for (let at = list.value; at; at = at.offsetParent) y += at.offsetTop;
    const want = y - (parseFloat(getComputedStyle(nav).top) || 0) - nav.offsetHeight;
    if (window.scrollY > want) window.scrollTo({ top: Math.max(0, want), behavior: 'auto' });
   }),
  );
 }

 // ── Motion ──
 // The pill under the picked chip: where that chip is in the rail.
 const rail = ref(null);
 const pill = ref(null);
 function placePill() {
  const chip = rail.value?.querySelector('.bpt-tl-chip[aria-current]');
  pill.value = chip ? { x: chip.offsetLeft, w: chip.offsetWidth } : null;
 }
 // The groups that have been seen, by their ids; every one counts as seen on
 // the canvas, after a press on a chip, and where nothing can watch.
 const list = ref(null);
 const swapped = ref(false);
 const seen = ref([]);
 const seenAll = ref(Boolean(canvas));
 const isSeen = (group) => seenAll.value || swapped.value || seen.value.includes(group.anchor);
 let watcher = null;
 let sizer = null;
 function watchGroups() {
  if (!watcher) return;
  list.value?.querySelectorAll('.bpt-tl-group[id]').forEach((el) => {
   if (!seen.value.includes(el.id)) watcher.observe(el);
  });
 }
 function watchRail() {
  sizer?.disconnect();
  sizer = null;
  if (rail.value && typeof ResizeObserver !== 'undefined') {
   // The chips' widths change as the fonts come in.
   sizer = new ResizeObserver(placePill);
   sizer.observe(rail.value);
  }
  placePill();
 }
 onMounted(() => {
  watchRail();
  if (canvas || typeof IntersectionObserver === 'undefined') {
   seenAll.value = true;
   return;
  }
  watcher = new IntersectionObserver(
   (entries) => {
    for (const entry of entries) {
     if (!entry.isIntersecting) continue;
     seen.value = [...seen.value, entry.target.id];
     watcher?.unobserve(entry.target);
    }
   },
   { rootMargin: '0px 0px -8% 0px' },
  );
  watchGroups();
 });
 watch(rail, watchRail, { flush: 'post' });
 watch([on, groups], () => nextTick(placePill), { flush: 'post' });
 watch(shown, () => nextTick(watchGroups), { flush: 'post' });
 onBeforeUnmount(() => {
  watcher?.disconnect();
  sizer?.disconnect();
 });

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const chips = computed(() => props.data.chips !== false && groups.value.length > 1);
 const nothing = computed(() => !groups.value.length && !pending.value);
 // Under the block's own headline the sizes are a level down.
 const sizeTag = computed(() => (shows('headline', props.data.headline) ? 'h3' : 'h2'));
 const nameTag = computed(() => (sizeTag.value === 'h3' ? 'h4' : 'h3'));
 const sizes = (first) => `(min-width: 900px) 33vw, (min-width: 640px) 50vw, ${first ? '100vw' : '128px'}`;
</script>

<template>
 <BptKitBlock pad="none" class="bpt-tl" :hidden="nothing && !hasHead && !shows('empty', data.empty) && !canvas ? true : undefined">
  <div v-if="hasHead" class="bpt-tl-head">
   <div class="bpt-wrap bpt-tl-head__in">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="bpt-h2" />
   </div>
  </div>

  <nav v-if="chips" :id="navId" class="bpt-tl-chips" aria-label="Filter by size">
   <div class="bpt-wrap bpt-tl-chips__row">
    <div ref="rail" class="bpt-tl-rail" :class="{ 'bpt-tl-rail--live': pill }">
     <span v-if="pill" class="bpt-tl-rail__on" aria-hidden="true" :style="{ width: `${pill.w}px`, transform: `translateX(${pill.x}px)` }" />
     <a class="bpt-tl-chip" :href="`#${navId}`" :aria-current="on === '' ? 'true' : undefined" @click="pick('', $event)">
      <span class="bpt-tl-chip__l">All</span><span class="bpt-tl-chip__n" aria-hidden="true">{{ tables.length }}</span><span class="bpt-sr">: {{ tables.length }} {{ tables.length === 1 ? 'table' : 'tables' }}</span>
     </a>
     <a v-for="group in groups" :key="group.anchor" class="bpt-tl-chip" :href="`#${group.anchor}`" :aria-current="on === group.anchor ? 'true' : undefined" @click="pick(group.anchor, $event)">
      <span class="bpt-tl-chip__l">{{ group.label }}</span><span class="bpt-tl-chip__n" aria-hidden="true">{{ group.tables.length }}</span><span class="bpt-sr">: {{ group.tables.length }} {{ group.tables.length === 1 ? 'table' : 'tables' }}</span>
     </a>
    </div>
   </div>
  </nav>

  <div ref="list" :key="swapped ? `picked-${picked}` : 'first'" class="bpt-tl-groups" :class="{ 'bpt-tl-groups--swap': swapped }">
   <section v-for="(group, at) in shown" :id="group.anchor" :key="group.anchor" class="bpt-tl-group" :class="{ 'bpt-tl-group--sunk': at % 2 === 1, 'bpt-tl-group--in': isSeen(group) }" :aria-busy="pending ? 'true' : undefined">
    <div class="bpt-wrap bpt-tl-group__in">
     <header class="bpt-tl-sz">
      <div class="bpt-tl-sz__lead">
       <span class="bpt-sights" aria-hidden="true"><i /><i /><i /></span>
       <component :is="sizeTag" v-if="group.parts && !typing" class="bpt-tl-sz__t bpt-tl-sz__t--size">
        <span class="bpt-tl-sz__n">{{ group.parts.size }}</span>
        <template v-if="group.parts.word">{{ ' ' }}<span class="bpt-em bpt-tl-sz__w">{{ group.parts.word }}</span></template>
       </component>
       <TbText v-else-if="group.index >= 0 && shows(`groups.${group.index}.title`, data.groups[group.index]?.title)" :data="data" :field="`groups.${group.index}.title`" :tag="sizeTag" class="bpt-tl-sz__t" :class="{ 'bpt-tl-sz__t--size': group.parts }" />
       <component :is="sizeTag" v-else class="bpt-tl-sz__t">{{ group.title }}</component>
      </div>
      <TbText v-if="group.index >= 0 && shows(`groups.${group.index}.detail`, data.groups[group.index]?.detail)" :data="data" :field="`groups.${group.index}.detail`" tag="p" class="bpt-tl-sz__d" />
     </header>
     <ul class="bpt-tl-cards" role="list">
      <li v-for="(table, n) in group.tables" :key="table.id" class="bpt-tl-item" :class="{ 'bpt-tl-item--rest': n > 0 }" :style="{ '--i': Math.min(n, 8) + 1 }">
       <component :is="safeHref(table.path) ? Link : 'div'" :to="safeHref(table.path)" class="bpt-well bpt-tl-card" :class="`bpt-tl-card--${table.status}`">
        <div class="bpt-tl-card__img">
         <TbImage v-if="table.image" :image="table.image" ratio="4 / 3" :sizes="sizes(n === 0)" />
         <span class="bpt-badge bpt-tl-card__badge" :class="{ 'bpt-badge--hold': table.status === 'hold' }">{{ table.badge }}</span>
         <span v-if="data.pill" class="bpt-tl-card__pill">{{ data.pill }}</span>
        </div>
        <div class="bpt-tl-card__body">
         <div class="bpt-tl-card__words">
          <p v-if="table.number" class="bpt-tag bpt-tl-card__num"><span class="bpt-sr">Table </span>{{ table.number }}</p>
          <component :is="nameTag" class="bpt-tl-card__name">{{ table.title }}</component>
          <p v-if="table.note" class="bpt-tl-card__note">{{ table.note }}</p>
         </div>
         <div class="bpt-tl-card__foot">
          <p v-if="table.price" class="bpt-tl-card__price">{{ table.price }}</p>
          <span v-if="safeHref(table.path) || standIn" class="bpt-tl-card__go">
           <span class="bpt-tl-card__golabel">{{ data.link_label || 'View table' }}</span>
           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
         </div>
        </div>
       </component>
      </li>
     </ul>
    </div>
   </section>
  </div>

  <div v-if="nothing && (shows('empty', data.empty) || canvas)" class="bpt-tl-group">
   <div class="bpt-wrap">
    <TbText v-if="shows('empty', data.empty)" :data="data" field="empty" tag="p" class="bpt-lede bpt-tl-empty" />
    <p v-else class="bpt-tl-empty bpt-tl-empty--hint">No tables for sale in the collection. Publish one and it shows here.</p>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-tl {
  --bpt-tl-band: calc(clamp(40px, 6vw, 72px) * var(--site-space-scale, 1));
 }

 .bpt-tl[hidden] {
  display: none;
 }

 .bpt-tl-head {
  padding-block: var(--site-space-above, var(--bpt-tl-band)) 24px;
 }

 .bpt-tl-head__in {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 /* ── The chips: one segmented rail, scrolling sideways when it must ── */
 /* The filter stays in reach: it sticks under the site's header (68px on
    phones, 88px from 900px) for as long as the list is on screen. */
 .bpt-tl-chips {
  position: sticky;
  top: var(--bpt-tl-top, 68px);
  z-index: 5;
  background: var(--bpt-sunk);
  border-block: 1px solid var(--bpt-line);
  scroll-margin-top: 80px;
 }

 @media (min-width: 900px) {
  .bpt-tl-chips {
   --bpt-tl-top: 88px;
  }
 }

 .bpt-tl-chips__row {
  display: flex;
  padding-block: 12px;
  overflow-x: auto;
  scrollbar-width: none;
 }

 .bpt-tl-chips__row::-webkit-scrollbar {
  display: none;
 }

 .bpt-tl-rail {
  position: relative;
  flex: none;
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--bpt-line-strong);
  border-radius: calc(var(--bpt-r-control) + 4px);
  background: var(--bpt-card);
 }

 .bpt-tl-chip {
  position: relative;
  z-index: 1;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 64px;
  height: 44px;
  padding: 0 11px 0 22px;
  border-radius: var(--bpt-r-control);
  color: var(--bpt-ink);
  font-family: var(--site-font-body);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
 }

 /* The picked chip's fill, once script has measured the rail: one pill that
    slides to whichever chip is pressed. */
 .bpt-tl-rail__on {
  position: absolute;
  left: 0;
  top: 3px;
  height: 44px;
  border-radius: var(--bpt-r-control);
  background: var(--bpt-heading);
  pointer-events: none;
 }

 /* The size is the word; how many there are is a small tally beside it, in
    its own round, so "6½′" and "5" never read as one figure. */
 .bpt-tl-chip__l {
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  letter-spacing: 0.04em;
  text-transform: uppercase;
 }

 .bpt-tl-chip__n {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--bpt-sunk);
  font-weight: 700;
  font-size: 12px;
  font-variant-numeric: lining-nums tabular-nums;
  letter-spacing: 0;
  color: var(--bpt-body);
 }

 .bpt-tl-chip:hover {
  background: var(--bpt-sunk);
 }

 /* The picked size: filled in, behind one rail diamond. */
 .bpt-tl-chip[aria-current] {
  background: var(--bpt-heading);
  color: var(--bpt-ground);
 }

 .bpt-tl-rail--live .bpt-tl-chip[aria-current] {
  background: transparent;
 }

 /* The diamond has its place on every chip, so picking one moves nothing. */
 .bpt-tl-chip::before {
  content: '';
  position: absolute;
  left: 9px;
  top: 50%;
  width: 6px;
  height: 6px;
  margin-top: -3px;
  border-radius: 1px;
  background: currentColor;
  opacity: 0;
  transform: rotate(45deg) scale(0);
 }

 .bpt-tl-chip[aria-current]::before {
  opacity: 1;
  transform: rotate(45deg);
 }

 .bpt-tl-chip[aria-current] .bpt-tl-chip__n {
  background: color-mix(in srgb, var(--bpt-ground) 18%, var(--bpt-heading));
  color: var(--bpt-ground);
 }

 /* The focus ring sits inside the row, which clips what's outside it. */
 .bpt .bpt-tl-chip:focus-visible {
  outline-offset: -3px;
 }

 /* ── A size group: a band across the page ── */
 .bpt-tl-group {
  padding-block: var(--bpt-tl-band);
  scroll-margin-top: 64px;
 }

 .bpt-tl-group--sunk {
  background: var(--bpt-sunk);
 }

 .bpt-tl-group__in {
  display: flex;
  flex-direction: column;
  gap: 22px;
 }

 /* The opening: the rail's sights, the size as one big numeral, its measure. */
 .bpt-tl-sz {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--bpt-line);
 }

 .bpt-tl-group--sunk .bpt-tl-sz {
  border-bottom-color: var(--bpt-line-strong);
 }

 .bpt-tl-sz__lead {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  min-width: 0;
 }

 .bpt-tl-sz__t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--bpt-heading);
  overflow-wrap: break-word;
 }

 .bpt-tl-sz__t--size {
  font-size: calc(var(--bpt-t-3xl) * 1.3);
  line-height: 0.9;
  letter-spacing: -0.035em;
  font-variant-numeric: lining-nums;
 }

 .bpt-tl-sz__w {
  font-size: var(--bpt-t-xl);
  line-height: 1;
 }

 .bpt-tl-sz__d {
  margin: 0;
  max-width: 46ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-body);
  text-wrap: pretty;
 }

 .bpt-tl-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-tl-item {
  min-width: 0;
 }

 /* ── A table's card: a print in its mat, stacked ── */
 .bpt-tl-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: inherit;
  text-decoration: none;
 }

 .bpt-tl-card__img {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: var(--bpt-r-card);
  overflow: hidden;
  background: var(--bpt-sunk);
 }

 .bpt-tl-group--sunk .bpt-tl-card__img {
  background: color-mix(in srgb, var(--bpt-sunk) 60%, var(--bpt-line));
 }

 .bpt-tl-card .bpt-tl-card__img .tb-image {
  width: 100%;
  height: 100%;
  border-radius: 0;
  object-fit: cover;
 }

 .bpt-tl-card__badge {
  position: absolute;
  left: 10px;
  top: 10px;
 }

 .bpt-tl-card--available .bpt-tl-card__badge {
  background: var(--bpt-card);
 }

 .bpt-tl-card__pill {
  position: absolute;
  right: 10px;
  bottom: 10px;
  height: 26px;
  padding: 0 10px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--bpt-heading) 82%, transparent);
  color: var(--bpt-ground);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 26px;
  white-space: nowrap;
 }

 .bpt-tl-card__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 12px 10px;
 }

 /* Takes the room a taller neighbour leaves, so every card's foot lines up. */
 .bpt-tl-card__words {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding-bottom: 16px;
 }

 .bpt-tl-card .bpt-tl-card__num {
  margin: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--bpt-muted);
 }

 .bpt-tl-card__name {
  margin: 0;
  min-width: 0;
  max-width: 100%;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
  overflow-wrap: break-word;
 }

 .bpt-tl-card__note {
  margin: -4px 0 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-body);
 }

 /* The price in display type, across from the link. */
 .bpt-tl-card__foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-tl-card__price {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-tl-card__go {
  position: relative;
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-accent);
  white-space: nowrap;
 }

 .bpt-tl-card__go svg {
  flex: none;
  align-self: center;
 }

 a.bpt-tl-card:hover {
  border-color: var(--bpt-line-strong);
 }

 a.bpt-tl-card:hover .bpt-tl-card__golabel {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 /* ── Motion ── */
 /* A group's heading and cards rise in turn, the first time it is seen. */
 .bpt-js .bpt-tl-group:not(.bpt-tl-group--in) .bpt-tl-sz,
 .bpt-js .bpt-tl-group:not(.bpt-tl-group--in) .bpt-tl-item {
  opacity: 0;
  transform: translateY(22px);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-tl-sz,
 .bpt-js .bpt-tl-item {
  transition:
   opacity 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 80ms),
   transform 0.85s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 80ms);
 }

 /* A chip was pressed: the list it leaves comes in with a quick fade. */
 .bpt-js .bpt-tl-groups--swap {
  animation: bpt-tl-swap 0.4s cubic-bezier(0.2, 0.7, 0.2, 1) both;
 }

 @keyframes bpt-tl-swap {
  from {
   opacity: 0;
   transform: translateY(10px);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-tl-sz,
  .bpt-tl-item {
   transition: none;
  }

  .bpt-tl-groups--swap {
   animation: none;
  }
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-tl-rail__on {
   transition:
    transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1),
    width 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-tl-chip {
   transition: color 0.3s ease;
  }

  .bpt-tl-chip::before {
   transition:
    opacity 0.25s ease,
    transform 0.4s cubic-bezier(0.3, 1.5, 0.5, 1);
  }

  .bpt-tl-card {
   transition:
    border-color 0.15s ease,
    transform 0.3s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  @media (hover: hover) and (pointer: fine) {
   a.bpt-tl-card:hover {
    transform: translateY(-3px);
   }
  }

  .bpt-tl-card__go svg {
   transition: transform 0.15s ease;
  }

  a.bpt-tl-card:hover .bpt-tl-card__go svg {
   transform: translateX(3px);
  }
 }

 .bpt-tl-empty {
  margin: 0;
 }

 .bpt-tl-empty--hint {
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── Phones: after a group's first card, compact rows ── */
 @media (max-width: 639.98px) {
  .bpt-tl-item--rest .bpt-tl-card {
   flex-direction: row;
   align-items: center;
   gap: 14px;
   padding: 8px 14px 8px 8px;
  }

  .bpt-tl-item--rest .bpt-tl-card__img {
   flex: 0 0 128px;
   width: 128px;
   border-radius: var(--bpt-r-thumb);
  }

  .bpt-tl-item--rest .bpt-tl-card__badge {
   left: 6px;
   top: 6px;
   height: 24px;
   padding: 0 9px 0 8px;
  }

  .bpt-tl-item--rest .bpt-tl-card--available .bpt-tl-card__badge,
  .bpt-tl-item--rest .bpt-tl-card__pill {
   display: none;
  }

  .bpt-tl-item--rest .bpt-tl-card__body {
   padding: 0;
  }

  .bpt-tl-item--rest .bpt-tl-card__words {
   gap: 6px;
   padding-bottom: 6px;
  }

  .bpt-tl-item--rest .bpt-tl-card__num {
   height: 22px;
   padding: 0 7px;
  }

  .bpt-tl-item--rest .bpt-tl-card__name {
   font-size: var(--bpt-t-base);
   line-height: 1.25;
  }

  .bpt-tl-item--rest .bpt-tl-card__note {
   margin-top: 0;
  }

  .bpt-tl-item--rest .bpt-tl-card__foot {
   align-items: center;
   padding-top: 0;
   border-top: 0;
  }

  .bpt-tl-item--rest .bpt-tl-card__price {
   font-size: var(--bpt-t-xl);
  }

  /* The words stay for a screen reader; the arrow alone is drawn. */
  .bpt-tl-item--rest .bpt-tl-card__golabel {
   position: absolute;
   width: 1px;
   height: 1px;
   overflow: hidden;
   clip-path: inset(50%);
   white-space: nowrap;
  }
 }

 /* ── Wider: every card stacked, two then three across ── */
 @media (min-width: 640px) {
  .bpt-tl-cards {
   grid-template-columns: repeat(2, minmax(0, 1fr));
   gap: 20px;
  }

  .bpt-tl-group__in {
   gap: 28px;
  }

  .bpt-tl-card__body {
   padding: 18px 14px 12px;
  }
 }

 @media (min-width: 900px) {
  .bpt-tl-chips__row {
   padding-block: 14px;
  }

  .bpt-tl-cards {
   grid-template-columns: repeat(3, minmax(0, 1fr));
   gap: 24px;
  }

  .bpt-tl-group__in {
   gap: 32px;
  }

  /* The size on the left, its measure on the right, on one baseline. */
  .bpt-tl-sz {
   flex-direction: row;
   align-items: flex-end;
   justify-content: space-between;
   gap: 48px;
   padding-bottom: 24px;
  }

  .bpt-tl-sz__d {
   flex: 0 1 46ch;
   padding-bottom: 4px;
  }
 }
</style>
