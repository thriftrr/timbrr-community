<script setup>
 // MILK's kit: the eyebrow (Doop "Eyebrow"): a red 10px square and a typed
 // label over a heading. `tone` paper is for paper cards and the order
 // ticket. Words come from `text`, or, with `data` and `field`, from the
 // block's data through TbText so the canvas types into them. Nothing is
 // drawn when there are no words (on the canvas, while typed into, it stays).
 const props = defineProps({
  text: { type: String, default: '' },
  tone: { type: String, default: 'default' }, // default | paper
  data: { type: Object, default: null },
  field: { type: String, default: '' },
  tag: { type: String, default: 'p' },
 });

 const shows = useFieldShown();
 const bound = computed(() => Boolean(props.data && props.field));
 const shown = computed(() => (bound.value ? shows(props.field, valueAt(props.data, props.field)) : hasWords(props.text)));
</script>

<template>
 <component :is="tag" v-if="shown" class="milk-k-eyebrow" :class="{ 'milk-k-eyebrow--paper': tone === 'paper' }">
  <i aria-hidden="true"></i>
  <TbText v-if="bound" :data="data" :field="field" />
  <span v-else>{{ text }}</span>
 </component>
</template>

<style>
 .milk-k-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.3;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-k-eyebrow > i {
  display: block;
  flex: none;
  width: 10px;
  height: 10px;
  background: var(--milk-red);
 }

 .milk-k-eyebrow--paper {
  color: var(--milk-paper-red);
 }
</style>
