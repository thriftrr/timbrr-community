<script setup>
 // Bar Pool Tables: the night-felt page head (Doop NhY-Q2CgNP, frame "Home ·
 // phone"; "Section head" size page for the inner pages).
 //
 // Phones, top to bottom: eyebrow, the h1, a line, the button at full width, a
 // table's photo in a 4:3 well with its caption, then up to three numbers in a
 // row above a thin line. From 900px a photo sits beside the words (the
 // button and the numbers stay under them); with no photo the words keep one
 // column of a readable measure.
 //
 // Size: Home is the big hero, Page an inner page's head, Compact the Tables
 // page's (20px above, 24px below). Space above and below, when set, win.
 //
 // Nothing empty is drawn: a number with neither value nor label is left out
 // on the site (the canvas keeps it, to type into).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const headingTag = useHeadingTag(); // the page's one h1, or an h2 that looks the same

 const size = computed(() => (['page', 'compact'].includes(props.data.size) ? props.data.size : 'home'));
 const hasPhoto = computed(() => Boolean(safeSrc(props.data.image?.src)));
 const buttons = computed(() => (props.data.buttons ?? []).flatMap((button, index) => (shows(`buttons.${index}.label`, button.label) ? [index] : [])));
 const stats = computed(() => (props.data.stats ?? []).flatMap((item, index) => (canvas || hasWords(item.value) || hasWords(item.label) ? [{ item, index }] : [])));
</script>

<template>
 <BptKitBlock tone="felt" pad="none" class="bpt-hero" :class="[`bpt-hero--${size}`, { 'bpt-hero--photo': hasPhoto }]">
  <div class="bpt-wrap bpt-hero-in">
   <div class="bpt-hero-words">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <TbText :data="data" field="headline" :tag="headingTag" class="bpt-h1 bpt-hero-h" />
    <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-lede" multiline />
    <div v-if="buttons.length" class="bpt-hero-btns">
     <TbButton v-for="index in buttons" :key="index" :data="data" :field="`buttons.${index}`" />
    </div>
   </div>

   <figure v-if="hasPhoto" class="bpt-fig bpt-hero-fig">
    <TbImage :image="data.image" field="image" eager sizes="(min-width: 900px) 50vw, 100vw" />
    <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" />
   </figure>

   <ul v-if="stats.length" class="bpt-hero-stats" role="list">
    <li v-for="{ item, index } in stats" :key="index" class="bpt-hero-stat">
     <TbText :data="data" :field="`stats.${index}.value`" tag="p" class="bpt-hero-v" />
     <TbText v-if="shows(`stats.${index}.label`, item.label)" :data="data" :field="`stats.${index}.label`" tag="p" class="bpt-hero-l" />
    </li>
   </ul>
  </div>
 </BptKitBlock>
</template>

<style>
 /* ── Room around it, by size ── */
 .bpt-hero--home {
  --bpt-hero-top: 28px;
  --bpt-hero-bottom: var(--bpt-space);
 }

 .bpt-hero--page {
  --bpt-hero-top: 28px;
  --bpt-hero-bottom: 36px;
 }

 .bpt-hero--compact {
  --bpt-hero-top: 20px;
  --bpt-hero-bottom: 24px;
 }

 .bpt-k.bpt-hero {
  padding-block: var(--site-space-above, var(--bpt-hero-top)) var(--site-space-below, var(--bpt-hero-bottom));
 }

 /* ── Phones: one column, in reading order ── */
 .bpt-hero-in {
  display: flex;
  flex-direction: column;
  gap: 28px;
 }

 .bpt-hero-words {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
 }

 .bpt-hero--page .bpt-hero-words,
 .bpt-hero--compact .bpt-hero-words {
  gap: 10px;
 }

 .bpt-hero-h {
  overflow-wrap: break-word;
 }

 .bpt-hero-btns {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 4px;
 }

 .bpt-hero--page .bpt-hero-btns,
 .bpt-hero--compact .bpt-hero-btns {
  margin-top: 10px;
 }

 .bpt-hero-btns .tb-button {
  justify-content: center;
  min-height: 52px;
  padding-block: 0;
  padding-inline: 24px;
  font-size: var(--bpt-t-base);
  line-height: 1;
 }

 .bpt-hero-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 24px 0 0;
  border-top: 1px solid var(--bpt-felt-line);
  list-style: none;
 }

 .bpt-hero-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
 }

 .bpt-hero-v {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-3xl);
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--bpt-brass);
 }

 .bpt-hero-l {
  margin: 0;
  font-weight: 600;
  font-size: var(--bpt-t-sm);
  line-height: 1.35;
  color: var(--bpt-felt-muted);
 }

 /* ── From 900px ── */
 @media (min-width: 900px) {
  .bpt-hero--home {
   --bpt-hero-top: clamp(48px, 6vw, 80px);
  }

  .bpt-hero--page {
   --bpt-hero-top: 48px;
   --bpt-hero-bottom: 56px;
  }

  .bpt-hero--compact {
   --bpt-hero-top: 32px;
   --bpt-hero-bottom: 36px;
  }

  /* No photo: one column of a readable measure, set left on the page's line. */
  .bpt-hero-in {
   gap: 40px;
  }

  .bpt-hero-words,
  .bpt-hero-stats {
   max-width: 760px;
  }

  .bpt-hero-words {
   gap: 20px;
  }

  .bpt-hero--page .bpt-hero-words,
  .bpt-hero--compact .bpt-hero-words {
   gap: 12px;
  }

  .bpt-hero-btns {
   flex-direction: row;
   flex-wrap: wrap;
   margin-top: 8px;
  }

  .bpt-hero-stats {
   gap: 24px;
   width: 100%;
  }

  /* A photo: words, button and numbers on the left, the photo on the right. */
  .bpt-hero--photo .bpt-hero-in {
   display: grid;
   grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
   grid-template-areas:
    'words photo'
    'stats photo';
   column-gap: clamp(40px, 5vw, 72px);
   row-gap: 40px;
   align-items: center;
  }

  .bpt-hero--photo .bpt-hero-words {
   grid-area: words;
   align-self: end;
   max-width: none;
  }

  .bpt-hero--photo .bpt-hero-fig {
   grid-area: photo;
  }

  .bpt-hero--photo .bpt-hero-stats {
   grid-area: stats;
   align-self: start;
   max-width: none;
  }

  /* A photo and no numbers: the words sit level with the photo's middle. */
  .bpt-hero--photo .bpt-hero-words:nth-last-child(2) {
   grid-row: 1 / -1;
   align-self: center;
  }

  .bpt-hero--photo .bpt-hero-words:nth-last-child(2) + .bpt-hero-fig {
   grid-row: 1 / -1;
  }

  /* Beside a photo the numbers step down a size, under the headline's. */
  .bpt-hero--photo .bpt-hero-v {
   font-size: var(--bpt-t-2xl);
  }
 }
</style>
