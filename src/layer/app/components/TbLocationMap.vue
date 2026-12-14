<script setup>
 // A drawn map of the site's locations (docs/locations.md § The blocks): the
 // street grid in the site's colors, as Visit's own map, with a pin for each
 // location placed by its map point (locationPins), north up. It loads
 // nothing; it links to Google Maps. `pins` is [{ slug, name, x, y, on }]:
 // `on` draws the chosen one darker; with one pin it sits in the middle.
 defineProps({
  pins: { type: Array, default: () => [] },
  href: { type: String, default: '' },
  label: { type: String, default: 'Open the map' },
 });
</script>

<template>
 <component :is="href ? 'a' : 'div'" class="tb-loc-map" :href="href || undefined" :target="href ? '_blank' : undefined" :rel="href ? 'noopener' : undefined" :aria-label="href ? label : undefined" :aria-hidden="href ? undefined : 'true'">
  <span class="tb-loc-map__road tb-loc-map__road--a"></span>
  <span class="tb-loc-map__road tb-loc-map__road--b"></span>
  <span class="tb-loc-map__road tb-loc-map__road--c"></span>
  <span v-for="pin in pins" :key="pin.slug" class="tb-loc-map__pin" :class="{ 'is-on': pin.on }" :style="{ left: `${pin.x}%`, top: `${pin.y}%` }" :title="pin.name"></span>
 </component>
</template>

<style>
 .tb-loc-map {
  --tb-loc-paper: color-mix(in srgb, var(--site-surface), var(--site-bg));
  position: relative;
  display: block;
  min-height: 180px;
  overflow: hidden;
  border-radius: var(--site-radius);
  background: linear-gradient(160deg, color-mix(in srgb, var(--site-accent) 14%, var(--tb-loc-paper)), color-mix(in srgb, var(--site-accent) 5%, var(--tb-loc-paper)));
 }

 .tb-loc-map__road {
  position: absolute;
  background: var(--site-bg);
 }

 .tb-loc-map__road--a {
  top: 0;
  bottom: 0;
  left: 30%;
  width: 2.2%;
 }

 .tb-loc-map__road--b {
  top: 0;
  bottom: 0;
  left: 68%;
  width: 2.2%;
 }

 .tb-loc-map__road--c {
  top: 41%;
  right: 0;
  left: 0;
  height: 2.4%;
 }

 .tb-loc-map__pin {
  position: absolute;
  width: 22px;
  height: 22px;
  border-radius: 50% 50% 50% 0;
  background: var(--site-heading);
  box-shadow: 0 0 0 3px var(--site-bg);
  transform: translate(-50%, -100%) rotate(-45deg);
  transform-origin: 50% 50%;
 }

 .tb-loc-map__pin.is-on {
  z-index: 1;
  background: var(--site-accent);
 }
</style>
