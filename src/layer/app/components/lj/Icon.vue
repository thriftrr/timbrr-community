<script setup>
 // One of the kit's icons (schema/lj.js ICONS): a 2px stroke on 24 × 24.
 import { ICONS } from '../../../schema/lj.js';
 const props = defineProps({ name: { type: String, default: '' }, size: { type: [Number, String], default: 20 } });
 const paths = computed(() => ICONS[props.name] ?? []);
</script>

<template>
 <svg v-if="paths.length" class="lj-icon" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path v-for="(d, index) in paths" :key="index" :d="d" />
 </svg>
</template>
