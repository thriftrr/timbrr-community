<script setup>
 // North Wall's stat strip: a few big numbers, each with a small unit after it
 // and a line saying what it means. Three looks: a Strip between two thin
 // rules with a short eyebrow-colored tick over each number, framed Tiles with
 // the gym's hard offset shadow (as Prices & visit), or a centered Band with an
 // icon over each number. "Words beside" puts the headline, an intro and a
 // button on the left and the numbers two by two.
 //
 // Count up is Core Stats' (Stats.global.vue): the server draws the real
 // numbers; in the browser, numbers still out of sight drop to zero and climb
 // as they scroll in. Words with no digits ("Weekly") stay as they are. It does
 // nothing on the canvas or for anyone who asked for less motion.
 //
 // Nothing empty is drawn: a number with neither value nor label is left out on
 // the site, and with no numbers and no words the block is hidden (the canvas
 // says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const look = computed(() => (['tiles', 'band'].includes(props.data.look) ? props.data.look : 'strip'));
 const beside = computed(() => props.data.layout === 'beside');

 // The numbers to draw, each by its place in the data. On the canvas every
 // one stays, so an empty one can be typed into.
 const items = computed(() =>
  (props.data.items ?? []).flatMap((item, index) => (canvas || hasWords(item.value) || hasWords(item.label) ? [{ item, index }] : [])),
 );
 // A key of the shared button icons, or an icon carried with its paths.
 const iconPaths = (item) => (look.value === 'band' ? (Array.isArray(item.icon?.paths) ? item.icon.paths : BUTTON_ICONS[item.icon]) : null) ?? null;
 // When any number in a band has an icon, one without keeps the room, so the
 // numbers stay on one line.
 const anyIcon = computed(() => items.value.some(({ item }) => iconPaths(item)));

 const buttons = computed(() => (beside.value ? (props.data.buttons ?? []).flatMap((button, index) => (shows(`buttons.${index}.label`, button.label) ? [index] : [])) : []));
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const hasIntro = computed(() => beside.value && shows('intro', props.data.intro));
 const wordSide = computed(() => hasHead.value || hasIntro.value || buttons.value.length > 0);
 const nothing = computed(() => !items.value.length && !wordSide.value);

 // ── Count up (as Stats.global.vue) ──
 const el = ref(null);
 const frames = ref(null);
 const DURATION = 1200;

 // '$12,500+' → a number to count to, and how to write it on the way there.
 function counter(text) {
  const match = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/s.exec(String(text ?? ''));
  if (!match) return null;
  const [, before, digits, after] = match;
  const target = Number(digits.replace(/,/g, ''));
  const places = digits.split('.')[1]?.length ?? 0;
  const grouped = digits.includes(',');
  return (share) => {
   const [whole, part] = (target * share).toFixed(places).split('.');
   const written = grouped ? whole.replace(/\B(?=(\d{3})+$)/g, ',') : whole;
   return `${before}${written}${part ? `.${part}` : ''}${after}`;
  };
 }

 let observer = null;
 let frame = 0;

 function draw(writers, share) {
  frames.value = (props.data.items ?? []).map((item, index) => writers[index]?.(share) ?? item.value);
 }

 function climb(writers) {
  const start = performance.now();
  const step = (now) => {
   const progress = Math.min(1, (now - start) / DURATION);
   if (progress === 1) {
    frames.value = null;
    return;
   }
   draw(writers, 1 - (1 - progress) ** 3);
   frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
 }

 onMounted(() => {
  if (!props.data.count_up || canvas || !el.value || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const writers = (props.data.items ?? []).map((item) => counter(item.value));
  if (!writers.some(Boolean)) return;
  let first = true;
  observer = new IntersectionObserver(
   ([entry]) => {
    if (first) {
     first = false;
     if (entry.isIntersecting) observer.disconnect();
     else draw(writers, 0);
     return;
    }
    if (!entry.isIntersecting) return;
    observer.disconnect();
    climb(writers);
   },
   { threshold: 0.3 },
  );
  observer.observe(el.value);
 });

 onBeforeUnmount(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
 });
</script>

<template>
 <section
  class="tb-section nw-st"
  :class="[`nw-st--${look}`, { 'nw-st--beside': beside && wordSide && items.length }]"
  :hidden="nothing && !canvas ? true : undefined"
 >
  <div class="tb-wrap">
   <p v-if="nothing" class="nw-st__hint">Add a number, like 3,500 ft² of climbing.</p>
   <div v-else class="nw-st__inner">
    <div v-if="wordSide" class="nw-st__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-st__headline" />
     <TbText v-if="hasIntro" :data="data" field="intro" tag="p" class="nw-st__intro" />
     <div v-if="buttons.length" class="tb-buttons nw-st__buttons">
      <TbButton v-for="index in buttons" :key="index" :data="data" :field="`buttons.${index}`" />
     </div>
    </div>
    <ul v-if="items.length" ref="el" class="nw-st__list" :class="`nw-st__list--${Math.min(4, items.length)}`" role="list">
     <li v-for="{ item, index } in items" :key="index" data-motion-item class="nw-st__item">
      <span v-if="iconPaths(item)" class="nw-st__icon" aria-hidden="true">
       <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path v-for="d in iconPaths(item)" :key="d" :d="d" />
       </svg>
      </span>
      <span v-else-if="anyIcon" class="nw-st__icon nw-st__icon--blank" aria-hidden="true"></span>
      <p class="nw-st__value">
       <span v-if="frames">{{ frames[index] }}</span>
       <TbText v-else :data="data" :field="`items.${index}.value`" />
       <TbText v-if="shows(`items.${index}.unit`, item.unit)" :data="data" :field="`items.${index}.unit`" class="nw-st__unit" />
      </p>
      <TbText v-if="shows(`items.${index}.label`, item.label)" :data="data" :field="`items.${index}.label`" tag="p" class="nw-st__label" />
     </li>
    </ul>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark band
    repaints the --site-* variables for what's inside (site.css, § The look of
    a block). Tiles keep them, so they stay paper on any band; the hard offset
    shadow is the gym's own (as northwall_prices_visit). */
 .nw-st {
  --nw-st-paper: var(--site-bg);
  --nw-st-ink: var(--site-heading);
  --nw-st-body: var(--site-body);
  --nw-st-edge: var(--site-eyebrow);
 }

 .nw-st[hidden] {
  display: none;
 }

 .nw-st__inner {
  display: grid;
  gap: clamp(24px, 3vw, 36px);
 }

 .nw-st--beside .nw-st__inner {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  gap: clamp(40px, 7vw, 96px);
  align-items: center;
 }

 .nw-st__words > :first-child {
  margin-top: 0;
 }

 .nw-st--beside .nw-st__headline {
  font-size: calc(clamp(30px, 3.6vw, 52px) * var(--site-heading-scale));
 }

 .nw-st__intro {
  margin: 18px 0 0;
  max-width: 480px;
  font-size: clamp(16px, 0.3vw + 15px, 18px);
  line-height: 1.55;
  color: var(--site-body);
 }

 .nw-st__buttons {
  margin-top: 28px;
 }

 .nw-st__list {
  display: grid;
  grid-template-columns: repeat(var(--nw-st-across, 4), minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-st__list--1 { --nw-st-across: 1; }
 .nw-st__list--2 { --nw-st-across: 2; }
 .nw-st__list--3 { --nw-st-across: 3; }
 .nw-st__list--4 { --nw-st-across: 4; }

 .nw-st--beside .nw-st__list {
  --nw-st-across: 2;
 }

 .nw-st__item {
  position: relative;
  min-width: 0;
  overflow-wrap: break-word;
 }

 /* Even digits, so a number doesn't shiver as it climbs. */
 .nw-st__value {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 6px;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(36px, 2.4vw + 22px, 56px);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--site-heading);
 }

 .nw-st__unit {
  font-size: 0.38em;
  font-weight: 700;
  letter-spacing: 0;
  color: var(--site-eyebrow);
 }

 .nw-st__label {
  max-width: 260px;
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.4;
  color: var(--site-body);
 }

 .nw-st__hint {
  margin: 0;
  font-size: 14.5px;
  color: var(--site-muted);
 }

 /* ── Strip: between two thin rules, a short tick over each number ── */
 .nw-st--strip .nw-st__list {
  border-top: 1px solid var(--site-heading);
  border-bottom: 1px solid var(--site-heading);
 }

 .nw-st--strip .nw-st__item {
  padding: clamp(20px, 2.2vw, 30px) clamp(16px, 2vw, 28px);
 }

 .nw-st--strip .nw-st__item + .nw-st__item {
  border-left: 1px solid var(--site-border);
 }

 .nw-st--strip .nw-st__item::before {
  content: '';
  position: absolute;
  /* Sits on the top rule, standing 1px proud of it. */
  top: -2px;
  left: clamp(16px, 2vw, 28px);
  width: 44px;
  height: 2px;
  background: var(--site-eyebrow);
 }

 .nw-st--strip.nw-st--beside .nw-st__item {
  border-left: 0;
  border-bottom: 1px solid var(--site-border);
  padding-left: 0;
 }

 .nw-st--strip.nw-st--beside .nw-st__item:nth-child(even) {
  border-left: 1px solid var(--site-border);
  padding-left: clamp(16px, 2vw, 28px);
 }

 .nw-st--strip.nw-st--beside .nw-st__item:nth-last-child(-n + 2) {
  border-bottom: 0;
 }

 .nw-st--strip.nw-st--beside .nw-st__item::before {
  display: none;
 }

 /* ── Tiles: framed, paper on any band, the gym's hard offset shadow ── */
 .nw-st--tiles .nw-st__list {
  gap: clamp(16px, 2vw, 26px);
 }

 .nw-st--tiles .nw-st__item {
  border: 2px solid var(--nw-st-ink);
  border-radius: var(--site-radius);
  padding: clamp(20px, 2vw, 28px) clamp(18px, 2vw, 26px);
  background: var(--nw-st-paper);
  box-shadow: 8px 8px 0 var(--nw-st-edge);
 }

 .nw-st--tiles .nw-st__value {
  color: var(--nw-st-ink);
 }

 .nw-st--tiles .nw-st__label {
  color: var(--nw-st-body);
 }

 /* ── Band: centered, an icon over each number, rules between ── */
 .nw-st--band .nw-st__list {
  text-align: center;
 }

 .nw-st--band .nw-st__item {
  padding: 8px clamp(14px, 2vw, 24px);
 }

 .nw-st--band .nw-st__item + .nw-st__item {
  border-left: 1px solid var(--site-border);
 }

 .nw-st--band .nw-st__value {
  justify-content: center;
 }

 .nw-st--band .nw-st__label {
  margin-inline: auto;
 }

 .nw-st__icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin: 0 auto 18px;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  color: var(--site-heading);
  box-shadow: 4px 4px 0 var(--nw-st-edge);
 }

 .nw-st__icon--blank {
  visibility: hidden;
 }

 .nw-st--band.nw-st--beside .nw-st__item {
  border-left: 0;
  padding-block: 18px;
 }

 /* Phones: two by two; the words go above the numbers. */
 @media (max-width: 860px) {
  .nw-st--beside .nw-st__inner {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-st__list {
   --nw-st-across: 2;
  }

  .nw-st--strip .nw-st__item {
   padding: 18px 14px 18px 0;
   border-bottom: 1px solid var(--site-border);
  }

  .nw-st--strip .nw-st__item + .nw-st__item {
   border-left: 0;
  }

  .nw-st--strip .nw-st__item:nth-child(even) {
   border-left: 1px solid var(--site-border);
   padding-left: 14px;
  }

  .nw-st--strip .nw-st__item:nth-last-child(-n + 2):nth-child(odd),
  .nw-st--strip .nw-st__item:last-child {
   border-bottom: 0;
  }

  .nw-st--strip .nw-st__item::before {
   display: none;
  }

  .nw-st--tiles .nw-st__list {
   gap: 14px;
  }

  .nw-st--tiles .nw-st__item {
   box-shadow: 5px 5px 0 var(--nw-st-edge);
  }

  .nw-st--band .nw-st__item:nth-child(odd) {
   border-left: 0;
  }

  .nw-st__label {
   font-size: 13.5px;
  }
 }
</style>
