<script setup>
 // MILK (LUCI): one product as a photocopied flyer taped to the wall (Doop
 // "Flyer card"), for milk_flyers. The paper and tape are the kit's
 // <MilkKitPaper>; this draws the photo (or the stand-in scribble), the stamp
 // (NEW, 1 OF 1, ON HOLD, SOLD), the name, a typed note and the price. Sold
 // greys the photo and strikes the price through.
 //
 // `data` + `path` ('cards.3') bind the words to the block's data, so the
 // canvas types into them. With `card.to` the whole card is a link (the name
 // carries it, stretched over the card). A print card (`card.sizes`) has its
 // sizes under it as option buttons: a click puts that size in the bag at its
 // price and opens the drawer (not with `card.to`: then the card opens its
 // page, where the size is picked, and only the sizes line shows). One size
 // is always drawn picked, as in frame
 // sb0ge86GeP: the first in stock to start with, then the last one clicked.
 const props = defineProps({
  card: { type: Object, required: true },
  data: { type: Object, required: true },
  path: { type: String, required: true },
  index: { type: Number, default: 0 },
  sizes: { type: String, default: '(min-width: 1120px) 260px, (min-width: 700px) 30vw, 60vw' },
  // On a wall (the block's wall look): the pinned-paper look leans in harder,
  // with torn masking tape, paper grain, a lifted corner and more tilt.
  wall: { type: Boolean, default: false },
 });

 const shows = useFieldShown();
 const canvas = useCanvas();
 const NuxtLink = resolveComponent('NuxtLink');

 const TILTS = { left: -1.2, none: 0, right: 1.2 };
 const AUTO = ['left', 'right', 'none'];
 // On a wall each card hangs a little differently: the card's own tilt, a bit
 // more of it, nudged by its place in the row (fixed per index, so it never
 // jumps between renders or between the server and the browser).
 const JITTER = [0.35, -0.5, 0.2, -0.3, 0.55, -0.15];
 const tilt = computed(() => {
  const base = TILTS[props.card.tilt] ?? TILTS[AUTO[props.index % 3]];
  if (!props.wall) return base;
  return Math.max(-3, Math.min(3, Math.round((base * 1.5 + JITTER[props.index % JITTER.length]) * 100) / 100));
 });
 // The tape: one strip across the top or one at each top corner, its place
 // and angle from the card's index. Torn ends come from the CSS.
 const TAPES = [
  [{ x: '50%', r: -4, w: 112 }],
  [{ x: '20%', r: -18, w: 88 }, { x: '80%', r: 16, w: 88 }],
  [{ x: '42%', r: 3, w: 124 }],
  [{ x: '58%', r: -2, w: 104 }],
  [{ x: '18%', r: 17, w: 84 }, { x: '82%', r: -19, w: 84 }],
  [{ x: '46%', r: 5, w: 118 }],
 ];
 const tapes = computed(() => TAPES[props.index % TAPES.length]);
 const state = computed(() => (['new', 'oneofone', 'hold', 'sold'].includes(props.card.state) ? props.card.state : ''));
 const STAMP = { new: 'New', oneofone: '1 of 1', hold: 'On hold', sold: 'Sold' };
 const sold = computed(() => state.value === 'sold');

 // A link field's address as what draws it: a NuxtLink on this site, an <a>
 // elsewhere, a <span> when it's empty or unsafe.
 function linkTo(to, newTab) {
  const address = safeHref(to);
  if (!address) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(address)) return { is: NuxtLink, attrs: { to: address } };
  return { is: 'a', attrs: { href: address, ...tabAttrs(address, newTab) } };
 }
 const href = computed(() => safeHref(props.card.to));
 const cardLink = computed(() => linkTo(props.card.to, props.card.to_new_tab));
 const afterLink = computed(() => linkTo(props.card.after_to, props.card.after_to_new_tab));

 const after = computed(() => shows(`${props.path}.after_label`, props.card.after_label));

 // ── Print sizes ──
 const sizesList = computed(() => (props.card.sizes ?? []).filter((size) => canvas || hasWords(size.label)));
 const firstInStock = computed(() => sizesList.value.findIndex((size) => !size.out));
 const clicked = ref(-1);
 const picked = computed(() => (clicked.value >= 0 && !sizesList.value[clicked.value]?.out ? clicked.value : firstInStock.value));
 const slug = (value) =>
  String(value ?? '')
   .toLowerCase()
   .replace(/[^a-z0-9]+/g, '-')
   .replace(/^-|-$/g, '');

 function pickSize(size, at) {
  if (canvas || size.out) return;
  const id = props.card.product_id || slug(props.card.name) || `print-${props.index + 1}`;
  const lines = addToBag({
   id,
   name: props.card.name || 'Print',
   option: size.label,
   qty: 1,
   price: Number(size.price) || 0,
   kind: 'print',
   ship: props.card.ship_size,
   thumb: safeSrc(props.card.image?.src) ? { src: props.card.image.src, alt: props.card.image.alt || props.card.name } : null,
   art: { kind: props.card.art_kind, tone: props.card.art_tone, print: props.card.art_print },
   to: props.card.to || '',
  });
  if (!lines) return;
  clicked.value = at;
 }
