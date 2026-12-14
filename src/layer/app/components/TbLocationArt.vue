<script setup>
 // Where a location's photo goes before it has one (Settings › Locations):
 // a panel in the site's colors with a few holds on it, filling its box.
</script>

<template>
 <span class="tb-loc-art" aria-hidden="true"></span>
</template>

<style>
 .tb-loc-art {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 150px;
  background:
   radial-gradient(circle at 20% 32%, var(--site-heading) 0 7px, transparent 8px),
   radial-gradient(circle at 44% 66%, var(--site-bg) 0 9px, transparent 10px),
   radial-gradient(circle at 74% 26%, var(--site-heading) 0 6px, transparent 7px),
   radial-gradient(circle at 86% 72%, var(--site-bg) 0 7px, transparent 8px),
   linear-gradient(135deg, color-mix(in srgb, var(--site-accent) 30%, var(--site-surface)), color-mix(in srgb, var(--site-accent) 70%, var(--site-heading)));
 }
</style>
