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
 // On the canvas nothing is pinned or sent anywhere: the bar is drawn where
 // the block sits, under a line saying where it goes on a phone.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');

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
 const hasGo = computed(() => shows('button_label', props.data.button_label));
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
     <component :is="go.is" v-if="hasGo" v-bind="go.attrs" class="bpt-btn bpt-ab-go">
      <TbText :data="data" field="button_label" />
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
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
