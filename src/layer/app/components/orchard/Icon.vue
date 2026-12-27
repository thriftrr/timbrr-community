<script setup>
 // One of The Orchard's line icons (schema/orchard.js ICONS), 24 × 24, 1.8px.
 import { ICONS } from '../../../schema/orchard.js';

 const props = defineProps({ name: { type: String, default: 'clock' } });
 const paths = computed(() => ICONS[props.name] ?? ICONS.clock);
</script>

<template>
 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path v-for="d in paths" :key="d" :d="d" />
 </svg>
</template>
