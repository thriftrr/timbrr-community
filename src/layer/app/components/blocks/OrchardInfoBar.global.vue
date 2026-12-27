<script setup>
 defineProps({ data: { type: Object, required: true } });
</script>

<template>
 <OrchardKitBlock class="or-infobar">
  <div class="or-wrap">
   <ul class="or-infobar__in" :style="{ '--cols': Math.max(1, data.rows.length) }">
    <li v-for="(item, index) in data.rows" :key="index" data-motion-item><OrchardTimeRow :data="data" :field="`rows.${index}`" /></li>
   </ul>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-infobar { padding-bottom: calc(clamp(40px, 6vw, 64px) * var(--or-space)); }

 .or-infobar__in {
  margin: 0;
  padding: 36px 40px;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(var(--cols), 1fr);
  gap: 28px;
  border-radius: var(--radius-lg);
  background: var(--color-sage);
 }

 @media (max-width: 900px) {
  .or-infobar__in { grid-template-columns: 1fr 1fr; padding: 28px; }
 }

 @media (max-width: 560px) {
  .or-infobar__in { grid-template-columns: 1fr; gap: 22px; }
 }
</style>
