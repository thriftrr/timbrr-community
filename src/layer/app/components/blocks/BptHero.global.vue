<script setup>
 // Bar Pool Tables: the night-felt page head, lit from above.
 //
 // Phones, top to bottom: the rail's sights, eyebrow, the h1 (its last phrase
 // in the italic when Headline, in italic is filled), a line, the button at
 // full width, the photo in its mat (a table's number stamped on its corner,
 // the caption in the mat under it), then up to three numbers: big brass
 // numerals over small labels, a thin felt line between each, hanging from a
 // hairline.
 //
 // From 900px a photo sits beside the words, the numbers under them. On Home
 // the photo hangs 48px over the felt's bottom edge when a block follows
 // (the block keeps that much margin below, so the photo lands on the page's
 // ground and covers nothing). With no photo the words keep one column of a
 // readable measure.
 //
 // Photo shape: 'well' crops to 4:3; 'whole' keeps the photo's own shape and
 // never crops it (a crop zoom kept from before is left out, too).
 //
 // Size: Home is the big hero, Page an inner page's head, Compact the Tables
 // page's (20px above, 24px below). Space above and below, when set, win.
 //
 // Motion (the kit's, where script runs and less motion wasn't asked for):
 // on load the eyebrow rises, then the headline, the body and the button, and
 // the italic phrase fades in a touch after its headline, as the answer. The
 // photo settles from slightly larger, its tag lands like a stamp. The
 // hairline over the numbers draws from the left and each number counts up
 // from 0 once (utils/bpt-motion.js; a year just arrives). A solid button
 // gets a sheen across its brass under the pointer. None of it on the canvas.
 //
 // Background photo: when set, it fills the felt behind everything, the
 // way the room is behind the table: felt-dark on the words' side and along
 // the foot, a little grain and a vignette, so it reads as an old pool hall
 // under the lamps and the words stay readable. It eases in from slightly
 // larger on load. It is decoration, drawn with an empty alt.
 //
 // Nothing empty is drawn: a number with neither value nor label is left out
 // on the site (the canvas keeps it, to type into).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const headingTag = useHeadingTag(); // the page's one h1, or an h2 that looks the same

 const size = computed(() => (['page', 'compact'].includes(props.data.size) ? props.data.size : 'home'));
 const hasPhoto = computed(() => Boolean(safeSrc(props.data.image?.src)));
 const backdrop = computed(() => (safeSrc(props.data.backdrop?.src) ? { ...props.data.backdrop, alt: '' } : null));
 const whole = computed(() => props.data.image_fit === 'whole');
 const photo = computed(() => (whole.value ? { ...props.data.image, zoom: undefined } : props.data.image));
 // The studio's canvas frames each block by its own box, so the photo stays inside it there.
 const hangs = computed(() => size.value === 'home' && hasPhoto.value && !canvas);
 const buttons = computed(() => (props.data.buttons ?? []).flatMap((button, index) => (shows(`buttons.${index}.label`, button.label) ? [index] : [])));
 // The numbers count up once the block has been seen.
 const statList = ref(null);
 let stops = [];
 onMounted(() => {
  const list = statList.value;
  if (canvas || !list || !bptMoves()) return;
  stops.push(
   bptWhenSeen(list.closest('.bpt-k'), () => {
    list.querySelectorAll('.bpt-hero-v').forEach((el, at) => stops.push(bptCountUp(el, { duration: 1200, delay: 450 + at * 110 })));
   }),
  );
 });
 onBeforeUnmount(() => {
  stops.forEach((stop) => stop());
  stops = [];
 });
 const stats = computed(() => (props.data.stats ?? []).flatMap((item, index) => (canvas || hasWords(item.value) || hasWords(item.label) ? [{ item, index }] : [])));
</script>

