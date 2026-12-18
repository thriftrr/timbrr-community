<script setup>
 // MILK's kit: an art slot (Doop "Art slot"). With a photo (`image.src`) it's
 // the photo, cover-fit in the `ratio` box. Without one it's the design's
 // stand-in: a hand-drawn scribble of the `kind` (app/utils/milk-art.js), the
 // words screen-printed on a garment (`print`), and a typed `caption` saying
 // which photo goes here. Every stand-in is also marked PLACEHOLDER (a yellow tag and a dashed
 // inset frame, off-brand on purpose: Jon, 17 Dec, "VERY OBVIOUS"); it goes the moment a photo is set.
 //
 // tone wall (dark), paper or red is the stand-in's ground. ratio 4x5, 1x1,
 // 3x2, 16x9, or fill (the parent's height). `muted` greys it (sold). `field`
 // is the image field's path, so a click on the canvas opens it, photo or
 // stand-in. `alt` is used when the image has none. `captionShort` is the
 // caption on phones.
 const props = defineProps({
  image: { type: Object, default: null },
  kind: { type: String, default: 'painting' },
  tone: { type: String, default: 'wall' }, // wall | paper | red
  ratio: { type: String, default: '4x5' }, // 4x5 | 1x1 | 3x2 | 16x9 | fill
  caption: { type: String, default: '' },
  captionShort: { type: String, default: '' }, // the caption on phones (empty: caption)
  print: { type: String, default: '' },
  muted: { type: Boolean, default: false },
  sizes: { type: String, default: '(min-width: 1120px) 280px, 50vw' },
  field: { type: String, default: '' },
  alt: { type: String, default: '' },
  eager: { type: Boolean, default: false },
 });

 const canvas = useCanvas();
 const photo = computed(() => (safeSrc(props.image?.src) ? { ...props.image, alt: props.image.alt || props.alt } : null));
 const drawing = computed(() => milkArt(props.kind));
 const tone = computed(() => (MILK_ART_TONES.includes(props.tone) ? props.tone : 'wall'));
 const ratio = computed(() => (MILK_ART_RATIOS.includes(props.ratio) ? props.ratio : '4x5'));
 const pick = computed(() => (!photo.value && canvas?.editable.value && props.field ? props.field : undefined));
</script>

<template>
 <figure
  class="milk-k-art"
  :class="[`milk-k-art--${tone}`, `milk-k-art--r${ratio}`, { 'milk-k-art--photo': photo, 'milk-k-art--garment': !photo && drawing.garment, 'milk-k-art--muted': muted }]"
  :data-image-field="pick"
 >
  <TbImage v-if="photo" class="milk-k-art__img" :image="photo" :field="field" ratio="auto" :sizes="sizes" :eager="eager" />
  <template v-else>
   <svg class="milk-k-art__draw" viewBox="0 0 200 250" :preserveAspectRatio="drawing.fit === 'slice' ? 'xMidYMid slice' : 'xMidYMid meet'" aria-hidden="true" v-html="drawing.body"></svg>
   <span v-if="print" class="milk-k-art__print" aria-hidden="true">{{ print }}</span>
   <span class="milk-k-art__frame" aria-hidden="true"></span>
   <span class="milk-k-art__ph">Placeholder</span>
   <figcaption v-if="caption || captionShort" class="milk-k-art__caption">
    <template v-if="captionShort.trim()"><span class="milk-k-art__cwide">{{ caption }}</span><span class="milk-k-art__cshort">{{ captionShort }}</span></template>
    <template v-else>{{ caption }}</template>
   </figcaption>
  </template>
 </figure>
</template>

<style>
 .milk-k-art {
  border-radius: var(--site-radius);
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  overflow: hidden;
  container-type: inline-size;
  background: var(--site-surface);
  color: var(--site-ink);
 }

 .milk-k-art--r4x5 { aspect-ratio: 4 / 5; }
 .milk-k-art--r1x1 { aspect-ratio: 1 / 1; }
 .milk-k-art--r3x2 { aspect-ratio: 3 / 2; }
 .milk-k-art--r16x9 { aspect-ratio: 16 / 9; }
 .milk-k-art--rfill { height: 100%; border-radius: 0; }

 .milk-k-art--paper {
  background: var(--milk-paper-deep);
  color: var(--milk-paper-ink);
 }

 .milk-k-art--red {
  background: var(--milk-red);
  color: var(--milk-paper);
 }

 .milk-k-art--photo {
  background: var(--site-surface);
 }

 .milk-k-art .milk-k-art__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0;
 }

 .milk-k-art__draw {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.55;
 }

 .milk-k-art__draw .hot {
  fill: var(--milk-red);
  stroke: none;
  opacity: 0.9;
 }

 .milk-k-art--red .milk-k-art__draw .hot {
  fill: var(--milk-paper-ink);
 }

 .milk-k-art--garment .milk-k-art__draw {
  inset: 12% 14%;
  width: 72%;
  height: 76%;
  opacity: 0.8;
 }

 .milk-k-art__print {
  position: absolute;
  left: 50%;
  top: 50%;
  max-width: 34%;
  transform: translate(-50%, -30%) rotate(-3deg);
  font-family: var(--site-font-display);
  font-weight: 900;
  font-size: clamp(14px, 5cqi, 30px);
  line-height: 0.9;
  text-align: center;
  text-transform: uppercase;
  color: var(--milk-red);
 }

 .milk-k-art--red .milk-k-art__print {
  color: var(--milk-paper);
 }

 .milk-k-art__caption {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 10px;
  font-family: var(--site-font-mono);
  font-size: 10px;
  line-height: 1.35;
  letter-spacing: 0.1em;
  text-transform: uppercase;
 }

 .milk-k-art__cwide,
 .milk-k-art__cshort,
 .milk-k-art__caption {
  color: inherit;
 }


 .milk-k-art__frame {
  position: absolute;
  inset: 6px;
  border: 1.5px dashed currentColor;
  opacity: 0.45;
  pointer-events: none;
 }

 /* Top right: the bottom is where blocks lay their gradients and words over the art. */
 .milk-k-art__ph {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  padding: 4px 8px 3px;
  background: #f5d000;
  color: #111;
  font-family: var(--site-font-mono);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  box-shadow: 0 0 0 1px #111, 3px 3px 0 #111;
  pointer-events: none;
 }

 @container (min-width: 560px) {
  .milk-k-art__ph {
   top: 22px;
   right: 22px;
   padding: 7px 14px 6px;
   font-size: 15px;
  }
 }

 .milk-k-art__cshort {
  display: none;
 }

 @media (max-width: 600px) {
  .milk-k-art__cwide {
   display: none;
  }

  .milk-k-art__cshort {
   display: inline;
  }
 }

 .milk-k-art--muted {
  filter: grayscale(1);
  opacity: 0.55;
 }
</style>
