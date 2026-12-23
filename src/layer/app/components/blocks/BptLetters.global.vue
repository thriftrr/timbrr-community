<script setup>
 // Bar Pool Tables' letters (blocks/bpt_letters.js). What customers wrote,
 // drawn as letters, not quote cards: each a sheet of paper on the page with
 // its opening sentence as the bold first line, the rest under it, a short
 // rule, then the signature in the italic and a postmark beside it.
 //
 // One letter can be set large on night felt (over the sheets, or under
 // them): a drawn opening quote mark in brass, the sentence in display type.
 // A photo, matted, sits among the sheets after the first letter.
 //
 // A phone gets one column. From 900px the sheets fall into two columns as
 // CSS columns, so letters of different lengths sit like notes pinned up,
 // not like a grid; the large letter always spans the full width.
 //
 // On the site a letter with no words is left out; in the studio's editor
 // every one shows, so a new one can be typed into.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const has = (value) => String(value ?? '').trim().length > 0;
 const letters = computed(() => (props.data.letters ?? []).map((letter, index) => ({ letter, index })).filter(({ letter }) => canvas || has(letter.lead) || has(letter.body)));
 const photo = computed(() => Boolean(safeSrc(props.data.image?.src)));

 const featureAt = computed(() => (['bottom', 'none'].includes(props.data.feature_at) ? props.data.feature_at : 'top'));
 const feature = computed(() => props.data.feature ?? {});
 const hasFeature = computed(() => featureAt.value !== 'none' && (Boolean(canvas) || has(feature.value.lead) || has(feature.value.body)));
 // The block's parts, in the order they're read.
 const parts = computed(() => {
  const sheets = letters.value.length || photo.value ? ['sheets'] : [];
  if (!hasFeature.value) return sheets;
  return featureAt.value === 'bottom' ? [...sheets, 'feature'] : ['feature', ...sheets];
 });
 // What's on the wall: the letters, with the photo after the first of them.
 const cells = computed(() => {
  const all = letters.value.map((entry) => ({ kind: 'letter', ...entry }));
  if (photo.value) all.splice(Math.min(1, all.length), 0, { kind: 'photo' });
  return all;
 });
 // One thing on the wall has no second column to fall into.
 const alone = computed(() => cells.value.length < 2);

 // ── Arriving (the kit's .bpt-in, bpt/KitBlock.vue) ──
 // The large letter rises, its quote mark pops, the sentence rises a beat
 // later, then the name is written in from the left and the postmark is
 // stamped. The sheets are laid down one after another, each a degree or
 // two askew until it settles. Whichever part is first on the page goes
 // first: `--i` is each piece's place in that order.
 const featureFirst = computed(() => parts.value[0] === 'feature');
 const featureStep = computed(() => (featureFirst.value ? 0 : Math.min(cells.value.length, 4) + 1));
 const sheetStep = (at) => Math.min(at, 7) + (featureFirst.value && hasFeature.value ? 4 : 0);
 // Left a little, right a little, never the same twice running.
 const TILTS = [-1.6, 1.2, -1, 1.8];
 const tilt = (at) => `${TILTS[at % TILTS.length]}deg`;

 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
 const moreHref = computed(() => safeHref(props.data.more_to));
</script>

