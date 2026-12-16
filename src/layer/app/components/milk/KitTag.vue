<script setup>
 // MILK's kit: the stamped tag (Doop "Tag"): 1 OF 1, NEW, SOLD, ON HOLD,
 // LEASE, a mood. tone brand (red), ink (black on paper), paper (paper on
 // dark), line (an outline, for moods and genres). Words from `text`, the
 // default slot, or `data` + `field` through TbText.
 const props = defineProps({
  tone: { type: String, default: 'brand' }, // brand | ink | paper | line
  text: { type: String, default: '' },
  data: { type: Object, default: null },
  field: { type: String, default: '' },
 });

 const tone = computed(() => (['ink', 'paper', 'line'].includes(props.tone) ? props.tone : 'brand'));
</script>

<template>
 <span class="milk-k-tag" :class="`milk-k-tag--${tone}`">
  <TbText v-if="data && field" :data="data" :field="field" />
  <slot v-else>{{ text }}</slot>
 </span>
</template>

<style>
 .milk-k-tag {
  display: inline-block;
  padding: 6px 8px 5px;
  border: 1.5px solid transparent;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: 11px;
  line-height: 1;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
 }

 .milk-k-tag--brand {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-k-tag--ink {
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-k-tag--paper {
  background: var(--milk-paper);
  color: var(--milk-paper-ink);
 }

 .milk-k-tag--line {
  background: transparent;
  border-color: var(--site-border);
  color: var(--site-ink);
 }
</style>
