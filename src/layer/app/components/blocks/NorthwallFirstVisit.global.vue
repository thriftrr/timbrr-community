<script setup>
 // North Wall's "Your first visit": what a newcomer does, in order. A few
 // words and one button beside numbered steps, each an optional small "when"
 // over a title and a sentence. Four looks:
 //
 // - Route: the steps hang down a dashed rope as holds, one color, the
 //   number (or icon) on each.
 // - Cards: the gym's framed tiles with the hard offset shadow.
 // - List: ruled rows, a two-digit number beside each.
 // - Timeline: the steps across, a node for each on a dashed line. The words
 //   always go above it, and the note and button in a row under it.
 //
 // Side by side puts the words beside the steps, Stacked above. With a
 // picture puts the Picture on one side (the note pinned to its corner) and
 // the words, the steps and the button on the other; with no picture on the
 // site it falls back to Side by side. On a phone it all stacks.
 //
 // One call to action: only the first button is drawn (a block saved before
 // may hold two), and a link to another site opens in a new tab. Nothing is
 // drawn that has nothing in it: a step with no title and no body, a button
 // with no label, an empty note. The numbers count the steps that are drawn.
 // With nothing at all the block is hidden on the site (the canvas says what
 // to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const LOOKS = ['route', 'cards', 'list', 'timeline'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'cards'));
 const icons = computed(() => props.data.marker === 'icons');

 // The steps to draw, each by its place in the data. On the canvas every
 // step stays, so an empty one can be typed into.
 const steps = computed(() =>
  (props.data.steps ?? []).flatMap((step, index) => (canvas || hasWords(step.title) || hasWords(step.body) ? [{ ...step, at: `steps.${index}` }] : [])),
 );
 // A key of the shared button icons, or an icon carried with its paths.
 const iconPaths = (step) => (icons.value ? (Array.isArray(step.icon?.paths) ? step.icon.paths : BUTTON_ICONS[step.icon]) : null) ?? null;
 const numeral = (place) => (look.value === 'list' ? String(place + 1).padStart(2, '0') : String(place + 1));

 // The one button, if it has a label.
 const button = computed(() => shows('buttons.0.label', props.data.buttons?.[0]?.label));
 const hasNote = computed(() => shows('note', props.data.note));
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('intro', props.data.intro));
 const nothing = computed(() => !hasHead.value && !button.value && !steps.value.length && !hasNote.value);

 // How the parts sit. A picture only counts when there is one (or on the
 // canvas, where its empty frame invites one).
 const picture = computed(() => props.data.layout === 'picture' && (canvas || Boolean(props.data.image?.src)));
 const arrangement = computed(() => {
  if (picture.value) return 'picture';
  if (look.value === 'timeline' || props.data.layout === 'stacked' || !hasHead.value) return 'stacked';
  return 'side';
 });
 // With a picture and in a Timeline the button closes the block, after the
 // steps; otherwise it sits under the words.
 const buttonAfter = computed(() => arrangement.value === 'picture' || look.value === 'timeline');
 const noteOnPicture = computed(() => arrangement.value === 'picture' && hasNote.value);
 const noteInFoot = computed(() => look.value === 'timeline' && !picture.value && hasNote.value);
 const noteUnderSteps = computed(() => hasNote.value && !noteOnPicture.value && !noteInFoot.value);

 // Three hand-drawn hold outlines, taken in turn, so the rope doesn't look
 // stamped. One color for all of them.
 const HOLDS = [
  'M38 3c14 1 29 9 31 24 2 13-5 27-17 36-11 8-27 8-38 0C4 55 1 41 4 29 8 13 23 2 38 3z',
  'M33 2c16-1 33 8 36 23 3 14-3 30-17 39-13 8-31 7-42-3C1 52-1 37 4 25 9 11 20 3 33 2z',
  'M40 4c13 3 27 12 28 27 1 14-8 28-21 34-12 6-28 4-37-6C1 50 1 35 6 23 12 10 26 1 40 4z',
 ];
</script>

