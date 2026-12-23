<script setup>
 // Bar Pool Tables: a few paragraphs of plain words (blocks/bpt_prose.js).
 // Everything starts on the page's left line, as every bpt block does; the
 // words keep a readable measure. A blank line in the field starts a
 // paragraph (white-space: pre-line draws it).
 //
 // Motion (the kit's): the eyebrow and the heading rise, the italic phrase
 // fades in after it, then the paragraphs rise one after another and the
 // link last. For that the site draws each paragraph as its own element, a
 // blank line apart as pre-line would set them; the canvas keeps the one
 // field to type into.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value === 'column' || place.value === 'column-wide');
 const head = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const paragraphs = computed(() =>
  String(props.data.body ?? '')
   .split(/\n[ \t]*\n+/)
   .map((text) => text.replace(/^\n+|\s+$/g, ''))
   .filter((text) => text.trim()),
 );
 const more = computed(() => (shows('more_label', props.data.more_label) ? safeHref(props.data.more_to) : ''));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-pr">
  <div :class="{ 'bpt-wrap': !inColumn }">
   <header v-if="head" class="bpt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
    <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2" data-bpt-rise :style="{ '--i': 1 }">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em bpt-pr-em" />
    </h2>
   </header>
   <TbText v-if="canvas && shows('body', data.body)" :data="data" field="body" tag="div" class="bpt-pr-body" multiline />
   <div v-else-if="paragraphs.length" class="bpt-pr-body bpt-pr-body--set">
    <p v-for="(text, at) in paragraphs" :key="at" data-bpt-rise :style="{ '--i': 2 + Math.min(at, 6) }">{{ text }}</p>
   </div>
   <a v-if="more" class="bpt-more bpt-pr-more" data-bpt-rise :style="{ '--i': 3 + Math.min(paragraphs.length, 6) }" :href="more" v-bind="tabAttrs(data.more_to, data.more_to_new_tab)"><TbText :data="data" field="more_label" /></a>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-pr-body {
  max-width: 62ch;
  font-size: var(--bpt-t-lg);
  line-height: 1.6;
  color: var(--bpt-ink);
  white-space: pre-line;
 }

 /* Each paragraph its own element, a blank line apart. */
 .bpt-pr-body--set p {
  margin: 0;
 }

 .bpt-pr-body--set p + p {
  margin-top: 1.6em;
 }

 /* The italic phrase: after its heading. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-pr-em {
  opacity: 0;
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-pr-em {
  transition: opacity 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.5s;
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-pr-em {
   transition: none;
  }
 }

 .bpt-pr-more {
  margin-top: 20px;
 }
</style>
