<script setup>
 // What's at a location ("Bouldering", "Free parking"), as short tags.
 defineProps({
  items: { type: Array, default: () => [] },
  label: { type: String, default: undefined },
 });
</script>

<template>
 <ul v-if="items.length" class="tb-loc-chips" role="list" :aria-label="label">
  <li v-for="item in items" :key="item" class="tb-loc-chip">{{ item }}</li>
 </ul>
</template>

<style>
 .tb-loc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-loc-chip {
  border-radius: 999px;
  padding: 5px 12px;
  background: color-mix(in srgb, var(--site-heading) 7%, var(--site-surface));
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--site-heading);
 }
</style>
