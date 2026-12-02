<script setup>
 // North Wall's "Your first visit": what a newcomer does, in order. A few
 // words and one or two buttons beside numbered steps, each a card: a large
 // number, a title and a sentence. Side by side on a wide screen (or the
 // words above and the steps under), stacked on a phone, the cards in one
 // column.
 //
 // Nothing is drawn that has nothing in it: a step with no title and no body,
 // a button with no label, an empty note. The numbers count the steps that
 // are drawn. With nothing at all the block is hidden on the site (the canvas
 // says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // The steps to draw, each by its place in the data. On the canvas every
 // step stays, so an empty one can be typed into.
 const steps = computed(() =>
  (props.data.steps ?? []).flatMap((step, index) => (canvas || hasWords(step.title) || hasWords(step.body) ? [{ ...step, at: `steps.${index}` }] : [])),
 );
 // The buttons with a label, by place. One without says nothing, so it
 // isn't drawn.
 const buttons = computed(() =>
  (props.data.buttons ?? []).flatMap((button, index) => (shows(`buttons.${index}.label`, button.label) ? [index] : [])),
 );
 const hasWordsSide = computed(
  () => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('intro', props.data.intro) || buttons.value.length > 0,
 );
 const hasNote = computed(() => shows('note', props.data.note));
 const hasStepsSide = computed(() => steps.value.length > 0 || hasNote.value);
 const nothing = computed(() => !hasWordsSide.value && !hasStepsSide.value);
 const side = computed(() => props.data.layout !== 'stacked' && hasWordsSide.value && hasStepsSide.value);
</script>

<template>
 <section
  class="tb-section nw-fv"
  :class="[`nw-fv--${side ? 'side' : 'stacked'}`, `nw-fv--${Math.max(1, Math.min(4, steps.length))}`]"
  :hidden="nothing && !canvas ? true : undefined"
 >
  <div class="tb-wrap">
   <p v-if="nothing" class="nw-fv__hint">Add a headline, or a step.</p>
   <div v-else class="nw-fv__inner">
    <div v-if="hasWordsSide" class="nw-fv__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-fv__headline" />
     <TbText v-if="shows('intro', data.intro)" :data="data" field="intro" tag="p" class="nw-fv__intro" />
     <div v-if="buttons.length" class="tb-buttons nw-fv__buttons">
      <TbButton v-for="index in buttons" :key="index" :data="data" :field="`buttons.${index}`" />
     </div>
    </div>
    <div v-if="hasStepsSide" class="nw-fv__main">
     <ol v-if="steps.length" class="nw-fv__steps" role="list">
      <li v-for="(step, place) in steps" :key="step.at" class="nw-fv__step">
       <span class="nw-fv__number" aria-hidden="true">{{ place + 1 }}</span>
       <TbText v-if="shows(`${step.at}.title`, step.title)" :data="data" :field="`${step.at}.title`" tag="h3" class="nw-fv__title" />
       <TbText v-if="shows(`${step.at}.body`, step.body)" :data="data" :field="`${step.at}.body`" tag="p" class="nw-fv__body" />
      </li>
     </ol>
     <TbText v-if="hasNote" :data="data" field="note" tag="p" class="nw-fv__note" />
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark
    band repaints the --site-* variables for what's inside (site.css, § The
    look of a block). The cards keep them, so they stay paper on any band;
    the hard offset shadow is the gym's own (as northwall_prices_visit). */
 .nw-fv {
  --nw-fv-paper: var(--site-bg);
  --nw-fv-ink: var(--site-heading);
  --nw-fv-body: var(--site-body);
  --nw-fv-edge: var(--site-eyebrow);
  --nw-fv-shadow: 8px 8px 0 var(--nw-fv-edge);
 }

 .nw-fv[hidden] {
  display: none;
 }

 .nw-fv__inner {
  display: grid;
  gap: clamp(32px, 5vw, 64px);
  align-items: start;
 }

 .nw-fv--side .nw-fv__inner {
  grid-template-columns: minmax(0, 380px) minmax(0, 1fr);
 }

 /* ── The words ── */
 .nw-fv__words {
  overflow-wrap: break-word;
 }

 .nw-fv--stacked .nw-fv__words {
  max-width: 620px;
 }

 .nw-fv__words > :first-child {
  margin-top: 0;
 }

 .nw-fv__headline {
  font-size: calc(clamp(34px, 4.6vw, 56px) * var(--site-heading-scale));
 }

 .nw-fv__intro {
  margin: 16px 0 0;
  font-size: clamp(16px, 0.4vw + 14.5px, 18px);
  line-height: 1.6;
  color: var(--site-body);
  white-space: pre-line;
 }

 /* ── The steps: one row of cards, a large number over each ── */
 .nw-fv__main {
  min-width: 0;
 }

 .nw-fv__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(18px, 2.2vw, 28px);
  margin: 0;
  /* Room for the shadow, so the row ends where the page's measure does. */
  padding: 0 8px 8px 0;
  list-style: none;
 }

 .nw-fv--1 .nw-fv__steps {
  grid-template-columns: minmax(0, 1fr);
 }

 .nw-fv--2 .nw-fv__steps {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-fv--4 .nw-fv__steps {
  grid-template-columns: repeat(4, minmax(0, 1fr));
 }

 /* Four beside the words would be too narrow to read: two rows of two. */
 .nw-fv--side.nw-fv--4 .nw-fv__steps {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-fv__step {
  display: flex;
  flex-direction: column;
  border: 2px solid var(--nw-fv-ink);
  border-radius: var(--site-radius);
  padding: clamp(18px, 2vw, 24px) clamp(16px, 1.8vw, 22px) clamp(20px, 2.2vw, 26px);
  background: var(--nw-fv-paper);
  box-shadow: var(--nw-fv-shadow);
  overflow-wrap: break-word;
 }

 .nw-fv__number {
  font-family: var(--site-font-display);
  font-size: clamp(52px, 3.4vw + 26px, 76px);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.03em;
  color: var(--nw-fv-edge);
 }

 .nw-fv__title {
  margin: 14px 0 0;
  font-family: var(--site-font-display);
  font-size: clamp(19px, 0.6vw + 16px, 22px);
  font-weight: 600;
  line-height: 1.2;
  color: var(--nw-fv-ink);
 }

 .nw-fv__body {
  margin: 8px 0 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--nw-fv-body);
  white-space: pre-line;
 }

 .nw-fv__note {
  margin: clamp(22px, 2.6vw, 30px) 0 0;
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

 /* Narrower: the words, then the steps, still in their row. */
 @media (max-width: 960px) {
  .nw-fv--side .nw-fv__inner {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-fv--side .nw-fv__words {
   max-width: 620px;
  }

  .nw-fv--4 .nw-fv__steps {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 /* Phones: one column of cards, the shadow smaller. */
 @media (max-width: 680px) {
  .nw-fv .nw-fv__steps {
   grid-template-columns: minmax(0, 1fr);
   padding: 0 5px 5px 0;
  }

  .nw-fv__step {
   box-shadow: 5px 5px 0 var(--nw-fv-edge);
  }
 }
</style>
