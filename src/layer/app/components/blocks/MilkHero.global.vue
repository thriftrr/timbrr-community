<script setup>
 // MILK (LUCI): the home page's title (Doop SJyv3W5xBu top, v_g93i9G4J).
 // A painting fills the block, fading to the page at the bottom; over it the
 // name in display caps between two dashes, and a typed line under it. On a
 // phone the line is the short one, when there is one. The name is the
 // page's h1 when this block opens the page.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const heading = useHeadingTag();
 const short = computed(() => hasWords(props.data.tagline_short));
</script>

<template>
 <MilkKitBlock pad="none" :wall="false" class="milk-hero">
  <div class="milk-hero__art">
   <MilkKitArt :image="data.image" kind="painting" tone="wall" ratio="fill" :caption="data.art_caption" :caption-short="data.art_caption_short" field="image" sizes="100vw" eager />
  </div>
  <div class="milk-hero__fade" aria-hidden="true"></div>
  <div class="milk-hero__in">
   <component :is="heading" class="milk-k-h milk-hero__title">
    <i class="milk-hero__dash" aria-hidden="true"></i>
    <TbText :data="data" field="title" />
    <i class="milk-hero__dash" aria-hidden="true"></i>
   </component>
   <p v-if="shows('tagline', data.tagline)" class="milk-hero__tag">
    <TbText :data="data" field="tagline" :class="{ 'milk-hero__long': short }" />
    <span v-if="short" class="milk-hero__short" aria-hidden="true">{{ data.tagline_short }}</span>
   </p>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-hero {
  height: 640px;
  overflow: hidden;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-hero__art {
  position: absolute;
  inset: 0;
 }

 .milk-hero__fade {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, transparent 30%, var(--site-bg) 100%);
  pointer-events: none;
 }

 .milk-hero__in {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  height: 100%;
  padding: 0 80px;
  text-align: center;
  pointer-events: none;
 }

 .milk-hero__in > * {
  pointer-events: auto;
 }

 .milk-hero .milk-hero__title {
  display: flex;
  align-items: center;
  gap: 36px;
  padding-left: 0.06em;
  font-size: var(--milk-t-display);
  line-height: 0.8;
  letter-spacing: 0.06em;
 }

 .milk-hero__dash {
  display: block;
  flex: none;
  width: 64px;
  height: 12px;
  background: var(--site-heading);
 }

 .milk-hero__tag {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--site-ink);
 }

 .milk-hero__short {
  display: none;
 }

 @media (max-width: 600px) {
  .milk-hero {
   height: 460px;
  }

  .milk-hero__fade {
   background: linear-gradient(to bottom, transparent 35%, var(--site-bg));
  }

  .milk-hero__in {
   gap: 18px;
   padding: 0 20px;
  }

  .milk-hero .milk-hero__title {
   gap: 12px;
   font-size: calc(80px * var(--site-heading-scale));
   letter-spacing: 0.04em;
  }

  .milk-hero__dash {
   width: 16px;
   height: 6px;
  }

  .milk-hero__tag {
   font-size: calc(11 * var(--milk-u));
   letter-spacing: 0.2em;
  }

  .milk-hero__long {
   position: absolute;
   width: 1px;
   height: 1px;
   overflow: hidden;
   clip: rect(0 0 0 0);
   clip-path: inset(50%);
   white-space: nowrap;
  }

  .milk-hero__short {
   display: inline;
  }
 }
</style>
