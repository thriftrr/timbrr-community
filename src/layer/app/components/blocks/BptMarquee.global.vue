<script setup>
 // Bar Pool Tables: the makers' strip. Names in the display italic with one
 // of the rail's diamonds between each: a seam between two sections, so it
 // is slim. On the page's ground it has a hairline above and below; on night
 // felt it is a band, the names ivory and the diamonds brass.
 //
 // Drift slowly (on unless switched off): one line that moves right to left,
 // the run repeated in two equal halves so it never shows a gap or a jump;
 // the repeats are hidden from screen readers. It stops under the pointer and
 // while the keyboard is in it. With reduced motion, and on the studio's
 // canvas (where the names are typed into), it is still.
 //
 // Still: the names wrap from the left edge, and a diamond never starts a
 // line (each name carries the diamond before it, and the row is pulled left
 // under a clip by exactly that much).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();

 const tone = computed(() => (props.data.tone === 'felt' ? 'felt' : 'page'));
 const items = computed(() => (props.data.items ?? []).flatMap((item, index) => (canvas || hasWords(item.text) ? [{ item, index }] : [])));
 const drifts = computed(() => props.data.motion !== false && !canvas && items.value.length > 0);
 // Enough repeats of the run to fill a wide screen twice over, in two equal
 // halves: the track slides by one half, then starts again unseen.
 const repeats = computed(() => (drifts.value ? 2 * Math.max(2, Math.ceil(10 / items.value.length)) - 1 : 0));
 // One name every few seconds, however many there are.
 const pace = computed(() => `${Math.max(30, ((repeats.value + 1) / 2) * items.value.length * 6)}s`);
</script>

<template>
 <BptKitBlock :tone="tone" pad="none" class="bpt-mq" :class="[`bpt-mq--${tone}`, { 'bpt-mq--drift': drifts }]">
  <h2 v-if="hasWords(data.label)" class="bpt-sr">{{ data.label }}</h2>
  <div v-if="items.length" class="bpt-mq-clip" :class="{ 'bpt-wrap': !drifts }">
   <div class="bpt-mq-track" :style="drifts ? { '--bpt-mq-pace': pace } : undefined">
    <ul class="bpt-mq-run" role="list">
     <li v-for="{ index } in items" :key="index" class="bpt-mq-item">
      <span class="bpt-sights bpt-mq-dot" aria-hidden="true"><i></i></span>
      <TbText :data="data" :field="`items.${index}.text`" class="bpt-mq-name" />
     </li>
    </ul>
    <div v-for="copy in repeats" :key="copy" class="bpt-mq-run bpt-mq-run--copy" aria-hidden="true">
     <span v-for="{ item, index } in items" :key="index" class="bpt-mq-item">
      <span class="bpt-sights bpt-mq-dot"><i></i></span>
      <span class="bpt-mq-name">{{ item.text }}</span>
     </span>
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 /* A seam, not a section: its own slim room, whatever the page's spacing. */
 .bpt-k.bpt-mq {
  --bpt-mq-gap: clamp(18px, 2.6vw, 32px);
  --bpt-mq-dot: 7px;
  padding-block: 0;
 }

 .bpt-mq-clip {
  overflow: hidden;
  padding-block: 18px;
 }

 .bpt-mq--page .bpt-mq-clip {
  border-block: 1px solid var(--bpt-line);
 }

 .bpt-mq-track {
  display: flex;
  /* Each name carries the diamond before it; the row starts that much to
     the left, under the clip, so no line opens on a diamond. */
  margin-left: calc(-1 * (var(--bpt-mq-dot) + var(--bpt-mq-gap)));
 }

 .bpt-mq-run {
  display: flex;
  flex-wrap: wrap;
  row-gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-mq-item {
  display: inline-flex;
  align-items: center;
  gap: var(--bpt-mq-gap);
  padding-right: var(--bpt-mq-gap);
  min-height: 32px;
 }

 .bpt-mq-dot {
  flex: 0 0 auto;
 }

 .bpt-mq-name {
  font-family: var(--site-font-display);
  font-style: italic;
  font-weight: 500;
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-mq--felt .bpt-mq-name {
  color: var(--bpt-felt-ink);
 }

 @media (min-width: 900px) {
  .bpt-mq-clip {
   padding-block: 22px;
  }

  .bpt-mq-name {
   font-size: var(--bpt-t-xl);
  }
 }

 /* Still: the repeats are only for the drift. */
 .bpt-mq-run--copy {
  display: none;
 }

 /* ── Drift slowly ── */
 @media (prefers-reduced-motion: no-preference) {
  .bpt-mq--drift .bpt-mq-track {
   width: max-content;
   margin-left: 0;
   animation: bpt-mq-drift var(--bpt-mq-pace, 60s) linear infinite;
  }

  .bpt-mq--drift .bpt-mq-run {
   flex: 0 0 auto;
   flex-wrap: nowrap;
  }

  .bpt-mq--drift .bpt-mq-run--copy {
   display: flex;
  }

  .bpt-mq--drift:hover .bpt-mq-track,
  .bpt-mq--drift:focus-within .bpt-mq-track {
   animation-play-state: paused;
  }

  /* The names fade in and out at the strip's ends. */
  .bpt-mq--drift .bpt-mq-clip {
   mask-image: linear-gradient(to right, transparent, var(--bpt-heading) 6%, var(--bpt-heading) 94%, transparent);
  }
 }

 /* Asked for less motion: the drifting strip keeps the page's line. */
 @media (prefers-reduced-motion: reduce) {
  .bpt-mq--drift .bpt-mq-clip {
   width: min(100% - 2 * var(--bpt-gutter), var(--site-max));
   margin-inline: auto;
  }
 }

 @keyframes bpt-mq-drift {
  to {
   transform: translateX(-50%);
  }
 }
</style>
