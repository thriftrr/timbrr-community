<script setup>
 // Bar Pool Tables: the Marketplace link (blocks/bpt_marketplace.js). A felt
 // card: the Facebook mark (Meta's "f" in its own blue) beside a brass
 // eyebrow, a heading, a line, and a brass button with an arrow out of the
 // corner, since it leaves the site. The link opens in a new tab. With no
 // link the button isn't drawn on the site (the canvas says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const tone = computed(() => (props.data.tone === 'felt' ? 'felt' : 'page'));
 const wide = computed(() => props.data.layout === 'wide');
 const href = computed(() => safeHref(props.data.to));
</script>

<template>
 <BptKitBlock :tone="tone" class="bpt-mp" :class="{ 'bpt-mp--wide': wide }">
  <div class="bpt-wrap">
   <div class="bpt-mp-card" :class="{ 'bpt-felt': tone === 'page' }" data-bpt-rise>
    <div class="bpt-mp-words">
     <p class="bpt-mp-top">
      <svg class="bpt-mp-f" viewBox="0 0 36 36" width="30" height="30" role="img" aria-label="Facebook">
       <path fill="#0866ff" d="M15 35.8C6.5 34.3 0 26.9 0 18 0 8.1 8.1 0 18 0s18 8.1 18 18c0 8.9-6.5 16.3-15 17.8l-1-.8h-4l-1 .8Z" />
       <path fill="#fff" d="m25 23 .8-5H21v-3.5c0-1.4.5-2.5 2.7-2.5H26V7.4c-1.3-.2-2.7-.4-4-.4-4.1 0-7 2.5-7 7v4h-4.5v5H15v12.7c1 .2 2 .3 3 .3s2-.1 3-.3V23h4Z" />
      </svg>
      <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" class="bpt-eb bpt-mp-eb" />
     </p>
     <TbText v-if="shows('title', data.title)" :data="data" field="title" tag="h2" class="bpt-mp-t" />
     <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-mp-b" />
    </div>
    <a v-if="href && !canvas" :href="href" target="_blank" rel="noopener" class="bpt-btn bpt-btn--brass bpt-mp-btn">
     <TbText :data="data" field="label" />
     <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
     <span class="bpt-sr">(opens Facebook Marketplace in a new tab)</span>
    </a>
    <span v-else-if="canvas" class="bpt-btn bpt-btn--brass bpt-mp-btn">
     <TbText :data="data" field="label" />
     <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </span>
    <p v-if="canvas && !href" class="bpt-mp-hint">Add Randy’s Marketplace link in the panel. Until then the site shows no button.</p>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-mp-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px 22px;
  border: 1px solid var(--bpt-felt-line);
  border-radius: var(--bpt-r-card);
  background: var(--bpt-felt-raised);
  color: var(--bpt-felt-muted);
 }

 /* On the page the card is felt on its own; on a felt section it is raised. */
 .bpt-mp-card.bpt-felt {
  border-color: transparent;
 }

 .bpt-mp-words {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
 }

 .bpt-mp-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
 }

 .bpt-mp-f {
  flex: 0 0 auto;
  display: block;
 }

 .bpt .bpt-mp-eb {
  color: var(--bpt-brass);
 }

 .bpt .bpt-mp-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--bpt-felt-ink);
  text-wrap: balance;
 }

 .bpt-mp-b {
  margin: 0;
  max-width: 52ch;
  line-height: 1.5;
  color: var(--bpt-felt-muted);
 }

 .bpt .bpt-mp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  white-space: nowrap;
 }

 .bpt-mp-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-felt-muted);
 }

 @media (min-width: 900px) {
  .bpt-mp:not(.bpt-mp--wide) .bpt-mp-card {
   max-width: 560px;
  }

  .bpt-mp--wide .bpt-mp-card {
   flex-direction: row;
   align-items: center;
   justify-content: space-between;
   gap: 40px;
   padding: 32px 40px;
  }

  .bpt-mp--wide .bpt-mp-btn {
   flex: 0 0 auto;
  }
 }
</style>
