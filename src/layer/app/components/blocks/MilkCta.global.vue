<script setup>
 // MILK (LUCI): the flyer band. Three looks:
 //  paper  a wide taped paper flyer (tape at both top corners, a slight tilt):
 //         eyebrow and a huge heading left; words and a red button right. At
 //         390 it stacks, with one strip of tape, as the phone frame.
 //  quote  a centred paper card, one big caps line with its [brackets] in red,
 //         and a typed "— LUCI" under it.
 //  dark   no paper: eyebrow, huge heading, words and two buttons, beside a
 //         framed table of typed label/value rows (a row can be red).
 // `room_above` gives the block its own room above; off, it starts where the
 // block above ends, as the design's sections do.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const look = computed(() => (['quote', 'dark'].includes(props.data.look) ? props.data.look : 'paper'));
 const tilt = computed(() => ({ left: -0.4, right: 0.4, none: 0 })[props.data.tilt] ?? -0.4);
 const buttons = computed(() => (props.data.buttons ?? []).map((button, index) => ({ button, index })).filter(({ button, index }) => shows(`buttons.${index}.label`, button.label)));
 const details = computed(() => (props.data.details ?? []).map((row, index) => ({ row, index })).filter(({ row }) => canvas || hasWords(row.label) || hasWords(row.value)));
 // "[A line]" → pieces, the brackets marked to draw red.
 const quoteParts = computed(() => String(props.data.quote ?? '').split(/([[\]])/).filter(Boolean).map((part) => ({ part, red: part === '[' || part === ']' })));
</script>

