<script setup>
 // Bar Pool Tables' questions that fold (blocks/bpt_faq.js). Each question is
 // a native <details>: it opens with scripts off, with Enter or Space from
 // the keyboard, and a screen reader announces it as collapsed or expanded
 // with nothing added. The question is a 60px row, the whole of it the
 // target, with a plus drawn in CSS whose upright stroke lies down into a
 // minus when the row is open. The first can start open.
 //
 // A phone gets the head over the questions. From 900px the head holds the
 // left third and the questions the right two thirds.
 //
 // In the studio's editor the rows are plain boxes, every one open: text is
 // typed in place there, and a <summary> would fold on each space typed.
 // On the site a question with no words is left out.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const has = (value) => String(value ?? '').trim().length > 0;
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || has(item.question) || has(item.answer)));
 const startsOpen = (at) => props.data.open_first !== false && at === 0;
 // Arriving (the kit's .bpt-in): the rows rise one after another. What
 // rises is inside each row; the row itself is Timbrr's own item.
 const step = (at) => Math.min(at, 8);

 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
 const moreHref = computed(() => safeHref(props.data.more_to));
</script>

<template>
 <BptKitBlock class="bpt-fq">
  <div class="bpt-wrap bpt-fq-in" :class="{ 'bpt-fq-in--bare': !hasHead }">
   <header v-if="hasHead" class="bpt-head bpt-fq-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="hasHeadline" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </header>

   <div class="bpt-fq-main">
    <div v-if="items.length" class="bpt-fq-list">
     <template v-for="({ item, index }, at) in items" :key="index">
      <div v-if="canvas" data-motion-item class="bpt-fq-item bpt-fq-item--open">
       <div class="bpt-fq-sum">
        <TbText :data="data" :field="`items.${index}.question`" tag="h3" class="bpt-fq-q" />
        <span class="bpt-fq-pm" aria-hidden="true"></span>
       </div>
       <div class="bpt-fq-a"><TbText :data="data" :field="`items.${index}.answer`" tag="p" multiline /></div>
      </div>
      <details v-else data-motion-item class="bpt-fq-item" :open="startsOpen(at)" :style="{ '--i': step(at) }">
       <summary data-bpt-rise class="bpt-fq-sum">
        <TbText :data="data" :field="`items.${index}.question`" tag="h3" class="bpt-fq-q" />
        <span class="bpt-fq-pm" aria-hidden="true"></span>
       </summary>
       <div data-bpt-rise class="bpt-fq-a"><TbText :data="data" :field="`items.${index}.answer`" tag="p" multiline /></div>
      </details>
     </template>
    </div>
    <p v-if="shows('more_label', data.more_label)" class="bpt-fq-more">
     <a :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
    </p>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-fq-main {
  min-width: 0;
 }

 /* ── The list: a firm rule opens it, a hairline closes each row ── */
 .bpt-fq-list {
  border-top: 2px solid var(--bpt-heading);
 }

 .bpt-fq-item {
  border-bottom: 1px solid var(--bpt-line);
 }

 /* The question: the whole 60px row is the target. */
 .bpt-fq-sum {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 60px;
  padding: 14px 0;
  list-style: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
 }

 .bpt-fq-sum::-webkit-details-marker {
  display: none;
 }

 .bpt-fq-sum::marker {
  content: '';
 }

 div.bpt-fq-sum {
  cursor: auto;
 }

 .bpt summary.bpt-fq-sum:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--bpt-accent) 55%, var(--bpt-card));
  outline-offset: 2px;
  border-radius: 4px;
 }

 .bpt-fq-q {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.35;
  letter-spacing: 0;
  color: var(--bpt-heading);
  overflow-wrap: break-word;
 }

 /* The plus: two strokes in a ring. Open, the upright one lies down and
    the ring fills, so the row reads as "this one" at a glance. */
 .bpt-fq-pm {
  position: relative;
  flex: none;
  width: 32px;
  height: 32px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: 50%;
  color: var(--bpt-accent);
  transition:
   background-color 0.2s ease,
   border-color 0.2s ease,
   color 0.2s ease;
 }

 .bpt-fq-pm::before,
 .bpt-fq-pm::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 12px;
  height: 2px;
  margin: -1px 0 0 -6px;
  border-radius: 1px;
  background: currentColor;
  transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-fq-pm::after {
  transform: rotate(90deg);
 }

 .bpt-fq-item[open] .bpt-fq-pm,
 .bpt-fq-item--open .bpt-fq-pm {
  background: var(--bpt-accent);
  border-color: var(--bpt-accent);
  color: var(--bpt-accent-ink);
 }

 .bpt-fq-item[open] .bpt-fq-pm::after,
 .bpt-fq-item--open .bpt-fq-pm::after {
  transform: rotate(0deg);
 }

 @media (hover: hover) {
  summary.bpt-fq-sum:hover .bpt-fq-pm {
   border-color: var(--bpt-accent);
  }
 }

 /* The answer: body type at a comfortable measure, clear of the plus. */
 .bpt-fq-a {
  padding: 0 48px 24px 0;
 }

 .bpt-fq-a p {
  margin: 0;
  max-width: 62ch;
  font-size: var(--bpt-t-base);
  line-height: 1.6;
  color: var(--bpt-body);
  white-space: pre-line;
  overflow-wrap: break-word;
 }

 .bpt-fq-more {
  margin: 20px 0 0;
 }

 /* ── Opening and folding ──
    Where the browser can animate to a height it works out itself, the
    answer opens and folds smoothly. Anywhere else these rules mean nothing
    and the answer is simply there, as <details> has always done. */
 @supports (interpolate-size: allow-keywords) {
  @media (prefers-reduced-motion: no-preference) {
   .bpt-fq-item {
    interpolate-size: allow-keywords;
   }

   .bpt-fq-item::details-content {
    block-size: 0;
    overflow: clip;
    opacity: 0;
    transition:
     block-size 0.5s cubic-bezier(0.2, 0.7, 0.2, 1),
     opacity 0.35s ease,
     content-visibility 0.5s allow-discrete;
   }

   .bpt-fq-item[open]::details-content {
    block-size: auto;
    opacity: 1;
   }
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-fq-pm,
  .bpt-fq-pm::before,
  .bpt-fq-pm::after {
   transition: none;
  }
 }

 /* ── With room: the head in the left third, the questions in the rest ── */
 @media (min-width: 900px) {
  .bpt-fq-in {
   display: grid;
   grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
   gap: clamp(40px, 6vw, 88px);
   align-items: start;
  }

  /* With no head, the questions keep their measure from the left edge. */
  .bpt-fq-in--bare {
   grid-template-columns: minmax(0, 1fr);
  }

  .bpt-fq-in--bare .bpt-fq-main {
   max-width: 52rem;
  }

  .bpt-fq-head {
   margin-bottom: 0;
  }

  .bpt-fq-sum {
   min-height: 68px;
   padding: 16px 0;
  }

  .bpt-fq-q {
   font-size: var(--bpt-t-lg);
  }

  .bpt-fq-a {
   padding-bottom: 28px;
  }
 }
</style>
