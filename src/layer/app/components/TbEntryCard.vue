<script setup>
 // One entry drawn as its block's set-up says (app/utils/collection-cards.js):
 // a picture across the top, a small line, the title, a few words and a link
 // to the entry's own page. A Collection list that says what its cards show,
 // and Cards "From a collection", draw each entry with it. With link words the
 // link carries them and the whole card follows it; without, the title links.
 // A part the entry leaves empty isn't drawn. `row` lays it out beside a small
 // picture, for a list.
 const props = defineProps({
  entry: { type: Object, required: true },
  keys: { type: Object, required: true }, // cardKeys()
  collection: { type: Object, default: null },
  row: { type: Boolean, default: false },
  heading: { type: String, default: 'h3' },
 });
 const card = computed(() => entryCard(props.entry, props.keys));
 const to = computed(() => safeHref(card.value.path));
</script>

<template>
 <div class="tb-entry-card" :class="{ 'tb-entry-card--row': row, 'tb-entry-card--link': to }">
  <TbImage v-if="card.picture" :image="card.picture" :ratio="row ? '1 / 1' : '3 / 2'" :sizes="row ? '120px' : '(min-width: 720px) 400px, 100vw'" class="tb-entry-card__picture" />
  <div class="tb-entry-card__words">
   <p v-if="card.small" class="tb-eyebrow tb-entry-card__small"><TbFieldValue :field="card.small" :entry="entry" :collection="collection" brief /></p>
   <component :is="heading" class="tb-entry-card__title">
    <NuxtLink v-if="to && !keys.link" :to="to" class="tb-entry-card__go">{{ card.title }}</NuxtLink>
    <template v-else>{{ card.title }}</template>
   </component>
   <p v-if="card.text" class="tb-entry-card__text"><TbFieldValue :field="card.text" :entry="entry" :collection="collection" brief /></p>
   <NuxtLink v-if="to && keys.link" :to="to" class="tb-entry-card__link tb-entry-card__go">{{ keys.link }} <span aria-hidden="true">→</span></NuxtLink>
  </div>
 </div>
</template>

<style>
 .tb-entry-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow-wrap: break-word;
 }

 .tb-entry-card__picture {
  display: block;
  width: 100%;
 }

 .tb-entry-card__words {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: clamp(16px, 2vw, 20px);
 }

 .tb-entry-card__small {
  margin: 0;
  font-size: 11.5px;
  letter-spacing: 0.1em;
 }

 .tb-entry-card__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(18px, 0.5vw + 15px, 21px);
  font-weight: var(--site-heading-weight);
  line-height: 1.25;
  color: var(--site-heading);
 }

 .tb-entry-card__title a {
  color: inherit;
  text-decoration: none;
 }

 .tb-entry-card__text {
  margin: 0;
  font-size: 15px;
  line-height: 1.55;
  color: var(--site-body);
 }

 .tb-entry-card__link {
  margin-top: auto;
  padding-top: 6px;
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: none;
 }

 /* The whole card follows its one link. */
 .tb-entry-card--link .tb-entry-card__go::after {
  content: '';
  position: absolute;
  inset: 0;
 }

 .tb-entry-card--link .tb-entry-card__go:focus-visible {
  outline: none;
 }

 .tb-entry-card--link:has(.tb-entry-card__go:focus-visible) {
  outline: 2px solid var(--site-accent);
  outline-offset: 3px;
  border-radius: var(--site-radius);
 }

 .tb-entry-card--link:hover .tb-entry-card__title a,
 .tb-entry-card--link:hover .tb-entry-card__link {
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 .tb-entry-card--row {
  flex-direction: row;
  align-items: center;
  gap: 16px;
  height: auto;
 }

 .tb-entry-card--row .tb-entry-card__picture {
  flex: none;
  width: clamp(72px, 12vw, 112px);
  border-radius: var(--site-radius);
  overflow: hidden;
 }

 .tb-entry-card--row .tb-entry-card__words {
  padding: 0;
 }
</style>