<template>
 <BptKitBlock tone="felt" pad="none" class="bpt-hero" :class="[`bpt-hero--${size}`, { 'bpt-hero--photo': hasPhoto, 'bpt-hero--hang': hangs, 'bpt-hero--bd': backdrop }]">
  <div v-if="backdrop" class="bpt-hero-bd" aria-hidden="true">
   <TbImage :image="backdrop" field="backdrop" ratio="auto" eager sizes="100vw" />
  </div>
  <div class="bpt-wrap bpt-hero-in">
   <div class="bpt-hero-words">
    <span class="bpt-sights bpt-hero-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
    <component :is="headingTag" class="bpt-h1 bpt-hero-h" data-bpt-rise :style="{ '--i': 1 }"><TbText :data="data" field="headline" /> <TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em bpt-hero-em" /></component>
    <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-lede" multiline data-bpt-rise :style="{ '--i': 3 }" />
    <div v-if="buttons.length" class="bpt-hero-btns" data-bpt-rise :style="{ '--i': 4 }">
     <TbButton v-for="index in buttons" :key="index" :data="data" :field="`buttons.${index}`" />
    </div>
   </div>

   <figure v-if="hasPhoto" class="bpt-well bpt-hero-fig" :class="{ 'bpt-hero-fig--whole': whole }">
    <div class="bpt-hero-ph">
     <TbImage :image="photo" field="image" :ratio="whole ? 'auto' : '4 / 3'" eager sizes="(min-width: 900px) 50vw, 100vw" />
     <TbText v-if="shows('image_tag', data.image_tag)" :data="data" field="image_tag" tag="p" class="bpt-tag bpt-hero-tag" data-bpt-pop :style="{ '--i': 6 }" />
    </div>
    <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="bpt-hero-cap" />
   </figure>

   <ul v-if="stats.length" ref="statList" class="bpt-hero-stats" role="list">
    <li v-for="({ item, index }, at) in stats" :key="index" class="bpt-hero-stat" data-bpt-rise :style="{ '--i': 5 + at }">
     <TbText :data="data" :field="`stats.${index}.value`" tag="p" class="bpt-hero-v" />
     <TbText v-if="shows(`stats.${index}.label`, item.label)" :data="data" :field="`stats.${index}.label`" tag="p" class="bpt-hero-l" />
    </li>
   </ul>
  </div>
 </BptKitBlock>
</template>

