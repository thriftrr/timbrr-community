<script setup>
 // Bar Pool Tables: one photo with its caption, like a print on the shop
 // wall. A thin mat around it; a table's number can be stamped on the top
 // corner; the caption sits under the mat, from the left edge.
 //
 // Photo shape: 'whole' draws the photo at its own shape, so nothing is ever
 // cropped (a crop zoom kept from before is left out too); 'well' crops it
 // to 4:3 about its focal point.
 //
 // Width: 'text' is a column of reading (720px), 'wide' the page's width,
 // 'bleed' the screen's: no mat, square corners, the caption back on the
 // page's line. In a Split's column the photo fills the column.
 //
 // With no photo the site draws nothing; the canvas keeps a 4:3 panel that
 // says where to add one.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value === 'column' || place.value === 'column-wide');

 const tone = computed(() => (props.data.tone === 'felt' ? 'felt' : 'page'));
 const whole = computed(() => props.data.fit !== 'well');
 const width = computed(() => (inColumn.value ? 'column' : ['text', 'bleed'].includes(props.data.width) ? props.data.width : 'wide'));
 const bleed = computed(() => width.value === 'bleed');
 const hasPhoto = computed(() => Boolean(safeSrc(props.data.image?.src)));
 const photo = computed(() => (whole.value ? { ...props.data.image, zoom: undefined } : props.data.image));
 const sizes = computed(() => ({ text: '(min-width: 760px) 720px, 100vw', column: '(min-width: 900px) 50vw, 100vw', bleed: '100vw' })[width.value] ?? '(min-width: 1120px) 1120px, 100vw');
</script>

<template>
 <BptKitBlock :tone="tone" :pad="inColumn || !(hasPhoto || canvas) ? 'none' : 'normal'" class="bpt-fg" :class="`bpt-fg--${width}`">
  <figure v-if="hasPhoto || canvas" class="bpt-fg-fig" :class="{ 'bpt-wrap': !inColumn && !bleed }">
   <div class="bpt-fg-frame" :class="{ 'bpt-well': !bleed }">
    <div class="bpt-fg-ph">
     <TbImage :image="photo" field="image" :ratio="whole && hasPhoto ? 'auto' : '4 / 3'" :sizes="sizes" />
     <TbText v-if="shows('tag', data.tag)" :data="data" field="tag" tag="p" class="bpt-tag bpt-fg-tag" />
    </div>
   </div>
   <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="bpt-fg-cap" multiline />
  </figure>
 </BptKitBlock>
</template>

<style>
 .bpt-fg-fig {
  margin-block: 0;
 }

 .bpt-fg--column .bpt-fg-fig,
 .bpt-fg--bleed .bpt-fg-fig {
  margin: 0;
 }

 /* A column of reading, on the page's left line. */
 .bpt-fg--text .bpt-fg-frame,
 .bpt-fg--text .bpt-fg-cap {
  max-width: 720px;
 }

 /* The page's width, but never so wide that one photo fills the screen. */
 .bpt-fg--wide .bpt-fg-frame,
 .bpt-fg--wide .bpt-fg-cap {
  max-width: 980px;
 }

 .bpt-fg-ph {
  position: relative;
 }

 .bpt-fg-ph .tb-image {
  height: auto;
  object-fit: cover;
 }

 /* Edge to edge: no mat, square corners. */
 .bpt-fg--bleed .bpt-fg-ph .tb-image {
  border-radius: 0;
 }

 /* A table's number, stamped on the photo's top corner. */
 .bpt-fg .bpt-fg-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  max-width: calc(100% - 24px);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  background: var(--bpt-card);
 }

 .bpt-felt.bpt-fg .bpt-fg-tag {
  background: var(--bpt-felt);
 }

 /* Edge to edge, the tag and the caption keep the page's left line. */
 .bpt-fg--bleed {
  --bpt-fg-line: max(var(--bpt-gutter), calc((100% - var(--site-max)) / 2));
 }

 .bpt-fg.bpt-fg--bleed .bpt-fg-tag {
  left: var(--bpt-fg-line);
  max-width: calc(100% - 2 * var(--bpt-fg-line));
 }

 /* The caption: a short rule (felt green; brass on felt), then the words. */
 .bpt-fg-cap {
  display: block;
  margin-top: 14px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-muted);
 }

 .bpt-fg-cap::before {
  content: '';
  display: block;
  width: 28px;
  height: 1.5px;
  margin-bottom: 10px;
  background: var(--bpt-accent);
 }

 .bpt-felt .bpt-fg-cap {
  color: var(--bpt-felt-muted);
 }

 .bpt-felt .bpt-fg-cap::before {
  background: var(--bpt-brass);
 }

 .bpt-fg--bleed .bpt-fg-cap {
  margin-top: 16px;
  margin-inline: var(--bpt-fg-line);
 }

 @media (min-width: 900px) {
  .bpt-fg-cap {
   max-width: 60ch;
  }

  .bpt-fg .bpt-fg-tag {
   top: 16px;
   left: 16px;
  }

  .bpt-fg.bpt-fg--bleed .bpt-fg-tag {
   left: var(--bpt-fg-line);
  }
 }
</style>
