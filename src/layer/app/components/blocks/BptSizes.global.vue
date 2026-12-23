<script>
 // The drawings' sums, kept apart from the component so they can be checked
 // on their own. Everything is in inches: every size is drawn in a frame the
 // size of the biggest one, so two drawings shown at the same width are at
 // the same scale and the 8′ visibly outgrows the 6½′.
 //
 // Each size is drawn twice: `tall` (lengthways down the page, centred in the
 // frame: the phone's narrow column) and `wide` (lengthways across, standing
 // on the frame's bottom edge from its left: the row of three, on one
 // baseline).
 const PAD = 1.5; // room around the frame for the rail's stroke
 const RAIL = 6.5; // outside edge to the cushion's nose
 const POCKET = 2.6; // a pocket's radius
 const round = (n) => Math.round(n * 100) / 100;
 const inch = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
 };

 function measure(size) {
  const a = inch(size?.length);
  const b = inch(size?.width);
  return { length: Math.max(a, b), width: Math.min(a, b), ok: a > 0 && b > 0 };
 }

 function draw(size, frame, tall) {
  const rail = Math.min(RAIL, size.width / 5);
  const pocket = Math.min(POCKET, rail * 0.45);
  const play = { length: size.length - 2 * rail, width: size.width - 2 * rail };
  // Where the table's own corner sits in the frame: `along` its length,
  // `across` its width.
  const along = PAD + (tall ? (frame.length - size.length) / 2 : 0);
  const across = PAD + (tall ? (frame.width - size.width) / 2 : frame.width - size.width);
  // Worked out lengthways (x along the table, y across it), then turned.
  const at = (x, y) => (tall ? { x: round(across + y), y: round(along + x) } : { x: round(along + x), y: round(across + y) });
  const box = (x, y, w, h) => ({
   ...at(x, y),
   width: round(tall ? h : w),
   height: round(tall ? w : h),
  });
  const dot = (x, y, r) => {
   const p = at(x, y);
   return { cx: p.x, cy: p.y, r: round(r) };
  };

  // Corner pockets sit a touch outside the cloth's corners, side pockets a
  // touch into the long rails.
  const out = pocket * 0.25;
  const side = pocket * 0.55;
  const pockets = [
   [rail - out, rail - out],
   [size.length - rail + out, rail - out],
   [rail - out, size.width - rail + out],
   [size.length - rail + out, size.width - rail + out],
   [size.length / 2, rail - side],
   [size.length / 2, size.width - rail + side],
  ].map(([x, y]) => dot(x, y, pocket));

  // The rail's sights: three between each pair of pockets, eighteen in all.
  const mid = rail * 0.42;
  const sights = [
   ...[1, 2, 3, 5, 6, 7].flatMap((n) => {
    const x = rail + (play.length * n) / 8;
    return [dot(x, mid, 0.6), dot(x, size.width - mid, 0.6)];
   }),
   ...[1, 2, 3].flatMap((n) => {
    const y = rail + (play.width * n) / 4;
    return [dot(mid, y, 0.6), dot(size.length - mid, y, 0.6)];
   }),
  ];

  // The head string, a quarter of the way down the cloth, and the foot spot.
  const from = at(rail + play.length / 4, rail);
  const to = at(rail + play.length / 4, size.width - rail);
  const view = tall ? { w: frame.width, h: frame.length } : { w: frame.length, h: frame.width };
  return {
   viewBox: `0 0 ${round(view.w + 2 * PAD)} ${round(view.h + 2 * PAD)}`,
   width: round(view.w + 2 * PAD),
   height: round(view.h + 2 * PAD),
   rail: box(0, 0, size.length, size.width),
   cloth: box(rail, rail, play.length, play.width),
   pockets,
   sights,
   string: { x1: from.x, y1: from.y, x2: to.x, y2: to.y },
   spot: dot(rail + (play.length * 3) / 4, size.width / 2, 0.7),
  };
 }

 // What to draw for every size: { frame, items: [{ ok, length, width, tall,
 // wide }] }. A size with a measure missing is `ok: false` and isn't drawn.
 export function sizesDrawing(sizes) {
  const all = (Array.isArray(sizes) ? sizes : []).map(measure);
  const drawn = all.filter((size) => size.ok);
  const frame = {
   length: Math.max(0, ...drawn.map((size) => size.length)),
   width: Math.max(0, ...drawn.map((size) => size.width)),
  };
  return {
   frame,
   items: all.map((size) =>
    size.ok
     ? {
        ok: true,
        length: size.length,
        width: size.width,
        tall: draw(size, frame, true),
        wide: draw(size, frame, false),
       }
     : { ok: false },
   ),
  };
 }