<template>
 <section
  class="tb-section nw-fv"
  :class="[`nw-fv--${look}`, `nw-fv--${arrangement}`, `nw-fv--${Math.max(1, Math.min(4, steps.length))}`]"
  :hidden="nothing && !canvas ? true : undefined"
 >
  <div class="tb-wrap">
   <p v-if="nothing" class="nw-fv__hint">Add a headline, or a step.</p>
   <div v-else class="nw-fv__inner">
    <div v-if="arrangement === 'picture'" class="nw-fv__picture">
     <TbImage :image="data.image" field="image" ratio="4 / 5" sizes="(min-width: 960px) 520px, 100vw" class="nw-fv__photo" />
     <TbText v-if="noteOnPicture" :data="data" field="note" tag="p" class="nw-fv__pinned" />
    </div>

    <div class="nw-fv__content">
     <div v-if="hasHead || (button && !buttonAfter)" class="nw-fv__words">
      <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-fv__headline" />
      <TbText v-if="shows('intro', data.intro)" :data="data" field="intro" tag="p" class="nw-fv__intro" />
      <div v-if="button && !buttonAfter" class="tb-buttons nw-fv__buttons">
       <TbButton :data="data" field="buttons.0" offsite-new-tab />
      </div>
     </div>

     <div v-if="steps.length || noteUnderSteps" class="nw-fv__main">
      <ol v-if="steps.length" class="nw-fv__steps" role="list">
       <li v-for="(step, place) in steps" :key="step.at" class="nw-fv__step">
        <span class="nw-fv__marker" aria-hidden="true">
         <svg v-if="look === 'route'" class="nw-fv__hold" viewBox="0 0 72 72"><path :d="HOLDS[place % HOLDS.length]" /></svg>
         <svg v-if="iconPaths(step)" class="nw-fv__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path v-for="d in iconPaths(step)" :key="d" :d="d" />
         </svg>
         <span v-else class="nw-fv__number">{{ numeral(place) }}</span>
        </span>
        <div class="nw-fv__copy">
         <TbText v-if="shows(`${step.at}.when`, step.when)" :data="data" :field="`${step.at}.when`" tag="p" class="nw-fv__when" />
         <TbText v-if="shows(`${step.at}.title`, step.title)" :data="data" :field="`${step.at}.title`" tag="h3" class="nw-fv__title" />
         <TbText v-if="shows(`${step.at}.body`, step.body)" :data="data" :field="`${step.at}.body`" tag="p" class="nw-fv__body" />
        </div>
       </li>
      </ol>
      <TbText v-if="noteUnderSteps" :data="data" field="note" tag="p" class="nw-fv__note" />
     </div>

     <div v-if="buttonAfter && (button || noteInFoot)" class="nw-fv__foot">
      <TbText v-if="noteInFoot" :data="data" field="note" tag="p" class="nw-fv__footnote" />
      <div v-if="button" class="tb-buttons nw-fv__buttons">
       <TbButton :data="data" field="buttons.0" offsite-new-tab />
      </div>
     </div>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark
    band repaints the --site-* variables for what's inside (site.css, § The
    look of a block). Cards and the picture's frame keep them, so they stay
    paper on any band; the hard offset shadow is the page's heading color (as
    northwall_prices_visit). Route, List and Timeline take the band's. */
 .nw-fv {
  --nw-fv-paper: var(--site-bg);
  --nw-fv-ink: var(--site-heading);
  --nw-fv-body: var(--site-body);
  --nw-fv-edge: var(--site-eyebrow);
  --nw-fv-drop: var(--nw-fv-ink);
  --nw-fv-shadow: 5px 5px 0 var(--nw-fv-drop);
  --nw-fv-mark: 72px;
  --nw-fv-gap: clamp(28px, 3vw, 48px);
 }

 /* On the charcoal band a charcoal shadow would vanish: the brand color. */
 .nw-fv.tb-look--dark {
  --nw-fv-drop: var(--site-accent);
 }

 .nw-fv[hidden] {
  display: none;
 }

 /* ── How the parts sit ── */
 .nw-fv__inner,
 .nw-fv__content {
  display: grid;
  gap: clamp(32px, 5vw, 64px);
  align-items: start;
 }

 .nw-fv__content {
  min-width: 0;
 }

 .nw-fv--side .nw-fv__content {
  grid-template-columns: minmax(0, 400px) minmax(0, 1fr);
  column-gap: clamp(40px, 7vw, 104px);
 }

 .nw-fv--picture .nw-fv__inner {
  grid-template-columns: minmax(0, 520px) minmax(0, 1fr);
  column-gap: clamp(40px, 7vw, 96px);
  align-items: center;
 }

 .nw-fv--picture .nw-fv__content {
  gap: clamp(26px, 3vw, 34px);
 }

 /* ── The words ── */
 .nw-fv__words {
  overflow-wrap: break-word;
 }

 .nw-fv--stacked .nw-fv__words {
  max-width: 680px;
 }

 .nw-fv--timeline .nw-fv__words {
  margin-inline: auto;
  text-align: center;
 }

 .nw-fv__words > :first-child {
  margin-top: 0;
 }

 .nw-fv__headline {
  font-size: calc(clamp(34px, 4.6vw, 60px) * var(--site-heading-scale));
  text-wrap: balance;
 }

 .nw-fv__intro {
  margin: 18px 0 0;
  font-size: clamp(16px, 0.5vw + 14.5px, 19px);
  line-height: 1.6;
  color: var(--site-body);
  white-space: pre-line;
 }

 .nw-fv__buttons {
  margin-top: 30px;
 }

 /* ── The steps, whatever the look ── */
 .nw-fv__main {
  min-width: 0;
 }

 .nw-fv__steps {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-fv__step {
  position: relative;
  overflow-wrap: break-word;
 }

 .nw-fv__marker {
  position: relative;
  display: grid;
  place-items: center;
  flex-shrink: 0;
 }

 .nw-fv__number {
  position: relative;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  line-height: 1;
  letter-spacing: -0.03em;
 }

 .nw-fv__icon {
  position: relative;
  width: 45%;
  height: 45%;
 }

 .nw-fv__when {
  margin: 0 0 4px;
  font-family: var(--site-font-display);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-eyebrow);
 }

 .nw-fv__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(19px, 0.6vw + 16px, 24px);
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--site-heading);
 }

 .nw-fv__body {
  margin: 8px 0 0;
  max-width: 34em;
  font-size: clamp(15px, 0.2vw + 14.5px, 16.5px);
  line-height: 1.55;
  color: var(--site-body);
  white-space: pre-line;
 }

 .nw-fv__note {
  margin: clamp(26px, 3vw, 36px) 0 0;
  max-width: 620px;
  border-left: 3px solid var(--site-eyebrow);
  padding-left: 14px;
  font-size: 15px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-fv__main > .nw-fv__note:first-child {
  margin-top: 0;
 }

 .nw-fv__hint {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 /* ── Route: holds down a dashed rope, all one color ── */
 .nw-fv--route .nw-fv__step {
  display: grid;
  grid-template-columns: var(--nw-fv-mark) minmax(0, 1fr);
  column-gap: clamp(18px, 2vw, 28px);
  padding-bottom: clamp(28px, 3vw, 40px);
 }

 .nw-fv--route .nw-fv__step:last-child {
  padding-bottom: 0;
 }

 .nw-fv--route .nw-fv__step:not(:last-child)::before {
  content: '';
  position: absolute;
  top: calc(var(--nw-fv-mark) - 6px);
  bottom: -4px;
  left: calc(var(--nw-fv-mark) / 2 - 1.5px);
  border-left: 3px dashed var(--site-border);
 }

 .nw-fv--route .nw-fv__marker {
  width: var(--nw-fv-mark);
  height: var(--nw-fv-mark);
  color: var(--site-bg);
 }

 .nw-fv--route .nw-fv__hold {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: var(--site-heading);
 }

 .nw-fv--route .nw-fv__number {
  font-size: calc(var(--nw-fv-mark) * 0.39);
 }

 .nw-fv--route .nw-fv__copy {
  padding-top: 6px;
 }

 .nw-fv--route .nw-fv__note {
  margin-left: calc(var(--nw-fv-mark) + clamp(18px, 2vw, 28px));
 }

 /* ── Cards: framed tiles with the hard offset shadow ── */
 .nw-fv--cards .nw-fv__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(18px, 2.2vw, 28px);
  /* Room for the shadow, so the row ends where the page's measure does. */
  padding: 0 5px 5px 0;
 }

 .nw-fv--cards.nw-fv--1 .nw-fv__steps {
  grid-template-columns: minmax(0, 1fr);
 }

 .nw-fv--cards.nw-fv--2 .nw-fv__steps {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-fv--cards.nw-fv--4 .nw-fv__steps {
  grid-template-columns: repeat(4, minmax(0, 1fr));
 }

 /* Four beside the words would be too narrow to read: two rows of two. */
 .nw-fv--cards.nw-fv--side.nw-fv--4 .nw-fv__steps,
 .nw-fv--cards.nw-fv--picture.nw-fv--4 .nw-fv__steps {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-fv--cards .nw-fv__step {
  display: flex;
  flex-direction: column;
  border: 2px solid var(--nw-fv-ink);
  border-radius: var(--site-radius);
  padding: clamp(18px, 2vw, 26px) clamp(16px, 1.8vw, 24px) clamp(20px, 2.2vw, 28px);
  background: var(--nw-fv-paper);
  box-shadow: var(--nw-fv-shadow);
 }

 .nw-fv--cards .nw-fv__marker {
  justify-content: start;
  margin-bottom: 16px;
  color: var(--nw-fv-edge);
 }

 .nw-fv--cards .nw-fv__number {
  font-size: clamp(52px, 3.4vw + 26px, 72px);
  font-weight: var(--site-heading-weight);
  line-height: 0.95;
 }

 .nw-fv--cards .nw-fv__icon {
  width: 52px;
  height: 52px;
  border: 2px solid var(--nw-fv-ink);
  padding: 12px;
  background: color-mix(in srgb, var(--nw-fv-edge) 12%, var(--nw-fv-paper));
  color: var(--nw-fv-ink);
 }

 .nw-fv--cards .nw-fv__when {
  color: var(--nw-fv-edge);
 }

 .nw-fv--cards .nw-fv__title {
  color: var(--nw-fv-ink);
 }

 .nw-fv--cards .nw-fv__body {
  color: var(--nw-fv-body);
 }

 /* ── List: ruled rows, a two-digit number beside each ── */
 .nw-fv--list .nw-fv__steps {
  border-top: 2px solid var(--site-heading);
 }

 .nw-fv--list .nw-fv__step {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  column-gap: 20px;
  border-bottom: 1px solid var(--site-border);
  padding: 22px 0;
 }

 .nw-fv--list .nw-fv__marker {
  justify-content: start;
  align-self: start;
  color: var(--site-eyebrow);
 }

 .nw-fv--list .nw-fv__number {
  padding-top: 2px;
  font-size: 30px;
 }

 .nw-fv--list .nw-fv__icon {
  width: 30px;
  height: 30px;
 }

 /* ── Timeline: the steps across, a node for each on a dashed line ── */
 .nw-fv--timeline .nw-fv__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--nw-fv-gap);
 }

 .nw-fv--timeline.nw-fv--1 .nw-fv__steps {
  grid-template-columns: minmax(0, 1fr);
 }

 .nw-fv--timeline.nw-fv--2 .nw-fv__steps {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-fv--timeline.nw-fv--4 .nw-fv__steps {
  grid-template-columns: repeat(4, minmax(0, 1fr));
 }

 .nw-fv--timeline .nw-fv__step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 27px;
  left: 64px;
  right: calc(var(--nw-fv-gap) * -1 + 8px);
  border-top: 2px dashed var(--site-border);
 }

 .nw-fv--timeline .nw-fv__marker {
  width: 56px;
  height: 56px;
  margin-bottom: 22px;
  border: 2px solid var(--site-heading);
  border-radius: 50%;
  color: var(--site-heading);
 }

 .nw-fv--timeline .nw-fv__step:first-child .nw-fv__marker {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .nw-fv--timeline .nw-fv__number {
  font-size: 22px;
 }

 .nw-fv__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 32px;
 }

 .nw-fv--timeline .nw-fv__foot {
  border-top: 1px solid var(--site-border);
  padding-top: 28px;
 }

 .nw-fv__foot .nw-fv__buttons {
  margin-top: 0;
 }

 .nw-fv__footnote {
  margin: 0;
  max-width: 620px;
  font-size: 15px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 /* ── With a picture: a framed photo, the note pinned to its corner ── */
 .nw-fv__picture {
  position: relative;
  padding: 0 8px 8px 0;
 }

 .nw-fv .nw-fv__photo {
  display: block;
  width: 100%;
  border: 2px solid var(--nw-fv-ink);
  border-radius: var(--site-radius);
  box-shadow: 8px 8px 0 var(--nw-fv-drop);
  object-fit: cover;
 }

 .nw-fv__pinned {
  position: absolute;
  bottom: 44px;
  left: -24px;
  max-width: 300px;
  margin: 0;
  border: 2px solid var(--nw-fv-ink);
  padding: 14px 18px;
  background: var(--nw-fv-paper);
  box-shadow: var(--nw-fv-shadow);
  font-size: 15px;
  line-height: 1.45;
  color: var(--nw-fv-ink);
 }

 /* Narrower: everything stacks, the steps still in their row. */
 @media (max-width: 960px) {
  .nw-fv--side .nw-fv__content,
  .nw-fv--picture .nw-fv__inner {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-fv--side .nw-fv__words {
   max-width: 680px;
  }

  .nw-fv__picture {
   max-width: 560px;
  }

  .nw-fv__pinned {
   left: 16px;
   bottom: 32px;
  }

  .nw-fv--cards.nw-fv--4 .nw-fv__steps,
  .nw-fv--timeline.nw-fv--4 .nw-fv__steps {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .nw-fv--timeline.nw-fv--4 .nw-fv__step:nth-child(2)::after {
   display: none;
  }
 }

 /* Phones: one column. Cards get a smaller shadow; the Route's holds shrink;
    the Timeline turns down the page, a line from node to node. */
 @media (max-width: 680px) {
  .nw-fv {
   --nw-fv-mark: 48px;
  }

  .nw-fv--cards .nw-fv__steps {
   grid-template-columns: minmax(0, 1fr);
   padding: 0 5px 5px 0;
  }

  .nw-fv--cards .nw-fv__step {
   box-shadow: var(--nw-fv-shadow);
  }

  .nw-fv--route .nw-fv__copy {
   padding-top: 2px;
  }

  .nw-fv--timeline .nw-fv__words {
   text-align: left;
  }

  .nw-fv--timeline.nw-fv .nw-fv__steps {
   grid-template-columns: minmax(0, 1fr);
   gap: 0;
  }

  .nw-fv--timeline .nw-fv__step {
   display: grid;
   grid-template-columns: 44px minmax(0, 1fr);
   column-gap: 16px;
   padding-bottom: 28px;
  }

  .nw-fv--timeline .nw-fv__step:last-child {
   padding-bottom: 0;
  }

  .nw-fv--timeline .nw-fv__marker {
   width: 44px;
   height: 44px;
   margin-bottom: 0;
  }

  .nw-fv--timeline .nw-fv__number {
   font-size: 18px;
  }

  .nw-fv--timeline .nw-fv__step:not(:last-child)::after,
  .nw-fv--timeline.nw-fv--4 .nw-fv__step:nth-child(2)::after {
   display: block;
   top: 48px;
   right: auto;
   bottom: -2px;
   left: 21px;
   border-top: 0;
   border-left: 2px dashed var(--site-border);
  }

  .nw-fv__pinned {
   position: static;
   max-width: none;
   margin-top: 18px;
  }
 }
</style>
