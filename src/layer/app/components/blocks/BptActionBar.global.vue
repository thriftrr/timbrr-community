<script setup>
 // Bar Pool Tables: the thumb bar (Doop NhY-Q2CgNP "Action bar"). Under 760px
 // it's pinned to the bottom of the screen; wider screens draw nothing.
 //
 // Page: an outlined Call Randy and the button, which fills the rest. Table:
 // the table's price with its status under it, a round call button, then the
 // button.
 //
 // The bar is sent to <body>: motion can put a transform on a block's root,
 // and a fixed element inside one is pinned to that block, not the screen. It
 // carries the kit's `bpt` class there, so the --bpt-* variables still reach
 // it. In the page the block leaves a spacer of the bar's height, so the last
 // line of the footer can scroll clear of it.
 //
 // Table, with Button does: Add to cart: the button puts the table in the
 // visitor's cart (utils/bpt-cart.js) and the header's drawer opens; once
 // it's in, the button reads "In your cart" with a tick and opens the drawer
 // again. It needs a number and a name that aren't unfilled {tokens} and a
 // price it can read; without them it's the link it always was. A table
 // that's sold or on hold (its status is that word) has no button at all.
 //
 // On the canvas nothing is pinned or sent anywhere: the bar is drawn where
 // the block sits, under a line saying where it goes on a phone.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');
 const route = useRoute();
 const cart = bptCartUse();

 const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z';

 const table = computed(() => props.data.mode === 'table');
 const tel = computed(() => safeHref(props.data.call_to));
 const go = computed(() => {
  const href = safeHref(props.data.button_to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, props.data.button_to_new_tab) } };
 });
 const hasPrice = computed(() => table.value && (shows('price', props.data.price) || shows('status', props.data.status)));
 // ── Add to cart ──
 const word = (value) => String(value ?? '').trim();
 const filled = (value) => Boolean(word(value)) && !/[{}]/.test(word(value)); // not empty, not a token nobody filled
 const same = (a, b) => Boolean(word(a)) && word(a).toLowerCase() === word(b).toLowerCase();
 const wantsCart = computed(() => table.value && props.data.action === 'cart');
 const gone = computed(() => wantsCart.value && (same(props.data.sold_value, props.data.status) || same(props.data.hold_value, props.data.status)));
 const priced = computed(() => bptCartPrice(props.data.price));
 const adds = computed(() => wantsCart.value && !gone.value && (Boolean(canvas) || (filled(props.data.item_id) && filled(props.data.item_name) && priced.value !== null)));
 const itemId = computed(() => word(props.data.item_id));
 const inCart = computed(() => !canvas && adds.value && cart.ready && cart.lines.some((line) => line.id === itemId.value));
 // The table's photo for the cart: the bar's own, or the one the table head shows on this page.
 function thumb() {
  const own = safeSrc(props.data.item_image?.src);
  if (own) return { src: own, alt: word(props.data.item_image?.alt) || word(props.data.item_name) };
  const shown = import.meta.client ? document.querySelector('.bpt-th-well img') : null;
  const src = safeSrc(shown?.currentSrc || shown?.getAttribute('src'));
  return src ? { src, alt: shown.getAttribute('alt') || word(props.data.item_name) } : null;
 }
 function addOrOpen() {
  if (canvas || !adds.value) return;
  if (inCart.value) return bptCartOpen();
  const added = bptCartAdd(
   {
    key: itemId.value,
    id: itemId.value,
    kind: 'table',
    name: word(props.data.item_name),
    detail: filled(props.data.item_detail) ? word(props.data.item_detail) : '',
    priceMode: 'set',
    price: priced.value,
    priceText: word(props.data.price),
    thumb: thumb(),
    to: (filled(props.data.item_to) && safeHref(props.data.item_to)) || route.path,
    forTable: '',
   },
   { open: true },
  );
  // The store wouldn't take it: the button goes where it would as a link.
  const href = safeHref(props.data.button_to);
  if (!added && href) navigateTo(href, { external: !/^\/(?![/\\])/.test(href) });
 }

 const hasGo = computed(() => !gone.value && shows('button_label', props.data.button_label));
 const hasCall = computed(() => Boolean(tel.value) && (table.value || shows('call_label', props.data.call_label)));
 const nothing = computed(() => !hasPrice.value && !hasGo.value && !hasCall.value);
</script>