</script>

<template>
 <div class="milk-flyer" :class="{ 'milk-flyer--sold': sold }">
  <MilkKitPaper tag="article" :tilt="tilt" lift :tape="wall ? 'none' : 'top'" class="milk-flyer__card" :class="{ 'milk-flyer__card--wall': wall }">
   <template v-if="wall">
    <span v-for="(tape, t) in tapes" :key="t" class="milk-flyer__tape" :class="`milk-flyer__tape--${(index + t) % 3}`" :style="{ '--milk-tape-x': tape.x, '--milk-tape-r': `${tape.r}deg`, '--milk-tape-w': `${tape.w}px` }" aria-hidden="true"></span>
   </template>
   <div class="milk-flyer__media">
    <MilkKitArt
     :image="card.image"
     :kind="card.art_kind"
     :tone="card.art_tone"
     ratio="4x5"
     :caption="card.art_caption"
     :caption-short="card.art_caption_short"
     :print="card.art_print"
     :muted="sold"
     :sizes="sizes"
     :field="`${path}.image`"
     :alt="card.name"
    />
   </div>
   <span v-if="state" class="milk-k-tag milk-flyer__stamp" :class="[`milk-flyer__stamp--${state}`, state === 'hold' || state === 'sold' ? 'milk-k-tag--ink' : 'milk-k-tag--brand']">{{ STAMP[state] }}</span>
   <div class="milk-flyer__meta">
    <div class="milk-flyer__words">
     <h3 class="milk-flyer__name">
      <component :is="cardLink.is" v-bind="cardLink.attrs" class="milk-flyer__link" :class="{ 'milk-flyer__link--on': href && !canvas }">
       <TbText :data="data" :field="`${path}.name`" />
      </component>
     </h3>
     <TbText v-if="shows(`${path}.note`, card.note)" :data="data" :field="`${path}.note`" tag="p" class="milk-flyer__note" />
    </div>
    <TbText v-if="shows(`${path}.price`, card.price)" :data="data" :field="`${path}.price`" tag="span" class="milk-flyer__price" />
   </div>
  </MilkKitPaper>

  <template v-if="sizesList.length && !href">
   <div class="milk-k-options milk-flyer__sizes" role="group" :aria-label="`Grab one: ${card.name || 'this print'}`">
    <MilkKitOption
     v-for="(size, at) in sizesList"
     :key="at"
     :state="size.out ? 'disabled' : picked === at ? 'on' : 'off'"
     :aria-label="size.out ? `${size.label}: all gone` : `${size.label}: grab one, ${milkMoney(size.price)}`"
     @pick="pickSize(size, at)"
    >{{ size.label }}</MilkKitOption>
   </div>
   <TbText v-if="shows(`${path}.sizes_note`, card.sizes_note)" :data="data" :field="`${path}.sizes_note`" tag="p" class="milk-flyer__sizes-note" />
  </template>

  <TbText v-if="sizesList.length && href && shows(`${path}.sizes_note`, card.sizes_note)" :data="data" :field="`${path}.sizes_note`" tag="p" class="milk-flyer__sizes-note" />

  <component :is="afterLink.is" v-if="after" v-bind="afterLink.attrs" class="milk-k-link milk-flyer__after"><TbText :data="data" :field="`${path}.after_label`" /><span aria-hidden="true"> →</span></component>
 </div>
</template>

