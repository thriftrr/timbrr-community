<script setup>
 // North Wall's 50/50 carousel: one slide at a time, a picture on one side
 // and words on the other, with Previous and Next, a dot for every slide and
 // a count. Slides come from a collection (`mode: 'collection'`) or are typed
 // in (`mode: 'manual'`); a slide with nothing in it is left out, and with
 // one slide there is nothing to click through, so the controls aren't
 // either. It can play through the slides on its own — never on the studio's
 // canvas, and never for anyone who has asked for less motion — and while it
 // does there is a pause button. The arrow keys move between slides when it
 // has focus.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();

 const collectionMode = computed(() => props.data.from === 'collection');
 // The collection's field names the owner picked, by the name the editor shows.
 const read = computed(() => props.data.read ?? {});

 // Collection mode asks the site for the entries the `source` picker names.
 // On the canvas the studio sends them with the page; until they arrive the
 // stand-ins below hold their place. The entry fields the slide draws are
 // named by the block's slide_* fields, the way Collection list's rows are.
 const { entries: got, standIn } = await useEntries(() => (collectionMode.value ? props.data.source : {}), { field: 'source' });

 const byName = (fields, name) => (name ? fields.find((field) => field.label === name || field.key === name) : undefined);

 const entrySlides = computed(() => {
  if (standIn.value) {
   return Array.from({ length: Math.min(3, props.data.source?.limit || 3) }, (_, index) => ({
    id: index,
    eyebrow: '',
    title: `${props.data.source?.collection || 'Entry'} ${index + 1}`,
    body: '',
    image: { src: '', alt: '' },
    button_label: '',
    href: '',
   }));
  }
  return got.value.map((entry) => {
   const fields = entry.fields ?? [];
   const picture = byName(fields, read.value.picture) ?? fields.find((field) => field.kind === 'image');
   const title = byName(fields, read.value.title)?.text ?? entry.title ?? '';
   const body = byName(fields, read.value.text)?.text ?? '';
   const buttonLabel = byName(fields, read.value.button)?.text ?? '';
   const linkField = byName(fields, read.value.link);
   const href = linkField?.value ?? entry.path ?? '';
   return {
    id: entry.id,
    eyebrow: byName(fields, read.value.eyebrow)?.text ?? '',
    title,
    body,
    image: picture?.value ?? { src: '', alt: '' },
    button_label: buttonLabel || (href ? 'Learn more' : ''),
    href: safeHref(href),
   };
  });
 });

 // Manual slides that say something, each with its place in the list, which
 // is what its fields are named by. The canvas keeps a field being typed
 // into, so clearing it to start over doesn't lose the caret.
 const manualSlides = computed(() =>
  props.data.items.flatMap((item, index) => {
   const has =
    Boolean(safeSrc(item.image?.src)) ||
    item.eyebrow.trim() ||
    item.title.trim() ||
    item.body.trim() ||
    item.button_label.trim() ||
    shows(`items.${index}.eyebrow`, item.eyebrow) ||
    shows(`items.${index}.title`, item.title) ||
    shows(`items.${index}.body`, item.body) ||
    shows(`items.${index}.button_label`, item.button_label);
   return has ? [{ ...item, index, href: safeHref(item.button_to) }] : [];
  }),
 );

 const slides = computed(() => (collectionMode.value ? entrySlides.value : manualSlides.value));
 const current = ref(0);
 const at = computed(() => Math.min(current.value, Math.max(0, slides.value.length - 1)));
 const many = computed(() => slides.value.length > 1);
 const total = computed(() => slides.value.length);

 function go(to) {
  if (total.value) current.value = (to + total.value) % total.value;
 }

 function onKey(event) {
  if (!many.value || event.target.closest?.('[contenteditable]')) return;
  const key = { ArrowLeft: at.value - 1, ArrowRight: at.value + 1, Home: 0, End: total.value - 1 }[event.key];
  if (key === undefined) return;
  event.preventDefault();
  go(key);
 }

 // The studio's canvas: a click that selects a field of a manual slide brings
 // that slide into view, so what's being edited is what's showing.
 watch(
  () => canvas?.active?.value,
  (field) => {
   const index = /^items\.(\d+)\./.exec(field?.field ?? '')?.[1];
   const place = slides.value.findIndex((slide) => slide.index === Number(index));
   if (field && place >= 0) current.value = place;
  },
 );

 // Autoplay, off the canvas and away from reduced motion. It pauses while
 // the pointer is over the slides or the keyboard is inside them, and there
 // is a pause button while it runs (anything that moves on its own needs a
 // way to stop it).
 const reduced = ref(false);
 const paused = ref(false);
 const auto = computed(() => props.data.autoplay && !canvas && many.value && !reduced.value && !paused.value);
 let timer = null;

 function arm() {
  if (import.meta.server) return;
  window.clearInterval(timer);
  timer = null;
  if (auto.value) {
   timer = window.setInterval(() => go(at.value + 1), props.data.interval * 1000);
  }
 }

 onMounted(() => {
  reduced.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  arm();
 });
 watch(auto, arm);
 onBeforeUnmount(() => {
  if (import.meta.server) return;
  window.clearInterval(timer);
 });
