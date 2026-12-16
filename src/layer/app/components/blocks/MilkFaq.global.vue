<script setup>
 // MILK (LUCI): "Good to know" (blocks/milk_faq.js). Every answer open, as
 // drawn: the head on the left, the rows on the right.
 const props = defineProps({ data: { type: Object, required: true } });
 const items = computed(() => (Array.isArray(props.data.items) ? props.data.items : []));
</script>

<template>
 <MilkKitBlock class="milk-faq">
  <div class="milk-k-wrap milk-faq__grid">
   <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title" align="stack" />
   <dl v-if="items.length" class="milk-faq__list">
    <div v-for="(item, index) in items" :key="index" data-motion-item class="milk-faq__row">
     <dt><TbText :data="data" :field="`items.${index}.q`" class="milk-faq__q" /></dt>
     <dd><TbRich :data="data" :field="`items.${index}.a`" class="milk-faq__a" /></dd>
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
  font-size: 20px;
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
