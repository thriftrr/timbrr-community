<script setup>
 // North Wall's carousel: a row of cards you swipe through, the next one
 // peeking in at the edge, with one pair of arrows and a button beside them.
 // The row is the site's slider (site.css § .tb-slider): the browser's own
 // scroll with snap points, so a thumb, a trackpad and the arrow keys all
 // move it, and the arrows here scroll it by one card. Nothing moves on its
 // own. Cards: three across, a picture on top or an icon in the corner.
 // Spotlight: one wide card, the picture on one side and the words on the
 // other. Each card is a tag, a line of details, a title, a few words and a
 // link; on the site the whole card follows the link, and on the studio's
 // canvas its words stay clickable for typing instead. Cards come from a
 // collection (`from: 'collection'`) or are typed in; one with nothing in
 // it is left out.
 import { CARD_ICONS } from '../../utils/card-icons.js';

 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const typing = computed(() => Boolean(canvas) && canvas.editable?.value !== false);

 const collectionMode = computed(() => props.data.from === 'collection');
 const read = computed(() => props.data.read ?? {});
 const spotlight = computed(() => props.data.look === 'spotlight');
 const pictures = computed(() => spotlight.value || props.data.picture !== 'none');

 // Collection mode asks the site for the entries the `source` picker names.
 // On the canvas the studio sends them with the page; until they arrive the
 // stand-ins below hold their place.
 const { entries: got, standIn } = await useEntries(() => (collectionMode.value ? props.data.source : {}), { field: 'source' });

 const byName = (fields, name) => (name ? fields.find((field) => field.label === name || field.key === name) : undefined);

 const entryCards = computed(() => {
  if (standIn.value) {
   return Array.from({ length: Math.min(3, props.data.source?.limit || 3) }, (_, index) => ({
    id: index,
    eyebrow: '',
    details: '',
    icon: '',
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
   const linkField = byName(fields, read.value.link);
   const href = safeHref(linkField?.value?.url ?? linkField?.value ?? entry.path ?? '');
   // A Link field carries its own new-tab choice; left out, the default rule
   // applies (app/utils/new-tab.js).
   const newTab = typeof linkField?.value === 'object' ? linkField.value?.newTab : undefined;
   return {
    id: entry.id,
    eyebrow: byName(fields, read.value.eyebrow)?.text ?? '',
    details: byName(fields, read.value.details)?.text ?? '',
    icon: '',
    title: byName(fields, read.value.title)?.text ?? entry.title ?? '',
    body: byName(fields, read.value.text)?.text ?? '',
    image: picture?.value ?? { src: '', alt: '' },
    button_label: byName(fields, read.value.button)?.text || 'Learn more',
    href,
    newTab,
   };
  });
 });

 // Typed cards that say something, each with its place in the list, which
 // is what its fields are named by. The canvas keeps a field being typed
 // into, so clearing it to start over doesn't lose the caret.
 const typedCards = computed(() =>
  props.data.items.flatMap((item, index) => {
   const parts = ['eyebrow', 'details', 'title', 'body', 'button_label'];
   const has = (pictures.value && Boolean(safeSrc(item.image?.src))) || parts.some((part) => String(item[part] ?? '').trim() || shows(`items.${index}.${part}`, item[part]));
   return has ? [{ ...item, index, href: safeHref(item.button_to), newTab: item.button_to_new_tab }] : [];
  }),
 );

 const cards = computed(() => (collectionMode.value ? entryCards.value : typedCards.value));
 const total = computed(() => cards.value.length);
 const many = computed(() => total.value > 1);

 // The button beside the arrows, when it has a label.
 const buttons = computed(() => (props.data.buttons ?? []).flatMap((button, index) => (shows(`buttons.${index}.label`, button.label) ? [index] : [])));

 // Which part of a typed card is drawn, and by which path the canvas types.
 const field = (card, part) => `items.${card.index}.${part}`;
 const drawn = (card, part) => (collectionMode.value ? Boolean(card[part]) : shows(field(card, part), card[part]));
 // A card with an address is a link, and off the canvas the whole card
 // follows it.
 const linkWords = (card) => card.button_label || 'Learn more';

 // The arrows: each scrolls the row by one card, and is off at its end.
 const track = ref(null);
 const atStart = ref(true);
 const atEnd = ref(false);

 function measure() {
  const row = track.value;
  if (!row) return;
  atStart.value = row.scrollLeft <= 2;
  atEnd.value = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
 }

 function step(by) {
  const row = track.value;
  const first = row?.children[0];
  if (!first) return;
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  row.scrollBy({ left: by * (first.getBoundingClientRect().width + gap), behavior: reduced ? 'auto' : 'smooth' });
 }

 let watcher = null;
 onMounted(() => {
  measure();
  if (typeof ResizeObserver !== 'undefined' && track.value) {
   watcher = new ResizeObserver(measure);
   watcher.observe(track.value);
  }
 });
 onBeforeUnmount(() => watcher?.disconnect());
 watch(total, () => nextTick(measure));

 // The studio's canvas: selecting a field of a typed card brings that card
 // into view, so what's being edited is what's showing.
 watch(
  () => canvas?.active?.value,
  (active) => {
   const index = /^items\.(\d+)\./.exec(active?.field ?? '')?.[1];
   const place = cards.value.findIndex((card) => card.index === Number(index));
   const row = track.value;
   const item = place >= 0 ? row?.children[place] : null;
   if (item) row.scrollTo({ left: item.offsetLeft - row.offsetLeft });
  },
 );
</script>

<template>
 <section
  class="tb-section nw-carousel"
  :class="[`nw-carousel--${spotlight ? 'spotlight' : 'cards'}`, `nw-carousel--${data.skin}`, `nw-carousel--image-${data.image_side}`, { 'nw-carousel--pictures': pictures }]"
  aria-roledescription="carousel"
  :aria-label="data.headline || 'Highlights'"
 >
  <div class="tb-wrap">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline) || shows('intro', data.intro)" class="nw-carousel__head">
    <div>
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow nw-carousel__tagline" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-carousel__headline" />
    </div>
    <TbText v-if="shows('intro', data.intro)" :data="data" field="intro" tag="p" class="nw-carousel__intro" />
   </header>

   <p v-if="!total && canvas && collectionMode" class="nw-carousel__empty">Pick a collection for this carousel in the panel on the right.</p>
   <p v-else-if="!total && canvas" class="nw-carousel__empty">Add a card in the panel on the right: a picture, a tag, a title, a few words, a link.</p>

   <ul
    v-if="total"
    ref="track"
    class="tb-slider nw-carousel__track"
    :style="{ '--tb-slider-across': spotlight ? 1 : Math.min(3, total) }"
    :tabindex="many ? 0 : undefined"
    :aria-label="data.headline || 'Highlights'"
    role="list"
    @scroll.passive="measure"
   >
    <li v-for="(card, place) in cards" :key="card.id ?? card.index" class="nw-carousel__item">
     <article class="nw-carousel__card" :class="{ 'nw-carousel__card--link': card.href && !typing, 'nw-carousel__card--clamp': !typing }">
      <div v-if="pictures" class="nw-carousel__media">
       <TbImage
        v-if="safeSrc(card.image?.src)"
        :image="card.image"
        :field="collectionMode ? '' : field(card, 'image')"
        :sizes="spotlight ? '(min-width: 860px) 40vw, 80vw' : '(min-width: 860px) 400px, 80vw'"
        class="nw-carousel__image"
       />
       <div v-else class="nw-carousel__image nw-carousel__image--empty" aria-hidden="true"></div>
      </div>
      <div class="nw-carousel__text">
       <div v-if="drawn(card, 'eyebrow') || (!pictures && CARD_ICONS[card.icon])" class="nw-carousel__top">
        <template v-if="drawn(card, 'eyebrow')">
         <p v-if="collectionMode" class="nw-carousel__tag">{{ card.eyebrow }}</p>
         <TbText v-else :data="data" :field="field(card, 'eyebrow')" tag="p" class="nw-carousel__tag" />
        </template>
        <svg v-if="!pictures && CARD_ICONS[card.icon]" class="nw-carousel__icon" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
         <path v-for="(path, part) in CARD_ICONS[card.icon]" :key="part" :d="path" />
        </svg>
       </div>
       <template v-if="drawn(card, 'details')">
        <p v-if="collectionMode" class="nw-carousel__details">{{ card.details }}</p>
        <TbText v-else :data="data" :field="field(card, 'details')" tag="p" class="nw-carousel__details" />
       </template>
       <template v-if="drawn(card, 'title')">
        <h3 v-if="collectionMode" class="nw-carousel__title">{{ card.title }}</h3>
        <TbText v-else :data="data" :field="field(card, 'title')" tag="h3" class="nw-carousel__title" />
       </template>
       <template v-if="drawn(card, 'body')">
        <p v-if="collectionMode" class="nw-carousel__body">{{ card.body }}</p>
        <TbText v-else :data="data" :field="field(card, 'body')" tag="p" class="nw-carousel__body" />
       </template>
       <p v-if="card.href || (!collectionMode && typing && shows(field(card, 'button_label'), card.button_label))" class="nw-carousel__go">
        <a :href="card.href || undefined" v-bind="tabAttrs(card.href, card.newTab)" class="nw-carousel__link">
         <span class="tb-spread" :data-spread="!collectionMode && typing ? card.button_label : linkWords(card)">
          <TbText v-if="!collectionMode && typing" :data="data" :field="field(card, 'button_label')" class="nw-carousel__words" />
          <span v-else class="nw-carousel__words">{{ linkWords(card) }}</span>
         </span>
         <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        </a>
       </p>
      </div>
     </article>
    </li>
   </ul>

   <div v-if="total && (many || buttons.length)" class="nw-carousel__controls">
    <div v-if="many" class="nw-carousel__arrows" role="group" aria-label="Move through the cards">
     <button type="button" class="nw-carousel__arrow" aria-label="Previous" :disabled="atStart" @click="step(-1)">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
     </button>
     <button type="button" class="nw-carousel__arrow" aria-label="Next" :disabled="atEnd" @click="step(1)">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
     </button>
    </div>
    <div v-if="buttons.length" class="tb-buttons nw-carousel__buttons">
     <TbButton v-for="index in buttons" :key="index" :data="data" :field="`buttons.${index}`" />
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or
    Dark band repaints the --site-* variables for what's inside (site.css,
    § The look of a block). A card's hard offset shadow is the page's heading
    color, so it's the same on any band; on a charcoal card, or the charcoal
    band, where charcoal would vanish, it's the brand color. */
 .nw-carousel {
  --nw-c-edge: var(--site-eyebrow);
  --nw-c-paper: var(--site-bg);
  --nw-c-heading: var(--site-heading);
  --nw-c-drop: var(--nw-c-heading);
  --nw-c-shadow: 8px 8px 0 var(--nw-c-drop);
  --nw-c-body: var(--site-body);
  --nw-c-muted: var(--site-muted);
  --nw-c-link: var(--site-accent);
  --nw-c-border: var(--site-border);
 }

 .nw-carousel--charcoal,
 .nw-carousel.tb-look--dark {
  --nw-c-drop: var(--nw-c-link);
 }

 .nw-carousel__empty {
  margin: 0;
  border: 1.5px dashed var(--site-border);
  border-radius: var(--site-radius);
  padding: 28px 20px;
  text-align: center;
  color: var(--site-muted);
 }

 /* The headline on the left and the intro beside it, at its foot. */
 .nw-carousel__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px clamp(32px, 6vw, 80px);
  align-items: end;
  margin-bottom: clamp(24px, 3.5vw, 44px);
 }

 .nw-carousel__head > div:only-child {
  grid-column: 1 / -1;
 }

 .nw-carousel__tagline {
  margin-bottom: 8px;
 }

 .nw-carousel__headline {
  margin: 0;
 }

 .nw-carousel__intro {
  margin: 0;
  max-width: 36em;
  font-size: 18px;
  line-height: 1.6;
  color: var(--site-body);
 }

 /* The row: the site's slider with room under it for a card's shadow, and
    no scrollbar (the arrows, a swipe and the arrow keys move it). */
 .nw-carousel .nw-carousel__track {
  padding: 0 8px 10px 0;
  scrollbar-width: none;
 }

 .nw-carousel .nw-carousel__track::-webkit-scrollbar {
  display: none;
 }

 .nw-carousel__item {
  display: flex;
 }

 /* The card's own surface: the page's own color (kept from the root, so a
    Light card stays light on a Brand or Dark band), the site's dark or the
    brand color, as Card color says. Its words read the surface they sit on. */
 .nw-carousel__card {
  --nw-card-bg: var(--nw-c-paper);
  --nw-card-ink: var(--nw-c-heading);
  --nw-card-body: var(--nw-c-body);
  --nw-card-muted: var(--nw-c-muted);
  --nw-card-eyebrow: var(--nw-c-edge);
  --nw-card-link: var(--nw-c-link);
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  border: 1px solid var(--nw-c-border);
  border-radius: var(--site-radius);
  background: var(--nw-card-bg);
  overflow: hidden;
  overflow-wrap: break-word;
  transition:
   border-color 120ms ease,
   box-shadow 120ms ease;
 }

 .nw-carousel--charcoal .nw-carousel__card {
  --nw-card-bg: var(--site-dark);
  --nw-card-ink: var(--site-dark-ink);
  --nw-card-body: color-mix(in srgb, var(--site-dark-ink) 82%, var(--site-dark));
  --nw-card-muted: color-mix(in srgb, var(--site-dark-ink) 68%, var(--site-dark));
  --nw-card-eyebrow: color-mix(in srgb, var(--site-dark-ink) 78%, var(--site-dark));
  --nw-card-link: var(--site-dark-ink);
  border-color: var(--site-dark);
 }

 .nw-carousel--blue .nw-carousel__card {
  --nw-card-bg: var(--site-accent);
  --nw-card-ink: var(--site-accent-ink);
  --nw-card-body: color-mix(in srgb, var(--site-accent-ink) 82%, var(--site-accent));
  --nw-card-muted: color-mix(in srgb, var(--site-accent-ink) 68%, var(--site-accent));
  --nw-card-eyebrow: color-mix(in srgb, var(--site-accent-ink) 78%, var(--site-accent));
  --nw-card-link: var(--site-accent-ink);
  border-color: var(--site-accent);
 }

 /* A card that's a link: the dark frame and the gym's offset shadow on
    hover and keyboard focus. */
 .nw-carousel__card--link:hover,
 .nw-carousel__card--link:focus-within {
  border-color: var(--nw-card-ink);
  box-shadow: var(--nw-c-shadow);
 }

 .nw-carousel__card--link .nw-carousel__link::after {
  content: '';
  position: absolute;
  inset: 0;
 }

 .nw-carousel__card--link .nw-carousel__link:focus-visible {
  outline: 0;
 }

 .nw-carousel__media {
  position: relative;
  aspect-ratio: 3 / 2;
  background: var(--site-surface);
 }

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
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: clamp(20px, 2.2vw, 28px);
 }

 .nw-carousel__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
 }

 .nw-carousel__tag {
  margin: 0;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  padding: 4px 12px;
  font-family: var(--site-font-display);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  line-height: 1.4;
  text-transform: uppercase;
  color: var(--nw-card-eyebrow);
 }

 .nw-carousel__icon {
  flex: none;
  margin-left: auto;
  color: var(--nw-card-ink);
 }

 .nw-carousel__details {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--nw-card-muted);
 }

 .nw-carousel__title {
  margin: 6px 0 0;
  font-family: var(--site-font-display);
  font-size: calc(clamp(21px, 1.6vw + 8px, 26px) * var(--site-heading-scale));
  font-weight: var(--site-heading-weight);
  line-height: 1.18;
  letter-spacing: var(--site-heading-tracking);
  color: var(--nw-card-ink);
  text-wrap: balance;
 }

 .nw-carousel__top + .nw-carousel__title {
  margin-top: 0;
 }

 .nw-carousel__body {
  margin: 10px 0 0;
  font-size: 16px;
  line-height: 1.55;
  color: var(--nw-card-body);
 }

 /* On the site the words stop at three lines, so the cards in a row agree;
    on the canvas they show in full while they're typed. */
 .nw-carousel__card--clamp .nw-carousel__body {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
 }

 .nw-carousel__go {
  margin: auto 0 0;
  padding-top: 18px;
 }

 .nw-carousel__link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--site-font-display);
  font-size: 15px;
  font-weight: 600;
  color: var(--nw-card-link);
  text-decoration: none;
 }

 .nw-carousel__words {
  border-bottom: 2px solid currentColor;
  padding-bottom: 1px;
  transition: letter-spacing var(--site-button-time, 160ms) var(--site-button-ease, ease);
 }

 /* The link moves as the site’s buttons do (site.css, § Buttons), with the
    whole card: its arrow travels and, if the brand spreads, its words open. */
 .nw-carousel__link svg {
  flex: none;
  transition: transform var(--site-button-time, 160ms) var(--site-button-ease, ease);
 }

 .nw-carousel__card--link:hover .nw-carousel__link svg,
 .nw-carousel__link:hover svg {
  transform: translateX(var(--site-button-shift, 3px));
 }

 .nw-carousel__card--link:hover .nw-carousel__words,
 .nw-carousel__link:hover .nw-carousel__words {
  letter-spacing: var(--site-button-tracking);
 }

 /* Spotlight: one wide card, the picture filling one half. */
 .nw-carousel--spotlight .nw-carousel__card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: clamp(340px, 32vw, 460px);
 }

 .nw-carousel--spotlight .nw-carousel__media {
  order: 2;
  aspect-ratio: auto;
 }

 .nw-carousel--spotlight.nw-carousel--image-left .nw-carousel__media {
  order: 0;
 }

 .nw-carousel--spotlight .nw-carousel__text {
  order: 1;
  justify-content: center;
  padding: clamp(28px, 4vw, 52px);
 }

 .nw-carousel--spotlight .nw-carousel__title {
  font-size: calc(clamp(26px, 2.4vw + 8px, 40px) * var(--site-heading-scale));
  line-height: 1.1;
 }

 .nw-carousel--spotlight .nw-carousel__body {
  font-size: 17px;
  line-height: 1.6;
 }

 .nw-carousel--spotlight .nw-carousel__go {
  margin-top: 0;
  padding-top: 22px;
 }

 /* The arrows, one box split in two, and the button beside them. The arrows
    wear the outline button's border and color, and the row stretches both
    to one height, so the pair always matches the button beside it. */
 .nw-carousel__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 12px;
  margin-top: clamp(22px, 3vw, 34px);
 }

 .nw-carousel__arrows {
  display: inline-flex;
  border: 1.5px solid color-mix(in srgb, var(--site-accent) 30%, transparent);
  border-radius: var(--site-control-radius);
  overflow: hidden;
 }

 .nw-carousel__arrow {
  display: inline-grid;
  place-items: center;
  width: 46px;
  min-height: 42px;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--site-accent);
  cursor: pointer;
 }

 .nw-carousel__arrow svg {
  width: 20px;
  height: 20px;
  stroke-width: 2;
 }

 .nw-carousel__arrow + .nw-carousel__arrow {
  border-left: 1.5px solid color-mix(in srgb, var(--site-accent) 30%, transparent);
 }

 .nw-carousel__arrow:hover:not(:disabled) {
  background: color-mix(in srgb, var(--site-accent) 8%, transparent);
 }

 .nw-carousel__arrow:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: -4px;
 }

 .nw-carousel__arrow:disabled {
  color: color-mix(in srgb, var(--site-accent) 30%, transparent);
  cursor: default;
 }

 .nw-carousel__buttons {
  display: flex;
  margin: 0;
 }

 /* A phone: the head stacks, Spotlight's picture sits above its words, and
    the slider shows one card and the edge of the next (site.css). */
 @media (max-width: 760px) {
  .nw-carousel__head {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-carousel__intro {
   font-size: 17px;
  }

  .nw-carousel--spotlight .nw-carousel__card {
   grid-template-columns: minmax(0, 1fr);
   min-height: 0;
  }

  .nw-carousel--spotlight .nw-carousel__media {
   order: 0;
   aspect-ratio: 3 / 2;
  }
 }

 /* Spotlight's one wide card peeks less of the next on a wide screen. */
 @media (min-width: 761px) {
  .nw-carousel--spotlight .nw-carousel__track {
   grid-auto-columns: 82%;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-carousel__card,
  .nw-carousel__words,
  .nw-carousel__link svg {
   transition: none;
  }
 }
</style>