</script>

<template>
 <section class="tb-section nw-carousel" :class="[`nw-carousel--${data.skin}`, `nw-carousel--image-${data.image_side}`]" aria-roledescription="carousel" :aria-label="data.headline || 'Highlights'">
  <div class="tb-wrap">
   <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow nw-carousel__tagline" />
   <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-carousel__headline" />

   <p v-if="!total && canvas && collectionMode" class="nw-carousel__empty">Pick a collection for this carousel in the panel on the right.</p>
   <p v-else-if="!total && canvas" class="nw-carousel__empty">Add a slide in the panel on the right: a picture, an eyebrow, a title, a few words, a button.</p>

   <div v-else-if="total" class="nw-carousel__frame" tabindex="0" @keydown="onKey" @mouseenter="paused = true" @mouseleave="paused = false" @focusin="paused = true" @focusout="paused = false">
    <div class="nw-carousel__card">
     <div class="nw-carousel__slides" aria-live="polite" aria-atomic="true">
      <div
       v-for="(slide, place) in slides"
       :key="slide.id ?? slide.index"
       class="nw-carousel__slide"
       role="group"
       aria-roledescription="slide"
       :aria-label="`${place + 1} of ${total}`"
       :hidden="place !== at"
      >
       <div class="nw-carousel__media">
        <TbImage
         v-if="safeSrc(slide.image?.src)"
         :image="slide.image"
         :field="collectionMode ? '' : `items.${slide.index}.image`"
         sizes="(min-width: 860px) 50vw, 100vw"
         class="nw-carousel__image"
        />
        <div v-else class="nw-carousel__image nw-carousel__image--empty" aria-hidden="true"></div>
       </div>
       <div class="nw-carousel__text">
        <template v-if="collectionMode">
         <p v-if="slide.eyebrow" class="tb-eyebrow">{{ slide.eyebrow }}</p>
         <h3 class="nw-carousel__title">{{ slide.title }}</h3>
         <p v-if="slide.body" class="nw-carousel__body">{{ slide.body }}</p>
         <div v-if="slide.button_label && (slide.href || canvas)" class="tb-buttons">
          <a :href="slide.href" class="tb-button tb-button--solid"><span class="tb-button__label">{{ slide.button_label }}</span></a>
         </div>
        </template>
        <template v-else>
         <TbText v-if="shows(`items.${slide.index}.eyebrow`, slide.eyebrow)" :data="data" :field="`items.${slide.index}.eyebrow`" tag="p" class="tb-eyebrow" />
         <TbText v-if="shows(`items.${slide.index}.title`, slide.title)" :data="data" :field="`items.${slide.index}.title`" tag="h3" class="nw-carousel__title" />
         <TbText v-if="shows(`items.${slide.index}.body`, slide.body)" :data="data" :field="`items.${slide.index}.body`" tag="p" class="nw-carousel__body" />
         <div v-if="shows(`items.${slide.index}.button_label`, slide.button_label) && (slide.href || canvas)" class="tb-buttons">
          <a :href="slide.href" class="tb-button tb-button--solid"><span class="tb-button__label"><TbText :data="data" :field="`items.${slide.index}.button_label`" /></span></a>
         </div>
        </template>
       </div>
      </div>
     </div>
    </div>

    <div v-if="many" class="nw-carousel__controls">
     <button type="button" class="nw-carousel__arrow" aria-label="Previous slide" @click="go(at - 1)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
     </button>
     <div class="nw-carousel__dots">
      <button v-for="(slide, place) in slides" :key="slide.id ?? slide.index" type="button" class="nw-carousel__dot" :aria-label="`Show slide ${place + 1} of ${total}`" :aria-current="place === at ? 'true' : undefined" @click="go(place)"></button>
     </div>
     <button v-if="data.autoplay && !canvas" type="button" class="nw-carousel__pause" :aria-label="paused ? 'Play slides' : 'Pause slides'" @click="paused = !paused">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
       <path v-if="paused" d="M4.5 2.3v11.4L13.5 8z" />
       <path v-else d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />
      </svg>
     </button>
     <span class="nw-carousel__count" aria-hidden="true">{{ at + 1 }} / {{ total }}</span>
     <button type="button" class="nw-carousel__arrow" aria-label="Next slide" @click="go(at + 1)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
     </button>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own eyebrow color, kept on the block's root before a Brand or
    Dark band repaints the --site-* variables for what's inside (site.css,
    § The look of a block). The slide's hard offset shadow is drawn in it, so
    it's the gym's own on any band, like Prices & visit's. */
 .nw-carousel {
  --nw-c-edge: var(--site-eyebrow);
  --nw-c-shadow: 8px 8px 0 var(--nw-c-edge);
 }

 .nw-carousel__empty {
  margin: 0;
  border: 1.5px dashed var(--site-border);
  border-radius: var(--site-radius);
  padding: 28px 20px;
  text-align: center;
  color: var(--site-muted);
 }

 .nw-carousel__tagline {
  margin-bottom: 8px;
 }

 .nw-carousel__headline {
  margin-bottom: clamp(20px, 3vw, 32px);
 }

 .nw-carousel__frame {
  border-radius: var(--site-radius);
 }

 .nw-carousel__frame:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 6px;
 }

 /* The slide's own surface: the page color, the site's dark or the brand
    color, as the Skin setting says. The words and eyebrow read the surface
    they sit on, so Charcoal and Blue keep light words on their fill. */
 .nw-carousel__card {
  --nw-card-bg: var(--site-bg);
  --nw-card-ink: var(--site-heading);
  --nw-card-body: var(--site-body);
  --nw-card-eyebrow: var(--site-eyebrow);
  border: 2px solid var(--site-heading);
  border-radius: var(--site-radius);
  background: var(--nw-card-bg);
  box-shadow: var(--nw-c-shadow);
  overflow: hidden;
 }

 .nw-carousel--charcoal .nw-carousel__card {
  --nw-card-bg: var(--site-dark);
  --nw-card-ink: var(--site-dark-ink);
  --nw-card-body: color-mix(in srgb, var(--site-dark-ink) 82%, var(--site-dark));
  --nw-card-eyebrow: color-mix(in srgb, var(--site-dark-ink) 70%, var(--site-dark));
  border-color: var(--site-dark);
 }

 .nw-carousel--blue .nw-carousel__card {
  --nw-card-bg: var(--site-accent);
  --nw-card-ink: var(--site-accent-ink);
  --nw-card-body: color-mix(in srgb, var(--site-accent-ink) 82%, var(--site-accent));
  --nw-card-eyebrow: color-mix(in srgb, var(--site-accent-ink) 70%, var(--site-accent));
  border-color: var(--site-accent);
 }

 .nw-carousel__slide {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: stretch;
  overflow-wrap: break-word;
 }

 .nw-carousel__slide[hidden] {
  display: none;
 }

 .nw-carousel__media {
  order: 2;
  position: relative;
  min-height: 340px;
 }

 .nw-carousel--image-left .nw-carousel__media {
  order: 0;
 }

 /* The picture fills its half, cropped like a hero's. */
 .nw-carousel .nw-carousel__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0;
 }

 .nw-carousel__image--empty {
  background: var(--site-surface);
 }

 .nw-carousel__text {
  order: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(28px, 4.5vw, 56px);
 }

 .nw-carousel__text .tb-eyebrow {
  color: var(--nw-card-eyebrow);
 }

 .nw-carousel__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: calc(clamp(24px, 3vw, 32px) * var(--site-heading-scale));
  font-weight: var(--site-heading-weight);
  line-height: 1.12;
  letter-spacing: var(--site-heading-tracking);
  color: var(--nw-card-ink);
  text-wrap: balance;
 }

 .nw-carousel__body {
  margin: 12px 0 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--nw-card-body);
 }

 .nw-carousel .tb-buttons {
  margin-top: 22px;
 }

 .nw-carousel--charcoal .tb-button--solid,
 .nw-carousel--blue .tb-button--solid {
  background: var(--nw-card-ink);
  color: var(--nw-card-bg);
  border-color: var(--nw-card-ink);
 }

 .nw-carousel__controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 22px;
 }

 .nw-carousel__arrow,
 .nw-carousel__pause {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1.5px solid var(--site-border);
  border-radius: var(--site-control-radius);
  padding: 0;
  background: transparent;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-carousel__pause {
  width: 40px;
}

 .nw-carousel__arrow:hover,
 .nw-carousel__pause:hover {
  border-color: var(--site-accent);
  color: var(--site-accent);
 }

 .nw-carousel__arrow svg {
  width: 20px;
  height: 20px;
 }

 .nw-carousel__dots {
  display: flex;
  align-items: center;
  gap: 4px;
 }

 /* The dot is small; its button is a comfortable target. */
 .nw-carousel__dot {
  position: relative;
  width: 24px;
  height: 24px;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
 }

 .nw-carousel__dot::before {
  content: '';
  position: absolute;
  inset: 8px;
  border-radius: var(--site-control-radius);
  background: var(--site-border);
 }

 .nw-carousel__dot[aria-current='true']::before {
  background: var(--site-accent);
 }

 .nw-carousel__count {
  min-width: 3.2em;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  color: var(--site-muted);
 }

 /* A phone: the picture sits above the words. */
 @media (max-width: 860px) {
  .nw-carousel__slide {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-carousel__media {
   order: 0;
   min-height: 0;
   aspect-ratio: 3 / 2;
  }

  .nw-carousel__card {
   box-shadow: 5px 5px 0 var(--nw-c-edge);
  }
 }
</style>