<template>
 <MilkKitBlock class="milk-cta" :class="[`milk-cta--${look}`, { 'milk-cta--room': data.room_above }]">
  <div class="milk-k-wrap">
   <MilkKitPaper v-if="look === 'paper'" :tilt="tilt" tape="corners" class="milk-cta__flyer">
    <div class="milk-cta__left">
     <MilkKitEyebrow tone="paper" :data="data" field="eyebrow" />
     <TbText v-if="shows('title', data.title)" :data="data" field="title" tag="h2" class="milk-k-h milk-cta__title" />
    </div>
    <div class="milk-cta__right">
     <TbText v-if="shows('text', data.text)" :data="data" field="text" tag="p" class="milk-cta__text" :class="{ 'milk-cta__wideonly': hasWords(data.text_phone) }" />
     <TbText v-if="hasWords(data.text_phone)" :data="data" field="text_phone" tag="p" class="milk-cta__text milk-cta__phoneonly" />
     <MilkKitButton v-for="{ button, index } in buttons" :key="index" :tone="button.tone === 'outline' ? 'ink' : 'primary'" :to="button.to" :new-tab="button.to_new_tab ?? null" :data="data" :field="`buttons.${index}.label`" />
    </div>
   </MilkKitPaper>

   <div v-else-if="look === 'quote'" class="milk-cta__center">
    <MilkKitPaper tag="figure" :tilt="0.8" tape="corners" class="milk-cta__card">
     <TbText v-if="canvas" :data="data" field="quote" tag="blockquote" multiline class="milk-k-h milk-cta__quote" />
     <blockquote v-else-if="hasWords(data.quote)" class="milk-k-h milk-cta__quote">
      <template v-for="(piece, i) in quoteParts" :key="i"><span v-if="piece.red" class="milk-cta__bracket">{{ piece.part }}</span><template v-else>{{ piece.part }}</template></template>
     </blockquote>
     <TbText v-if="shows('by', data.by)" :data="data" field="by" tag="figcaption" class="milk-cta__by" />
    </MilkKitPaper>
   </div>

   <div v-else class="milk-cta__dark">
    <div class="milk-cta__words">
     <MilkKitEyebrow :data="data" field="eyebrow" />
     <TbText v-if="shows('title', data.title)" :data="data" field="title" tag="h2" class="milk-k-h milk-cta__huge" />
     <TbText v-if="shows('text', data.text)" :data="data" field="text" tag="p" class="milk-cta__lead" :class="{ 'milk-cta__wideonly': hasWords(data.text_phone) }" />
     <TbText v-if="hasWords(data.text_phone)" :data="data" field="text_phone" tag="p" class="milk-cta__lead milk-cta__phoneonly" />
     <div v-if="buttons.length" class="milk-cta__buttons">
      <MilkKitButton v-for="{ button, index } in buttons" :key="index" :tone="button.tone === 'outline' ? 'outline' : 'primary'" :arrow="button.tone !== 'outline'" :to="button.to" :new-tab="button.to_new_tab ?? null" :data="data" :field="`buttons.${index}.label`" />
     </div>
    </div>
    <dl v-if="details.length" class="milk-cta__table">
     <template v-for="{ row, index } in details" :key="index">
      <TbText :data="data" :field="`details.${index}.label`" tag="dt" />
      <TbText :data="data" :field="`details.${index}.value`" tag="dd" :class="{ 'milk-cta__red': row.red }" />
     </template>
    </dl>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-cta {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-k-block.milk-cta--room {
  padding-top: var(--site-space-above, var(--milk-space));
 }

 .milk-k-block.milk-cta--quote {
  padding-bottom: var(--site-space-below, 72px);
 }

 .milk-k-block.milk-cta--dark.milk-cta--room {
  padding-top: var(--site-space-above, 72px);
 }

 /* Paper */
 .milk-cta__flyer {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 48px;
  align-items: end;
  padding: 56px;
 }

 .milk-cta__left,
 .milk-cta__right {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
 }

 .milk-cta__left {
  gap: 18px;
 }

 .milk-cta__right {
  gap: 20px;
 }

 .milk-cta__title {
  font-size: calc(clamp(38px, 5vw, 64px) * var(--site-heading-scale));
  line-height: 0.9;
  color: var(--milk-paper-ink);
 }

 .milk-cta__text {
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.4;
  color: var(--milk-paper-muted);
 }

 /* Quote */
 .milk-cta__center {
  display: flex;
  justify-content: center;
 }

 .milk-cta__card {
  max-width: 860px;
  margin: 0;
  padding: 64px 72px;
  text-align: center;
 }

 .milk-cta__card .milk-k-paper__tape--l {
  left: 64px;
 }

 .milk-cta__card .milk-k-paper__tape--r {
  right: 64px;
 }

 .milk-cta__quote {
  margin: 0;
  font-size: calc(clamp(36px, 5vw, 64px) * var(--site-heading-scale));
  white-space: pre-line;
  color: var(--milk-paper-ink);
 }

 .milk-cta__bracket {
  color: var(--milk-paper-red);
 }

 .milk-cta__by {
  display: block;
  margin-top: 24px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--milk-paper-muted);
 }

 /* Dark */
 .milk-cta__dark {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 56px;
  align-items: end;
  padding-top: 56px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-cta__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  min-width: 0;
 }

 .milk-cta__huge {
  font-size: var(--milk-t-h1);
  line-height: 0.9;
 }

 .milk-cta__lead {
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.45;
  color: var(--site-body);
 }

 .milk-cta__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 8px;
 }

 .milk-cta__table {
  border-radius: var(--site-radius);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px 28px;
  margin: 0;
  padding: 28px;
  border: 2px solid var(--site-border);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
 }

 .milk-cta__table dt {
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-cta__table dd {
  margin: 0;
  color: var(--site-heading);
  overflow-wrap: anywhere;
 }

 .milk-cta__table dd.milk-cta__red {
  font-weight: 700;
  color: var(--milk-red-text);
 }

 .milk-cta .milk-cta__phoneonly {
  display: none;
 }

 @media (max-width: 900px) {
  .milk-cta__flyer,
  .milk-cta__dark {
   grid-template-columns: 1fr;
   gap: 32px;
   align-items: start;
  }
 }

 @media (max-width: 600px) {
  .milk-cta .milk-cta__wideonly {
   display: none;
  }

  .milk-cta .milk-cta__phoneonly {
   display: block;
  }

  .milk-k-block.milk-cta--paper {
   padding-bottom: var(--site-space-below, 56px);
  }

  .milk-cta .milk-cta__flyer {
   gap: 16px;
   padding: 32px 24px;
   transform: rotate(-0.6deg);
   box-shadow: none;
  }

  .milk-cta__flyer .milk-k-paper__tape--l {
   left: 28px;
   width: 72px;
   height: 22px;
  }

  .milk-cta__flyer .milk-k-paper__tape--r {
   display: none;
  }

  .milk-cta__left {
   gap: 16px;
  }

  .milk-cta__right {
   gap: 16px;
  }

  .milk-cta__title {
   font-size: calc(38px * var(--site-heading-scale));
  }

  .milk-cta__text {
   font-size: calc(16 * var(--milk-u));
  }

  .milk-cta__card {
   padding: 44px 24px;
  }

  .milk-cta__card .milk-k-paper__tape--l {
   left: 24px;
  }

  .milk-cta__card .milk-k-paper__tape--r {
   right: 24px;
  }

  .milk-cta__dark {
   padding-top: 40px;
  }

  .milk-cta__lead {
   font-size: calc(17 * var(--milk-u));
  }

  .milk-cta__table {
   padding: 20px;
   gap: 10px 18px;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-cta__flyer {
   transition: none;
  }
 }
</style>
