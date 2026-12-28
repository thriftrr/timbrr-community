<script setup>
 // The photo reel (blocks/lj_gallery.js). The row starts at the page's
 // measure and runs off the right edge; the arrows scroll it by most of a
 // screen and dim at either end. Its scrollbar is styled (.lj-scroll): a
 // trout thumb on a soft track, with room above it.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || safeSrc(item.image?.src)));
 const track = ref(null);
 const atStart = ref(true);
 const atEnd = ref(false);
 function measure() {
  const el = track.value;
  if (!el) return;
  atStart.value = el.scrollLeft < 8;
  atEnd.value = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
 }
 function go(dir) {
  const el = track.value;
  if (!el) return;
  el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.75), behavior: 'smooth' });
 }
 onMounted(() => nextTick(measure));
</script>

<template>
 <LjKitBlock class="lj-sec lj-reel" :tone="data.tone">
  <div class="lj-wrap lj-head-row">
   <LjHead :data="data" />
   <div v-if="items.length > 2" class="lj-reel__arrows">
    <button type="button" class="lj-reel__arrow lj-reel__arrow--back" aria-label="Earlier photos" :disabled="atStart" @click="go(-1)"><LjIcon name="arrow" :size="20" /></button>
    <button type="button" class="lj-reel__arrow" aria-label="More photos" :disabled="atEnd" @click="go(1)"><LjIcon name="arrow" :size="20" /></button>
   </div>
  </div>
  <ul ref="track" class="lj-reel__track lj-scroll" tabindex="0" aria-label="Photos" @scroll.passive="measure">
   <li v-for="{ item, index } in items" :key="index" class="lj-reel__item" data-motion-item>
    <figure class="lj-reel__print">
     <div class="lj-reel__img"><TbImage :image="item.image" :field="`items.${index}.image`" sizes="(min-width: 900px) 460px, 80vw" /></div>
     <TbText v-if="shows(`items.${index}.caption`, item.caption)" :data="data" :field="`items.${index}.caption`" tag="figcaption" class="lj-script lj-reel__cap" />
    </figure>
   </li>
  </ul>
 </LjKitBlock>
</template>

<style>
 .lj-reel { overflow: hidden; }
 .lj-reel__arrows { display: flex; gap: 10px; }

 .lj-reel__arrow {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  padding: 0;
  border: 1.5px solid color-mix(in srgb, var(--lj-heading) 30%, transparent);
  border-radius: 50%;
  background: transparent;
  color: var(--lj-heading);
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s, border-color 0.2s, opacity 0.2s;
 }

 .lj-reel__arrow:hover:not(:disabled) { background: var(--lj-trout); border-color: var(--lj-trout); color: var(--lj-on-trout); }
 .lj-reel__arrow:disabled { opacity: 0.35; cursor: default; }
 .lj-reel__arrow--back .lj-icon { transform: scaleX(-1); }
 [data-tone='spring'] .lj-reel__arrow { border-color: var(--lj-veil-line); color: var(--lj-on-spring); }

 .lj-reel__track {
  --lj-reel-start: max(var(--lj-gutter), (100% - var(--site-max)) / 2);
  margin: clamp(28px, 4vw, 44px) 0 0;
  padding: 10px var(--lj-gutter) 28px var(--lj-reel-start);
  list-style: none;
  display: flex;
  align-items: flex-start;
  gap: clamp(16px, 2vw, 26px);
  overflow-x: auto;
  scroll-snap-type: x proximity;
  scroll-padding-inline: var(--lj-reel-start);
  overscroll-behavior-x: contain;
 }

 /* The branded bar: thicker than the kit's default, with the track inset to the page. */
 .lj-reel__track.lj-scroll::-webkit-scrollbar { height: 10px; }
 .lj-reel__track.lj-scroll::-webkit-scrollbar-track { margin-left: var(--lj-reel-start); margin-right: var(--lj-gutter); }
 .lj-reel__track:focus-visible { outline-offset: -3px; }

 .lj-reel__item { flex: none; scroll-snap-align: start; }
 .lj-reel__item:nth-child(3n + 1) .lj-reel__img { width: clamp(220px, 24vw, 330px); aspect-ratio: 4 / 5; }
 .lj-reel__item:nth-child(3n + 2) .lj-reel__img { width: clamp(260px, 32vw, 440px); aspect-ratio: 4 / 3; margin-top: 36px; }
 .lj-reel__item:nth-child(3n) .lj-reel__img { width: clamp(200px, 22vw, 300px); aspect-ratio: 1; margin-top: 12px; }

 .lj-reel__print { margin: 0; display: flex; flex-direction: column; gap: 10px; }
 .lj-reel__img { overflow: hidden; border-radius: var(--lj-r-md); background: var(--lj-soft); box-shadow: 0 20px 40px -28px color-mix(in srgb, var(--lj-spring) 70%, transparent); }
 .lj-reel__img img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.9s var(--lj-ease); }
 .lj-reel__print:hover .lj-reel__img img { transform: scale(1.04); }
 .lj-reel__cap { padding-left: 4px; font-size: calc(23 * var(--lj-u)); color: var(--lj-heading); transform: rotate(-1deg); transform-origin: left; }
 [data-tone='spring'] .lj-reel__cap { color: var(--lj-on-spring); }

 @media (max-width: 640px) {
  .lj-reel__arrows { display: none; }
  .lj-reel__item .lj-reel__img { width: 78vw !important; margin-top: 0 !important; aspect-ratio: 4 / 5 !important; }
 }
</style>
