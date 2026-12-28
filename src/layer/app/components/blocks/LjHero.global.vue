<script setup>
 // Lake Julian's opener (blocks/lj_hero.js). Over the photo: the photo fills
 // the band edge to edge and a shade runs from the left and the foot, but the
 // words sit in .lj-wrap, the site's own measure, so they line up with every
 // block under them. Beside the photo: words left, a framed photo right
 // (words first on phones). The photo drifts in slowly as the page opens.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const split = computed(() => props.data.layout === 'split');
 // On phones the photo is shown whole, at its own shape (from the library's
 // width and height; 4:3 for a pasted address), with the words under it.
 const ratio = computed(() => (props.data.photo?.width && props.data.photo?.height ? `${props.data.photo.width} / ${props.data.photo.height}` : '4 / 3'));
 const chips = computed(() => (props.data.chips ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.label)));
</script>

<template>
 <LjKitBlock class="lj-hero" :class="[`lj-hero--${data.layout}`, `lj-hero--${data.height}`]" :tone="split ? 'paper' : 'spring'" :style="{ '--lj-hero-ratio': ratio }">
  <div v-if="!split" class="lj-hero__media">
   <TbImage :image="data.photo" field="photo" eager sizes="100vw" />
   <div class="lj-hero__shade" aria-hidden="true"></div>
  </div>
  <div class="lj-wrap lj-hero__in" :class="{ 'lj-on-photo': !split }">
   <div class="lj-hero__words">
    <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" tag="p" class="lj-eyebrow" />
    <h1 class="lj-h1 lj-hero__h1">
     <TbText :data="data" field="title" class="lj-hero__l1" />
     <TbText v-if="shows('emphasis', data.emphasis)" :data="data" field="emphasis" tag="em" class="lj-em lj-hero__l2" />
    </h1>
    <TbText v-if="shows('lead', data.lead)" :data="data" field="lead" tag="p" class="lj-lead lj-hero__lead" multiline />
    <LjButtons :data="data" />
    <ul v-if="chips.length" class="lj-chips lj-hero__chips">
     <li v-for="{ item, index } in chips" :key="index" class="lj-chip" data-motion-item>
      <LjIcon :name="item.icon" :size="16" />
      <TbText :data="data" :field="`chips.${index}.label`" />
     </li>
    </ul>
   </div>
   <figure v-if="split" class="lj-hero__frame">
    <div class="lj-photo lj-hero__photo"><TbImage :image="data.photo" field="photo" ratio="4 / 5" eager sizes="(min-width: 1000px) 520px, 100vw" /></div>
    <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="lj-script lj-hero__note" />
   </figure>
  </div>
  <div v-if="!split && shows('caption', data.caption)" class="lj-wrap lj-hero__cap-row">
   <TbText :data="data" field="caption" tag="p" class="lj-script lj-hero__cap" />
  </div>
  <LjWave v-if="data.edge !== 'none'" :to="data.edge" />
 </LjKitBlock>
</template>

