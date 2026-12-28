<script setup>
 // An inner page's opener (blocks/lj_page_hero.js).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const hasPhoto = computed(() => canvas || Boolean(safeSrc(props.data.photo?.src)));
</script>

<template>
 <LjKitBlock class="lj-ph" tone="spring" :class="{ 'lj-ph--photo': hasPhoto }">
  <div class="lj-wrap lj-ph__in">
   <div class="lj-ph__words">
    <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" tag="p" class="lj-eyebrow" />
    <h1 class="lj-h1 lj-ph__h1"><TbText :data="data" field="title" />{{ ' ' }}<TbText v-if="shows('emphasis', data.emphasis)" :data="data" field="emphasis" tag="em" class="lj-em" /></h1>
    <TbText v-if="shows('lead', data.lead)" :data="data" field="lead" tag="p" class="lj-lead" multiline />
    <LjButtons :data="data" />
   </div>
   <figure v-if="hasPhoto" class="lj-ph__fig">
    <div class="lj-photo lj-ph__photo"><TbImage :image="data.photo" field="photo" ratio="5 / 4" eager sizes="(min-width: 1000px) 520px, 100vw" /></div>
    <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="lj-script lj-ph__cap" />
   </figure>
  </div>
  <LjWave v-if="data.edge !== 'none'" :to="data.edge" />
 </LjKitBlock>
</template>

<style>
 .lj-ph { overflow: hidden; }
 .lj-ph__in {
  display: grid;
  grid-template-columns: 1fr;
  gap: clamp(32px, 6vw, 80px);
  align-items: center;
  padding-block: calc(clamp(64px, 9vw, 112px) * var(--lj-space)) calc(clamp(72px, 10vw, 128px) * var(--lj-space));
 }

 .lj-ph--photo .lj-ph__in { grid-template-columns: 1.1fr 0.9fr; }
 .lj-ph__words { display: flex; flex-direction: column; align-items: flex-start; gap: 20px; max-width: 720px; }
 .lj-ph__h1 { font-size: clamp(calc(38 * var(--lj-hu)), calc(5vw * var(--site-heading-scale)), calc(60 * var(--lj-hu))); }
 .lj-ph__fig { margin: 0; position: relative; }
 .lj-ph__photo { aspect-ratio: 5 / 4; transform: rotate(1.5deg); box-shadow: 0 40px 70px -40px rgba(0, 0, 0, 0.7); }
 .lj-ph__cap { position: absolute; left: 12px; bottom: -40px; transform: rotate(-3deg); }

 @media (max-width: 900px) {
  .lj-ph--photo .lj-ph__in { grid-template-columns: 1fr; }
  .lj-ph__cap { position: static; display: block; margin-top: 12px; }
 }
</style>
