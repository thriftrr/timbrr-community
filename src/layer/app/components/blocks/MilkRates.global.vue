<script setup>
 // MILK (LUCI): rate cards (blocks/milk_rates.js), a port of Doop's
 // "Rate card": three or four across under a section head.
 const props = defineProps({ data: { type: Object, required: true } });

 // From a collection (Studio rates): its entries, in its order, read by key
 // (app/utils/milk-collections.js). Not typed into on the canvas.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_RATE_KEYS);
 useMilkReadOnly(fromCollection);
 const d = computed(() => (fromCollection.value && !standIn.value ? { ...props.data, cards: entries.value.map(milkRateCard).slice(0, 4) } : props.data));
 const shows = useFieldShown();
 const cards = computed(() => (Array.isArray(d.value.cards) ? d.value.cards : []));
</script>

<template>
 <MilkKitBlock class="milk-rates">
  <div class="milk-k-wrap">
   <MilkKitHead :data="d" eyebrow-field="eyebrow" title-field="title">
    <template v-if="shows('aside', d.aside)" #aside><TbText :data="d" field="aside" /></template>
   </MilkKitHead>
   <div v-if="cards.length" class="milk-rates__row" :class="`milk-rates__row--${Math.min(Math.max(cards.length, 2), 4)}`">
    <article v-for="(card, index) in cards" :key="index" data-motion-item class="milk-rates__card" :class="{ 'milk-rates__card--featured': card.featured }">
     <TbText :data="d" :field="`cards.${index}.service`" tag="h3" class="milk-rates__service" />
     <p v-if="shows(`cards.${index}.price`, card.price) || shows(`cards.${index}.unit`, card.unit)" class="milk-rates__price">
      <TbText v-if="shows(`cards.${index}.price`, card.price)" :data="d" :field="`cards.${index}.price`" tag="b" />
      <TbText v-if="shows(`cards.${index}.unit`, card.unit)" :data="d" :field="`cards.${index}.unit`" />
     </p>
     <TbText v-if="shows(`cards.${index}.text`, card.text)" :data="d" :field="`cards.${index}.text`" tag="p" class="milk-rates__text" />
     <p v-if="shows(`cards.${index}.policy`, card.policy)" class="milk-rates__policy">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></svg>
      <TbText :data="d" :field="`cards.${index}.policy`" />
     </p>
    </article>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* The design's sections pad below only; Space above still sets some. */
 .milk-rates.milk-k-block {
  padding-top: var(--site-space-above, 0px);
 }

 /* Under a page opener (which pads 0 below its tabs and strip), the rates
    would sit on the strip's rule: give them the room a headed wall gets
    there (Art · Commissions). Space above still wins. */
 .milk-intro--parts + .milk-rates.milk-k-block,
 [data-block-id]:has(> .milk-intro--parts) + [data-block-id] > .milk-rates.milk-k-block {
  padding-top: var(--site-space-above, 72px);
 }

 /* The design wraps a long aside under itself rather than running it the width. */
 /* 472px: the aside box in frame yI8F6qZFSp (x 716 to the 1188 edge). */
 .milk-rates .milk-k-head__aside {
  max-width: 472px;
 }

 .milk-rates__row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin-top: 44px;
 }

 .milk-rates__row--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .milk-rates__row--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
 }

 .milk-rates__card {
  border-radius: var(--site-radius);
  box-shadow: var(--site-shadow);
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  padding: 26px 24px 22px;
  border: 1px solid var(--site-border);
  border-top: 4px solid var(--site-border);
  background: var(--site-surface);
  color: var(--site-ink);
  text-align: left;
 }

 .milk-rates__card--featured {
  border-color: var(--site-heading);
  border-top-color: var(--milk-red);
  background: var(--site-bg);
 }

 .milk-rates__service {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--milk-t-h3);
  line-height: 1;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-rates__price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
  margin: 0;
 }

 .milk-rates__price b {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: calc(40px * var(--site-heading-scale));
  line-height: 1;
  color: var(--site-heading);
 }

 .milk-rates__price span {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-rates__text {
  flex: 1;
  margin: 0;
  font-family: var(--site-font-body);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-rates__policy {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding-top: 14px;
  border-top: 1px dashed var(--site-border);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-rates__policy svg {
  flex: none;
 }

 @media (max-width: 960px) {
  .milk-rates__row,
  .milk-rates__row--4 {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 600px) {
  .milk-rates__row,
  .milk-rates__row--2,
  .milk-rates__row--4 {
   grid-template-columns: minmax(0, 1fr);
   gap: 16px;
   margin-top: 32px;
  }
 }
</style>
