<script>
 // The drawing's sums, kept apart from the component so they can be checked
 // on their own. Everything is worked out from inches: one scale for every
 // size (the biggest room fills the frame), so switching sizes shows the
 // table and the room growing against each other.
 const VIEW = { width: 348, height: 296, top: 38, side: 24, bottom: 15 };
 // How far the cushion's nose sits in from the table's outside edge.
 const CUSHION = 7;
 // The cue's line stops just inside the wall's stroke, with a tick across it.
 const WALL_GAP = 3;
 const TICK = 6;
 const round = (n) => Math.round(n * 100) / 100;
 const inch = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
 };

 function measure(size) {
  const table = { length: inch(size?.table_length), width: inch(size?.table_width) };
  const room = { length: inch(size?.room_length), width: inch(size?.room_width) };
  const ok = table.length > 0 && table.width > 0 && room.length >= table.length && room.width >= table.width;
  return { table, room, ok };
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

 // What to draw for sizes[index], or null when its numbers can't be drawn
 // (something missing, or a table bigger than its room).
 export function fitDrawing(sizes, index) {
  const all = (Array.isArray(sizes) ? sizes : []).map(measure);
  const size = all[index];
  if (!size?.ok) return null;
  const drawn = all.filter((entry) => entry.ok);
  const scale = Math.min((VIEW.width - 2 * VIEW.side) / Math.max(...drawn.map((entry) => entry.room.length)), (VIEW.height - VIEW.top - VIEW.bottom) / Math.max(...drawn.map((entry) => entry.room.width)));

  const room = { w: size.room.length * scale, h: size.room.width * scale };
  room.x = (VIEW.width - room.w) / 2;
  room.y = VIEW.top;
  const cx = VIEW.width / 2;
  const cy = room.y + room.h / 2;
  const rail = { w: size.table.length * scale, h: size.table.width * scale };
  rail.x = cx - rail.w / 2;
  rail.y = cy - rail.h / 2;
  const cushion = Math.min(CUSHION, size.table.length / 4, size.table.width / 4);
  const inset = cushion * scale;
  const cloth = { x: rail.x + inset, y: rail.y + inset, w: rail.w - 2 * inset, h: rail.h - 2 * inset };

  const right = rail.x + rail.w;
  const bottom = rail.y + rail.h;
  // From the table's edge to just inside each wall.
  const reach = { x: room.x + room.w - WALL_GAP - right, y: room.y + room.h - WALL_GAP - bottom };
  const p = (n) => round(n);
  // Over the rail, cushion to edge: drawn in the card's color.
  const on = `M${p(cloth.x + cloth.w)} ${p(cy)}H${p(right)}M${p(cloth.x)} ${p(cy)}H${p(rail.x)}M${p(cx)} ${p(cloth.y + cloth.h)}V${p(bottom)}M${p(cx)} ${p(cloth.y)}V${p(rail.y)}`;
  // Across the floor, edge to wall, with a tick at the wall: one stroke for
  // each side, each starting at the table, so it can be drawn outward.
  const arms = [];
  if (reach.x >= TICK) {
   const east = right + reach.x;
   const west = rail.x - reach.x;
   arms.push(`M${p(right)} ${p(cy)}H${p(east)}v${-TICK}v${2 * TICK}`, `M${p(rail.x)} ${p(cy)}H${p(west)}v${-TICK}v${2 * TICK}`);
  }
  if (reach.y >= TICK) {
   const south = bottom + reach.y;
   const north = rail.y - reach.y;
   arms.push(`M${p(cx)} ${p(bottom)}V${p(south)}h${-TICK}h${2 * TICK}`, `M${p(cx)} ${p(rail.y)}V${p(north)}h${-TICK}h${2 * TICK}`);
  }

  const box = (rect) => ({ x: p(rect.x), y: p(rect.y), width: p(rect.w), height: p(rect.h) });
  return {
   viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
   scale,
   room: box(room),
   rail: box(rail),
   cloth: box(cloth),
   on,
   arms,
   // Cushion to wall, in inches: what a cue has on each side.
   clear: { length: round((size.room.length - size.table.length) / 2 + cushion), width: round((size.room.width - size.table.width) / 2 + cushion) },
   labels: {
    top: { x: p(cx), y: p(room.y - 12) },
    side: { x: p(room.x - 10), y: p(cy) },
    // Each only where there's room for its words.
    table: cloth.w >= 84 && cloth.h >= 22 ? { x: p(cx), y: p(cy + 4.5) } : null,
    east: reach.x >= 56 ? { x: p(right + reach.x / 2), y: p(cy - 9) } : null,
    south: reach.y >= 24 ? { x: p(cx + 10), y: p(bottom + reach.y / 2 + 4.5) } : null,
   },
  };
 }
</script>

<script setup>
 // "Will it fit?": a segmented control over one card. The page arrives with
 // the starting size drawn (the others are in the table under it), so it
 // reads whole before any script runs; picking a size is this visitor's own
 // state. The control is a radio group: Tab reaches the picked size, the
 // arrow keys, Home and End move the pick.
 //
 // It measures itself, not the window: from about 820px of room the card
 // sits beside the table of every size, or, with that table off, the
 // drawing sits beside the card's words. In a Split's column it stays
 // stacked.
 //
 // Motion. On first view (the kit's .bpt-in, bpt/KitBlock.vue) the room's
 // outline draws itself, the table fades in, and the cue lines draw outward
 // from it to the walls. When the visitor picks another size the pill
 // slides to it, the room and the table grow or shrink to their new
 // measure (where the browser can animate a rectangle's geometry; anywhere
 // else they change at once), the cue lines draw out again and the card's
 // words swap with a quick fade. None of it without script, or for a
 // visitor who asked for less motion.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const sizes = computed(() => props.data.sizes ?? []);
 const startAt = () => Math.min(Math.max(Math.round(Number(props.data.start) || 1), 1), Math.max(sizes.value.length, 1)) - 1;
 const picked = ref(startAt());
 // In the studio: "Starts on" changed, or a size was added or taken away.
 watch(
  () => [props.data.start, sizes.value.length],
  () => (picked.value = startAt()),
 );
 const size = computed(() => sizes.value[picked.value] ?? null);

 const options = ref([]);
 // True once this visitor has picked a size: what is drawn anew after that
 // fades or draws in (what the page arrived with never does).
 const swapped = ref(false);
 function pick(index, focus = false) {
  if (index !== picked.value) swapped.value = true;
  picked.value = index;
  if (focus) nextTick(() => options.value[index]?.focus());
 }
 function onKey(event) {
  const last = sizes.value.length - 1;
  const to = { ArrowRight: picked.value + 1, ArrowDown: picked.value + 1, ArrowLeft: picked.value - 1, ArrowUp: picked.value - 1, Home: 0, End: last }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  pick(to < 0 ? last : to > last ? 0 : to, true);
 }

 const fill = (words, values) => String(words ?? '').replace(/\{(\w+)\}/g, (token, key) => (key in values ? values[key] : token));
 const outside = (entry) => `${entry.table_length}″ × ${entry.table_width}″`;
 const cue = computed(() => `${props.data.cue}″ ${props.data.cue_label}`.trim());
 const values = computed(() => (size.value ? { size: size.value.label, table: outside(size.value), room: size.value.room, cue: props.data.cue } : { cue: props.data.cue }));
 const sizeLine = computed(() => fill(props.data.size_line, values.value));
 const fitsLine = computed(() => fill(props.data.fits_line, values.value));
 const drawingNote = computed(() => fill(props.data.drawing_note, values.value));

 const drawing = computed(() => fitDrawing(sizes.value, picked.value));
 const walls = computed(() => (size.value ? { length: feet(size.value.room_length), width: feet(size.value.room_width) } : null));
 const drawingAlt = computed(() =>
  size.value && walls.value
   ? `Top-down drawing to scale: a ${size.value.label} table, ${outside(size.value)} outside, centred in a ${walls.value.length} by ${walls.value.width} room, with a ${props.data.cue} inch cue reaching from the cushion to the wall on all four sides.`
   : '',
 );
 const linkHref = computed(() => safeHref(size.value?.button_to));
 const withTable = computed(() => Boolean(props.data.show_table && sizes.value.length));
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('intro', props.data.intro));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-fit-block">
  <div class="bpt-fit-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div class="bpt-fit" :class="{ 'bpt-fit--solo': !withTable }">
    <div v-if="hasHead" class="bpt-fit-head">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="bpt-h2" />
     <TbText v-if="shows('intro', data.intro)" :data="data" field="intro" tag="p" class="bpt-lede" multiline />
    </div>

    <div v-if="size" class="bpt-fit-pick">
     <div v-if="sizes.length > 1" class="bpt-fit-seg" role="radiogroup" aria-label="Table size" data-bpt-rise :style="{ '--bpt-fit-n': sizes.length, '--bpt-fit-at': picked }" @keydown="onKey">
      <span class="bpt-fit-pill" aria-hidden="true"></span>
      <button
       v-for="(entry, index) in sizes"
       :key="index"
       ref="options"
       type="button"
       role="radio"
       class="bpt-fit-o"
       :class="{ 'is-on': index === picked }"
       :aria-checked="index === picked"
       :tabindex="index === picked ? 0 : -1"
       @click="pick(index)"
      >
       {{ entry.label }}
      </button>
     </div>

     <div data-bpt-rise class="bpt-card bpt-fit-card" :class="{ 'bpt-fit-card--drawn': drawing, 'is-swapped': swapped }" :style="{ '--i': 1 }">
      <div class="bpt-fit-top" aria-live="polite" aria-atomic="true">
       <p v-if="sizeLine" :key="`size-${picked}`" class="bpt-eb bpt-fit-swap">{{ sizeLine }}</p>
       <h3 v-if="fitsLine" :key="`fits-${picked}`" class="bpt-fit-t bpt-fit-swap">{{ fitsLine }}</h3>
      </div>
      <div v-if="drawing" class="bpt-fit-well">
       <svg class="bpt-fit-svg" :viewBox="drawing.viewBox" width="100%" role="img" :aria-label="drawingAlt">
        <rect class="bpt-fit-room" v-bind="drawing.room" rx="4" pathLength="1" />
        <g class="bpt-fit-table">
         <rect class="bpt-fit-rail" v-bind="drawing.rail" rx="8" />
         <rect class="bpt-fit-cloth" v-bind="drawing.cloth" rx="2" />
        </g>
        <!-- Drawn anew for each size: the rectangles above stay and change shape. -->
        <g :key="picked" class="bpt-fit-marks">
         <text class="bpt-fit-lbl bpt-fit-late" :x="drawing.labels.top.x" :y="drawing.labels.top.y" text-anchor="middle">{{ walls.length }} wall</text>
         <text class="bpt-fit-lbl bpt-fit-late" :transform="`translate(${drawing.labels.side.x} ${drawing.labels.side.y}) rotate(-90)`" text-anchor="middle">{{ walls.width }} wall</text>
         <text v-if="drawing.labels.table" class="bpt-fit-lbl bpt-fit-lbl--on bpt-fit-late" :x="drawing.labels.table.x" :y="drawing.labels.table.y" text-anchor="middle">{{ outside(size) }}</text>
         <path class="bpt-fit-cue bpt-fit-cue--on bpt-fit-late" :d="drawing.on" />
         <path v-for="(arm, n) in drawing.arms" :key="n" class="bpt-fit-cue bpt-fit-arm" :d="arm" pathLength="1" />
         <text v-if="drawing.labels.east" class="bpt-fit-lbl bpt-fit-late bpt-fit-late--end" :x="drawing.labels.east.x" :y="drawing.labels.east.y" text-anchor="middle">{{ cue }}</text>
         <text v-if="drawing.labels.south" class="bpt-fit-lbl bpt-fit-late bpt-fit-late--end" :x="drawing.labels.south.x" :y="drawing.labels.south.y">{{ cue }}</text>
        </g>
       </svg>
      </div>
      <div class="bpt-fit-foot">
       <p v-if="drawingNote || shows(`sizes.${picked}.note`, size.note)" :key="`note-${picked}`" class="bpt-fit-note bpt-fit-swap">
        <template v-if="drawingNote">{{ drawingNote }}{{ ' ' }}</template>
        <TbText v-if="shows(`sizes.${picked}.note`, size.note)" :key="picked" :data="data" :field="`sizes.${picked}.note`" multiline />
       </p>
       <a v-if="shows(`sizes.${picked}.button_label`, size.button_label)" :href="linkHref" v-bind="tabAttrs(linkHref, size.button_to_new_tab)" class="bpt-btn bpt-btn--link">
        <TbText :key="picked" :data="data" :field="`sizes.${picked}.button_label`" />
       </a>
      </div>
     </div>
    </div>

    <table v-if="withTable" class="bpt-fit-tbl">
     <thead>
      <tr>
       <th scope="col"><TbText :data="data" field="table_left" /></th>
       <th scope="col"><TbText :data="data" field="table_right" /></th>
      </tr>
     </thead>
     <tbody>
      <tr v-for="(entry, index) in sizes" :key="index">
       <th scope="row"><TbText :data="data" :field="`sizes.${index}.label`" /> · {{ outside(entry) }}</th>
       <td><TbText :data="data" :field="`sizes.${index}.room`" /></td>
      </tr>
     </tbody>
    </table>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-fit-wrap {
  container: bpt-fit / inline-size;
 }

 .bpt-fit {
  display: flex;
  flex-direction: column;
  gap: 24px;
 }

 .bpt-fit-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
 }

 .bpt-fit-pick {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
 }

 /* ── The control: one pick, the full width ── */
 .bpt-fit-seg {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--bpt-fit-n, 3), minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-control);
  background: var(--bpt-card);
 }

 /* The pick's pill: one cell wide, moved along by whole cells (its own
    width and a gap), so it slides from the size left to the size picked. */
 .bpt-fit-pill {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc((100% - 8px - (var(--bpt-fit-n, 3) - 1) * 4px) / var(--bpt-fit-n, 3));
  border-radius: max(calc(var(--bpt-r-control) - 4px), 0px);
  background: var(--bpt-accent);
  transform: translateX(calc(var(--bpt-fit-at, 0) * (100% + 4px)));
  pointer-events: none;
 }

 .bpt-fit-o {
  position: relative;
  height: 48px;
  margin: 0;
  padding: 0 8px;
  border: 0;
  border-radius: max(calc(var(--bpt-r-control) - 4px), 0px);
  background: transparent;
  color: var(--bpt-ink);
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
 }

 .bpt-fit-o.is-on {
  color: var(--bpt-accent-ink);
 }

 /* Without the pill's colours (a forced palette), the pick is outlined. */
 @media (forced-colors: active) {
  .bpt-fit-o.is-on {
   outline: 2px solid;
   outline-offset: -2px;
  }
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-fit-pill {
   transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-fit-o {
   transition: color 0.3s ease;
  }
 }

 /* ── The card ── */
 .bpt-fit-card {
  overflow: hidden;
 }

 .bpt-fit-top {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px 20px 18px;
 }

 .bpt-fit-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--bpt-heading);
  text-wrap: balance;
 }

 .bpt-fit-well {
  border-block: 1px solid var(--bpt-line);
  background: var(--bpt-sunk);
 }

 .bpt-fit-svg {
  display: block;
  max-width: 480px;
  height: auto;
  margin-inline: auto;
 }

 .bpt-fit-lbl {
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-xs);
  fill: var(--bpt-heading);
 }

 .bpt-fit-lbl--on {
  fill: var(--bpt-accent-ink);
 }

 .bpt-fit-room {
  fill: var(--bpt-card);
  stroke: var(--bpt-line-strong);
  stroke-width: 2;
 }

 .bpt-fit-rail {
  fill: var(--bpt-heading);
 }

 .bpt-fit-cloth {
  fill: var(--bpt-accent);
 }

 .bpt-fit-cue {
  fill: none;
  stroke: var(--bpt-accent);
  stroke-width: 2;
  stroke-linecap: round;
 }

 .bpt-fit-cue--on {
  stroke: var(--bpt-card);
  stroke-linecap: butt;
 }

 /* ── Motion ──
    First view: the room's outline draws, the table fades in, the cue lines
    draw outward, their labels last. Each start state is only ever set under
    .bpt-js, with a failsafe that shows it should the page never hydrate. */
 .bpt-fit-table {
  transform-box: fill-box;
  transform-origin: center;
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-fit-room {
  stroke-dashoffset: 1;
  animation: bpt-failsafe-draw 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-fit-room {
  stroke-dasharray: 1;
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-fit-table {
  opacity: 0;
  transform: scale(0.94);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-fit-table {
  transition:
   opacity 0.7s ease 0.45s,
   transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.45s;
 }

 /* Opacity alone: one of these labels is turned by its own transform. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-fit-late {
  opacity: 0;
  animation: bpt-fit-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-fit-late {
  transition: opacity 0.6s ease 0.8s;
 }

 .bpt-js .bpt-k .bpt-fit-late--end {
  transition-delay: 1.7s;
 }

 /* A cue line, drawn from the table to its tick at the wall. Hidden as
    well as undrawn, so its round end never shows as a dot before it starts. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-fit-arm {
  opacity: 0;
  stroke-dashoffset: 1;
  animation: bpt-fit-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-fit-arm {
  stroke-dasharray: 1;
  transition:
   opacity 0.1s linear 1s,
   stroke-dashoffset 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 1s;
 }

 @keyframes bpt-fit-failsafe {
  to {
   opacity: 1;
   stroke-dashoffset: 0;
  }
 }

 @media (prefers-reduced-motion: no-preference) {
  /* Another size: the room and the table take their new measure. */
  .bpt-fit-rail,
  .bpt-fit-cloth {
   transition:
    x 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    y 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    width 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-fit-room,
  .bpt-js .bpt-k .bpt-fit-room {
   transition:
    stroke-dashoffset 1.2s cubic-bezier(0.5, 0, 0.2, 1) 0.1s,
    x 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    y 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    width 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
    height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  /* What is drawn anew for the size picked: labels fade in, cue lines draw
     out again, the card's words swap. */
  .is-swapped .bpt-fit-late {
   animation: bpt-fit-fade 0.4s ease 0.25s both;
  }

  .is-swapped .bpt-fit-late--end {
   animation-delay: 0.7s;
  }

  .is-swapped .bpt-fit-arm {
   stroke-dasharray: 1;
   animation: bpt-fit-draw 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.3s both;
  }

  .is-swapped .bpt-fit-swap {
   animation: bpt-fit-swap 0.4s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  }

  .is-swapped .bpt-fit-t.bpt-fit-swap,
  .is-swapped .bpt-fit-note.bpt-fit-swap {
   animation-delay: 0.06s;
  }
 }

 @keyframes bpt-fit-fade {
  from {
   opacity: 0;
  }
 }

 @keyframes bpt-fit-draw {
  from {
   opacity: 0;
   stroke-dashoffset: 1;
  }

  12% {
   opacity: 1;
  }

  to {
   opacity: 1;
   stroke-dashoffset: 0;
  }
 }

 @keyframes bpt-fit-swap {
  from {
   opacity: 0;
   transform: translateY(6px);
  }
 }

 .bpt-fit-foot {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 18px 20px 10px;
 }

 .bpt-fit-note {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.55;
  color: var(--bpt-body);
 }

 /* ── Every size, to read ── */
 .bpt-fit-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--bpt-t-base);
  line-height: 1.35;
 }

 .bpt-fit-tbl th,
 .bpt-fit-tbl td {
  padding: 15px 0;
  border-bottom: 1px solid var(--bpt-line);
  text-align: left;
  vertical-align: baseline;
 }

 .bpt-fit-tbl th + th,
 .bpt-fit-tbl td {
  padding-left: 16px;
  text-align: right;
 }

 .bpt-fit-tbl thead th {
  padding: 0 0 10px;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  line-height: 1.3;
  color: var(--bpt-muted);
 }

 .bpt-fit-tbl tbody th {
  font-weight: 600;
  color: var(--bpt-muted);
 }

 .bpt-fit-tbl td {
  font-weight: 700;
  color: var(--bpt-heading);
 }

 /* ── With room: the card beside the table of every size ── */
 @container bpt-fit (min-width: 820px) {
  .bpt-fit {
   display: grid;
   grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
   gap: 32px clamp(40px, 6cqw, 80px);
   align-items: start;
  }

  .bpt-fit-head {
   grid-column: 1 / -1;
  }

  .bpt-fit-top {
   padding: 24px 28px 20px;
  }

  .bpt-fit-foot {
   padding: 20px 28px 14px;
  }

  .bpt-fit-tbl {
   margin-top: 8px;
  }

  /* No table: the picker has the row, and the drawing sits beside the words. */
  .bpt-fit--solo {
   grid-template-columns: minmax(0, 1fr);
  }

  .bpt-fit--solo .bpt-fit-seg {
   max-width: 480px;
  }

  .bpt-fit--solo .bpt-fit-card--drawn {
   display: grid;
   grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
   grid-template-rows: auto 1fr;
  }

  .bpt-fit--solo .bpt-fit-well {
   grid-column: 1;
   grid-row: 1 / -1;
   display: grid;
   align-items: center;
   border-block: 0;
   border-right: 1px solid var(--bpt-line);
  }

  .bpt-fit--solo .bpt-fit-card--drawn .bpt-fit-top {
   grid-column: 2;
   padding-top: 32px;
  }

  .bpt-fit--solo .bpt-fit-card--drawn .bpt-fit-foot {
   grid-column: 2;
   align-self: start;
  }
 }
</style>
