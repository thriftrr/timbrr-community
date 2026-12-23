<script setup>
 // Bar Pool Tables: the top of one table's page (blocks/bpt_table_head.js), a
 // buy box on the page's own ground.
 //
 // Phones, top to bottom: the back link; the photo in a matted 4:3 well with
 // the table's number stamped on its corner; the status badge; the name (the
 // page's h1); the price as one very large numeral beside a small label; the
 // room it needs and what was done, each behind a rail diamond; Ask Randy at
 // full width over Hold this table; the line about the deposit; then, under
 // a rule that carries the rail's sights, how it's delivered and the quiet
 // link to Delivery & fit.
 //
 // From 900px it is two columns: the photo on the left, which stays in view
 // while a taller right column scrolls past, and the details on the right.
 // With no photo the details keep one column of a readable measure and the
 // number sits beside the badge.
 //
 // The buttons: Add to cart is the solid one, with Ask Randy outlined
 // beside it. It puts this table in the visitor's cart (utils/bpt-cart.js),
 // which opens its drawer; once the table is in there the button says so
 // and opens the cart. It isn't drawn for a table that's sold or on hold,
 // nor when the cart couldn't take the table (a name or id still holding a
 // {token}, a price that isn't a number): then Ask Randy is the solid one.
 // With no words for the cart button, the older pair shows: Ask Randy and
 // Hold this table. On the canvas the button only draws.
 //
 // Motion, as the page opens (the kit's .bpt-in; nothing is hidden without
 // script, with reduced motion or on the canvas): the framed photo settles
 // in; the badge and the number's tag pop; the name rises; the price rises a
 // beat later and from further down; the facts, the buttons and the
 // delivery lines follow in order.
 //
 // In the Tables collection's page design the words arrive with their tokens
 // filled and the photo arrives as the entry's own (the studio fills
 // `image.src` from the field `image.from` names), so nothing here knows the
 // collection. The badge's colour is read from the status's own words.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const headingTag = useHeadingTag(); // the page's one h1, or an h2 that looks the same

 const hasPhoto = computed(() => Boolean(safeSrc(props.data.image?.src)) || Boolean(canvas));
 // The photo with words for it: its own alt text, or the table's name.
 const photo = computed(() => ({ ...props.data.image, alt: String(props.data.image?.alt ?? '').trim() || String(props.data.title ?? '').trim() }));

 const said = (value) => bptTlNorm(value);
 const state = computed(() => {
  const status = said(props.data.status);
  if (status && status === said(props.data.sold_value)) return 'sold';
  if (status && status === said(props.data.hold_value)) return 'hold';
  return 'available';
 });
 const sold = computed(() => state.value === 'sold');

 const backHref = computed(() => safeHref(props.data.back_to));
 const buttonHref = computed(() => safeHref(props.data.button_to));
 const holdHref = computed(() => safeHref(props.data.hold_to));
 const moreHref = computed(() => safeHref(props.data.more_to));

 // ── The cart ──
 const cart = bptCartUse();
 const route = useRoute();
 const TOKEN = /\{[^{}]*\}/;
 const itemId = computed(() => String(props.data.item_id ?? '').trim());
 const itemName = computed(() => String(props.data.title ?? '').trim());
 const itemPrice = computed(() => bptCartPrice(props.data.price));
 // What the cart would take: an id and a name with no token left in them, and a price that's a number.
 const takes = computed(() => Boolean(itemId.value && itemName.value) && !TOKEN.test(itemId.value) && !TOKEN.test(itemName.value) && Number.isFinite(itemPrice.value) && itemPrice.value > 0);
 const wantsCart = computed(() => shows('cart_label', props.data.cart_label));
 const hasCart = computed(() => wantsCart.value && state.value === 'available' && (Boolean(canvas) || takes.value));
 const inCart = computed(() => !canvas && cart.ready && hasCart.value && cart.lines.some((line) => line.id === itemId.value));
 // ── The add-ons: ticked here before the table is added, in the cart after ──
 const word = (value) => String(value ?? '').trim();
 const offered = computed(() =>
  !wantsCart.value
   ? []
   : (props.data.extras ?? [])
      .map((item, index) => {
       const mode = ['included', 'set', 'ask'].includes(item?.mode) ? item.mode : 'included';
       const price = mode === 'set' ? bptCartPrice(item?.price_text) : null;
       return { item, index, id: word(item?.id), name: word(item?.name), mode: mode === 'set' && price === null ? 'ask' : mode, price: price ?? 0, priceText: word(item?.price_text) };
      })
      .filter((extra) => canvas || (extra.id && extra.name)),
 );
 const hasExtras = computed(() => hasCart.value && offered.value.length > 0);
 const picked = reactive(new Set());
 const extraLine = (extra) => ({ id: extra.id, kind: 'extra', name: extra.name, detail: word(extra.item?.note), priceMode: extra.mode, price: extra.price, priceText: extra.priceText, thumb: null, to: '', forTable: itemId.value });
 const ticked = (extra) => (inCart.value ? cart.lines.some((line) => line.id === extra.id && line.kind === 'extra') : picked.has(extra.id));
 function toggleExtra(extra, event) {
  if (canvas) return;
  if (inCart.value) {
   if (ticked(extra)) bptCartRemove(extra.id);
   else bptCartAdd(extraLine(extra), { open: false });
  } else if (picked.has(extra.id)) picked.delete(extra.id);
  else picked.add(extra.id);
  event.target.checked = ticked(extra);
 }
 function addToCart() {
  if (canvas) return;
  if (inCart.value) return bptCartOpen();
  const extras = offered.value.filter((extra) => picked.has(extra.id));
  const src = safeSrc(props.data.image?.src);
  bptCartAdd({
   id: itemId.value,
   kind: 'table',
   name: itemName.value,
   detail: String(props.data.number ?? '').trim(),
   priceMode: 'set',
   price: itemPrice.value,
   priceText: String(props.data.price ?? '').trim(),
   thumb: src ? { src, alt: photo.value.alt } : null,
   to: route.path,
   forTable: '',
  }, { open: !extras.length });
  for (const extra of extras) bptCartAdd(extraLine(extra), { open: false });
  if (extras.length) bptCartOpen();
  picked.clear();
 }

 const hasButton = computed(() => shows('button_label', props.data.button_label));
 // Hold this table is the older second button: only where there's no cart button to press.
 const hasHold = computed(() => !sold.value && !wantsCart.value && shows('hold_label', props.data.hold_label));
 const hasNote = computed(() => !sold.value && shows('hold_note', props.data.hold_note));
 const hasFacts = computed(() => shows('fit', props.data.fit) || shows('condition', props.data.condition));
 const hasMore = computed(() => shows('more_label', props.data.more_label));
 const hasDelivery = computed(() => shows('delivery', props.data.delivery) || hasMore.value);
