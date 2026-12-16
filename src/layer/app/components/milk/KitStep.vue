<script setup>
 // MILK's kit: a numbered step (Doop "Step"): a heavy rule on top, a red
 // typed number ("01 · Ship it"), a caps title and a line of text. tone
 // paper is for paper cards. Words from props, or with `data` and the
 // `numField` / `titleField` / `textField` paths, through TbText (typed on
 // the canvas; an empty one isn't drawn). `tag` is the title's element.
 const props = defineProps({
  num: { type: String, default: '' },
  title: { type: String, default: '' },
  text: { type: String, default: '' },
  tone: { type: String, default: 'default' }, // default | paper
  tag: { type: String, default: 'h3' },
  data: { type: Object, default: null },
  numField: { type: String, default: '' },
  titleField: { type: String, default: '' },
  textField: { type: String, default: '' },
 });

 const shows = useFieldShown();
 const bound = (field) => Boolean(props.data && field);
 const has = (field, value) => (bound(field) ? shows(field, valueAt(props.data, field)) : hasWords(value));
</script>

<template>
 <div class="milk-k-step" :class="{ 'milk-k-step--paper': tone === 'paper' }">
  <template v-if="has(numField, num)">
   <TbText v-if="bound(numField)" :data="data" :field="numField" class="milk-k-step__num" />
   <span v-else class="milk-k-step__num">{{ num }}</span>
  </template>
  <template v-if="has(titleField, title)">
   <TbText v-if="bound(titleField)" :data="data" :field="titleField" :tag="tag" class="milk-k-step__title" />
   <component :is="tag" v-else class="milk-k-step__title">{{ title }}</component>
  </template>
  <template v-if="has(textField, text)">
   <TbText v-if="bound(textField)" :data="data" :field="textField" tag="p" class="milk-k-step__text" />
   <p v-else class="milk-k-step__text">{{ text }}</p>
  </template>
  <slot />
 </div>
</template>

<style>
 .milk-k-step {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding-top: 18px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-k-step__num {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  color: var(--milk-red-text);
 }

 .milk-k-step__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--milk-t-h3);
  line-height: 1;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-k-step__text {
  margin: 0;
  font-family: var(--site-font-body);
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-k-step--paper {
  border-top-color: var(--milk-paper-ink);
 }

 .milk-k-step--paper .milk-k-step__num {
  color: var(--milk-paper-red);
 }

 .milk-k-step--paper .milk-k-step__title {
  color: var(--milk-paper-ink);
 }

 .milk-k-step--paper .milk-k-step__text {
  color: var(--milk-paper-muted);
 }
</style>
