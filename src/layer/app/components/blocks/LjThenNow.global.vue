<script setup>
 // Then & now (blocks/lj_then_now.js): the new photo underneath, the old one
 // on top clipped to the handle. The range input lies over the whole frame,
 // invisible, so dragging anywhere moves it; the drawn handle follows.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const at = ref(50);
 const uid = useId();
</script>

<template>
 <LjKitBlock class="lj-sec lj-tn" :tone="data.tone">
  <div class="lj-wrap">
   <LjHead :data="data" align="center" />
   <figure class="lj-tn__fig">
    <div class="lj-tn__frame" :style="{ '--at': `${at}%` }">
     <div class="lj-tn__now"><TbImage :image="data.now_photo" field="now_photo" ratio="16 / 9" sizes="(min-width: 1200px) 1100px, 100vw" /></div>
     <div class="lj-tn__then" :class="{ 'lj-tn__then--sepia': data.sepia }"><TbImage :image="data.then_photo" field="then_photo" ratio="16 / 9" sizes="(min-width: 1200px) 1100px, 100vw" /></div>
     <TbText :data="data" field="then_label" class="lj-tag lj-tn__l lj-tn__l--then" />
     <TbText :data="data" field="now_label" class="lj-tag lj-tn__l lj-tn__l--now" data-tone="trout" />
     <div class="lj-tn__bar" aria-hidden="true"><span class="lj-tn__knob"><LjIcon name="arrow" :size="16" /><LjIcon name="arrow" :size="16" /></span></div>
     <label class="lj-sr" :for="uid">Show more of the {{ data.then_label || 'old' }} or {{ data.now_label || 'new' }} photo</label>
     <input :id="uid" v-model.number="at" class="lj-tn__range" type="range" min="0" max="100" step="1" />
    </div>
    <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="lj-script lj-tn__cap" />
   </figure>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-tn__fig { margin: clamp(32px, 5vw, 48px) auto 0; max-width: 1100px; display: flex; flex-direction: column; align-items: center; gap: 18px; }

 .lj-tn__frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--lj-r-lg);
  overflow: hidden;
  background: var(--lj-spring-2);
  box-shadow: 0 40px 80px -40px rgba(0, 0, 0, 0.6);
  user-select: none;
 }

 .lj-tn__now,
 .lj-tn__then { position: absolute; inset: 0; }
 .lj-tn__now img,
 .lj-tn__then img { width: 100%; height: 100%; object-fit: cover; }
 .lj-tn__then { clip-path: inset(0 calc(100% - var(--at)) 0 0); }
 .lj-tn__then--sepia img { filter: sepia(0.45) contrast(1.05); }

 .lj-tn__l { position: absolute; top: 16px; z-index: 2; pointer-events: none; }
 .lj-tn__l--then { left: 16px; }
 .lj-tn__l--now { right: 16px; }

 .lj-tn__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--at);
  width: 3px;
  margin-left: -1.5px;
  background: var(--lj-paper);
  z-index: 2;
  pointer-events: none;
 }

 .lj-tn__knob {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  margin: -27px 0 0 -27px;
  border-radius: 50%;
  background: var(--lj-trout);
  color: var(--lj-on-trout);
  box-shadow: 0 0 0 4px var(--lj-paper), 0 10px 24px rgba(0, 0, 0, 0.35);
  transition: transform 0.3s var(--lj-ease);
 }

 .lj-tn__knob .lj-icon:first-child { transform: scaleX(-1); margin-right: -4px; }
 .lj-tn__frame:hover .lj-tn__knob { transform: scale(1.08); }

 .lj-tn__range {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
  z-index: 3;
 }

 .lj-tn__range:focus-visible + * { outline: none; }
 .lj-tn__frame:has(.lj-tn__range:focus-visible) .lj-tn__knob { outline: 3px solid var(--lj-brass); outline-offset: 4px; }

 .lj-tn__cap { margin: 0; text-align: center; }

 @media (max-width: 640px) {
  .lj-tn__frame { aspect-ratio: 4 / 3; }
 }
</style>
