<script setup>
 // North Wall's "See inside": a video of the gym and a few words with one
 // button. The look (`look`) only moves those parts:
 //  beside  the video in the gym's hard offset frame, the words beside it
 //  cinema  the words and the button over the video, wide under them
 //  chapters  the words across the top, the video beside a numbered list of
 //          its chapters (a time, a title, a note)
 //
 // Pressing a chapter plays the video from its time: the first press opens
 // the player there; after that the player is told to seek (YouTube and
 // Vimeo through their frame's message API, a file through the element), and
 // the chapter playing is marked as the video runs. On a phone the list sits
 // under the video, so a press brings the video back into view.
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

 const LOOKS = ['beside', 'cinema', 'chapters'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'beside'));
 const right = computed(() => look.value === 'beside' && props.data.side === 'right');

 const player = computed(() => embedSrc(props.data.embed_url));
 const file = computed(() => (player.value ? undefined : safeSrc(props.data.video_url)));
 const poster = computed(() => Boolean(props.data.image?.src));
 const hasVideo = computed(() => Boolean(player.value || file.value));
 const plain = (value) => (typeof value === 'string' ? value.trim() : '');
 const label = computed(() => plain(props.data.video_title) || plain(props.data.headline) || 'Video');

 // Chapters: each drawn one with its place in the data and its start in
 // seconds ("1:04", "1:02:30" or plain seconds; anything else is 0).
 const seconds = (value) => {
  const parts = plain(value).split(':');
  if (!parts.length || parts.length > 3 || parts.some((part) => !/^\d{1,3}$/.test(part))) return 0;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
 };
 const chapters = computed(() =>
  look.value === 'chapters'
   ? (props.data.chapters ?? []).flatMap((item, index) => (canvas || plain(item.title) ? [{ ...item, at: `chapters.${index}`, start: seconds(item.time) }] : []))
   : [],
 );
 const isYouTube = computed(() => Boolean(player.value?.includes('youtube')));
 const isVimeo = computed(() => Boolean(player.value?.includes('vimeo')));

 // Pressed: the poster gives way to the player, which starts on its own.
 const playing = ref(false);
 const from = ref(0);
 const now = ref(-1);
 const live = computed(() => !canvas && hasVideo.value && (playing.value || !poster.value));
 const src = computed(() => {
  if (!player.value) return undefined;
  const query = new URLSearchParams();
  if (playing.value) query.set('autoplay', '1');
  if (chapters.value.length && isYouTube.value) {
   query.set('enablejsapi', '1');
   if (from.value) query.set('start', String(from.value));
  }
  const tail = query.toString();
  const hash = isVimeo.value && from.value ? `#t=${from.value}s` : '';
  return `${player.value}${tail ? `?${tail}` : ''}${hash}`;
 });
 function play() {
  if (canvas || !hasVideo.value) return;
  if (!playing.value) timbrrEvent('video_play');
  playing.value = true;
 }

 const frame = ref(null);
 const clip = ref(null);
 const stage = ref(null);
 const ready = ref(false);
 function tell(message) {
  frame.value?.contentWindow?.postMessage(JSON.stringify(message), new URL(player.value).origin);
 }
 // The frame is ready: ask it to report the time as it plays.
 function listen() {
  if (!chapters.value.length) return;
  if (isYouTube.value) tell({ event: 'listening', id: 'nw-tour', channel: 'widget' });
  if (isVimeo.value) tell({ method: 'addEventListener', value: 'timeupdate' });
 }
 function heard(event) {
  if (!frame.value || event.source !== frame.value.contentWindow) return;
  let message = event.data;
  if (typeof message === 'string') {
   try {
    message = JSON.parse(message);
   } catch {
    return;
   }
  }
  const time = message?.info?.currentTime ?? (message?.event === 'timeupdate' ? message?.data?.seconds : undefined);
  if (typeof time !== 'number') return;
  ready.value = true;
  now.value = time;
 }
 onMounted(() => window.addEventListener('message', heard));
 onBeforeUnmount(() => window.removeEventListener('message', heard));

 function jump(item) {
  if (canvas || !hasVideo.value) return;
  const at = item.start;
  now.value = at;
  if (window.matchMedia('(max-width: 899px)').matches) stage.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (file.value && clip.value) {
   clip.value.currentTime = at;
   clip.value.play?.();
   if (!playing.value) timbrrEvent('video_play');
   playing.value = true;
   return;
  }
  if (live.value && ready.value) {
   if (isYouTube.value) {
    tell({ event: 'command', func: 'seekTo', args: [at, true], id: 'nw-tour', channel: 'widget' });
    tell({ event: 'command', func: 'playVideo', args: [], id: 'nw-tour', channel: 'widget' });
   } else if (isVimeo.value) {
    tell({ method: 'setCurrentTime', value: at });
    tell({ method: 'play' });
   }
   return;
  }
  // Not open yet, or not talking: (re)open the player at that time.
  ready.value = false;
  from.value = at;
  play();
 }
 function fileStarted() {
  if (!clip.value) return;
  if (from.value) clip.value.currentTime = from.value;
 }
 // The chapter playing: the last one that has started.
 const current = computed(() => {
  if (now.value < 0) return -1;
  let found = -1;
  chapters.value.forEach((item, place) => {
   if (item.start <= now.value + 0.5) found = place;
  });
  return found;
 });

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
     <div ref="stage" class="nw-tour__stage">
      <iframe
       v-if="live && player"
       ref="frame"
       :src="src"
       :title="label"
       :loading="playing ? undefined : 'lazy'"
       allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
       referrerpolicy="strict-origin-when-cross-origin"
       class="nw-tour__player"
       @load="listen"
      ></iframe>
      <video
       v-else-if="live && file"
       ref="clip"
       :src="file"
       :poster="safeSrc(data.image?.src)"
       :autoplay="playing"
       controls
       playsinline
       preload="metadata"
       class="nw-tour__player"
       @loadedmetadata="fileStarted"
       @timeupdate="now = $event.target.currentTime"
      ></video>
      <template v-else>
       <TbImage :image="data.image" field="image" ratio="16 / 9" sizes="(min-width: 900px) 60vw, 100vw" class="nw-tour__poster" />
       <button v-if="hasVideo || canvas" type="button" class="nw-tour__play" :aria-label="`Play video: ${label}`" @click="play">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
       </button>
       <TbText v-if="shows('video_title', data.video_title)" :data="data" field="video_title" tag="p" class="nw-tour__title" />
       <TbText v-if="shows('length', data.length)" :data="data" field="length" tag="p" class="nw-tour__length" />
      </template>
     </div>
    </div>

    <ol v-if="chapters.length" class="nw-tour__chapters" role="list">
     <li v-for="(item, place) in chapters" :key="item.at">
      <component
       :is="canvas ? 'div' : 'button'"
       :type="canvas ? undefined : 'button'"
       class="nw-tour__chapter"
       :class="{ 'is-on': place === current }"
       :aria-current="place === current ? 'true' : undefined"
       :aria-label="canvas ? undefined : `Play from ${plain(item.time) || '0:00'}: ${plain(item.title)}`"
       @click="jump(item)"
      >
       <span class="nw-tour__number" aria-hidden="true">{{ String(place + 1).padStart(2, '0') }}</span>
       <span class="nw-tour__chapter-words">
        <TbText v-if="shows(`${item.at}.title`, item.title)" :data="data" :field="`${item.at}.title`" tag="span" class="nw-tour__chapter-title" />
        <TbText v-if="shows(`${item.at}.note`, item.note)" :data="data" :field="`${item.at}.note`" tag="span" class="nw-tour__chapter-note" />
       </span>
       <span class="nw-tour__time" aria-hidden="true">{{ plain(item.time) }}</span>
      </component>
     </li>
    </ol>
   </div>
  </div>
 </section>
