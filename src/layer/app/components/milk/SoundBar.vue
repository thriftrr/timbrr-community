<script setup>
 // MILK (LUCI), Batch 3: the player bar (Doop "Player bar"), used by
 // milk_player and milk_tape. A square red play/pause cell, the title in
 // caps, a mono meta line, a waveform behind them (drawn from a hash of the
 // title, so each song has its own), and a progress line with a square knob
 // between the elapsed and total times. At 600px and narrower the waveform
 // goes and the meta wraps.
 //
 // It plays through the page's one shared player (utils/milk-audio.js).
 // `track` is { id, src, title, meta, elapsed, length }; `data` + `path`
 // (e.g. 'tracks.0', 'now') draw the title and meta through TbText so the
 // canvas types into them. While this track isn't the one playing sound,
 // the times and the progress line are the typed values (elapsed of length).
 // With sound, they follow the file, and the line can be clicked or moved
 // with the arrow keys to seek.
 const props = defineProps({
  track: { type: Object, required: true },
  data: { type: Object, default: null },
  path: { type: String, default: '' },
 });

 const audio = useMilkAudio();
 const canvas = useCanvas();
 const shows = useFieldShown();

 const active = computed(() => audio.current?.id === props.track.id);
 const playing = computed(() => active.value && audio.playing);
 const sound = computed(() => active.value && Boolean(safeSrc(props.track.src)) && audio.duration > 0);
 const elapsed = computed(() => (sound.value ? milkClock(audio.time) : props.track.elapsed || '0:00'));
 const total = computed(() => (sound.value ? milkClock(audio.duration) : props.track.length || ''));
 const fraction = computed(() => (sound.value ? Math.min(1, audio.time / audio.duration) : milkFieldFraction(props.track.elapsed, props.track.length)));
 const bound = computed(() => Boolean(props.data && props.path));
 const fieldOf = (key) => `${props.path}.${key}`;
 const metaShown = computed(() => (bound.value ? shows(fieldOf('meta'), props.track.meta) : hasWords(props.track.meta)));
 const label = computed(() => `${playing.value ? 'Pause' : 'Play'} ${props.track.title || 'this track'}`);

 // The waveform: 100 bars, each a height picked by a running hash of the title.
 const HEIGHTS = [8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52];
 const wave = computed(() => {
  let hash = 2166136261;
  for (const char of String(props.track.title || 'LUCI')) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  let d = 'M0 30h6';
  for (let x = 10; x < 600; x += 6) {
   hash = Math.imul(hash ^ (hash >>> 15), 2246822519) ^ x;
   const h = HEIGHTS[(hash >>> 0) % HEIGHTS.length];
   d += `M${x} ${30 - h / 2}v${h}`;
  }
  return d;
 });

 function toggle() {
  milkToggle(props.track);
 }

 function seekAt(event) {
  if (!sound.value) return;
  const box = event.currentTarget.getBoundingClientRect();
  milkSeek((event.clientX - box.left) / box.width);
 }

 function seekKey(event) {
  if (!sound.value) return;
  const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key];
  if (event.key === 'Home') milkSeek(0);
  else if (event.key === 'End') milkSeek(1);
  else if (step) milkSeek((audio.time + step) / audio.duration);
  else return;
  event.preventDefault();
 }
</script>

