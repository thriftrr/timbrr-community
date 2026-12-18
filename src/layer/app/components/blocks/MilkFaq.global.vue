<script setup>
 // MILK (LUCI): "Good to know" (blocks/milk_faq.js). Every answer open, as
 // drawn: the head on the left, the rows on the right.
 const props = defineProps({ data: { type: Object, required: true } });

 // From a collection (FAQ): its entries, in its order, read by key
 // (app/utils/milk-collections.js). Not typed into on the canvas.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_FAQ_KEYS);
 useMilkReadOnly(fromCollection);
 const d = computed(() => (fromCollection.value && !standIn.value ? { ...props.data, items: entries.value.map(milkFaqItem).slice(0, 20) } : props.data));
 const items = computed(() => (Array.isArray(d.value.items) ? d.value.items : []));
</script>

<template>
 <MilkKitBlock class="milk-faq">
  <div class="milk-k-wrap milk-faq__grid">
   <MilkKitHead :data="d" eyebrow-field="eyebrow" title-field="title" align="stack" />
   <dl v-if="items.length" class="milk-faq__list">
    <div v-for="(item, index) in items" :key="index" data-motion-item class="milk-faq__row">
     <dt><TbText :data="d" :field="`items.${index}.q`" class="milk-faq__q" /></dt>
     <dd><TbRich :data="d" :field="`items.${index}.a`" class="milk-faq__a" /></dd>
    </div>
   </dl>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* The design's sections pad below only; Space above still sets some. */
 .milk-faq.milk-k-block {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-faq__grid {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  gap: 64px;
  align-items: start;
 }

 .milk-faq__list {
  margin: 0;
  border-top: 2px solid var(--site-heading);
 }

 .milk-faq__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 24px;
  padding: 22px 0;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-faq__row dt,
 .milk-faq__row dd {
  margin: 0;
 }

 .milk-faq__q {
  display: block;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  line-height: 1.05;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-faq__a {
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-faq__a p {
  margin: 0;
 }

 .milk-faq__a p + p {
  margin-top: 0.75em;
 }

 .milk-faq__a a {
  color: var(--site-heading);
 }

 @media (max-width: 860px) {
  .milk-faq__grid {
   grid-template-columns: minmax(0, 1fr);
   gap: 32px;
  }
 }

 @media (max-width: 600px) {
  .milk-faq__row {
   grid-template-columns: minmax(0, 1fr);
   gap: 10px;
   padding: 20px 0;
  }
 }
</style>