</template>

<style>
 /* The hard offset shadow is the page's heading color, kept on the block's
    root before a Brand or Dark band repaints the --site-* variables for
    what's inside (site.css, § The look of a block), so it stays charcoal on
    the blue band; on the charcoal band, where it would vanish, the brand color. */
 .nw-tour {
  --nw-tour-drop: clamp(10px, 1.3vw, 18px);
  --nw-tour-shade: var(--site-heading);
 }

 .nw-tour.tb-look--dark {
  --nw-tour-shade: var(--site-accent);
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
  outline: 3px solid var(--site-dark-ink);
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
  font-weight: var(--site-heading-weight);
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
  box-shadow: var(--nw-tour-drop) var(--nw-tour-drop) 0 var(--nw-tour-shade);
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

 /* ── Chapters: the words across the top, the video beside its parts. ── */
 .nw-tour__length {
  position: absolute;
  right: 14px;
  bottom: 14px;
  margin: 0;
  padding: 5px 10px;
  background: var(--site-dark);
  color: var(--site-dark-ink, #fff);
  font-family: var(--site-font-display);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
 }

 .nw-tour--chapters .nw-tour__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: clamp(28px, 3.4vw, 48px);
  align-items: start;
 }

 .nw-tour--chapters .nw-tour__words {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 420px);
  gap: 12px clamp(32px, 4vw, 64px);
  align-items: end;
 }

 .nw-tour--chapters .nw-tour__head {
  display: contents;
 }

 .nw-tour--chapters .nw-tour__head > :not(.nw-tour__intro) {
  grid-column: 1;
 }

 .nw-tour--chapters .nw-tour__intro {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: end;
  margin: 0;
 }

 .nw-tour--chapters .nw-tour__buttons {
  grid-column: 2;
  margin-top: 8px;
 }

 .nw-tour--chapters .nw-tour__stage {
  overflow: visible;
  border: 2px solid var(--site-heading);
  box-shadow: calc(var(--nw-tour-drop) * 0.6) calc(var(--nw-tour-drop) * 0.6) 0 var(--nw-tour-shade);
 }

 .nw-tour--chapters .nw-tour__stage > * {
  overflow: hidden;
 }

 .nw-tour__chapters {
  margin: 0;
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-tour__chapter {
  display: grid;
  grid-template-columns: 2.4em minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  width: 100%;
  margin: 0;
  padding: 13px 16px;
  border: 0;
  border-top: 1px solid var(--site-border);
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms ease, box-shadow 140ms ease;
 }

 div.nw-tour__chapter {
  cursor: default;
 }

 button.nw-tour__chapter:hover,
 .nw-tour__chapter.is-on {
  background: var(--site-bg);
 }

 .nw-tour__chapter.is-on {
  box-shadow: inset 4px 0 0 var(--site-accent);
 }

 .nw-tour__chapter:focus-visible {
  outline: 3px solid var(--site-accent);
  outline-offset: -3px;
 }

 .nw-tour__number {
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
  line-height: 1;
  color: var(--site-heading);
  font-variant-numeric: tabular-nums;
 }

 .nw-tour__chapter-words {
  min-width: 0;
 }

 .nw-tour__chapter-title {
  display: block;
  font-family: var(--site-font-display);
  font-size: 17px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-heading);
 }

 .nw-tour__chapter-note {
  display: block;
  margin-top: 2px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--site-muted);
 }

 .nw-tour__time {
  font-family: var(--site-font-display);
  font-size: 14px;
  font-weight: 600;
  color: var(--site-muted);
  font-variant-numeric: tabular-nums;
 }

 .nw-tour__chapter.is-on .nw-tour__number,
 .nw-tour__chapter.is-on .nw-tour__time {
  color: var(--site-accent);
 }

 @media (max-width: 899px) {
  .nw-tour--chapters .nw-tour__inner,
  .nw-tour--chapters .nw-tour__words {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-tour--chapters .nw-tour__intro,
  .nw-tour--chapters .nw-tour__buttons {
   grid-column: 1;
   grid-row: auto;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-tour__chapter {
   transition: none;
  }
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
