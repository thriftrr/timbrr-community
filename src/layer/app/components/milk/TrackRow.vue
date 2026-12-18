<script setup>
 // MILK (LUCI), Batch 3: one beat in a list (Doop "Track row"), used by
 // milk_tracks. A round play button, the number, the title in caps with a
 // mono "88 BPM · D minor" under it, the mood tags (slot `tags`), the
 // length, the price label in red mono and GET IT. The row that's playing
 // (utils/milk-audio.js: the shared player's current track is this one)
 // gets the surface ground, a red left edge, a red play button with a pause
 // sign and a red title.
 //
 // `track` is { id, src, title, meta, length }. `data` + `path` ('rows.3')
 // draw the title through TbText so the canvas types into it. GET IT emits
 // `get`; the block draws the licence panel under the row (`open` says it's
 // showing, for aria-expanded). `out` (sold out) disables it.
 //
 // At 600px and narrower the row wraps onto two lines: play and the title on
 // the first; tags, length, price and GET IT on the second.
 const props = defineProps({
  track: { type: Object, required: true },
  num: { type: String, default: '' },
  meta: { type: String, default: '' },
  price: { type: String, default: '' },
  getLabel: { type: String, default: 'Get it' },
  out: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  panel: { type: String, default: '' },
  data: { type: Object, default: null },
  path: { type: String, default: '' },
 });
 const emit = defineEmits(['get']);

 const audio = useMilkAudio();
 const playing = computed(() => audio.current?.id === props.track.id && audio.playing);
 const label = computed(() => `${playing.value ? 'Pause' : 'Play'} ${props.track.title || 'this beat'}`);
</script>

<template>
 <div class="milk-row" :class="{ 'milk-row--playing': playing, 'milk-row--out': out }">
  <button type="button" class="milk-row__play" :aria-label="label" :aria-pressed="playing ? 'true' : 'false'" @click="milkToggle(track)">
   <svg v-if="playing" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>
   <svg v-else viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>
  </button>
  <span class="milk-row__num">{{ num }}</span>
  <div class="milk-row__title">
   <TbText v-if="data && path" :data="data" :field="`${path}.title`" tag="b" />
   <b v-else>{{ track.title }}</b>
   <span v-if="meta">{{ meta }}</span>
  </div>
  <div class="milk-row__tags"><slot name="tags" /></div>
  <span class="milk-row__length">{{ track.length }}</span>
  <span class="milk-row__price">{{ price }}</span>
  <button type="button" class="milk-row__get" :disabled="out" :aria-expanded="out ? undefined : open ? 'true' : 'false'" :aria-controls="out ? undefined : panel || undefined" @click="emit('get')">
   {{ getLabel }}<span class="milk-k-sr">: {{ track.title }}</span>
  </button>
 </div>
</template>

<style>
 .milk-row {
  display: grid;
  grid-template-columns: 44px 36px minmax(0, 1.6fr) minmax(0, 1.4fr) 60px 96px auto;
  align-items: center;
  gap: 16px;
  width: 100%;
  padding: 14px 16px;
  border-bottom: 1px solid var(--site-border);
  color: var(--site-ink);
  font-family: var(--site-font-mono);
  line-height: 1.5;
 }

 .milk-row:hover,
 .milk-row--playing {
  background: var(--site-surface);
 }

 .milk-row--playing {
  box-shadow: inset 4px 0 0 var(--milk-red);
 }

 .milk-row__play {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  margin: 0;
  padding: 0;
  border: 2px solid var(--site-heading);
  border-radius: 999px;
  background: transparent;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-row__play:hover {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .milk-row--playing .milk-row__play {
  border-color: var(--milk-red);
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-row__num {
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-row__title {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
 }

 .milk-row__title b {
  overflow: hidden;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  line-height: 1;
  text-transform: uppercase;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--site-heading);
 }

 .milk-row--playing .milk-row__title b {
  color: var(--milk-red-text);
 }

 .milk-row__title span {
  font-size: var(--milk-t-label);
  letter-spacing: 0.04em;
  color: var(--site-muted);
 }

 .milk-row__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
 }

 .milk-row__length {
  font-size: var(--milk-t-small);
  color: var(--site-body);
 }

 .milk-row__price {
  font-size: var(--milk-t-small);
  font-weight: 700;
  text-align: right;
  white-space: nowrap;
  color: var(--milk-red-text);
 }

 .milk-row__get {
  justify-self: end;
  margin: 0;
  padding: 9px 12px;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  background: transparent;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-row__get:hover:not(:disabled),
 .milk-row__get[aria-expanded='true'] {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .milk-row__get:disabled {
  border-color: var(--site-border);
  color: var(--site-muted);
  cursor: not-allowed;
 }

 @media (max-width: 600px) {
  .milk-row {
   grid-template-columns: 44px minmax(0, 1fr) auto auto auto;
   gap: 10px 8px;
   padding: 12px 4px;
  }

  .milk-row__play {
   grid-row: 1;
   width: 44px;
   height: 44px;
  }

  .milk-row__num {
   display: none;
  }

  .milk-row__title {
   grid-column: 2 / -1;
   grid-row: 1;
  }

  .milk-row__tags {
   grid-column: 1 / 3;
   grid-row: 2;
   flex-wrap: nowrap;
   overflow: hidden;
   gap: 4px;
  }

  .milk-row__length {
   grid-row: 2;
  }

  .milk-row__price {
   grid-row: 2;
  }

  .milk-row__get {
   grid-row: 2;
   min-height: 44px;
  }
 }
</style>
