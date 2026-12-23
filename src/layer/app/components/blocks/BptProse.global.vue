<script setup>
 // Bar Pool Tables: a few paragraphs of plain words (blocks/bpt_prose.js).
 // Everything starts on the page's left line, as every bpt block does; the
 // words keep a readable measure. A blank line in the field starts a
 // paragraph (white-space: pre-line draws it).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value === 'column' || place.value === 'column-wide');
 const head = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const more = computed(() => (shows('more_label', props.data.more_label) ? safeHref(props.data.more_to) : ''));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-pr">
  <div :class="{ 'bpt-wrap': !inColumn }">
   <header v-if="head" class="bpt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
   </header>
   <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="div" class="bpt-pr-body" multiline />
   <a v-if="more" class="bpt-more bpt-pr-more" :href="more" v-bind="tabAttrs(data.more_to, data.more_to_new_tab)"><TbText :data="data" field="more_label" /></a>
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

 .bpt-pr-more {
  margin-top: 20px;
 }
</style>
