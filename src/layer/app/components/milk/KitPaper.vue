<script setup>
 // MILK's kit: flyer paper (the paper and tape of Doop "Flyer card", and the
 // taped CTA card): a paper ground with paper ink, tape over the top edge
 // (one strip in the middle, or one at each top corner), a drop shadow, and
 // a slight tilt in degrees (flyers hang at ±1.2, the CTA card at -0.4).
 // `lift` straightens it and lifts it 4px on hover (a flyer that's a link).
 // It has no padding of its own: the block sets it with its own class.
 // Inside, --site-heading/ink/body/muted/border read as paper colors, so
 // kit pieces with no paper tone still read on it.
 const props = defineProps({
  tilt: { type: Number, default: 0 },
  tape: { type: String, default: 'top' }, // top | corners | none
  shadow: { type: Boolean, default: true },
  lift: { type: Boolean, default: false },
  tag: { type: String, default: 'div' },
 });

 const style = computed(() => (props.tilt ? { '--milk-k-tilt': `${props.tilt}deg` } : undefined));
</script>

<template>
 <component :is="tag" class="milk-k-paper" :class="{ 'milk-k-paper--flat': !shadow, 'milk-k-paper--lift': lift }" :style="style">
  <template v-if="tape === 'top'"><span class="milk-k-paper__tape" aria-hidden="true"></span></template>
  <template v-else-if="tape === 'corners'">
   <span class="milk-k-paper__tape milk-k-paper__tape--l" aria-hidden="true"></span>
   <span class="milk-k-paper__tape milk-k-paper__tape--r" aria-hidden="true"></span>
  </template>
  <slot />
 </component>
</template>

<style>
 .milk-k-paper {
  border-radius: var(--site-radius);
  --site-heading: var(--milk-paper-ink);
  --site-ink: var(--milk-paper-ink);
  --site-body: var(--milk-paper-muted);
  --site-muted: var(--milk-paper-muted);
  --site-border: color-mix(in srgb, var(--milk-paper-ink) 22%, var(--milk-paper));
  --site-surface: var(--milk-paper-deep);
  --site-bg: var(--milk-paper);
  --milk-red-text: var(--milk-paper-red);
  position: relative;
  background: var(--milk-paper);
  color: var(--milk-paper-ink);
  box-shadow: var(--milk-paper-shadow);
  transform: rotate(var(--milk-k-tilt, 0deg));
  transition: transform 0.18s ease;
 }

 .milk-k-paper--flat {
  box-shadow: none;
 }

 .milk-k-paper--lift:hover,
 .milk-k-paper--lift:focus-within {
  transform: rotate(0deg) translateY(-4px);
 }

 .milk-k-paper__tape {
  position: absolute;
  top: -12px;
  left: 50%;
  z-index: 2;
  width: 84px;
  height: 24px;
  transform: translateX(-50%) rotate(-3deg);
  background: var(--milk-tape);
  opacity: 0.85;
  pointer-events: none;
 }

 .milk-k-paper__tape--l,
 .milk-k-paper__tape--r {
  width: 96px;
  height: 26px;
 }

 .milk-k-paper__tape--l {
  left: 56px;
  transform: rotate(-4deg);
 }

 .milk-k-paper__tape--r {
  left: auto;
  right: 56px;
  transform: rotate(3deg);
 }

 @media (max-width: 600px) {
  .milk-k-paper__tape--l { left: 20px; }
  .milk-k-paper__tape--r { right: 20px; }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-k-paper--lift:hover,
  .milk-k-paper--lift:focus-within {
   transform: rotate(var(--milk-k-tilt, 0deg));
  }
 }
</style>
