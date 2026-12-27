<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const directions = computed(() => safeHref(props.data.directions_to));
</script>

<template>
 <OrchardKitBlock class="or-hero">
  <div class="or-wrap or-hero__in">
   <div class="or-hero__words">
    <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" tag="p" class="or-eyebrow" />
    <h1 class="or-h1 or-hero__h1">
     <TbText :data="data" field="title" /><br /><TbText v-if="shows('emphasis', data.emphasis)" :data="data" field="emphasis" tag="em" class="or-em" />{{ ' ' }}<TbText :data="data" field="title_after" />
    </h1>
    <TbText v-if="shows('lead', data.lead)" :data="data" field="lead" tag="p" class="or-lead" multiline />
    <OrchardButtons :data="data" />
   </div>
   <div class="or-hero__media">
    <div class="or-photo or-hero__photo">
     <TbImage :image="data.photo" field="photo" ratio="4 / 3" eager sizes="(min-width: 1200px) 620px, 100vw" />
    </div>
    <div v-if="data.rows.length || shows('card_title', data.card_title)" class="or-hero__card">
     <TbText v-if="shows('card_title', data.card_title)" :data="data" field="card_title" tag="p" class="or-hero__card-title" />
     <OrchardTimeRow v-for="(item, index) in data.rows" :key="index" :data="data" :field="`rows.${index}`" />
     <a v-if="directions && shows('directions_label', data.directions_label)" :href="directions" class="or-link or-hero__dir" target="_blank" rel="noopener"><TbText :data="data" field="directions_label" /></a>
    </div>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-hero { padding-block: calc(clamp(32px, 6vw, 64px) * var(--or-space)) calc(clamp(56px, 8vw, 88px) * var(--or-space)); }

 .or-hero__in {
  display: grid;
  grid-template-columns: 1fr 1.08fr;
  gap: clamp(32px, 5vw, 64px);
  align-items: center;
 }

 .or-hero__words { display: flex; flex-direction: column; align-items: flex-start; gap: 24px; }

 .or-hero__h1 { font-size: var(--text-display); line-height: 1.04; }

 .or-hero__media { position: relative; padding-bottom: 150px; }

 .or-hero__photo { aspect-ratio: 4 / 3; }

 .or-hero__card {
  position: absolute;
  right: 28px;
  bottom: 0;
  width: min(380px, 100% - 40px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px 24px 22px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-ground);
  box-shadow: var(--or-lift);
 }

 .or-hero__card-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: calc(21 * var(--or-hu));
  font-weight: var(--or-heading-strong);
  line-height: 1.2;
  color: var(--color-ink);
 }

 .or-hero__dir { align-self: flex-start; margin-left: 56px; }

 @media (max-width: 900px) {
  .or-hero__in { grid-template-columns: 1fr; }
  .or-hero__media { padding-bottom: 0; }
  .or-hero__card { position: relative; right: auto; width: auto; margin: -48px 16px 0; }
 }

 @media (max-width: 640px) {
  .or-hero__words { gap: 20px; }
  .or-hero__photo { border-radius: calc(var(--radius-md) * 1.57); }
 }
</style>