</script>

<template>
 <BptKitBlock pad="none" class="bpt-th" :class="[`bpt-th--${state}`, { 'bpt-th--photo': hasPhoto }]">
  <div class="bpt-wrap bpt-th-in">
   <a v-if="shows('back_label', data.back_label)" :href="backHref" v-bind="tabAttrs(backHref, data.back_to_new_tab)" class="bpt-th-back">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
    <TbText :data="data" field="back_label" />
   </a>

   <div v-if="hasPhoto" class="bpt-th-photo">
    <div class="bpt-well bpt-th-well">
     <TbImage :image="photo" field="image" ratio="4 / 3" eager sizes="(min-width: 900px) 55vw, 100vw" />
     <TbText v-if="shows('number', data.number)" :data="data" field="number" tag="p" class="bpt-tag bpt-th-tag" data-bpt-pop :style="{ '--i': 4 }" />
    </div>
   </div>

   <div class="bpt-th-buy">
    <div v-if="shows('status', data.status) || (!hasPhoto && shows('number', data.number))" class="bpt-th-state">
     <TbText v-if="shows('status', data.status)" :data="data" field="status" tag="p" class="bpt-badge bpt-th-badge" :class="{ 'bpt-badge--hold': state === 'hold', 'bpt-badge--sold': sold }" data-bpt-pop />
     <TbText v-if="!hasPhoto && shows('number', data.number)" :data="data" field="number" tag="p" class="bpt-tag" data-bpt-pop :style="{ '--i': 1 }" />
    </div>

    <TbText :data="data" field="title" :tag="headingTag" class="bpt-h1 bpt-th-title" data-bpt-rise :style="{ '--i': 1 }" />

    <p v-if="shows('price', data.price) || shows('price_note', data.price_note)" class="bpt-th-price" data-bpt-rise :style="{ '--i': 3 }">
     <TbText v-if="shows('price', data.price)" :data="data" field="price" class="bpt-th-price__n" />
     <TbText v-if="shows('price_note', data.price_note)" :data="data" field="price_note" class="bpt-meta bpt-th-price__l" />
    </p>

    <ul v-if="hasFacts" class="bpt-th-facts" role="list">
     <li v-if="shows('fit', data.fit)" class="bpt-th-fact" data-bpt-rise :style="{ '--i': 5 }"><i class="bpt-th-dia" aria-hidden="true" /><TbText :data="data" field="fit" /></li>
     <li v-if="shows('condition', data.condition)" class="bpt-th-fact" data-bpt-rise :style="{ '--i': 6 }"><i class="bpt-th-dia" aria-hidden="true" /><TbText :data="data" field="condition" /></li>
    </ul>

    <fieldset v-if="hasExtras" class="bpt-th-extras" data-bpt-rise :style="{ '--i': 7 }">
     <TbText :data="data" field="extras_title" tag="legend" class="bpt-meta bpt-th-extras__t" />
     <label v-for="extra in offered" :key="extra.index" class="bpt-th-x" :class="{ 'is-on': !canvas && ticked(extra) }">
      <input type="checkbox" class="bpt-th-x__tick" :checked="!canvas && ticked(extra)" @click="canvas && $event.preventDefault()" @change="toggleExtra(extra, $event)" />
      <span class="bpt-th-x__words">
       <TbText :data="data" :field="`extras.${extra.index}.name`" class="bpt-th-x__name" />
       <TbText v-if="shows(`extras.${extra.index}.note`, extra.item.note)" :data="data" :field="`extras.${extra.index}.note`" class="bpt-th-x__note" />
       <TbText v-if="shows(`extras.${extra.index}.price_text`, extra.item.price_text)" :data="data" :field="`extras.${extra.index}.price_text`" class="bpt-th-x__price" :class="{ 'bpt-th-x__price--set': extra.mode === 'set' }" />
      </span>
     </label>
    </fieldset>

    <div v-if="hasCart || hasButton || hasHold || hasNote" class="bpt-th-act">
     <div v-if="hasCart || hasButton || hasHold" class="bpt-th-btns" data-bpt-rise :style="{ '--i': 7 }">
      <button v-if="hasCart" type="button" class="bpt-btn bpt-th-btn bpt-th-cart" :class="{ 'bpt-th-cart--in': inCart }" @click="addToCart">
       <svg v-if="inCart" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
       <span v-if="inCart" aria-live="polite">{{ data.in_cart_label || 'In your cart' }}</span>
       <TbText v-else :data="data" field="cart_label" />
      </button>
      <a v-if="hasButton" :href="buttonHref" v-bind="tabAttrs(buttonHref, data.button_to_new_tab)" class="bpt-btn bpt-th-btn" :class="{ 'bpt-btn--outline': hasCart }"><TbText :data="data" field="button_label" /></a>
      <a v-if="hasHold" :href="holdHref" v-bind="tabAttrs(holdHref, data.hold_to_new_tab)" class="bpt-btn bpt-btn--outline bpt-th-btn"><TbText :data="data" field="hold_label" /></a>
     </div>
     <TbText v-if="hasNote" :data="data" field="hold_note" tag="p" class="bpt-th-note" data-bpt-rise :style="{ '--i': 8 }" />
    </div>

    <div v-if="hasDelivery" class="bpt-th-del">
     <p class="bpt-th-rule" aria-hidden="true"><span class="bpt-sights"><i /><i /><i /></span></p>
     <TbText v-if="shows('delivery', data.delivery)" :data="data" field="delivery" tag="p" class="bpt-th-del__t" multiline data-bpt-rise :style="{ '--i': 9 }" />
     <a v-if="hasMore" :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 /* ── The add-ons: rows to tick with the table ── */
 .bpt-th-extras {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  margin: 8px 0 0;
  padding: 0;
  border: 0;
 }

 .bpt-th-extras__t {
  padding: 0;
  margin-bottom: 10px;
 }

 .bpt-th-x {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 14px;
  min-height: 56px;
  padding: 13px 16px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  cursor: pointer;
  transition:
   border-color 0.15s ease,
   background-color 0.15s ease;
 }

 .bpt-th-x:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-th-x.is-on {
  border-color: var(--bpt-accent);
  background: color-mix(in srgb, var(--bpt-accent) 7%, var(--bpt-card));
 }

 .bpt-th-x:focus-within {
  outline: 2px solid var(--bpt-accent);
  outline-offset: 2px;
 }

 .bpt-th-x__tick {
  width: 22px;
  height: 22px;
  margin: 1px 0 0;
  accent-color: var(--bpt-accent);
  cursor: pointer;
 }

 .bpt-th-x__tick:focus-visible {
  outline: none;
 }

 .bpt-th-x__words {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
 }

 .bpt-th-x__name {
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-heading);
 }

 .bpt-th-x__note {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 .bpt-th-x__price {
  margin-top: 2px;
  font-weight: 600;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-accent);
 }

 .bpt-th-x__price--set {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-base);
  font-variant-numeric: lining-nums;
  color: var(--bpt-heading);
 }

 .bpt-k.bpt-th {
  padding-block: var(--site-space-above, 12px) var(--site-space-below, calc(var(--bpt-space) * 0.6));
 }

 /* ── Phones: one column, in reading order ── */
 .bpt-th-in {
  display: flex;
  flex-direction: column;
  gap: 14px;
 }

 .bpt-th-back {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.2;
  color: var(--bpt-muted);
  text-decoration: none;
 }

 .bpt-th-back svg {
  flex: none;
 }

 .bpt-th-back:hover {
  color: var(--bpt-accent);
 }

 /* ── The photo: a print in its mat, the table's number on the corner ── */
 .bpt-th-photo {
  min-width: 0;
 }

 .bpt-th-well {
  position: relative;
 }

 .bpt-th-well .tb-image {
  aspect-ratio: 4 / 3;
  height: auto;
  object-fit: cover;
  background-color: var(--bpt-sunk);
 }

 .bpt-th-well .tb-image--empty {
  background: var(--bpt-sunk);
 }

 .bpt-th-well .tb-image__hint {
  color: var(--bpt-muted);
 }

 .bpt-th .bpt-th-tag {
  position: absolute;
  left: 18px;
  bottom: 18px;
  max-width: calc(100% - 36px);
  height: 30px;
  margin: 0;
  padding: 0 11px;
  border-color: var(--bpt-card);
  background: var(--bpt-card);
  overflow: hidden;
  text-overflow: ellipsis;
 }

 /* ── The details ── */
 .bpt-th-buy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
  padding-top: 6px;
 }

 .bpt-th-buy > * {
  max-width: 100%;
 }

 .bpt-th-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
 }

 .bpt-th-state p {
  margin: 0;
 }

 .bpt-th .bpt-th-title {
  font-size: var(--bpt-t-2xl);
  line-height: 1.08;
  overflow-wrap: break-word;
 }

 /* The price: the largest thing on the page, beside the smallest. */
 .bpt-th-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  margin: 2px 0 0;
 }

 .bpt-th-price__n {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(var(--bpt-t-3xl) * 1.6);
  line-height: 0.9;
  letter-spacing: -0.035em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-th--sold .bpt-th-price__n {
  color: var(--bpt-muted);
 }

 .bpt-th .bpt-th-price__l {
  letter-spacing: 0.1em;
 }

 /* What room it needs, what was done: each behind one rail diamond. */
 .bpt-th-facts {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-th-fact {
  display: flex;
  align-items: baseline;
  gap: 14px;
  padding: 13px 0;
  border-bottom: 1px solid var(--bpt-line);
  font-weight: 600;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-ink);
 }

 .bpt-th-dia {
  flex: none;
  width: 7px;
  height: 7px;
  margin-left: 2px;
  border-radius: 1px;
  background: var(--bpt-accent);
  transform: translateY(-2px) rotate(45deg);
 }

 /* ── The two buttons, and the line about the deposit ── */
 .bpt-th-act {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 6px;
 }

 .bpt-th-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
 }

 .bpt-th .bpt-th-btn {
  flex: 1 1 220px;
  min-width: 0;
  padding: 10px 20px;
  line-height: 1.2;
  white-space: normal;
  text-align: center;
 }

 .bpt-th .bpt-th-cart {
  font: inherit;
  font-weight: 700;
  font-size: var(--bpt-t-base);
  appearance: none;
 }

 .bpt-th .bpt-th-cart svg {
  flex: none;
 }

 .bpt-th .bpt-btn--outline.bpt-th-btn:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-th-note {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 /* ── Delivery: under a rule that carries the rail's sights ── */
 .bpt-th-del {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
 }

 .bpt-th-rule {
  align-self: stretch;
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 8px;
 }

 .bpt-th-rule::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--bpt-line);
 }

 .bpt-th-del__t {
  margin: 0;
  max-width: 52ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.55;
  color: var(--bpt-body);
  text-wrap: pretty;
 }

 /* ── From 900px: a two-column buy box, the photo staying in view ── */
 @media (min-width: 900px) {
  .bpt-k.bpt-th {
   padding-block: var(--site-space-above, 20px) var(--site-space-below, calc(var(--bpt-space) * 0.7));
  }

  .bpt-th-in {
   gap: 16px;
  }

  /* No photo: one column of a readable measure, set left. */
  .bpt-th-buy {
   gap: 18px;
   max-width: 620px;
  }

  .bpt-th--photo .bpt-th-in {
   display: grid;
   grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr);
   grid-template-areas:
    'back back'
    'photo buy';
   column-gap: clamp(36px, 5vw, 72px);
   row-gap: 12px;
   align-items: start;
  }

  .bpt-th--photo .bpt-th-back {
   grid-area: back;
   justify-self: start;
  }

  .bpt-th--photo .bpt-th-photo {
   grid-area: photo;
   position: sticky;
   top: var(--bpt-th-stick, 96px);
  }

  .bpt-th--photo .bpt-th-buy {
   grid-area: buy;
   max-width: none;
   padding-top: 10px;
  }

  .bpt-th .bpt-th-well {
   padding: 8px;
  }

  .bpt-th .bpt-th-tag {
   left: 24px;
   bottom: 24px;
  }

  .bpt-th-fact {
   padding: 15px 0;
  }

  .bpt-th-act {
   margin-top: 10px;
  }

  .bpt-th-del {
   margin-top: 20px;
  }
 }

 /* ── Motion: the photo settles into its place; the price comes up from
    further down than the rest ── */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-th-well {
  opacity: 0;
  transform: translateY(14px) scale(0.975);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-th-well {
  transition:
   opacity 0.7s cubic-bezier(0.2, 0.7, 0.2, 1),
   transform 1.05s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-th-price[data-bpt-rise] {
  transform: translateY(44px);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-th-well {
   transition: none;
  }
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-th-back,
  .bpt-th .bpt-th-btn {
   transition:
    color 0.15s ease,
    border-color 0.15s ease;
  }
 }
</style>
