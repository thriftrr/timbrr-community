<script setup>
 defineProps({ data: { type: Object, required: true } });
</script>

<template>
 <OrchardKitBlock class="or-phero">
  <div class="or-wrap or-phero__in" :data-photo="data.photo_on || undefined">
   <OrchardHead :data="data" :level="1">
    <OrchardButtons :data="data" />
   </OrchardHead>
   <div v-if="data.photo_on" class="or-photo or-phero__photo">
    <TbImage :image="data.photo" field="photo" ratio="3 / 2" eager sizes="(min-width: 1200px) 580px, 100vw" />
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-phero { padding-block: calc(clamp(40px, 7vw, 72px) * var(--or-space)) calc(clamp(48px, 7vw, 80px) * var(--or-space)); }

 .or-phero__in { display: grid; gap: clamp(32px, 5vw, 64px); align-items: center; }

 .or-phero__in[data-photo] { grid-template-columns: 1fr 1fr; }

 .or-phero .or-lead { max-width: 36ch; }

 .or-phero__in:not([data-photo]) .or-head { max-width: 820px; }
 .or-phero__in:not([data-photo]) .or-lead { max-width: 56ch; }

 .or-phero__photo { aspect-ratio: 3 / 2; }

 @media (max-width: 900px) {
  .or-phero__in[data-photo] { grid-template-columns: 1fr; }
 }
</style>