<style>
 /* ── Room around it, by size ── */
 .bpt-hero--home {
  --bpt-hero-top: 32px;
  --bpt-hero-bottom: var(--bpt-space);
 }

 .bpt-hero--page {
  --bpt-hero-top: 28px;
  --bpt-hero-bottom: 36px;
 }

 .bpt-hero--compact {
  --bpt-hero-top: 20px;
  --bpt-hero-bottom: 24px;
 }

 .bpt-k.bpt-hero {
  --bpt-hero-pad-bottom: var(--site-space-below, var(--bpt-hero-bottom));
  padding-block: var(--site-space-above, var(--bpt-hero-top)) var(--bpt-hero-pad-bottom);
 }

 /* ── Phones: one column, in reading order ── */
 .bpt-hero-in {
  display: flex;
  flex-direction: column;
  gap: 32px;
 }

 .bpt-hero-words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  min-width: 0;
 }

 .bpt-hero--page .bpt-hero-words,
 .bpt-hero--compact .bpt-hero-words {
  gap: 10px;
 }

 .bpt-hero-sights {
  margin-bottom: 4px;
 }

 .bpt-hero--compact .bpt-hero-sights {
  margin-bottom: 2px;
 }

 .bpt-hero-h {
  max-width: 100%;
  overflow-wrap: break-word;
 }

 .bpt-hero-btns {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  gap: 12px;
  margin-top: 8px;
 }

 .bpt-hero--page .bpt-hero-btns,
 .bpt-hero--compact .bpt-hero-btns {
  margin-top: 10px;
 }

 .bpt-hero-btns .tb-button {
  justify-content: center;
  min-height: 52px;
  padding-block: 0;
  padding-inline: 24px;
  font-size: var(--bpt-t-base);
  line-height: 1;
 }

 /* ── The photo: a print in its mat, the caption on the mat's lower edge ── */
 .bpt-hero-fig {
  margin: 0;
  min-width: 0;
 }

 .bpt-hero-ph {
  position: relative;
 }

 .bpt-hero-ph .tb-image {
  height: auto;
  object-fit: cover;
  background-color: var(--bpt-felt-raised);
 }

 .bpt-hero-fig--whole .bpt-hero-ph .tb-image {
  object-fit: contain;
 }

 /* A table's number, stamped on the photo's top corner. */
 .bpt-hero .bpt-hero-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  max-width: calc(100% - 24px);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  background: var(--bpt-felt);
  border-color: var(--bpt-felt-line);
  color: var(--bpt-felt-ink);
 }

 .bpt-hero-cap {
  padding: 12px 8px 7px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-felt-muted);
 }

 /* ── The numbers: brass numerals hanging from a hairline, a felt line
    between each ── */
 .bpt-hero-stats {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  position: relative;
  margin: 0;
  padding: 1px 0 0;
  list-style: none;
 }

 /* The hairline the numbers hang from: its own piece, so it can draw in. */
 .bpt-hero-stats::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 1px;
  background: var(--bpt-felt-line);
  transform-origin: left center;
 }

 .bpt-hero-stat {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 20px 12px 2px;
 }

 .bpt-hero-stat:first-child {
  padding-left: 0;
 }

 .bpt-hero-stat:last-child {
  padding-right: 0;
 }

 .bpt-hero-stat + .bpt-hero-stat {
  border-left: 1px solid var(--bpt-felt-line);
 }

 .bpt-hero-v {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(clamp(30px, 8.6vw, 46px) * var(--site-heading-scale));
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 0.95;
  letter-spacing: -0.03em;
  color: var(--bpt-brass);
  overflow-wrap: break-word;
 }

 .bpt-hero-l {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.35;
  color: var(--bpt-felt-muted);
  overflow-wrap: break-word;
 }

 /* ── Motion: what the kit's marks don't cover ── */
 /* The italic phrase: after its headline, as the answer. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-hero-em {
  opacity: 0;
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-hero-em {
  transition: opacity 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.55s;
 }

 /* The photo settles from slightly larger. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-hero-fig {
  opacity: 0;
  transform: scale(1.045);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-hero-fig {
  transition:
   opacity 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s,
   transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s;
 }

 /* The hairline draws from the left, under the numbers as they rise. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-hero-stats::before {
  transform: scaleX(0);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-hero-stats::before {
  transition: transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.4s;
 }

 /* A sheen crosses a solid button's brass under the pointer. */
 @media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .bpt-hero-btns .tb-button--solid {
   overflow: hidden;
  }

  .bpt-hero-btns .tb-button--solid::before {
   content: '';
   position: absolute;
   inset: 0;
   background: linear-gradient(105deg, transparent 35%, color-mix(in srgb, var(--bpt-felt-ink) 55%, transparent) 50%, transparent 65%);
   transform: translateX(-110%);
   pointer-events: none;
  }

  .bpt-hero-btns .tb-button--solid:hover::before {
   transform: translateX(110%);
   transition: transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-hero-em,
  .bpt-k .bpt-hero-fig,
  .bpt-k .bpt-hero-stats::before {
   transition: none;
  }
 }

 /* ── From 900px ── */
 @media (min-width: 900px) {
  .bpt-hero--home {
   --bpt-hero-top: clamp(56px, 7vw, 96px);
  }

  .bpt-hero--page {
   --bpt-hero-top: 48px;
   --bpt-hero-bottom: 56px;
  }

  .bpt-hero--compact {
   --bpt-hero-top: 32px;
   --bpt-hero-bottom: 36px;
  }

  /* No photo: one column of a readable measure, set left on the page's line. */
  .bpt-hero-in {
   gap: 44px;
  }

  .bpt-hero-words,
  .bpt-hero-stats {
   max-width: 800px;
  }

  .bpt-hero-words {
   gap: 20px;
  }

  .bpt-hero--page .bpt-hero-words,
  .bpt-hero--compact .bpt-hero-words {
   gap: 12px;
  }

  .bpt-hero-sights {
   margin-bottom: 8px;
  }

  .bpt-hero-btns {
   flex-direction: row;
   flex-wrap: wrap;
   align-self: auto;
   margin-top: 12px;
  }

  .bpt-hero-stats {
   width: 100%;
  }

  .bpt-hero-stat {
   padding: 24px 24px 2px;
  }

  .bpt-hero-v {
   font-size: var(--bpt-t-3xl);
  }

  /* A photo: words on the left with the numbers under them, the photo on
     the right, its foot level with theirs. */
  .bpt-hero--photo .bpt-hero-in {
   display: grid;
   grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
   grid-template-rows: auto 1fr;
   grid-template-areas:
    'words photo'
    'stats photo';
   column-gap: clamp(40px, 5vw, 80px);
   row-gap: 48px;
  }

  .bpt-hero--photo .bpt-hero-words {
   grid-area: words;
   align-self: start;
   max-width: none;
  }

  .bpt-hero--photo .bpt-hero-fig {
   grid-area: photo;
   align-self: end;
  }

  .bpt-hero--photo .bpt-hero-stats {
   grid-area: stats;
   align-self: end;
   max-width: none;
  }

  /* An inner page's head: the photo is level with the words' middle. */
  .bpt-hero--page.bpt-hero--photo .bpt-hero-fig,
  .bpt-hero--compact.bpt-hero--photo .bpt-hero-fig {
   align-self: center;
  }

  /* A photo and no numbers: the words take the whole left side. */
  .bpt-hero--photo .bpt-hero-words:nth-last-child(2) {
   grid-row: 1 / -1;
   align-self: center;
  }

  /* Beside a photo the numbers step down a size, under the headline's. */
  .bpt-hero--photo .bpt-hero-v {
   font-size: var(--bpt-t-2xl);
  }

  .bpt-hero-cap {
   padding: 14px 10px 9px;
  }

  /* Home, a photo and a block after it: a poster. The photo hangs over the
     felt's bottom edge by --bpt-hero-hang; the block keeps that much margin
     below, so the photo lands on the page's ground and covers nothing. */
  .bpt-hero--hang:not(:last-child) {
   --bpt-hero-hang: 48px;
   --bpt-hero-bottom: clamp(48px, 5vw, 72px);
   margin-bottom: var(--bpt-hero-hang);
  }

  .bpt-hero--hang:not(:last-child) .bpt-hero-fig {
   position: relative;
   z-index: 1;
   margin-bottom: calc(-1 * (var(--bpt-hero-pad-bottom) + var(--bpt-hero-hang)));
  }
 }
 /* ── The background photo: the room behind the table ── */
 .bpt-hero--bd {
  position: relative;
  isolation: isolate;
 }

 .bpt-hero--bd .bpt-hero-in {
  position: relative;
  z-index: 1;
 }

 /* Phones: the room is a band across the top that fades into the felt,
    the words below it; a wide photo stays sharp that way. */
 .bpt-hero--bd {
  --bpt-hero-bd-band: clamp(220px, 62vw, 320px);
 }

 .bpt-hero--bd.bpt-k.bpt-hero {
  padding-top: calc(var(--bpt-hero-bd-band) - 56px);
 }

 .bpt-hero-bd {
  position: absolute;
  inset: 0 0 auto;
  height: var(--bpt-hero-bd-band);
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
 }

 .bpt-hero-bd .tb-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 40% 60%;
  filter: saturate(0.9) contrast(1.06);
 }

 /* Felt-dark where the words are and along the foot, so they read; a
    vignette at the corners and a fine grain over it, like an old print. */
 .bpt-hero-bd::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
   radial-gradient(140% 110% at 70% 40%, transparent 45%, color-mix(in srgb, var(--bpt-felt) 70%, transparent) 100%),
   linear-gradient(180deg, color-mix(in srgb, var(--bpt-felt) 25%, transparent) 0%, color-mix(in srgb, var(--bpt-felt) 10%, transparent) 35%, color-mix(in srgb, var(--bpt-felt) 70%, transparent) 72%, var(--bpt-felt) 100%),
   url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
 }

 .bpt-js .bpt-k:not(.bpt-in) .bpt-hero-bd .tb-image {
  transform: scale(1.06);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-hero-bd .tb-image {
  transition: transform 2.6s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-hero-bd .tb-image {
   transition: none;
  }
 }

 @media (min-width: 900px) {
  /* Wide: the photo fills the whole head; the words sit on the dark left
     and the room opens up to the right. */
  .bpt-hero--bd.bpt-k.bpt-hero {
   padding-top: var(--site-space-above, var(--bpt-hero-top));
  }

  .bpt-hero-bd {
   inset: 0;
   height: auto;
  }

  .bpt-hero-bd .tb-image {
   object-position: 62% 55%;
  }

  .bpt-hero-bd::after {
   background:
    radial-gradient(120% 120% at 78% 35%, transparent 40%, color-mix(in srgb, var(--bpt-felt) 65%, transparent) 100%),
    linear-gradient(90deg, color-mix(in srgb, var(--bpt-felt) 94%, transparent) 0%, color-mix(in srgb, var(--bpt-felt) 80%, transparent) 38%, color-mix(in srgb, var(--bpt-felt) 30%, transparent) 72%, color-mix(in srgb, var(--bpt-felt) 18%, transparent) 100%),
    linear-gradient(180deg, transparent 55%, var(--bpt-felt) 100%),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  .bpt-hero--home.bpt-hero--bd:not(.bpt-hero--photo) {
   --bpt-hero-top: clamp(88px, 10vw, 140px);
   --bpt-hero-bottom: clamp(72px, 8vw, 112px);
  }
 }
</style>