<template>
 <BptKitBlock class="bpt-lt">
  <div class="bpt-wrap">
   <header v-if="hasHead" class="bpt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="hasHeadline" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </header>

   <div class="bpt-lt-parts">
    <template v-for="part in parts" :key="part">
     <!-- The large letter, on night felt -->
     <figure v-if="part === 'feature'" data-bpt-rise class="bpt-lt-feat bpt-felt" :style="{ '--i': featureStep }">
      <svg data-bpt-pop class="bpt-lt-feat__mark" viewBox="0 0 64 48" aria-hidden="true" :style="{ '--i': featureStep + 1 }">
       <path d="M4 48V30C4 13 12 3 27 0l2 8c-8 3-11 8-11 14h11v26z" fill="currentColor" />
       <path d="M37 48V30C37 13 45 3 60 0l2 8c-8 3-11 8-11 14h11v26z" fill="currentColor" />
      </svg>
      <div class="bpt-lt-feat__words">
       <blockquote class="bpt-lt-feat__quote">
        <TbText v-if="shows('feature.lead', feature.lead)" data-bpt-rise :data="data" field="feature.lead" tag="p" class="bpt-lt-feat__lead" multiline :style="{ '--i': featureStep + 3 }" />
        <TbText v-if="shows('feature.body', feature.body)" data-bpt-rise :data="data" field="feature.body" tag="p" class="bpt-lt-feat__body" multiline :style="{ '--i': featureStep + 4 }" />
       </blockquote>
       <figcaption v-if="shows('feature.name', feature.name) || shows('feature.place', feature.place)" class="bpt-lt-feat__sign" :style="{ '--i': featureStep + 4 }">
        <TbText v-if="shows('feature.name', feature.name)" :data="data" field="feature.name" class="bpt-lt-name" />
        <TbText v-if="shows('feature.place', feature.place)" data-bpt-pop :data="data" field="feature.place" class="bpt-tag bpt-lt-post" />
       </figcaption>
      </div>
     </figure>

     <!-- The sheets -->
     <!-- Each cell is Timbrr's own item (data-motion-item); what arrives
          by the kit is inside it, so the two never move one element. -->
     <div v-else class="bpt-lt-sheets" :class="{ 'bpt-lt-sheets--alone': alone }">
      <div v-for="(cell, at) in cells" :key="cell.kind === 'photo' ? 'photo' : cell.index" data-motion-item class="bpt-lt-cell" :style="{ '--i': sheetStep(at), '--bpt-lt-tilt': tilt(at) }">
       <figure v-if="cell.kind === 'photo'" data-bpt-rise class="bpt-lt-photo">
        <div class="bpt-well"><TbImage :image="data.image" field="image" ratio="4 / 3" sizes="(min-width: 900px) 560px, 100vw" /></div>
        <figcaption v-if="shows('caption', data.caption)"><TbText :data="data" field="caption" /></figcaption>
       </figure>
       <div v-else class="bpt-lt-lay">
        <figure class="bpt-lt-sheet">
         <blockquote class="bpt-lt-sheet__quote">
          <TbText v-if="shows(`letters.${cell.index}.lead`, cell.letter.lead)" :data="data" :field="`letters.${cell.index}.lead`" tag="p" class="bpt-lt-sheet__lead" multiline />
          <TbText v-if="shows(`letters.${cell.index}.body`, cell.letter.body)" :data="data" :field="`letters.${cell.index}.body`" tag="p" class="bpt-lt-sheet__body" multiline />
         </blockquote>
         <figcaption v-if="shows(`letters.${cell.index}.name`, cell.letter.name) || shows(`letters.${cell.index}.place`, cell.letter.place)" class="bpt-lt-sheet__sign">
          <TbText v-if="shows(`letters.${cell.index}.name`, cell.letter.name)" :data="data" :field="`letters.${cell.index}.name`" class="bpt-lt-name" />
          <TbText v-if="shows(`letters.${cell.index}.place`, cell.letter.place)" data-bpt-pop :data="data" :field="`letters.${cell.index}.place`" class="bpt-tag bpt-lt-post" />
         </figcaption>
        </figure>
       </div>
      </div>
     </div>
    </template>
   </div>

   <p v-if="shows('more_label', data.more_label)" class="bpt-lt-more">
    <a :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
   </p>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-lt-parts {
  display: flex;
  flex-direction: column;
  gap: 20px;
 }

 .bpt-lt-parts figure,
 .bpt-lt-parts blockquote {
  margin: 0;
 }

 /* ── The signature and its postmark, shared by both kinds of letter ── */
 .bpt-lt-name {
  font-family: var(--site-font-display);
  font-style: italic;
  font-weight: 500;
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
  overflow-wrap: anywhere;
 }

 /* A long town wraps inside its stamp; it never pushes the sheet wider. */
 .bpt .bpt-lt-post {
  flex: 0 1 auto;
  height: auto;
  min-height: 26px;
  padding-block: 5px;
  line-height: 1.25;
  white-space: normal;
  color: var(--bpt-muted);
 }

 /* ── The large letter ── */
 .bpt-lt-feat {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 32px 24px 28px;
  border-radius: var(--bpt-r-card);
 }

 .bpt-lt-feat__mark {
  display: block;
  flex: none;
  width: 48px;
  height: 36px;
  color: var(--bpt-brass);
 }

 .bpt-lt-feat__words {
  display: flex;
  flex-direction: column;
  gap: 28px;
  min-width: 0;
 }

 .bpt-lt-feat__quote {
  display: flex;
  flex-direction: column;
  gap: 16px;
 }

 .bpt-lt-feat__lead {
  margin: 0;
  max-width: 26ch;
  text-wrap: balance;
  hyphens: manual;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(clamp(30px, 4.4vw, 54px) * var(--site-heading-scale));
  line-height: 1.08;
  letter-spacing: -0.022em;
  color: var(--bpt-felt-ink);
  text-wrap: balance;
  white-space: pre-line;
  overflow-wrap: break-word;
 }

 .bpt-lt-feat__body {
  margin: 0;
  max-width: 58ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.6;
  color: var(--bpt-felt-muted);
  white-space: pre-line;
 }

 .bpt-lt-feat__sign {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  padding-top: 20px;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-lt-feat .bpt-lt-name {
  font-size: var(--bpt-t-xl);
  color: var(--bpt-felt-ink);
 }

 .bpt .bpt-lt-feat .bpt-lt-post {
  color: var(--bpt-felt-ink);
 }

 /* ── The sheets: paper on the page ── */
 .bpt-lt-sheets {
  display: flex;
  flex-direction: column;
  gap: 16px;
 }

 .bpt-lt-sheet {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 28px 24px 24px;
  background: var(--bpt-card);
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-thumb);
  box-shadow: 0 1px 0 var(--bpt-line);
 }

 .bpt-lt-sheet__quote {
  display: flex;
  flex-direction: column;
  gap: 12px;
 }

 .bpt-lt-sheet__lead {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: calc(22px * var(--site-heading-scale));
  line-height: 1.22;
  letter-spacing: -0.012em;
  color: var(--bpt-heading);
  text-wrap: balance;
  white-space: pre-line;
  overflow-wrap: break-word;
 }

 .bpt-lt-sheet__body {
  margin: 0;
  max-width: 62ch;
  font-size: var(--bpt-t-base);
  line-height: 1.6;
  color: var(--bpt-body);
  white-space: pre-line;
  overflow-wrap: break-word;
 }

 /* A short rule, then the name with its postmark on the same line. */
 .bpt-lt-sheet__sign {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding-top: 20px;
 }

 .bpt-lt-sheet__sign::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 40px;
  height: 2px;
  background: var(--bpt-accent);
 }

 /* ── The photo among them ── */
 .bpt-lt-photo {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .bpt-lt-photo figcaption {
  padding-inline: 6px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 .bpt-lt-more {
  margin: clamp(16px, 2.4vw, 28px) 0 0;
 }

 /* ── Arriving ──
    The kit moves what's marked data-bpt-rise and data-bpt-pop; these are
    the letters' own. Nothing here is hidden without script, or for a
    visitor who asked for less motion (the kit sets .bpt-js for neither). */

 /* A sheet laid down by hand: it comes up a little askew and settles square. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-lt-lay {
  opacity: 0;
  transform: translateY(26px) rotate(var(--bpt-lt-tilt, -1.5deg));
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-lt-lay {
  transition:
   opacity 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 110ms),
   transform 1s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 110ms);
 }

 /* The name, written in from the left. The clip reaches past the box at
    rest so the italic's overhang is never cut. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-lt-name {
  opacity: 0;
  clip-path: inset(-0.3em 100% -0.3em -0.2em);
  animation: bpt-lt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-lt-name {
  clip-path: inset(-0.3em -0.4em -0.3em -0.2em);
  transition:
   opacity 0.3s ease calc(var(--i, 0) * 110ms + 380ms),
   clip-path 0.9s cubic-bezier(0.3, 0.6, 0.2, 1) calc(var(--i, 0) * 110ms + 380ms);
 }

 /* The postmark, stamped once the name is down: a smaller turn than the
    kit's, as a stamp comes down nearly straight. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-lt-post[data-bpt-pop] {
  transform: scale(1.35) rotate(-7deg);
 }

 .bpt-js .bpt-k .bpt-lt-post[data-bpt-pop] {
  transition:
   opacity 0.25s ease calc(var(--i, 0) * 110ms + 900ms),
   transform 0.6s cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--i, 0) * 110ms + 900ms);
 }

 @keyframes bpt-lt-failsafe {
  to {
   opacity: 1;
   clip-path: inset(-0.3em -0.4em -0.3em -0.2em);
  }
 }

 /* Under the pointer a sheet lifts off the page a little. */
 @media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .bpt-lt-sheet {
   transition:
    transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
    box-shadow 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-lt-sheet:hover {
   transform: translateY(-4px);
   box-shadow:
    0 1px 0 var(--bpt-line),
    0 14px 28px -18px color-mix(in srgb, var(--bpt-heading) 45%, transparent);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k .bpt-lt-lay,
  .bpt-k .bpt-lt-name,
  .bpt-k .bpt-lt-post[data-bpt-pop] {
   transition: none;
  }
 }

 /* ── With room ── */
 @media (min-width: 900px) {
  .bpt-lt-parts {
   gap: 28px;
  }

  /* The quote mark stands in its own column, the words beside it. */
  .bpt-lt-feat {
   display: grid;
   grid-template-columns: auto minmax(0, 1fr);
   gap: 40px;
   align-items: start;
   padding: 64px 72px 56px 56px;
  }

  .bpt-lt-feat__mark {
   width: 88px;
   height: 66px;
   margin-top: 6px;
  }

  .bpt-lt-feat__words {
   gap: 40px;
  }

  .bpt-lt-feat__sign {
   padding-top: 24px;
  }

  /* Two columns the sheets fall into, each as long as its letter. The
     gap between sheets is a margin, since columns have no row gap. */
  .bpt-lt-sheets {
   display: block;
   columns: 2;
   column-gap: 28px;
   margin-bottom: -28px;
  }

  .bpt-lt-cell {
   break-inside: avoid;
   margin-bottom: 28px;
  }

  .bpt-lt-sheets--alone {
   columns: 1;
   max-width: 44rem;
  }

  .bpt-lt-sheet {
   padding: 40px 40px 32px;
  }

  .bpt-lt-sheet__lead {
   font-size: calc(24px * var(--site-heading-scale));
  }
 }
</style>
