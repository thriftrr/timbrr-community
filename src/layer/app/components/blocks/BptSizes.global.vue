<script>
 // The drawings' sums, kept apart from the component so they can be checked
 // on their own. Everything is in inches. Each option is its room from above
 // (a thin outline) with the table in the middle of it (rail, cloth, six
 // pockets), and the room's length and width marked along its top and right
 // sides. Every option is drawn in a frame the size of the biggest room,
 // standing on the frame's bottom edge from its left, so drawings shown at
 // the same width are at one scale and stand on one baseline: the room and
 // the table both grow from the first to the last.
 //
 // An option with no room typed (or a room smaller than its table) is its
 // table alone, to the same scale.
 const EDGE = 1.5; // room around the frame for a stroke
 const DIM = 7; // room above and to the right for the measure lines
 const OFF = 4; // a measure line's distance from its wall
 const TICK = 2; // half the tick that ends a measure line
 const RAIL = 6.5; // the table's outside edge to the cushion's nose
 const POCKET = 2.6; // a pocket's radius
 const round = (n) => Math.round(n * 100) / 100;
 const inch = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
 };
 const longShort = (a, b) => ({ length: Math.max(a, b), width: Math.min(a, b) });

 function measure(size) {
  const table = longShort(inch(size?.length), inch(size?.width));
  const room = longShort(inch(size?.room_length), inch(size?.room_width));
  const ok = table.width > 0;
  return { table, room, ok, hasRoom: ok && room.length >= table.length && room.width >= table.width };
 }

 // 192 → 16′, 186 → 15½′, 190 → 15′ 10″.
 export function feet(inches) {
  const n = inch(inches);
  const whole = Math.floor(n / 12);
  const rest = round(n - whole * 12);
  if (!rest) return `${whole}′`;
  if (rest === 6) return `${whole}½′`;
  return `${whole}′ ${rest}″`;
 }

 function draw(size, frame, view) {
  const { table } = size;
  const box = size.hasRoom ? size.room : table;
  // The room stands on the frame's bottom edge, from its left.
  const bx = EDGE;
  const by = DIM + frame.width - box.width;
  // The table, in the middle of it.
  const tx = bx + (box.length - table.length) / 2;
  const ty = by + (box.width - table.width) / 2;
  const rail = Math.min(RAIL, table.width / 5);
  const pocket = Math.min(POCKET, rail * 0.45);
  const rect = (x, y, w, h) => ({ x: round(x), y: round(y), width: round(w), height: round(h) });
  // Corner pockets sit a touch outside the cloth's corners, side pockets a
  // touch into the long rails.
  const out = pocket * 0.25;
  const side = pocket * 0.55;
  const pockets = [
   [rail - out, rail - out],
   [table.length - rail + out, rail - out],
   [rail - out, table.width - rail + out],
   [table.length - rail + out, table.width - rail + out],
   [table.length / 2, rail - side],
   [table.length / 2, table.width - rail + side],
  ].map(([x, y]) => ({ cx: round(tx + x), cy: round(ty + y), r: round(pocket) }));

  const drawing = {
   ok: true,
   hasRoom: size.hasRoom,
   viewBox: `0 0 ${view.width} ${view.height}`,
   width: view.width,
   height: view.height,
   room: size.hasRoom ? rect(bx, by, box.length, box.width) : null,
   rail: rect(tx, ty, table.length, table.width),
   cloth: rect(tx + rail, ty + rail, table.length - 2 * rail, table.width - 2 * rail),
   pockets,
   dims: '',
   labels: null,
  };
  if (!size.hasRoom) return drawing;

  // The measure lines: along the top wall and down the right one, a tick at
  // each end. Their labels are words over the drawing, placed by where each
  // line's middle falls in the frame (a share of its width and height).
  const p = round;
  const top = by - OFF;
  const right = bx + box.length + OFF;
  drawing.dims =
   `M${p(bx)} ${p(top)}H${p(bx + box.length)}M${p(bx)} ${p(top - TICK)}v${2 * TICK}M${p(bx + box.length)} ${p(top - TICK)}v${2 * TICK}` +
   `M${p(right)} ${p(by)}V${p(by + box.width)}M${p(right - TICK)} ${p(by)}h${2 * TICK}M${p(right - TICK)} ${p(by + box.width)}h${2 * TICK}`;
  const share = (n, of) => `${round((n / of) * 100)}%`;
  drawing.labels = {
   top: { text: feet(box.length), left: share(bx + box.length / 2, view.width), top: share(top - TICK, view.height) },
   side: { text: feet(box.width), left: share(right + TICK, view.width), top: share(by + box.width / 2, view.height) },
  };
  return drawing;
 }

 // What to draw for every option: { frame, items }. An option whose table
 // has a measure missing is `{ ok: false }` and isn't drawn.
 export function roomsDrawing(sizes) {
  const all = (Array.isArray(sizes) ? sizes : []).map(measure);
  const boxes = all.filter((size) => size.ok).map((size) => (size.hasRoom ? size.room : size.table));
  const frame = { length: Math.max(0, ...boxes.map((box) => box.length)), width: Math.max(0, ...boxes.map((box) => box.width)) };
  const view = { width: round(EDGE + frame.length + DIM), height: round(DIM + frame.width + EDGE) };
  return { frame, view, items: all.map((size) => (size.ok ? draw(size, frame, view) : { ok: false })) };
 }