</script>

<script setup>
 // "Shop by size": each table size drawn from above to one scale, its size
 // as a big numeral, how many there are and from what price, and the room
 // it needs. Each one is a single link to that size's tables.
 //
 // It measures itself, not the window. Narrow: a stack of rows, the table
 // drawn lengthways down the left, the words on the right. From about 820px
 // of room: a row of columns, the tables lengthways across and standing on
 // one baseline, so the difference in size reads at a glance.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const sizes = computed(() => props.data.sizes ?? []);
 const drawing = computed(() => sizesDrawing(sizes.value));
 const KINDS = ['tall', 'wide'];
 const hrefOf = (entry) => safeHref(entry.link);
 const photoOf = (entry) => (safeSrc(entry.photo?.src) ? entry.photo : null);
 const outside = (item) => `${item.length}″ × ${item.width}″`;
 const moreHref = computed(() => safeHref(props.data.more_to));
 const hasHead = computed(() => ['tagline', 'headline', 'headline_em', 'lede'].some((key) => shows(key, props.data[key])));
</script>

<template>
 <BptKitBlock class="bpt-sz-block">
  <div class="bpt-wrap bpt-sz-wrap">
   <div v-if="hasHead" class="bpt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </div>

   <ul v-if="sizes.length" class="bpt-sz" role="list" :style="{ '--bpt-sz-n': sizes.length }">
    <li v-for="(entry, index) in sizes" :key="index" class="bpt-sz-i">
     <component :is="hrefOf(entry) ? 'a' : 'div'" class="bpt-sz-c" :class="{ 'bpt-sz-c--photo': photoOf(entry) }" :href="hrefOf(entry) || undefined" v-bind="hrefOf(entry) ? tabAttrs(hrefOf(entry), entry.link_new_tab) : {}">
      <div class="bpt-sz-draw" aria-hidden="true">
       <template v-if="drawing.items[index]?.ok">
        <svg
         v-for="kind in KINDS"
         :key="kind"
         class="bpt-sz-svg"
         :class="`bpt-sz-svg--${kind}`"
         :viewBox="drawing.items[index][kind].viewBox"
         :width="drawing.items[index][kind].width"
         :height="drawing.items[index][kind].height"
         focusable="false"
        >
         <rect class="bpt-sz-rail" v-bind="drawing.items[index][kind].rail" rx="4.5" />
         <rect class="bpt-sz-cloth" v-bind="drawing.items[index][kind].cloth" rx="1" />
         <line class="bpt-sz-string" v-bind="drawing.items[index][kind].string" />
         <circle class="bpt-sz-spot" v-bind="drawing.items[index][kind].spot" />
         <g v-if="kind === 'wide'" class="bpt-sz-sights">
          <circle v-for="(sight, at) in drawing.items[index][kind].sights" :key="at" v-bind="sight" />
         </g>
         <g class="bpt-sz-pockets">
          <circle v-for="(pocket, at) in drawing.items[index][kind].pockets" :key="at" v-bind="pocket" />
         </g>
        </svg>
       </template>
      </div>
      <div class="bpt-sz-txt">
       <p class="bpt-sz-top">
        <TbText :data="data" :field="`sizes.${index}.label`" class="bpt-sz-num" />
        <span v-if="drawing.items[index]?.ok" class="bpt-meta bpt-sz-dim">{{ outside(drawing.items[index]) }}</span>
        <svg v-if="hrefOf(entry)" class="bpt-sz-go" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
         <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
       </p>
       <p v-if="shows(`sizes.${index}.count`, entry.count) || shows(`sizes.${index}.price`, entry.price)" class="bpt-sz-facts">
        <TbText v-if="shows(`sizes.${index}.count`, entry.count)" :data="data" :field="`sizes.${index}.count`" class="bpt-sz-count" />
        <TbText v-if="shows(`sizes.${index}.price`, entry.price)" :data="data" :field="`sizes.${index}.price`" class="bpt-sz-price" />
       </p>
       <TbText v-if="shows(`sizes.${index}.room`, entry.room)" :data="data" :field="`sizes.${index}.room`" tag="p" class="bpt-sz-room" />
      </div>
      <div v-if="photoOf(entry)" class="bpt-well bpt-sz-ph">
       <TbImage :image="photoOf(entry)" :field="`sizes.${index}.photo`" ratio="4 / 3" sizes="120px" />
      </div>
     </component>
    </li>
   </ul>
   <p v-else-if="canvas" class="bpt-sz-hint">Add table sizes in the panel: a size, its length and width in inches, and where it links to.</p>

   <p v-if="shows('more_label', data.more_label)" class="bpt-sz-more">
    <a :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
   </p>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-sz-wrap {
  container: bpt-sz / inline-size;
 }

 .bpt-sz {
  /* How wide the phone's drawing column is: every row the same, so the
     drawings keep one scale down the stack. */
  --bpt-sz-draw: clamp(68px, 21cqi, 104px);
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--bpt-line);
 }

 .bpt-sz-i {
  min-width: 0;
  border-top: 1px solid var(--bpt-line);
 }

 /* ── One size: the drawing down the left, the words on the right ── */
 .bpt-sz-c {
  display: grid;
  grid-template-columns: var(--bpt-sz-draw) minmax(0, 1fr);
  grid-template-areas: 'draw txt';
  align-items: center;
  column-gap: clamp(16px, 5cqi, 28px);
  min-height: 44px;
  padding: 18px 0;
  color: inherit;
  text-decoration: none;
 }

 .bpt-sz-c--photo {
  grid-template-areas:
   'draw txt'
   'draw ph';
  row-gap: 12px;
 }

 .bpt .bpt-sz-c:focus-visible {
  outline-offset: 4px;
  border-radius: var(--bpt-r-thumb);
 }

 .bpt-sz-draw {
  grid-area: draw;
  min-width: 0;
  line-height: 0;
 }

 .bpt-sz-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
 }

 .bpt-sz-svg--wide {
  display: none;
 }

 /* The drawing is in inches; its lines keep their weight at any scale. */
 .bpt-sz-svg * {
  vector-effect: non-scaling-stroke;
 }

 .bpt-sz-rail {
  fill: var(--bpt-card);
  stroke: var(--bpt-accent);
  stroke-width: 1.5px;
 }

 .bpt-sz-cloth {
  fill: color-mix(in srgb, var(--bpt-accent) 10%, var(--bpt-card));
  stroke: var(--bpt-accent);
  stroke-width: 1px;
 }

 .bpt-sz-string {
  stroke: color-mix(in srgb, var(--bpt-accent) 45%, transparent);
  stroke-width: 1px;
  stroke-dasharray: 2 3;
 }

 .bpt-sz-spot,
 .bpt-sz-pockets {
  fill: var(--bpt-accent);
 }

 .bpt-sz-sights {
  fill: color-mix(in srgb, var(--bpt-accent) 55%, transparent);
 }

 .bpt-sz-c:hover .bpt-sz-cloth {
  fill: color-mix(in srgb, var(--bpt-accent) 24%, var(--bpt-card));
 }

 /* ── The words: a giant numeral against small labels ── */
 .bpt-sz-txt {
  grid-area: txt;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
 }

 .bpt-sz-txt p {
  margin: 0;
 }

 .bpt-sz-top {
  display: flex;
  align-items: baseline;
  gap: 12px;
 }

 .bpt-sz-num {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(clamp(46px, 15cqi, 60px) * var(--site-heading-scale, 1));
  line-height: 0.95;
  letter-spacing: -0.03em;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-sz-dim {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
 }

 .bpt-sz-go {
  flex: none;
  align-self: center;
  margin-left: auto;
  color: var(--bpt-accent);
 }

 .bpt-sz-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
  font-weight: 800;
  font-size: var(--bpt-t-base);
  line-height: 1.3;
  color: var(--bpt-ink);
 }

 .bpt-sz-price {
  color: var(--bpt-accent);
 }

 /* A hairline between the two facts, like a table's tag. */
 .bpt-sz-count + .bpt-sz-price {
  padding-left: 12px;
  border-left: 1px solid var(--bpt-line-strong);
 }

 .bpt-sz-room {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.4;
  color: var(--bpt-muted);
  text-wrap: balance;
 }

 .bpt-sz-ph {
  grid-area: ph;
  width: 104px;
  padding: 4px;
  border-radius: calc(var(--bpt-r-thumb) + 4px);
 }

 .bpt-sz-ph .tb-image {
  border-radius: var(--bpt-r-thumb);
 }

 .bpt-sz-more {
  margin: clamp(12px, 2cqi, 24px) 0 0;
 }

 .bpt-sz-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-sz-cloth {
   transition: fill 0.2s ease;
  }

  .bpt-sz-go {
   transition: transform 0.2s ease;
  }

  .bpt-sz-c:hover .bpt-sz-go {
   transform: translateX(4px);
  }
 }

 /* On the narrowest phones the numeral and the arrow keep the row. */
 @container bpt-sz (max-width: 339px) {
  .bpt-sz-dim {
   display: none;
  }
 }

 /* ── With room: a row of columns, the tables standing on one baseline ── */
 @container bpt-sz (min-width: 820px) {
  .bpt-sz {
   grid-template-columns: repeat(var(--bpt-sz-n, 3), minmax(0, 1fr));
   column-gap: clamp(32px, 5cqi, 64px);
   border-bottom: 0;
  }

  .bpt-sz-i {
   display: flex;
   border-top: 0;
  }

  .bpt-sz-c {
   flex: 1;
   grid-template-columns: minmax(0, 1fr);
   grid-template-areas:
    'draw'
    'txt';
   grid-template-rows: auto 1fr;
   align-items: start;
   row-gap: 0;
   padding: 0;
  }

  .bpt-sz-c--photo {
   grid-template-columns: minmax(0, 1fr) auto;
   grid-template-areas:
    'draw draw'
    'txt ph';
   column-gap: 16px;
  }

  /* Every drawing has the same frame and the same width, so one scale; each
     table stands on the frame's bottom edge, which is the rule below. */
  .bpt-sz-draw {
   padding-bottom: 14px;
   border-bottom: 1px solid var(--bpt-line-strong);
  }

  .bpt-sz-svg--tall {
   display: none;
  }

  .bpt-sz-svg--wide {
   display: block;
   max-width: 380px;
  }

  .bpt-sz-txt {
   gap: 8px;
   padding-top: 20px;
  }

  .bpt-sz-num {
   /* As big as its column takes: smaller when there are four. */
   font-size: calc(clamp(48px, 23cqi / var(--bpt-sz-n, 3), 92px) * var(--site-heading-scale, 1));
  }

  .bpt-sz-ph {
   margin-top: 24px;
   width: 112px;
  }
 }
</style>