<template>
 <BptKitBlock tag="div" pad="none" class="bpt-ab" :class="{ 'bpt-ab--canvas': canvas }" :hidden="nothing && !canvas ? true : undefined">
  <p v-if="canvas" class="bpt-meta bpt-ab-hint">Pinned to the bottom of the screen on phones</p>
  <div v-else-if="!nothing" class="bpt-ab-space" aria-hidden="true"></div>

  <ClientOnly v-if="canvas || !nothing">
   <!-- On the canvas the bar stays here, in the block. -->
   <Teleport to="body" :disabled="Boolean(canvas)">
    <div class="bpt bpt-ab-bar" :class="[`bpt-ab-bar--${table ? 'table' : 'page'}`, { 'bpt-ab-bar--static': canvas }]" role="group" aria-label="Quick actions">
     <div v-if="hasPrice" class="bpt-ab-price">
      <TbText v-if="shows('price', data.price)" :data="data" field="price" class="bpt-ab-p" />
      <TbText v-if="shows('status', data.status)" :data="data" field="status" class="bpt-ab-s" />
     </div>
     <a v-if="hasCall" :href="tel" class="bpt-btn bpt-btn--outline bpt-ab-call">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="PHONE" /></svg>
      <span v-if="table" class="bpt-sr">{{ data.call_label || 'Call' }}</span>
      <TbText v-else :data="data" field="call_label" />
     </a>
     <button v-if="hasGo && adds" type="button" class="bpt-btn bpt-ab-go bpt-ab-add" :class="{ 'bpt-ab-add--in': inCart }" :aria-haspopup="inCart ? 'dialog' : undefined" @click="addOrOpen">
      <svg v-if="inCart" :key="'in'" class="bpt-ab-tick" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      <span aria-live="polite">
       <template v-if="inCart">{{ data.added_label || data.button_label }}</template>
       <TbText v-else :data="data" field="button_label" />
      </span>
     </button>
     <component :is="go.is" v-else-if="hasGo" v-bind="go.attrs" class="bpt-btn bpt-ab-go">
      <TbText :data="data" field="button_label" />
      <svg v-if="go.attrs.target === '_blank'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      <span v-if="go.attrs.target === '_blank'" class="bpt-sr">(opens in a new tab)</span>
     </component>
    </div>
   </Teleport>
  </ClientOnly>
 </BptKitBlock>
</template>

<style>
 /* The room the pinned bar takes: 12px, a 52px button, 20px, the top hairline
    and the phone's own home-bar inset. */
 .bpt-ab-space {
  height: calc(85px + env(safe-area-inset-bottom, 0px));
 }

 .bpt-ab-bar {
  position: fixed;
  inset: auto 0 0;
  z-index: 45;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px var(--bpt-gutter) calc(20px + env(safe-area-inset-bottom, 0px));
  background: var(--bpt-card);
  border-top: 1px solid var(--bpt-line);
  box-shadow: 0 -8px 24px color-mix(in srgb, var(--bpt-heading) 8%, transparent);
 }

 .bpt-ab-bar .bpt-btn {
  padding: 0 18px;
 }

 .bpt-ab-bar .bpt-ab-call {
  flex: none;
  gap: 8px;
 }

 .bpt-ab-bar .bpt-ab-go {
  flex: 1 1 auto;
  min-width: 0;
 }

 /* ── A table's page: price and status, a round call button, the button ── */
 .bpt-ab-price {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
 }

 .bpt-ab-p {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1;
  color: var(--bpt-heading);
 }

 .bpt-ab-s {
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--bpt-accent);
 }

 .bpt-ab-bar--table .bpt-ab-call {
  position: relative;
  flex: 0 0 52px;
  width: 52px;
  padding: 0;
 }

 .bpt-ab-bar--table .bpt-ab-go {
  flex: 0 0 auto;
  padding: 0 20px;
 }

 /* With no price to show, the button takes the room again. */
 .bpt-ab-bar--table .bpt-ab-call:first-child + .bpt-ab-go {
  flex: 1 1 auto;
 }

 /* In the cart: the button steps back to an outline with a tick. */
 .bpt-ab-bar .bpt-ab-add {
  transition:
   background-color 0.3s ease,
   color 0.3s ease;
 }

 .bpt-ab-bar .bpt-ab-add--in {
  background: transparent;
  color: var(--bpt-accent);
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-ab-tick {
   animation: bpt-ab-tick 0.6s cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-ab-bar .bpt-ab-add {
   transition: none;
  }
 }

 @keyframes bpt-ab-tick {
  from {
   opacity: 0;
   transform: scale(0.4) rotate(-14deg);
  }
 }

 /* ── Wider than a phone: nothing ── */
 @media (min-width: 760px) {
  .bpt-ab:not(.bpt-ab--canvas),
  .bpt-ab-bar:not(.bpt-ab-bar--static) {
   display: none;
  }
 }

 @media print {
  .bpt-ab,
  .bpt-ab-bar {
   display: none;
  }
 }

 /* ── On the canvas: drawn in place, a phone's width at most ── */
 .bpt-k.bpt-ab--canvas {
  padding: 12px 0 0;
 }

 .bpt-ab .bpt-ab-hint {
  margin: 0 auto 8px;
  width: min(100% - 2 * var(--bpt-gutter), 430px);
  text-align: center;
 }

 .bpt-ab-bar--static {
  position: relative;
  inset: auto;
  z-index: auto;
  width: min(100%, 430px);
  margin-inline: auto;
  padding-bottom: 20px;
 }
</style>