</script>

<script setup>
 // "Shop by size", starting from the room. Each option is a room: a letter
 // (A, B, C, by its place) and a small label, the smallest room as the big
 // numeral, the table that fits it, how many there are and from what price.
 // Beside it, that room from above with the table in it, every option to
 // one scale. Each option is a single link to that size's tables.
 //
 // It measures itself, not the window. Narrow: a stack of options, the room
 // size across the full width (always on one line), the drawing under it on
 // the left and the answer on the right. From about 820px of room: a row of
 // columns, the drawings on top and standing on one baseline, so the rooms
 // and the tables growing reads at a glance.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const sizes = computed(() => props.data.sizes ?? []);
 const drawing = computed(() => roomsDrawing(sizes.value));
 const LETTERS = 'ABCDEFGH';
 // How it arrives (the kit says when: KitBlock.vue § Motion): room by room,
 // A then B then C. Each room's words rise in turn (the kit's data-bpt-rise,
 // three steps of --i per room) while its drawing traces itself: the room's
 // outline, the table's rail, the cloth fading in, the pockets landing (the
 // CSS at the bottom, timed from --n, the room's place).
 const MORE_AT = computed(() => sizes.value.length * 3 + 1);
 const hrefOf = (entry) => safeHref(entry.link);
 const photoOf = (entry) => (safeSrc(entry.photo?.src) ? entry.photo : null);
 // The line this block drew before it led with the room: only for an option
 // with no room size.
 const oldRoom = (entry) => !hasWords(entry.room_size) && hasWords(entry.room);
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
     <component
      :is="hrefOf(entry) ? 'a' : 'div'"
      class="bpt-sz-c"
      :class="{ 'bpt-sz-c--photo': photoOf(entry) }"
      :style="{ '--n': index }"
      :href="hrefOf(entry) || undefined"
      v-bind="hrefOf(entry) ? tabAttrs(hrefOf(entry), entry.link_new_tab) : {}"
     >
      <p v-if="data.letters || shows('room_label', data.room_label)" class="bpt-sz-top" data-bpt-rise :style="{ '--i': index * 3 }">
       <span v-if="data.letters" class="bpt-sz-letter">{{ LETTERS[index] }}</span>
       <TbText v-if="shows('room_label', data.room_label)" :data="data" field="room_label" class="bpt-meta bpt-sz-label" />
      </p>
      <TbText v-if="shows(`sizes.${index}.room_size`, entry.room_size)" :data="data" :field="`sizes.${index}.room_size`" tag="p" class="bpt-sz-num" data-bpt-rise :style="{ '--i': index * 3 + 1 }" />
      <div class="bpt-sz-draw" aria-hidden="true">
       <div v-if="drawing.items[index]?.ok" class="bpt-sz-plan">
        <svg class="bpt-sz-svg" :viewBox="drawing.items[index].viewBox" :width="drawing.items[index].width" :height="drawing.items[index].height" focusable="false">
         <rect v-if="drawing.items[index].room" class="bpt-sz-floor" v-bind="drawing.items[index].room" rx="1" />
         <path v-if="drawing.items[index].dims" class="bpt-sz-dims" :d="drawing.items[index].dims" />
         <rect class="bpt-sz-rail" v-bind="drawing.items[index].rail" rx="4.5" />
         <rect class="bpt-sz-cloth" v-bind="drawing.items[index].cloth" rx="1" />
         <g class="bpt-sz-pockets">
          <circle v-for="(pocket, at) in drawing.items[index].pockets" :key="at" v-bind="pocket" :style="{ '--j': at }" />
         </g>
        </svg>
        <template v-if="drawing.items[index].labels">
         <span class="bpt-sz-lbl bpt-sz-lbl--top" :style="{ left: drawing.items[index].labels.top.left, top: drawing.items[index].labels.top.top }">{{ drawing.items[index].labels.top.text }}</span>
         <span class="bpt-sz-lbl bpt-sz-lbl--side" :style="{ left: drawing.items[index].labels.side.left, top: drawing.items[index].labels.side.top }">{{ drawing.items[index].labels.side.text }}</span>
        </template>
       </div>
      </div>
      <div class="bpt-sz-txt" data-bpt-rise :style="{ '--i': index * 3 + 2 }">
       <p class="bpt-sz-fits">
        <span class="bpt-sz-ans">
         <TbText v-if="shows('fits_label', data.fits_label)" :data="data" field="fits_label" />{{ ' ' }}<TbText :data="data" :field="`sizes.${index}.label`" tag="em" class="bpt-em" />{{ ' '
         }}<TbText v-if="shows('fits_after', data.fits_after)" :data="data" field="fits_after" />
        </span>
        <svg v-if="hrefOf(entry)" class="bpt-sz-go" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
         <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
       </p>
       <p v-if="shows(`sizes.${index}.count`, entry.count) || shows(`sizes.${index}.price`, entry.price)" class="bpt-sz-facts">
        <TbText v-if="shows(`sizes.${index}.count`, entry.count)" :data="data" :field="`sizes.${index}.count`" class="bpt-sz-count" />
        <TbText v-if="shows(`sizes.${index}.price`, entry.price)" :data="data" :field="`sizes.${index}.price`" class="bpt-sz-price" />
       </p>
       <TbText v-if="oldRoom(entry)" :data="data" :field="`sizes.${index}.room`" tag="p" class="bpt-sz-room" />
      </div>
      <div v-if="photoOf(entry)" class="bpt-well bpt-sz-ph" data-bpt-rise :style="{ '--i': index * 3 + 3 }">
       <TbImage :image="photoOf(entry)" :field="`sizes.${index}.photo`" ratio="4 / 3" sizes="120px" />
      </div>
     </component>
    </li>
   </ul>
   <p v-else-if="canvas" class="bpt-sz-hint">Add rooms in the panel: the smallest room, the table that fits it, their inches for the drawing, and where it links to.</p>

   <p v-if="shows('more_label', data.more_label)" class="bpt-sz-more" data-bpt-rise :style="{ '--i': MORE_AT }">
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

 /* ── One option: the room size across the top, then the drawing beside
       the answer. Every option's drawing column is the same width, so the
       drawings keep one scale down the stack. ── */
 .bpt-sz-c {
  display: grid;
  grid-template-columns: clamp(132px, 46cqi, 210px) minmax(0, 1fr);
  grid-template-areas:
   'top top'
   'num num'
   'draw txt';
  align-items: center;
  column-gap: clamp(14px, 4cqi, 28px);
  min-height: 44px;
  padding: 22px 0 24px;
  color: inherit;
  text-decoration: none;
 }

 .bpt-sz-c--photo {
  grid-template-areas:
   'top top'
   'num num'
   'draw txt'
   'ph ph';
 }

 .bpt .bpt-sz-c:focus-visible {
  outline-offset: 4px;
  border-radius: var(--bpt-r-thumb);
 }

 .bpt-sz-c p {
  margin: 0;
 }

 /* ── The letter and its label ── */
 .bpt-sz-top {
  grid-area: top;
  display: flex;
  align-items: center;
  gap: 10px;
 }

 .bpt-sz-letter {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1.5px solid var(--bpt-accent);
  border-radius: 50%;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  line-height: 1;
  color: var(--bpt-accent);
 }

 /* ── The room: the big numeral, always on one line ── */
 .bpt-sz-num {
  grid-area: num;
  padding-top: 8px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: clamp(32px, 14cqi, 60px);
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 /* ── The drawing. The plan is in inches; its lines keep their weight at
       any scale. Room above it and to its right for the two measures. ── */
 .bpt-sz-draw {
  grid-area: draw;
  min-width: 0;
  padding: 30px 36px 0 0;
  line-height: 0;
 }

 .bpt-sz-plan {
  position: relative;
 }

 .bpt-sz-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
 }

 .bpt-sz-svg * {
  vector-effect: non-scaling-stroke;
 }

 .bpt-sz-floor {
  fill: var(--bpt-card);
  stroke: var(--bpt-heading);
  stroke-width: 1.25px;
 }

 .bpt-sz-dims {
  fill: none;
  stroke: var(--bpt-line-strong);
  stroke-width: 1px;
 }

 .bpt-sz-rail {
  fill: var(--bpt-card);
  stroke: var(--bpt-accent);
  stroke-width: 1.5px;
 }

 .bpt-sz-cloth {
  fill: color-mix(in srgb, var(--bpt-accent) 14%, var(--bpt-card));
  stroke: var(--bpt-accent);
  stroke-width: 1px;
 }

 .bpt-sz-pockets {
  fill: var(--bpt-accent);
 }

 .bpt-sz-c:hover .bpt-sz-cloth {
  fill: color-mix(in srgb, var(--bpt-accent) 32%, var(--bpt-card));
 }

 .bpt-sz-lbl {
  position: absolute;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  line-height: 1;
  letter-spacing: 0.02em;
  color: var(--bpt-muted);
  white-space: nowrap;
 }

 .bpt-sz-lbl--top {
  transform: translate(-50%, calc(-100% - 4px));
 }

 .bpt-sz-lbl--side {
  transform: translate(5px, -50%);
 }

 /* ── The answer: which table, how many, from what price ── */
 .bpt-sz-txt {
  grid-area: txt;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding-top: 30px;
 }

 .bpt-sz-fits {
  display: flex;
  align-items: center;
  gap: 10px;
 }

 .bpt-sz-ans {
  min-width: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
 }

 .bpt-sz-ans .bpt-em {
  white-space: nowrap;
 }

 .bpt-sz-go {
  flex: none;
  margin-left: auto;
  color: var(--bpt-accent);
 }

 .bpt-sz-facts {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  line-height: 1.3;
  color: var(--bpt-ink);
 }

 .bpt-sz-price {
  color: var(--bpt-accent);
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
  margin-top: 16px;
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

 /* ── Motion ── */
 @media (prefers-reduced-motion: no-preference) {
  .bpt-sz-cloth {
   transition: fill 0.25s ease;
  }

  /* Under the pointer the whole option lifts a little and its arrow slides. */
  .bpt-sz-c,
  .bpt-sz-go {
   transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-sz-c:hover .bpt-sz-go,
  .bpt-sz-c:focus-visible .bpt-sz-go {
   transform: translateX(5px);
  }

  @media (hover: hover) {
   .bpt-sz-c:hover {
    transform: translateY(-3px);
   }
  }

  /* Until the block is seen the drawings wait, hidden as one piece (shown
     anyway after four seconds, should the page never wake). */
  .bpt-js .bpt-k:not(.bpt-in) .bpt-sz-plan {
   opacity: 0;
   animation: bpt-failsafe 0s 4s forwards;
  }

  /* Then each room draws itself, a third of a second after the one before:
     the outline is traced, then the table's rail, the cloth fades in, the
     pockets land and the two measures appear. Each piece is held at its
     start only until its turn (fill-mode backwards), so once it has played
     nothing of the animation is left on it. Never on the studio's canvas. */
  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-plan {
   --bpt-sz-at: calc(var(--n, 0) * 320ms + 150ms);
  }

  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-floor {
   animation: bpt-sz-trace-room 1.1s cubic-bezier(0.5, 0, 0.2, 1) var(--bpt-sz-at) backwards;
  }

  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-rail {
   animation: bpt-sz-trace-table 0.9s cubic-bezier(0.5, 0, 0.2, 1) calc(var(--bpt-sz-at) + 0.5s) backwards;
  }

  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-cloth {
   animation: bpt-sz-fade 0.7s ease calc(var(--bpt-sz-at) + 1.05s) backwards;
  }

  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-pockets circle {
   transform-box: fill-box;
   transform-origin: center;
   animation: bpt-sz-pocket 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--bpt-sz-at) + 1.3s + var(--j, 0) * 50ms) backwards;
  }

  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-dims,
  html.bpt-js:not([data-timbrr-canvas]) .bpt-k.bpt-in .bpt-sz-lbl {
   animation: bpt-sz-fade 0.6s ease calc(var(--bpt-sz-at) + 0.8s) backwards;
  }
 }

 /* A dash longer than any outline here, slid off its line: the stroke is
    traced from its start whichever way a browser measures the dash under
    non-scaling-stroke. */
 @keyframes bpt-sz-trace-room {
  from {
   stroke-dasharray: 1400;
   stroke-dashoffset: 1400;
   fill-opacity: 0;
  }

  60% {
   fill-opacity: 0;
  }

  to {
   stroke-dasharray: 1400;
   stroke-dashoffset: 0;
   fill-opacity: 1;
  }
 }

 @keyframes bpt-sz-trace-table {
  from {
   stroke-dasharray: 700;
   stroke-dashoffset: 700;
   fill-opacity: 0;
  }

  60% {
   fill-opacity: 0;
  }

  to {
   stroke-dasharray: 700;
   stroke-dashoffset: 0;
   fill-opacity: 1;
  }
 }

 @keyframes bpt-sz-fade {
  from {
   opacity: 0;
  }
 }

 @keyframes bpt-sz-pocket {
  from {
   opacity: 0;
   transform: scale(0);
  }
 }

 /* ── With room: a row of columns, the rooms standing on one baseline ── */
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
    'top'
    'num'
    'txt';
   grid-template-rows: auto auto auto 1fr;
   align-items: start;
   padding: 0;
  }

  .bpt-sz-c--photo {
   grid-template-areas:
    'draw'
    'top'
    'num'
    'txt'
    'ph';
   grid-template-rows: auto auto auto auto 1fr;
  }

  /* Every drawing has the same frame and the same width, so one scale; each
     room stands on the frame's bottom edge, which is the rule below. */
  .bpt-sz-draw {
   padding: 20px 40px 14px 0;
   border-bottom: 1px solid var(--bpt-line-strong);
  }

  .bpt-sz-plan {
   max-width: 360px;
  }

  .bpt-sz-top {
   padding-top: 22px;
  }

  /* As big as its column takes on one line: smaller when there are four. */
  .bpt-sz-num {
   font-size: clamp(28px, 13.5cqi / var(--bpt-sz-n, 3), 56px);
  }

  .bpt-sz-txt {
   padding-top: 14px;
  }

  .bpt-sz-ans {
   font-size: var(--bpt-t-xl);
  }

  .bpt-sz-facts {
   flex-direction: row;
   flex-wrap: wrap;
   align-items: baseline;
   gap: 2px 12px;
   font-size: var(--bpt-t-base);
  }

  /* A hairline between the two facts, like a table's tag. */
  .bpt-sz-count + .bpt-sz-price {
   padding-left: 12px;
   border-left: 1px solid var(--bpt-line-strong);
  }
 }
</style>