<style>
 /* KitPaper repaints --site-surface/--site-ink as paper, so a "wall" (dark)
    stand-in on a flyer would read as paper. Keep the page's own values here,
    outside the paper, and give them back to the photo slot. */
 .milk-flyer {
  --milk-flyer-wall: var(--site-surface);
  --milk-flyer-wall-ink: var(--site-ink);
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
 }

 .milk-flyer__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px 12px 16px;
 }

 /* ── On a wall: pinned paper, leaned into ──
    Torn masking tape (an irregular clip-path at each end, a faint weave),
    paper grain and a shaded, lifted bottom corner over the paper, and a
    deeper, two-part shadow so the sheet sits off the board. */
 .milk-flyer__card--wall {
  box-shadow:
   0 1px 1px rgba(0, 0, 0, 0.28),
   0 12px 20px -8px rgba(0, 0, 0, 0.55),
   8px 18px 22px -12px rgba(0, 0, 0, 0.65);
 }

 .milk-flyer__card--wall::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background-image:
   radial-gradient(120% 60% at 100% 100%, rgba(0, 0, 0, 0.16), transparent 42%),
   linear-gradient(135deg, rgba(255, 255, 255, 0.22), transparent 38%),
   url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.3 0 0 0 0 0.22 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  mix-blend-mode: multiply;
  opacity: 0.55;
 }

 .milk-flyer__tape {
  position: absolute;
  top: -14px;
  left: var(--milk-tape-x, 50%);
  z-index: 4;
  width: var(--milk-tape-w, 108px);
  height: 30px;
  transform: translateX(-50%) rotate(var(--milk-tape-r, -3deg));
  background:
   repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.1) 0 2px, transparent 2px 5px),
   linear-gradient(180deg, rgba(255, 255, 255, 0.18), rgba(0, 0, 0, 0.08)),
   var(--milk-tape);
  opacity: 0.88;
  pointer-events: none;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.25));
  clip-path: polygon(0% 6%, 3% 0%, 6% 12%, 9% 2%, 91% 0%, 94% 10%, 97% 1%, 100% 8%, 98% 28%, 100% 46%, 97% 64%, 100% 82%, 97% 100%, 94% 90%, 91% 100%, 9% 97%, 6% 100%, 3% 88%, 0% 100%, 2% 78%, 0% 58%, 3% 40%, 0% 22%);
 }

 .milk-flyer__tape--1 {
  height: 27px;
  clip-path: polygon(2% 0%, 5% 9%, 8% 0%, 92% 4%, 96% 0%, 98% 14%, 100% 30%, 96% 50%, 100% 70%, 97% 86%, 100% 100%, 92% 95%, 8% 100%, 4% 92%, 0% 100%, 3% 74%, 0% 52%, 4% 34%, 0% 16%);
 }

 .milk-flyer__tape--2 {
  height: 33px;
  clip-path: polygon(0% 0%, 4% 7%, 7% 0%, 93% 2%, 97% 0%, 100% 12%, 97% 34%, 100% 54%, 98% 76%, 100% 96%, 95% 100%, 90% 94%, 10% 100%, 5% 93%, 1% 100%, 0% 80%, 3% 62%, 0% 44%, 2% 24%);
 }

 @media (max-width: 600px) {
  .milk-flyer__tape {
   width: calc(var(--milk-tape-w, 108px) * 0.8);
   height: 26px;
   top: -12px;
  }
 }

 .milk-flyer__media .milk-k-art--wall {
  background: var(--milk-flyer-wall);
  color: var(--milk-flyer-wall-ink);
 }

 .milk-flyer__media {
  position: relative;
 }

 .milk-flyer__stamp {
  position: absolute;
  top: 26px;
  left: 24px;
  z-index: 3;
  transform: rotate(-4deg);
 }

 .milk-flyer__stamp--sold {
  padding: 8px 12px 7px;
  font-size: calc(14 * var(--milk-u));
 }

 .milk-flyer__meta {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px;
 }

 .milk-flyer__words {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
 }

 .milk-flyer__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--milk-paper-ink);
  overflow-wrap: break-word;
 }

 .milk-flyer__link {
  color: inherit;
  text-decoration: none;
 }

 /* The whole card is the link: the name's hit area covers it. */
 .milk-flyer__link--on::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 4;
 }

 .milk-flyer__link--on:focus-visible {
  outline: none;
 }

 .milk-flyer__card:has(.milk-flyer__link--on:focus-visible) {
  outline: 2px solid var(--milk-red-text);
  outline-offset: 4px;
 }

 .milk-flyer__note {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--milk-paper-muted);
 }

 .milk-flyer__price {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-body);
  line-height: 1.2;
  white-space: nowrap;
  color: var(--milk-paper-ink);
 }

 .milk-flyer--sold .milk-flyer__price {
  text-decoration: line-through;
  color: var(--milk-paper-muted);
 }

 .milk-flyer__sizes-note {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--site-muted);
 }

 .milk-flyer__after {
  align-self: center;
  font-size: var(--milk-t-label);
 }
</style>