<style>
 .lj-hero { overflow: hidden; }

 /* ── Over the photo ── */
 .lj-hero--photo { display: grid; align-items: end; min-height: min(88vh, 860px); }
 .lj-hero--photo.lj-hero--medium { min-height: min(66vh, 620px); }
 .lj-hero--photo::before { display: none; }

 .lj-hero__media { position: absolute !important; inset: 0; z-index: 0; }
 .lj-hero__media img { width: 100%; height: 100%; object-fit: cover; animation: lj-hero-drift 2.6s var(--lj-ease) both; }

 @keyframes lj-hero-drift {
  from { transform: scale(1.08); }
  to { transform: scale(1); }
 }

 .lj-hero__shade {
  position: absolute;
  inset: 0;
  background:
   linear-gradient(90deg, color-mix(in srgb, var(--lj-spring) 88%, transparent) 0%, color-mix(in srgb, var(--lj-spring) 62%, transparent) 38%, color-mix(in srgb, var(--lj-spring) 10%, transparent) 72%, transparent 100%),
   linear-gradient(0deg, color-mix(in srgb, var(--lj-spring) 70%, transparent) 0%, transparent 45%);
 }

 .lj-hero--photo .lj-hero__in {
  z-index: 1;
  grid-row: 1;
  grid-column: 1;
  padding-block: calc(clamp(96px, 14vw, 160px) * var(--lj-space)) calc(clamp(72px, 9vw, 112px) * var(--lj-space));
 }

 .lj-hero__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  max-width: 760px;
 }

 .lj-hero--photo .lj-hero__h1 { font-size: clamp(calc(40 * var(--lj-hu)), calc(5.6vw * var(--site-heading-scale)), calc(64 * var(--lj-hu))); }

 .lj-hero__h1 { display: flex; flex-direction: column; }
 .lj-hero__l2 { display: block; }
 .lj-hero--photo .lj-hero__h1 { text-shadow: 0 2px 30px color-mix(in srgb, var(--lj-spring) 40%, transparent); }
 .lj-hero__lead { max-width: 34em; }
 .lj-hero__chips { margin-top: 6px; }

 .lj-hero__cap-row {
  z-index: 1;
  grid-row: 1;
  grid-column: 1;
  align-self: start;
  display: flex;
  justify-content: flex-end;
  padding-top: clamp(28px, 4vw, 48px);
  pointer-events: none;
 }

 .lj-hero__cap {
  margin: 0;
  color: var(--lj-on-spring);
  transform: rotate(-3deg);
  opacity: 0.92;
  font-size: calc(24 * var(--lj-u));
  text-shadow: 0 1px 12px color-mix(in srgb, var(--lj-spring) 70%, transparent);
 }

 .lj-hero__cap::after { content: " \2199"; }

 /* ── Beside the photo ── */
 .lj-hero--split .lj-hero__in {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: clamp(32px, 6vw, 80px);
  align-items: center;
  padding-block: calc(clamp(48px, 8vw, 96px) * var(--lj-space));
 }

 .lj-hero__frame { margin: 0; position: relative; }

 .lj-hero__photo {
  aspect-ratio: 4 / 5;
  transform: rotate(1.5deg);
  box-shadow: var(--lj-lift);
  outline: 10px solid var(--lj-paper);
 }

 .lj-hero__note {
  position: absolute;
  left: -12px;
  bottom: -18px;
  padding: 8px 16px;
  border-radius: var(--lj-r-sm);
  background: var(--lj-paper);
  transform: rotate(-4deg);
  box-shadow: var(--lj-lift);
 }

 .lj-hero[data-tone] .lj-wave + * { margin-top: 0; }
 .lj-hero:has(.lj-wave) { --lj-edge-room: clamp(20px, 3vw, 40px); }
 .lj-hero--photo:has(.lj-wave) .lj-hero__in { padding-bottom: calc(clamp(72px, 9vw, 112px) * var(--lj-space) + var(--lj-edge-room)); }

 @media (max-width: 900px) {
  .lj-hero--split .lj-hero__in { grid-template-columns: 1fr; }
  .lj-hero__shade {
   background: linear-gradient(0deg, color-mix(in srgb, var(--lj-spring) 92%, transparent) 0%, color-mix(in srgb, var(--lj-spring) 70%, transparent) 55%, color-mix(in srgb, var(--lj-spring) 25%, transparent) 100%);
  }
  .lj-hero__cap-row { align-self: start; padding-top: 24px; padding-bottom: 0; }
  .lj-hero__cap { font-size: calc(20 * var(--lj-u)); }
 }

 /* Phones: the whole photo, uncropped, at its own shape, fading into the
    spring water the words sit on below it. */
 @media (max-width: 640px) {
  .lj-hero__cap-row { display: none; }
  .lj-hero--photo { display: block; min-height: 0 !important; }
  .lj-hero--photo .lj-hero__media { position: relative !important; inset: auto; aspect-ratio: var(--lj-hero-ratio, 4 / 3); }
  .lj-hero--photo .lj-hero__media img { object-fit: contain; animation: none; }
  .lj-hero--photo .lj-hero__shade { background: linear-gradient(0deg, var(--lj-spring) 0%, color-mix(in srgb, var(--lj-spring) 0%, transparent) 12%); }
  .lj-hero--photo .lj-hero__in { padding-top: 12px; }
  .lj-hero--photo .lj-hero__h1 { text-shadow: none; }
 }
</style>