<template>
 <div class="milk-bar" :class="{ 'milk-bar--playing': playing }">
  <button type="button" class="milk-bar__play" :aria-label="label" :aria-pressed="playing ? 'true' : 'false'" @click="toggle">
   <svg v-if="playing" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>
   <svg v-else viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>
  </button>
  <div class="milk-bar__body">
   <svg class="milk-bar__wave" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path :d="wave" stroke="currentColor" stroke-width="3" /></svg>
   <div class="milk-bar__words">
    <TbText v-if="bound" :data="data" :field="fieldOf('title')" tag="b" class="milk-bar__title" />
    <b v-else class="milk-bar__title">{{ track.title }}</b>
    <template v-if="metaShown">
     <TbText v-if="bound" :data="data" :field="fieldOf('meta')" class="milk-bar__meta" :class="{ 'milk-bar__meta--wide': hasWords(track.meta_phone) }" />
     <span v-else class="milk-bar__meta" :class="{ 'milk-bar__meta--wide': hasWords(track.meta_phone) }">{{ track.meta }}</span>
    </template>
    <!-- An optional shorter line for phones (track.meta_phone). -->
    <template v-if="hasWords(track.meta_phone)">
     <TbText v-if="bound" :data="data" :field="fieldOf('meta_phone')" class="milk-bar__meta milk-bar__meta--phone" />
     <span v-else class="milk-bar__meta milk-bar__meta--phone">{{ track.meta_phone }}</span>
    </template>
   </div>
   <div class="milk-bar__time">
    <span>{{ elapsed }}</span>
    <span
     class="milk-bar__line"
     :role="sound && !canvas ? 'slider' : undefined"
     :tabindex="sound && !canvas ? 0 : undefined"
     :aria-label="sound ? `Seek ${track.title}` : undefined"
     :aria-valuemin="sound ? 0 : undefined"
     :aria-valuemax="sound ? Math.round(audio.duration) : undefined"
     :aria-valuenow="sound ? Math.round(audio.time) : undefined"
     :aria-valuetext="sound ? `${elapsed} of ${total}` : undefined"
     :aria-hidden="sound ? undefined : 'true'"
     @click="seekAt"
     @keydown="seekKey"
    ><i :style="{ width: `${(fraction * 100).toFixed(2)}%` }"></i></span>
    <span>{{ total }}</span>
   </div>
  </div>
 </div>
</template>

<style>
 .milk-bar {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 120px;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-radius);
  background: var(--site-bg);
  color: var(--site-heading);
  text-align: left;
 }

 .milk-bar__play {
  flex: none;
  display: grid;
  place-items: center;
  width: 120px;
  margin: 0;
  padding: 0;
  border: 0;
  border-right: 2px solid var(--site-heading);
  /* The bar's inner corners, so the red fills its rounded left edge. */
  border-radius: max(0px, var(--site-radius) - 2px) 0 0 max(0px, var(--site-radius) - 2px);
  background: var(--milk-red);
  color: var(--milk-red-ink);
  cursor: pointer;
 }

 .milk-bar__play:hover {
  background: var(--milk-red-hover);
 }

 .milk-bar__play:focus-visible {
  outline-offset: -6px;
  outline-color: var(--milk-red-ink);
 }

 .milk-bar__body {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  min-width: 0;
  padding: 20px 24px 16px;
  overflow: hidden;
 }

 .milk-bar__wave {
  position: absolute;
  top: 12px;
  right: 0;
  width: 46%;
  height: 52px;
  color: var(--site-border);
  opacity: 0.9;
  transform-origin: center;
 }

 .milk-bar--playing .milk-bar__wave {
  animation: milk-bar-wave 1.6s ease-in-out infinite alternate;
 }

 @keyframes milk-bar-wave {
  from {
   transform: scaleY(0.82);
  }
  to {
   transform: scaleY(1.08);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-bar--playing .milk-bar__wave {
   animation: none;
  }
 }

 .milk-bar__words,
 .milk-bar__time {
  position: relative;
 }

 .milk-bar__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  max-width: 56%;
 }

 .milk-bar__title {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(30px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-bar__meta {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-bar__words .milk-bar__meta--phone {
  display: none;
 }

 .milk-bar__time {
  display: flex;
  align-items: center;
  gap: 14px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-bar__line {
  position: relative;
  flex: 1;
  height: 4px;
  background: var(--site-border);
 }

 .milk-bar__line[role='slider'] {
  cursor: pointer;
 }

 /* A taller hit area for the click, the line itself stays 4px. */
 .milk-bar__line[role='slider']::before {
  content: '';
  position: absolute;
  inset: -12px 0;
 }

 .milk-bar__line i {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--milk-red);
 }

 .milk-bar__line i::after {
  content: '';
  position: absolute;
  top: -5px;
  right: -6px;
  width: 14px;
  height: 14px;
  background: var(--site-heading);
 }

 @media (max-width: 600px) {
  .milk-bar__words .milk-bar__meta--wide {
   display: none;
  }

  .milk-bar__words .milk-bar__meta--phone {
   display: inline;
  }

  .milk-bar {
   min-height: 96px;
  }

  .milk-bar__play {
   width: 72px;
  }

  .milk-bar__body {
   padding: 12px 14px;
  }

  .milk-bar__words {
   max-width: 100%;
  }

  .milk-bar__title {
   font-size: calc(20px * var(--site-heading-scale));
  }

  .milk-bar__wave {
   display: none;
  }
 }
</style>
