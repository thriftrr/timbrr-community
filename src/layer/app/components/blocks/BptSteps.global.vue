<script setup>
 // Numbered steps. Each is numbered with a pool ball, has a title in the
 // display font and a short body, and a thin dotted "cue line" joins the
 // balls: down the page when it's narrow, across it with room.
 //
 // It measures itself, not the window: from about 820px of room the steps
 // sit in one row (up to four; five or six make rows of three). In a Split's
 // column it stays a stack unless the column is that wide.
 //
 // On the site a step with no words isn't drawn (the canvas keeps it, to
 // type into), and the balls number what's drawn.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const steps = computed(() => (props.data.steps ?? []).flatMap((item, index) => (canvas || hasWords(item.title) || hasWords(item.body) ? [{ item, index }] : [])));
 const moreHref = computed(() => safeHref(props.data.more_to));
 const hasHead = computed(() => ['tagline', 'headline', 'headline_em', 'lede'].some((key) => shows(key, props.data[key])));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-st-block">
  <div class="bpt-st-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div v-if="hasHead" class="bpt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </div>

   <ol v-if="steps.length" class="bpt-st" :class="{ 'bpt-st--many': steps.length > 4 }" role="list" :style="{ '--bpt-st-n': Math.min(steps.length, 4) }">
    <li v-for="({ item, index }, at) in steps" :key="index" class="bpt-st-i" data-motion-item>
     <span class="bpt-ball bpt-st-ball" aria-hidden="true"
      ><span>{{ at + 1 }}</span></span
     >
     <div class="bpt-st-txt">
      <TbText v-if="shows(`steps.${index}.title`, item.title)" :data="data" :field="`steps.${index}.title`" tag="h3" class="bpt-st-t" />
      <TbText v-if="shows(`steps.${index}.body`, item.body)" :data="data" :field="`steps.${index}.body`" tag="p" class="bpt-st-b" multiline />
     </div>
    </li>
   </ol>
   <p v-else-if="canvas" class="bpt-st-hint">Add steps in the panel: a title and a line or two for each.</p>

   <p v-if="shows('more_label', data.more_label)" class="bpt-st-more">
    <a :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
   </p>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-st-wrap {
  container: bpt-st / inline-size;
 }

 .bpt-st {
  /* The ball's size (the kit's), the room between two steps, and how far
     the cue line stops short of a ball. */
  --bpt-st-ball: 46px;
  --bpt-st-gap: 30px;
  --bpt-st-clear: 7px;
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 /* ── A stack: ball on the left, the cue line running down through them ── */
 .bpt-st-i {
  position: relative;
  display: grid;
  grid-template-columns: var(--bpt-st-ball) minmax(0, 1fr);
  column-gap: 18px;
  align-items: start;
  min-width: 0;
  padding-bottom: var(--bpt-st-gap);
 }

 .bpt-st-i:last-child {
  padding-bottom: 0;
 }

 .bpt-st-i::before {
  content: '';
  position: absolute;
  top: calc(var(--bpt-st-ball) + var(--bpt-st-clear));
  bottom: var(--bpt-st-clear);
  left: calc(var(--bpt-st-ball) / 2 - 1px);
  border-left: 2px dotted var(--bpt-line-strong);
 }

 .bpt-st-i:last-child::before {
  content: none;
 }

 .bpt-st-ball {
  position: relative;
 }

 .bpt-st-txt {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  /* The title's first line sits level with the ball's number. */
  padding-top: calc((var(--bpt-st-ball) - var(--bpt-t-xl) * 1.15) / 2);
 }

 .bpt-st-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--bpt-heading);
  text-wrap: balance;
 }

 .bpt-st-b {
  margin: 0;
  max-width: 46ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-body);
 }

 .bpt-st-more {
  margin: clamp(20px, 3cqi, 36px) 0 0;
 }

 .bpt-st-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── With room: one row, the cue line running across from ball to ball ── */
 @container bpt-st (min-width: 820px) {
  .bpt-st {
   --bpt-st-gap: clamp(28px, 4cqi, 48px);
   grid-template-columns: repeat(var(--bpt-st-n, 4), minmax(0, 1fr));
   column-gap: var(--bpt-st-gap);
   row-gap: 48px;
  }

  .bpt-st--many {
   grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .bpt-st-i {
   display: flex;
   flex-direction: column;
   align-items: flex-start;
   gap: 22px;
   padding-bottom: 0;
  }

  /* From this ball's edge to the next one's, across the gap. */
  .bpt-st-i::before {
   top: calc(var(--bpt-st-ball) / 2 - 1px);
   bottom: auto;
   left: calc(var(--bpt-st-ball) + var(--bpt-st-clear));
   right: calc(var(--bpt-st-clear) - var(--bpt-st-gap));
   border-left: 0;
   border-top: 2px dotted var(--bpt-line-strong);
  }

  /* The last in a row of three has no ball to its right. */
  .bpt-st--many .bpt-st-i:nth-child(3n)::before {
   content: none;
  }

  .bpt-st-txt {
   gap: 8px;
   padding-top: 0;
  }

  .bpt-st-b {
   max-width: 34ch;
  }
 }
</style>
