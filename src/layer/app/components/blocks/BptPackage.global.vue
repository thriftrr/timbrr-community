<script setup>
 // The Ready-to-Play set (blocks/bpt_package.js): one night-felt card on
 // whatever ground the page has, made to read as a gift you can see and
 // count, like a case opened on the table.
 //
 // Top to bottom on a phone: the drawing of the whole set under the lamp (a
 // wooden triangle racked with all fifteen balls, the cue ball, four cues in
 // a loose fan and a cube of chalk); a rule that carries the rail's sights;
 // the tagline and the title with its italic phrase; the inventory, two
 // across, each item behind its number in big brass numerals (an item with
 // no number is a plain line behind a diamond); then one quiet line for the
 // price (the value struck through in small type, then the price's words,
 // at the size of everything else) with an optional small line under it;
 // and one quiet action, or nothing. Once the set is on the enquiry (state:
 // added) the action is a ticked line with a small Remove.
 //
 // The action: while the visitor's cart holds a table (utils/bpt-cart.js)
 // and Cart button has words, it is a small outlined "Add to my order" that
 // puts the set in the cart as an included extra; once it's there, a ticked
 // "In your order" that opens the cart. Otherwise it is the block's own
 // link. Nothing is added on the canvas.
 //
 // Art: the drawing, the two photos as they were, or none.
 //
 // The card measures itself, not the window: from about 820px of room it
 // lies open, the drawing as its left 45%; in a Split's column it stays
 // upright however wide the page is.
 //
 // Motion, once the card has been seen (the kit's .bpt-in; nothing is hidden
 // without script, with reduced motion or on the studio's canvas): the rack
 // settles onto the felt, the fifteen drop in from the apex down, the cue
 // ball rolls up and stops, the cues slide in from the left one after
 // another, the chalk pops; then the inventory and the price line rise.
 //
 // The drawing is the one place the site uses colour from outside its
 // palette, because it is a picture of the thing: every such colour is a
 // --bpt-pk-* property declared once on the block's root (see the styles).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const place = useBlockPlace();
 const uid = useId();
 const inColumn = computed(() => place.value !== 'page');

 const art = computed(() => (['photos', 'none'].includes(props.data.art) ? props.data.art : 'drawing'));
 const photos = computed(() => (art.value === 'photos' ? ['photo', 'photo2'].filter((key) => safeSrc(props.data[key]?.src) || canvas) : []));
 const added = computed(() => props.data.state === 'added');
 const buttonHref = computed(() => safeHref(props.data.button_to));
 const removeHref = computed(() => safeHref(props.data.remove_to));

 const hasTitle = computed(() => shows('title', props.data.title) || shows('title_em', props.data.title_em));
 // An item with none of its words is left out on the site.
 const items = computed(() => (props.data.items ?? []).flatMap((item, index) => (canvas || ['qty', 'text', 'note'].some((key) => shows(`items.${index}.${key}`, item[key])) ? [{ item, index }] : [])));
 const hasPrice = computed(() => ['was', 'price', 'price_note'].some((key) => shows(key, props.data[key])));

 // ── The cart: the set goes in beside a table that's already there ──
 const cart = bptCartUse();
 const route = useRoute();
 const itemId = computed(() => String(props.data.item_id ?? '').trim() || 'package');
 const itemName = computed(() => String(props.data.item_name ?? '').trim() || [props.data.title, props.data.title_em].map((part) => String(part ?? '').trim()).filter(Boolean).join(' '));
 const forCart = computed(() => !canvas && !added.value && cart.ready && cart.tables > 0 && hasWords(props.data.cart_label));
 const inCart = computed(() => forCart.value && cart.lines.some((line) => line.id === itemId.value));
 function addToCart() {
  if (canvas) return;
  if (inCart.value) return bptCartOpen();
  bptCartAdd({
   id: itemId.value,
   kind: 'extra',
   name: itemName.value,
   detail: String(props.data.item_detail ?? '').trim(),
   priceMode: 'included',
   price: 0,
   priceText: 'Included with a deposit today',
   thumb: null,
   to: route.path,
   forTable: cart.lines.find((line) => line.kind === 'table')?.id ?? '',
  });
 }

 // ── The drawing, on a 480 × 372 grid ──
 const R = 17; // a ball
 const n1 = (value) => Math.round(value * 10) / 10;
 const APEX = { x: 196, y: 66 };
 const ROW = R * Math.sqrt(3);
 // A legal rack: the 1 at the apex, the 8 in the middle, a solid and a stripe in the back corners.
 const ORDER = [[1], [11, 2], [4, 8, 13], [14, 6, 15, 3], [7, 10, 5, 12, 9]];
 const COLOURS = ['yellow', 'blue', 'red', 'purple', 'orange', 'green', 'maroon', 'black'];
 const BALLS = ORDER.flatMap((row, k) =>
  row.map((n, i) => ({
   n,
   x: n1(APEX.x - R * k + 2 * R * i),
   y: n1(APEX.y + ROW * k),
   colour: COLOURS[(n - 1) % 8],
   stripe: n > 8,
   // Each ball came to rest its own way up.
   turn: ((n * 47) % 56) - 28,
  })),
 ).map((ball, at) => ({ ...ball, wait: { '--d': `${280 + at * 42}ms` } }));
 // When each of the rest arrives, after the fifteen.
 const WAIT = { rack: { '--d': '0ms' }, cueBall: { '--d': '1000ms' }, chalk: { '--d': '1750ms' } };
 const cueWait = (at) => ({ '--d': `${1150 + at * 120}ms` });
 const CUE_BALL = { x: 388, y: 124 };
 // The stripe: the band of a ball between two chords.
 const BAND = 'M-14.1-9.5L14.1-9.5A17 17 0 0 1 14.1 9.5L-14.1 9.5A17 17 0 0 1-14.1-9.5Z';
 // The wooden triangle, its bead's middle 6.5 outside the balls.
 const D = R + 6.5;
 const RACK = `M${APEX.x} ${n1(APEX.y - 2 * D)}L${n1(APEX.x + 4 * R + D * Math.sqrt(3))} ${n1(APEX.y + 4 * ROW + D)}L${n1(APEX.x - 4 * R - D * Math.sqrt(3))} ${n1(APEX.y + 4 * ROW + D)}Z`;

 // A cue lying along x, butt at 0: tapered from 4.8 either side to 2.3 at the tip.
 function cue({ x, y, turn, length, stain }) {
  const half = (at) => 4.8 - (2.5 * at) / length;
  const part = (from, to) => `${from},${n1(-half(from))} ${to},${n1(-half(to))} ${to},${n1(half(to))} ${from},${n1(half(from))}`;
  return {
   place: `translate(${x} ${y}) rotate(${turn})`,
   shadow: `translate(${x + 2} ${y + 6}) rotate(${turn})`,
   whole: part(0, length),
   stain,
   parts: [
    { kind: 'cap', points: part(0, 6) },
    { kind: 'stain', points: part(6, 58) },
    { kind: 'ring', points: part(58, 62) },
    { kind: 'wrap', points: part(62, 132) },
    { kind: 'ring', points: part(132, 136) },
    { kind: 'stain', points: part(136, 176) },
    { kind: 'ring', points: part(176, 179) },
    { kind: 'shaft', points: part(179, length - 17) },
    { kind: 'ferrule', points: part(length - 17, length - 6) },
    { kind: 'tip', points: part(length - 6, length) },
   ],
   shine: { x1: 8, y1: n1(-half(8) * 0.45), x2: length - 8, y2: n1(-half(length - 8) * 0.45) },
  };
 }
 // Four, fanned loosely from the bottom left.
 const CUES = [
  { x: 26, y: 318, turn: -12.5, length: 424, stain: 'maroon' },
  { x: 14, y: 329, turn: -7.5, length: 438, stain: 'wood' },
  { x: 24, y: 341, turn: -3, length: 428, stain: 'black' },
  { x: 12, y: 352, turn: 1, length: 442, stain: 'green' },
 ].map(cue);
 const ALT = 'A drawing of the whole set on green felt: fifteen pool balls, solids and stripes, racked in a wooden triangle, the white cue ball beside it, four cues fanned out below, and a cube of blue chalk.';
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-pk-block">
  <div class="bpt-pk-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div class="bpt-pk bpt-felt" :class="[`bpt-pk--${art}`, { 'bpt-pk--art': art === 'drawing' || photos.length, 'bpt-pk--added': added }]">
    <div v-if="art === 'drawing'" class="bpt-pk-art">
     <svg class="bpt-pk-svg" viewBox="0 0 480 372" role="img" :aria-label="ALT" focusable="false">
      <defs>
       <radialGradient :id="`${uid}-lit`" cx="0.38" cy="0.24" r="0.82">
        <stop offset="0" class="bpt-pk-s-shine" stop-opacity="0.62" />
        <stop offset="0.3" class="bpt-pk-s-shine" stop-opacity="0" />
        <stop offset="0.62" class="bpt-pk-s-shade" stop-opacity="0" />
        <stop offset="1" class="bpt-pk-s-shade" stop-opacity="0.46" />
       </radialGradient>
      </defs>

      <!-- What everything casts on the cloth, the lamp being overhead. -->
      <g class="bpt-pk-d-shadow">
       <polygon v-for="(one, at) in CUES" :key="`cs${at}`" :points="one.whole" :transform="one.shadow" class="bpt-pk-a-sh" :style="cueWait(at)" />
       <path :d="RACK" transform="translate(2 7)" fill="none" stroke-width="10" stroke-linejoin="round" class="bpt-pk-d-shadow--line bpt-pk-a-sh" :style="WAIT.rack" />
       <ellipse v-for="ball in BALLS" :key="`bs${ball.n}`" :cx="ball.x + 2" :cy="ball.y + 5" :rx="R" :ry="R - 1" class="bpt-pk-a-sh" :style="ball.wait" />
       <ellipse :cx="CUE_BALL.x + 2" :cy="CUE_BALL.y + 6" :rx="R" :ry="R - 1" class="bpt-pk-a-sh" :style="WAIT.cueBall" />
       <rect x="417" y="181" width="28" height="28" rx="4" transform="rotate(14 431 195)" class="bpt-pk-a-sh" :style="WAIT.chalk" />
      </g>

      <!-- Four cues: cap, stained butt, linen wrap, maple shaft, ferrule and a chalked tip. -->
      <g v-for="(one, at) in CUES" :key="`c${at}`" :transform="one.place">
       <g class="bpt-pk-a-cue" :style="cueWait(at)">
        <polygon v-for="(part, n) in one.parts" :key="n" :points="part.points" :class="part.kind === 'stain' ? `bpt-pk-c--${one.stain}` : `bpt-pk-d-${part.kind}`" />
        <line :x1="one.shine.x1" :y1="one.shine.y1" :x2="one.shine.x2" :y2="one.shine.y2" class="bpt-pk-d-gleam" />
       </g>
      </g>

      <!-- The rack, and the fifteen in it. -->
      <g class="bpt-pk-a-rack" :style="WAIT.rack">
       <path :d="RACK" fill="none" stroke-width="10" stroke-linejoin="round" class="bpt-pk-d-rack" />
       <path :d="RACK" fill="none" stroke-width="2.5" stroke-linejoin="round" class="bpt-pk-d-rack-lit" transform="translate(0 -1.5)" />
      </g>
      <g v-for="ball in BALLS" :key="ball.n" :transform="`translate(${ball.x} ${ball.y})`">
       <g class="bpt-pk-a-ball" :style="ball.wait">
        <circle :r="R" :class="ball.stripe ? 'bpt-pk-c--white' : `bpt-pk-c--${ball.colour}`" />
        <g :transform="`rotate(${ball.turn})`">
         <path v-if="ball.stripe" :d="BAND" :class="`bpt-pk-c--${ball.colour}`" />
         <circle r="6.8" class="bpt-pk-c--white" />
         <text class="bpt-pk-d-no" text-anchor="middle" dy="0.36em">{{ ball.n }}</text>
        </g>
        <circle :r="R" :fill="`url(#${uid}-lit)`" />
       </g>
      </g>

      <!-- The cue ball, and the chalk. -->
      <g :transform="`translate(${CUE_BALL.x} ${CUE_BALL.y})`">
       <g class="bpt-pk-a-roll" :style="WAIT.cueBall">
        <circle :r="R" class="bpt-pk-c--white" />
        <circle :r="R" :fill="`url(#${uid}-lit)`" />
       </g>
      </g>
      <g transform="rotate(14 429 190)">
       <g class="bpt-pk-a-chalk" :style="WAIT.chalk">
        <rect x="415" y="176" width="28" height="28" rx="4" class="bpt-pk-d-chalk-paper" />
        <rect x="419.5" y="180.5" width="19" height="19" rx="2" class="bpt-pk-d-chalk" />
        <circle cx="429" cy="190" r="5.6" class="bpt-pk-d-chalk-worn" />
       </g>
      </g>
     </svg>
    </div>
    <div v-else-if="photos.length" class="bpt-pk-ph" :class="{ 'bpt-pk-ph--one': photos.length === 1 }">
     <TbImage v-for="key in photos" :key="key" :image="data[key]" :field="key" ratio="auto" sizes="(min-width: 900px) 420px, 100vw" />
    </div>

    <div class="bpt-pk-in">
     <p class="bpt-pk-rule" aria-hidden="true"><span class="bpt-sights"><i /><i /><i /></span></p>
     <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" tag="p" class="bpt-eb" data-bpt-rise />
     <component :is="inColumn ? 'h3' : 'h2'" v-if="hasTitle" class="bpt-pk-t" data-bpt-rise :style="{ '--i': 1 }">
      <TbText v-if="shows('title', data.title)" :data="data" field="title" />{{ ' ' }}<TbText v-if="shows('title_em', data.title_em)" :data="data" field="title_em" tag="em" class="bpt-em" />
     </component>
     <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-pk-b" multiline data-bpt-rise :style="{ '--i': 2 }" />

     <ul v-if="items.length" class="bpt-pk-inv" role="list">
      <li v-for="({ item, index }, at) in items" :key="index" class="bpt-pk-it" :class="{ 'bpt-pk-it--plain': !shows(`items.${index}.qty`, item.qty) }" data-bpt-rise :style="{ '--i': (art === 'drawing' ? 12 : 3) + at }">
       <TbText v-if="shows(`items.${index}.qty`, item.qty)" :data="data" :field="`items.${index}.qty`" class="bpt-pk-it__n" />
       <i v-else class="bpt-pk-dia" aria-hidden="true" />
       <span class="bpt-pk-it__w">
        <TbText :data="data" :field="`items.${index}.text`" class="bpt-pk-it__t" />
        <TbText v-if="shows(`items.${index}.note`, item.note)" :data="data" :field="`items.${index}.note`" class="bpt-pk-it__note" />
       </span>
      </li>
     </ul>

     <div v-if="hasPrice || shows('offer', data.offer)" class="bpt-pk-reveal" data-bpt-rise :style="{ '--i': art === 'drawing' ? 17 : 8 }">
      <p v-if="hasPrice" class="bpt-pk-price">
       <s v-if="shows('was', data.was)" class="bpt-pk-was"><TbText :data="data" field="was" /></s>
       <span v-if="shows('was', data.was) && (shows('price', data.price) || shows('price_note', data.price_note))" class="bpt-pk-dot" aria-hidden="true">·</span>
       <span v-if="shows('price', data.price) || shows('price_note', data.price_note)" class="bpt-pk-p"><TbText v-if="shows('price', data.price)" :data="data" field="price" />{{ ' ' }}<TbText v-if="shows('price_note', data.price_note)" :data="data" field="price_note" /></span>
      </p>
      <TbText v-if="shows('offer', data.offer)" :data="data" field="offer" tag="p" class="bpt-pk-offer" multiline />
     </div>

     <div v-if="added" class="bpt-pk-act" data-bpt-rise :style="{ '--i': art === 'drawing' ? 19 : 10 }">
      <p class="bpt-pk-on">
       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
       <TbText :data="data" field="added_label" />
      </p>
      <a v-if="shows('remove_label', data.remove_label)" :href="removeHref" v-bind="tabAttrs(removeHref, data.remove_to_new_tab)" class="bpt-pk-rm"><TbText :data="data" field="remove_label" /></a>
     </div>
     <div v-else-if="forCart" class="bpt-pk-act">
      <button type="button" class="bpt-pk-cart" :class="{ 'bpt-pk-cart--in': inCart }" @click="addToCart">
       <svg v-if="inCart" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
       <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
       <span aria-live="polite">{{ inCart ? data.in_cart_label || 'In your order' : data.cart_label }}</span>
      </button>
     </div>
     <div v-else-if="shows('button_label', data.button_label)" class="bpt-pk-act" data-bpt-rise :style="{ '--i': art === 'drawing' ? 19 : 10 }">
      <a :href="buttonHref" v-bind="tabAttrs(buttonHref, data.button_to_new_tab)" class="bpt-more bpt-pk-more"><TbText :data="data" field="button_label" /></a>
     </div>
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 /* The drawing's own colours: the balls as they are, the wood, the chalk.
    A picture of the thing, so these are the only colours on the site from
    outside its palette, and they are declared here and nowhere else. */
 .bpt-pk-block {
  --bpt-pk-ball-yellow: #f0be2c;
  --bpt-pk-ball-blue: #1f4c9e;
  --bpt-pk-ball-red: #c62a20;
  --bpt-pk-ball-purple: #5a2c84;
  --bpt-pk-ball-orange: #e8721c;
  --bpt-pk-ball-green: #1b7a49;
  --bpt-pk-ball-maroon: #7c2126;
  --bpt-pk-ball-black: #17140f;
  --bpt-pk-ball-white: #f7f1e1;
  --bpt-pk-wood: #b27d3a;
  --bpt-pk-wood-lit: #e0b572;
  --bpt-pk-maple: #e9d3a3;
  --bpt-pk-linen: #26221c;
  --bpt-pk-leather: #5f4129;
  --bpt-pk-chalk: #3b7fd0;
  --bpt-pk-chalk-paper: #1d4f9c;
 }

 .bpt-pk-wrap {
  container: bpt-pk / inline-size;
 }

 /* The case: felt, a hairline of brass around it. */
 .bpt-pk {
  max-width: 1040px;
  margin-inline: auto;
  border: 1px solid color-mix(in srgb, var(--bpt-brass) 34%, var(--bpt-felt));
  border-radius: calc(var(--bpt-r-card) + 4px);
  overflow: hidden;
 }

 /* Inside the card the accent is brass: the eyebrow, the focus ring. */
 .bpt .bpt-pk a:focus-visible {
  outline-color: var(--bpt-brass);
 }

 /* ── The drawing: the set laid out on the cloth, under the lamp ── */
 .bpt-pk-art {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 12px 6px;
  background:
   radial-gradient(86% 78% at 44% 30%, color-mix(in srgb, var(--bpt-felt-ink) 17%, transparent), transparent 70%),
   color-mix(in srgb, var(--bpt-felt) 86%, var(--bpt-brass-ink));
  border-bottom: 1px solid var(--bpt-felt-line);
 }

 .bpt-pk-svg {
  display: block;
  width: 100%;
  max-width: 480px;
  height: auto;
  overflow: visible;
 }

 .bpt-pk-c--yellow {
  fill: var(--bpt-pk-ball-yellow);
 }

 .bpt-pk-c--blue {
  fill: var(--bpt-pk-ball-blue);
 }

 .bpt-pk-c--red {
  fill: var(--bpt-pk-ball-red);
 }

 .bpt-pk-c--purple {
  fill: var(--bpt-pk-ball-purple);
 }

 .bpt-pk-c--orange {
  fill: var(--bpt-pk-ball-orange);
 }

 .bpt-pk-c--green {
  fill: var(--bpt-pk-ball-green);
 }

 .bpt-pk-c--maroon {
  fill: var(--bpt-pk-ball-maroon);
 }

 .bpt-pk-c--black {
  fill: var(--bpt-pk-ball-black);
 }

 .bpt-pk-c--white {
  fill: var(--bpt-pk-ball-white);
 }

 .bpt-pk-c--wood {
  fill: var(--bpt-pk-wood);
 }

 .bpt-pk-s-shine {
  stop-color: var(--bpt-pk-ball-white);
 }

 .bpt-pk-s-shade {
  stop-color: var(--bpt-pk-ball-black);
 }

 .bpt-pk-d-shadow {
  fill: var(--bpt-pk-ball-black);
  opacity: 0.34;
 }

 .bpt-pk-d-shadow--line {
  stroke: var(--bpt-pk-ball-black);
 }

 .bpt-pk-d-no {
  fill: var(--bpt-pk-ball-black);
  font-family: var(--site-font-body);
  font-weight: 800;
  font-size: 8.6px;
  letter-spacing: -0.04em;
 }

 .bpt-pk-d-rack {
  stroke: var(--bpt-pk-wood);
 }

 .bpt-pk-d-rack-lit {
  stroke: var(--bpt-pk-wood-lit);
  opacity: 0.75;
 }

 .bpt-pk-d-cap,
 .bpt-pk-d-wrap {
  fill: var(--bpt-pk-linen);
 }

 .bpt-pk-d-ring,
 .bpt-pk-d-ferrule {
  fill: var(--bpt-pk-ball-white);
 }

 .bpt-pk-d-shaft {
  fill: var(--bpt-pk-maple);
 }

 .bpt-pk-d-tip {
  fill: var(--bpt-pk-leather);
 }

 .bpt-pk-d-gleam {
  stroke: var(--bpt-pk-ball-white);
  stroke-width: 1.1;
  stroke-linecap: round;
  opacity: 0.34;
 }

 .bpt-pk-d-chalk-paper {
  fill: var(--bpt-pk-chalk-paper);
 }

 .bpt-pk-d-chalk {
  fill: var(--bpt-pk-chalk);
 }

 .bpt-pk-d-chalk-worn {
  fill: var(--bpt-pk-chalk-paper);
  opacity: 0.5;
 }

 /* ── Photos, for anyone who'd rather: a wide one and a narrow one ── */
 .bpt-pk-ph {
  display: grid;
  grid-template-columns: 1.7fr 1fr;
  gap: 3px;
  height: 176px;
  background: var(--bpt-felt-line);
 }

 .bpt-pk-ph--one {
  grid-template-columns: 1fr;
 }

 .bpt-pk-ph .tb-image {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  max-width: none;
  object-fit: cover;
  border-radius: 0;
 }

 /* ── Words ── */
 .bpt-pk-in {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 22px 22px 26px;
 }

 .bpt-pk-in > * {
  max-width: 100%;
 }

 /* The top rule: the rail's sights, then a hairline to the card's edge. */
 .bpt-pk-rule {
  align-self: stretch;
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 4px;
 }

 .bpt-pk-rule::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--bpt-felt-line);
 }

 .bpt-pk-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: var(--bpt-felt-ink);
  text-wrap: balance;
 }

 .bpt-pk-b {
  margin: 0;
  max-width: 46ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-felt-muted);
  text-wrap: pretty;
 }

 /* ── The inventory: count it. Two across, each behind its number ── */
 .bpt-pk-inv {
  align-self: stretch;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 16px;
  margin: 8px 0 0;
  padding: 20px 0 0;
  list-style: none;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-pk-it {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
 }

 .bpt-pk-it__n {
  flex: none;
  min-width: 0.62em;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-3xl);
  line-height: 0.9;
  letter-spacing: -0.04em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-brass);
 }

 .bpt-pk-it__w {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
 }

 .bpt-pk-it__t {
  font-weight: 800;
  font-size: var(--bpt-t-base);
  line-height: 1.2;
  color: var(--bpt-felt-ink);
  overflow-wrap: anywhere;
 }

 .bpt-pk-it__note {
  font-weight: 600;
  font-size: var(--bpt-t-xs);
  line-height: 1.3;
  color: var(--bpt-felt-muted);
  overflow-wrap: anywhere;
 }

 /* No number: a plain line behind one brass diamond. */
 .bpt-pk-dia {
  flex: none;
  width: 7px;
  height: 7px;
  margin-inline: 6px 4px;
  border-radius: 1px;
  background: var(--bpt-brass);
  transform: rotate(45deg);
 }

 .bpt-pk-it--plain .bpt-pk-it__t {
  font-weight: 700;
 }

 /* ── The price: one quiet line. The value struck through in small type,
    then the price's own words, at the size of everything around them ── */
 .bpt-pk-reveal {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-pk-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  margin: 0;
  font-size: var(--bpt-t-base);
  line-height: 1.45;
 }

 .bpt-pk-was {
  font-weight: 600;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-felt-muted);
  text-decoration: line-through;
 }

 .bpt-pk-dot {
  color: var(--bpt-felt-muted);
 }

 .bpt-pk-p {
  font-weight: 700;
  color: var(--bpt-felt-ink);
 }

 .bpt-pk-offer {
  margin: 0;
  max-width: 46ch;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-felt-muted);
 }

 /* Into the cart, beside the table that's in it: small and outlined. */
 .bpt-pk-cart {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  margin: 4px 0 0;
  padding: 0 18px 0 14px;
  border: 1.5px solid color-mix(in srgb, var(--bpt-brass) 62%, transparent);
  border-radius: var(--bpt-r-control);
  background: transparent;
  color: var(--bpt-felt-ink);
  font: inherit;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.2;
  text-align: left;
  cursor: pointer;
  appearance: none;
 }

 .bpt-pk-cart svg {
  flex: none;
  color: var(--bpt-brass);
 }

 .bpt-pk-cart:hover {
  border-color: var(--bpt-brass);
 }

 .bpt-pk-cart--in {
  color: var(--bpt-brass);
 }

 .bpt .bpt-pk .bpt-pk-cart:focus-visible {
  outline-color: var(--bpt-brass);
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-pk-cart {
   transition: border-color 0.15s ease;
  }
 }

 /* ── The action, kept quiet: a link, or the ticked line ── */
 .bpt-pk-act {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 18px;
  margin-top: 6px;
 }

 .bpt-pk-on {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  margin: 0;
  color: var(--bpt-brass);
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  letter-spacing: 0.02em;
  line-height: 1.2;
 }

 .bpt-pk-on svg {
  flex: none;
 }

 .bpt-pk-rm {
  display: inline-flex;
  align-items: center;
  min-width: 44px;
  min-height: 44px;
  color: var(--bpt-felt-ink);
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 /* ── Motion: the set is laid out, piece by piece, once the card is seen.
    Each piece waits its turn (--d). Start states only where script runs and
    less motion wasn't asked for (html.bpt-js), and never on the canvas ── */
 .bpt-pk-a-rack,
 .bpt-pk-a-ball,
 .bpt-pk-a-roll,
 .bpt-pk-a-chalk {
  transform-box: fill-box;
  transform-origin: center;
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-sh,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-rack,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-ball,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-roll,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-cue,
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-chalk {
  opacity: 0;
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-rack {
  transform: translateY(-12px) scale(1.05);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-ball {
  transform: translateY(-16px) scale(0.72);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-roll {
  transform: translateX(30px);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-cue {
  transform: translateX(-64px);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-pk-a-chalk {
  transform: scale(0.4) rotate(-30deg);
 }

 .bpt-js .bpt-k .bpt-pk-a-sh {
  transition: opacity 0.5s ease calc(var(--d, 0ms) + 120ms);
 }

 .bpt-js .bpt-k .bpt-pk-a-rack {
  transition:
   opacity 0.4s ease var(--d, 0ms),
   transform 0.75s cubic-bezier(0.2, 0.7, 0.2, 1) var(--d, 0ms);
 }

 /* A ball drops in and gives a little on the cloth. */
 .bpt-js .bpt-k .bpt-pk-a-ball,
 .bpt-js .bpt-k .bpt-pk-a-chalk {
  transition:
   opacity 0.18s ease var(--d, 0ms),
   transform 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) var(--d, 0ms);
 }

 .bpt-js .bpt-k .bpt-pk-a-roll {
  transition:
   opacity 0.3s ease var(--d, 0ms),
   transform 0.95s cubic-bezier(0.15, 0.75, 0.2, 1) var(--d, 0ms);
 }

 .bpt-js .bpt-k .bpt-pk-a-cue {
  transition:
   opacity 0.35s ease var(--d, 0ms),
   transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) var(--d, 0ms);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-pk-a-sh,
  .bpt-k .bpt-pk-a-rack,
  .bpt-k .bpt-pk-a-ball,
  .bpt-k .bpt-pk-a-roll,
  .bpt-k .bpt-pk-a-cue,
  .bpt-k .bpt-pk-a-chalk {
   transition: none;
  }
 }

 /* A narrow card (a Split's column on a phone). */
 @container bpt-pk (max-width: 359.98px) {
  .bpt-pk-in {
   padding-inline: 18px;
  }
 }

 /* ── With room: the case lies open, the drawing as its left side ── */
 @container bpt-pk (min-width: 820px) {
  .bpt-pk--art {
   display: grid;
   grid-template-columns: minmax(0, 45fr) minmax(0, 55fr);
  }

  .bpt-pk-art {
   padding: 32px 20px 32px 28px;
   border-bottom: 0;
   border-right: 1px solid var(--bpt-felt-line);
  }

  /* The photos take the height the words set, never the other way round:
     they're laid over their column, the wide one above the narrow one. */
  .bpt-pk-ph {
   position: relative;
   display: block;
   height: auto;
   min-height: 320px;
  }

  .bpt-pk-ph .tb-image {
   position: absolute;
   inset: 0 0 auto;
   height: calc(63% - 1.5px);
  }

  .bpt-pk-ph .tb-image + .tb-image {
   inset: auto 0 0;
   height: calc(37% - 1.5px);
  }

  .bpt-pk-ph--one .tb-image {
   inset: 0;
   height: 100%;
  }

  .bpt-pk-in {
   justify-content: center;
   gap: 14px;
   padding: 40px 44px 40px 40px;
  }

  .bpt-pk-inv {
   gap: 22px 28px;
   padding-top: 24px;
  }

  .bpt-pk-reveal {
   margin-top: 12px;
   padding-top: 20px;
  }
 }
</style>
