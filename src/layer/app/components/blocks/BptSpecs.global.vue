<script setup>
 // Bar Pool Tables' label-and-value rows (blocks/bpt_specs.js): a table's
 // specs, the parts-at-retail sum, the basement helpers. A label in the quiet
 // colour on the left, its value in the heading's on the right. A value too
 // long for the line drops under its label instead of running off; a long
 // label wraps and its value stays beside it.
 //
 // A row marked as a total is heavier: a full rule over it and its value in
 // the display face. "Sheet" puts the rows on a white card with a stamped
 // title on its top-left corner.
 //
 // The rows measure themselves, not the window: two columns (read across,
 // a total spanning both) come in from about 720px of room, which a page
 // has from 900px up, so in a Split's narrow column they stay one. On the site a row with no words is left out.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const has = (value) => String(value ?? '').trim().length > 0;
 const rows = computed(() => (props.data.rows ?? []).map((row, index) => ({ row, index })).filter(({ row }) => canvas || has(row.label) || has(row.value)));
 const sheet = computed(() => props.data.style === 'sheet');
 const two = computed(() => props.data.columns === 'two' && rows.value.length > 1);
 // In two columns, ordinary rows pair up between totals (a total spans both
 // and starts the pairs again). The last of an odd run has no partner, so
 // it spans both columns too: there is never an empty cell.
 const spans = computed(() => {
  const out = new Set();
  let run = 0;
  rows.value.forEach(({ row }, at) => {
   run = row.strong ? 0 : run + 1;
   const ends = at === rows.value.length - 1 || rows.value[at + 1].row.strong;
   if (!row.strong && ends && run % 2 === 1) out.add(at);
  });
  return out;
 });
 const hasTitle = computed(() => sheet.value && shows('sheet_title', props.data.sheet_title));

 // ── Arriving (the kit's .bpt-in, bpt/KitBlock.vue) ──
 // Each row's hairline is drawn from the left and its words fade up, one
 // row after the next; a total waits for every other row, then lands with a
 // bigger move. `--i` is a row's place in that order.
 const step = (row, at) => (row.strong ? Math.min(rows.value.length, 8) + 1 : Math.min(at, 8));

 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-sp" :class="{ 'bpt-sp--col': inColumn }">
  <div :class="{ 'bpt-wrap': !inColumn }">
   <header v-if="hasHead" class="bpt-head">
    <span v-if="!inColumn" class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <component :is="inColumn ? 'h3' : 'h2'" v-if="hasHeadline" class="bpt-h2 bpt-sp-h">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </component>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </header>

   <div class="bpt-sp-box" :class="{ 'bpt-sp-box--full': sheet && two }">
    <div class="bpt-sp-body" :class="{ 'bpt-card': sheet, 'bpt-sp-body--sheet': sheet, 'bpt-sp-body--titled': hasTitle }">
     <TbText v-if="hasTitle" data-bpt-pop :data="data" field="sheet_title" tag="p" class="bpt-tag bpt-sp-title" />
     <dl v-if="rows.length" class="bpt-sp-rows" :class="{ 'bpt-sp-rows--two': two }">
      <div v-for="({ row, index }, at) in rows" :key="index" class="bpt-sp-row" :class="{ 'bpt-sp-row--strong': row.strong, 'bpt-sp-row--span': spans.has(at) }" :style="{ '--i': step(row, at) }">
       <dt class="bpt-sp-l"><TbText :data="data" :field="`rows.${index}.label`" /></dt>
       <dd class="bpt-sp-v"><TbText :data="data" :field="`rows.${index}.value`" /></dd>
      </div>
     </dl>
     <TbText v-if="shows('note', data.note)" data-bpt-rise :data="data" field="note" tag="p" class="bpt-sp-note" multiline :style="{ '--i': Math.min(rows.length, 8) + 3 }" />
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-sp-box {
  container: bpt-sp / inline-size;
  max-width: 56rem;
 }

 /* A sheet in two columns has the width to fill: it runs the full wrap.
    One column of rows keeps its measure, so no value sits far from its label. */
 .bpt-sp-box--full {
  max-width: none;
 }

 /* In a Split's column the heading steps down and the rows take the width. */
 .bpt-sp--col .bpt-head {
  margin-bottom: 20px;
 }

 .bpt-sp--col .bpt-sp-h {
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
 }

 .bpt-sp--col .bpt-sp-box {
  max-width: none;
 }

 /* ── Rows: hairlines on the page ── */
 /* Every line is a stroke laid over a clear border of the same weight, so
    it can be drawn from the left as the rows arrive without moving a thing. */
 .bpt-sp-rows {
  position: relative;
  margin: 0;
  border-top: 1px solid transparent;
 }

 .bpt-sp-rows::before,
 .bpt-sp-row::after,
 .bpt-sp-row--strong::before {
  content: '';
  position: absolute;
  right: 0;
  left: 0;
  height: 1px;
  background: var(--bpt-line);
  transform-origin: left center;
  pointer-events: none;
 }

 .bpt-sp-rows::before {
  top: -1px;
  background: var(--bpt-line-strong);
 }

 .bpt-sp-row::after {
  bottom: -1px;
 }

 /* The label grows from a short basis, so the value sits at the right edge
    while both fit one line; a value that can't fit takes the next line and
    starts under its label. */
 .bpt-sp-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 24px;
  min-height: 52px;
  position: relative;
  padding: 14px 0;
  border-bottom: 1px solid transparent;
 }

 .bpt-sp-l {
  flex: 1 1 11ch;
  min-width: 0;
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-muted);
  overflow-wrap: break-word;
 }

 .bpt-sp-v {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-heading);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
 }

 /* ── A total: a full rule over it, the value in the display face ── */
 .bpt-sp-row--strong {
  align-items: center;
  margin-top: -1px;
  padding: 18px 0 16px;
  border-top: 2px solid transparent;
 }

 .bpt-sp-row--strong::before {
  top: -2px;
  height: 2px;
  background: var(--bpt-heading);
 }

 .bpt-sp-row--strong .bpt-sp-l {
  font-weight: 800;
  color: var(--bpt-heading);
 }

 .bpt-sp-row--strong .bpt-sp-v {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.1;
  letter-spacing: -0.015em;
 }

 .bpt-sp-note {
  margin: 16px 0 0;
  max-width: 60ch;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-muted);
  white-space: pre-line;
 }

 /* ── Sheet: the rows on a white card, its title stamped on the corner ── */
 .bpt-sp-body--sheet {
  position: relative;
  padding: 8px 20px 20px;
 }

 .bpt-sp-body--titled {
  margin-top: 13px;
  padding-top: 22px;
 }

 /* The stamp sits across the card's top edge, on the card's own white. */
 .bpt .bpt-sp-title {
  position: absolute;
  top: -13px;
  left: 16px;
  max-width: calc(100% - 32px);
  margin: 0;
  background: var(--bpt-card);
  overflow: hidden;
  text-overflow: ellipsis;
 }

 .bpt-sp-body--sheet .bpt-sp-rows {
  border-top: 0;
 }

 .bpt-sp-body--sheet .bpt-sp-rows::before {
  display: none;
 }

 /* With nothing under them, the last row needs no line: the card's edge closes it. */
 .bpt-sp-body--sheet .bpt-sp-rows:last-child .bpt-sp-row:last-child {
  border-bottom: 0;
 }

 .bpt-sp-body--sheet .bpt-sp-rows:last-child .bpt-sp-row:last-child::after {
  display: none;
 }

 /* ── Arriving ──
    Nothing here is hidden without script, or for a visitor who asked for
    less motion (the kit sets .bpt-js for neither). */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-rows::before,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-row::after,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-row--strong::before {
  transform: scaleX(0);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-sp-rows::before {
  transition: transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-js .bpt-k .bpt-sp-row::after,
 .bpt-js .bpt-k .bpt-sp-row--strong::before {
  transition: transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms + 120ms);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-l,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-v {
  opacity: 0;
  transform: translateY(8px);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-sp-l {
  transition:
   opacity 0.6s ease calc(var(--i, 0) * 90ms + 160ms),
   transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms + 160ms);
 }

 .bpt-js .bpt-k .bpt-sp-v {
  transition:
   opacity 0.6s ease calc(var(--i, 0) * 90ms + 260ms),
   transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms + 260ms);
 }

 /* The total lands last, from further off. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sp-row--strong .bpt-sp-v {
  transform: translateY(22px) scale(0.92);
 }

 .bpt-js .bpt-k .bpt-sp-row--strong .bpt-sp-v {
  transform-origin: right center;
  transition:
   opacity 0.7s ease calc(var(--i, 0) * 90ms + 320ms),
   transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms + 320ms);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-sp-rows::before,
  .bpt-k .bpt-sp-row::before,
  .bpt-k .bpt-sp-row::after,
  .bpt-k .bpt-sp-l,
  .bpt-k .bpt-sp-v {
   transition: none;
  }
 }

 /* ── With room: two columns of rows, read across ──
    The opening rule runs the full width; each row's hairline stops at the
    gutter. A total spans both columns. */
 @container bpt-sp (min-width: 720px) {
  .bpt-sp-rows--two {
   display: grid;
   grid-template-columns: repeat(2, minmax(0, 1fr));
   column-gap: 48px;
  }

  .bpt-sp-rows--two .bpt-sp-row--strong,
  .bpt-sp-rows--two .bpt-sp-row--span {
   grid-column: 1 / -1;
  }

  .bpt-sp-body--sheet {
   padding: 12px 32px 28px;
  }

  .bpt-sp-body--titled {
   padding-top: 28px;
  }

  .bpt .bpt-sp-title {
   left: 28px;
  }

  /* Two rows can share the last line, so both keep theirs; a last row
     that spans the sheet needs none, as in one column. */
  .bpt-sp-body--sheet .bpt-sp-rows--two:last-child .bpt-sp-row:last-child:not(.bpt-sp-row--span, .bpt-sp-row--strong) {
   border-bottom: 1px solid transparent;
  }

  .bpt-sp-body--sheet .bpt-sp-rows--two:last-child .bpt-sp-row:last-child:not(.bpt-sp-row--span, .bpt-sp-row--strong)::after {
   display: block;
  }
 }
</style>
