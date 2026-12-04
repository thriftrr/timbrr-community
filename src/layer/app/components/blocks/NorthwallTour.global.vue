<script setup>
 // North Wall's "See inside": a video of the gym and a few words with one
 // button. The look (`look`) only moves those parts:
 //  beside  the video in the gym's hard offset frame, the words beside it
 //  cinema  the words and the button over the video, wide under them
 //
 // The video is a YouTube or Vimeo link, built into the service's player by
 // embedSrc (its no-cookie host for YouTube), or a video file. With a poster,
 // the site shows the poster and a play button first and only opens the
 // player when it's pressed, so nothing loads from the service until a
 // visitor asks. Without one, the player shows straight away (lazily). On
 // the canvas the poster always shows and nothing plays, so a click selects.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const LOOKS = ['beside', 'cinema'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'beside'));
 const right = computed(() => look.value === 'beside' && props.data.side === 'right');

 const player = computed(() => embedSrc(props.data.embed_url));
 const file = computed(() => (player.value ? undefined : safeSrc(props.data.video_url)));
 const poster = computed(() => Boolean(props.data.image?.src));
 const hasVideo = computed(() => Boolean(player.value || file.value));
 const plain = (value) => (typeof value === 'string' ? value.trim() : '');
 const label = computed(() => plain(props.data.video_title) || plain(props.data.headline) || 'Video');

 // Pressed: the poster gives way to the player, which starts on its own.
 const playing = ref(false);
 const live = computed(() => !canvas && hasVideo.value && (playing.value || !poster.value));
 const src = computed(() => (player.value ? `${player.value}${playing.value ? '?autoplay=1' : ''}` : undefined));
 function play() {
  if (canvas || !hasVideo.value) return;
  playing.value = true;
  timbrrEvent('video_play');
 }

 const button = computed(() => {
  const b = (props.data.buttons ?? [])[0];
  return b && shows('buttons.0.label', b.label) ? b : null;
 });
 const hasWords = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('intro', props.data.intro));
 const nothing = computed(() => !hasVideo.value && !poster.value && !hasWords.value && !button.value);
</script>

<template>
 <section class="tb-section nw-tour" :class="[`nw-tour--${look}`, { 'nw-tour--right': right }]" :hidden="nothing && !canvas ? true : undefined">
  <div class="tb-wrap">
   <p v-if="nothing" class="nw-tour__hint">Add a video link and a few words.</p>
   <div v-else class="nw-tour__inner">
    <div v-if="hasWords || button" class="nw-tour__words">
     <div class="nw-tour__head">
      <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-tour__headline" />
      <TbRich v-if="shows('intro', data.intro)" :data="data" field="intro" class="nw-tour__intro" />
     </div>
     <div v-if="button" class="tb-buttons nw-tour__buttons">
      <TbButton :data="data" field="buttons.0" />
     </div>
    </div>

    <div class="nw-tour__media">
     <div class="nw-tour__stage">
      <iframe
       v-if="live && player"
       :src="src"
       :title="label"
       :loading="playing ? undefined : 'lazy'"
       allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
       referrerpolicy="strict-origin-when-cross-origin"
       class="nw-tour__player"
      ></iframe>
      <video v-else-if="live && file" :src="file" :poster="safeSrc(data.image?.src)" :autoplay="playing" controls playsinline preload="metadata" class="nw-tour__player"></video>
      <template v-else>
       <TbImage :image="data.image" field="image" ratio="16 / 9" sizes="(min-width: 900px) 60vw, 100vw" class="nw-tour__poster" />
       <button v-if="hasVideo || canvas" type="button" class="nw-tour__play" :aria-label="`Play video: ${label}`" @click="play">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
       </button>
       <TbText v-if="shows('video_title', data.video_title)" :data="data" field="video_title" tag="p" class="nw-tour__title" />
      </template>
     </div>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 .nw-tour {
  --nw-tour-drop: clamp(10px, 1.3vw, 18px);
 }

 .nw-tour[hidden] {
  display: none;
 }

 .nw-tour__hint {
  margin: 0;
  font-size: 14.5px;
  color: var(--site-muted);
 }

 .nw-tour__headline {
  font-size: calc(clamp(30px, 3.2vw, 46px) * var(--site-heading-scale));
 }

 .nw-tour__intro {
  margin-top: 16px;
  max-width: 460px;
  font-size: clamp(16px, 0.3vw + 15px, 18px);
  line-height: 1.55;
  color: var(--site-body);
 }

 .nw-tour__intro p {
  margin: 0;
 }

 .nw-tour__intro p + p {
  margin-top: 10px;
 }

 .nw-tour__buttons {
  margin-top: 28px;
 }

 .nw-tour__media {
  min-width: 0;
 }

 .nw-tour__stage {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--site-radius);
  background: var(--site-dark);
 }

 .nw-tour .nw-tour__poster,
 .nw-tour__player {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 .nw-tour__play {
  position: absolute;
  left: 50%;
  top: 50%;
  display: grid;
  place-items: center;
  width: clamp(64px, 6vw, 88px);
  aspect-ratio: 1;
  margin: 0;
  padding: 0 0 0 4px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--site-accent) 92%, transparent);
  color: var(--site-accent-ink, #fff);
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition: transform 160ms ease;
 }

 .nw-tour__play:hover {
  transform: translate(-50%, -50%) scale(1.06);
 }

 .nw-tour__play:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
 }

 .nw-tour__title {
  position: absolute;
  left: 0;
  bottom: 0;
  margin: 0;
  padding: 10px 14px;
  background: var(--site-dark);
  color: var(--site-dark-ink, #fff);
  font-family: var(--site-font-display);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
 }

 /* ── Beside: the video in the gym's hard offset frame, words beside. ── */
 .nw-tour--beside .nw-tour__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: clamp(40px, 6vw, 88px);
  align-items: center;
 }

 .nw-tour--beside .nw-tour__media {
  order: -1;
 }

 .nw-tour--beside.nw-tour--right .nw-tour__media {
  order: 1;
 }

 .nw-tour--beside .nw-tour__stage {
  overflow: visible;
  box-shadow: var(--nw-tour-drop) var(--nw-tour-drop) 0 var(--site-border);
 }

 .nw-tour--beside .nw-tour__stage > * {
  overflow: hidden;
 }

 /* ── Cinema: the words and the button, the video wide below. ── */
 .nw-tour--cinema .nw-tour__words {
  margin-bottom: clamp(28px, 3vw, 44px);
 }

 .nw-tour--cinema .nw-tour__intro {
  max-width: 620px;
 }

 .nw-tour--cinema .nw-tour__buttons {
  margin-top: 24px;
 }

 /* ── A phone: everything stacks, video first in Beside. ── */
 @media (max-width: 759px) {
  .nw-tour--beside .nw-tour__inner {
   grid-template-columns: minmax(0, 1fr);
   gap: 28px;
  }

  .nw-tour--beside.nw-tour--right .nw-tour__media {
   order: -1;
  }
 }
</style>
