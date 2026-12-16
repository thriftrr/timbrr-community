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
 });

 const shows = useFieldShown();
 const canvas = useCanvas();
 const NuxtLink = resolveComponent('NuxtLink');

 const TILTS = { left: -1.2, none: 0, right: 1.2 };
 const AUTO = ['left', 'right', 'none'];
 const tilt = computed(() => TILTS[props.card.tilt] ?? TILTS[AUTO[props.index % 3]]);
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
  <MilkKitPaper tag="article" :tilt="tilt" lift class="milk-flyer__card">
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
  font-size: 14px;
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
  font-size: 20px;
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
