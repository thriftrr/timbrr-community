<script setup>
 // MILK's kit: the section head (Doop "Section head"): an eyebrow and a big
 // caps heading, with an `aside` slot (a "See all" link, arrows, a short
 // line). `align` split puts the aside on the right, bottom-aligned (it drops
 // under the words at 600px and narrower); center centres it all; stack keeps
 // everything left, the aside under the heading. `tone` paper is for paper
 // cards. `size` h1 draws the heading at the h1 size (as "Hear what I do").
 // The default slot goes under the heading, in the words' column.
 //
 // With `data`, the words come from the block's data through TbText at
 // `eyebrowField` / `titleField`, so the canvas types into them, and an
 // empty one isn't drawn (useFieldShown). `tag` is the heading's element:
 // pass useHeadingTag().value for an opener block's h1.
 const props = defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, default: '' },
  tag: { type: String, default: 'h2' },
  size: { type: String, default: 'h2' }, // h1 | h2 | h3
  tone: { type: String, default: 'default' }, // default | paper
  align: { type: String, default: 'split' }, // split | center | stack
  data: { type: Object, default: null },
  eyebrowField: { type: String, default: '' },
  titleField: { type: String, default: '' },
 });

 const shows = useFieldShown();
 const titleBound = computed(() => Boolean(props.data && props.titleField));
 const hasTitle = computed(() => (titleBound.value ? shows(props.titleField, valueAt(props.data, props.titleField)) : hasWords(props.title)));
 const align = computed(() => (['center', 'stack'].includes(props.align) ? props.align : 'split'));
 const size = computed(() => (['h1', 'h3'].includes(props.size) ? props.size : 'h2'));
</script>

<template>
 <header class="milk-k-head" :class="[`milk-k-head--${align}`, { 'milk-k-head--paper': tone === 'paper' }]">
  <div class="milk-k-head__main">
   <MilkKitEyebrow :text="eyebrow" :tone="tone === 'paper' ? 'paper' : 'default'" :data="data && eyebrowField ? data : null" :field="eyebrowField" />
   <template v-if="hasTitle">
    <TbText v-if="titleBound" :data="data" :field="titleField" :tag="tag" class="milk-k-h milk-k-head__title" :class="`milk-k-head__title--${size}`" />
    <component :is="tag" v-else class="milk-k-h milk-k-head__title" :class="`milk-k-head__title--${size}`">{{ title }}</component>
   </template>
   <slot />
  </div>
  <div v-if="$slots.aside" class="milk-k-head__aside"><slot name="aside" /></div>
 </header>
</template>

<style>
 .milk-k-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 32px;
  width: 100%;
 }

 .milk-k-head__main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
 }

 .milk-k-head .milk-k-head__title--h1 {
  font-size: var(--milk-t-h1);
 }

 .milk-k-head .milk-k-head__title--h3 {
  font-size: var(--milk-t-h3);
  line-height: 1;
 }

 .milk-k-head__aside {
  flex: none;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-k-head--center {
  flex-direction: column;
  align-items: center;
  text-align: center;
 }

 .milk-k-head--center .milk-k-head__main {
  align-items: center;
 }

 .milk-k-head--stack {
  flex-direction: column;
  align-items: flex-start;
 }

 .milk-k-head--paper .milk-k-head__title {
  color: var(--milk-paper-ink);
 }

 .milk-k-head--paper .milk-k-head__aside {
  color: var(--milk-paper-muted);
 }

 @media (max-width: 600px) {
  .milk-k-head--split {
   flex-direction: column;
   align-items: flex-start;
  }

  .milk-k-head__title--h2 {
   font-size: calc(36px * var(--site-heading-scale));
  }

  /* The phone frame's "All clothes →" under a heading: small, with a
     double rule under it. */
  .milk-k-head__aside .milk-k-link {
   padding-bottom: 3px;
   border-bottom-style: double;
   border-bottom-width: 6px;
   font-size: var(--milk-t-label);
   letter-spacing: 0.1em;
  }
 }
</style>
