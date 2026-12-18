<script setup>
 // North Wall's "Pro shop" and what else the gym has: a heading and a few
 // words, and a short list of amenities, each an icon, a name and an
 // optional line. No buttons and no links in the list. The look (`look`)
 // only moves those parts:
 //  list    the words left, the amenities as icon rows right; each icon in
 //          a soft square of the link color (as Prices & visit's contacts)
 //  photo   a photo left, the words and a compact list right
 // Nothing empty is drawn: an amenity with no name is left out on the site,
 // and with no words and no amenities the block is hidden.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const LOOKS = ['list', 'photo'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'list'));
 const items = computed(() => (props.data.items ?? []).flatMap((item, index) => (canvas || hasWords(item.title) ? [{ item, index }] : [])));
 // A key of the shared button icons, or an icon carried with its paths.
 const iconPaths = (item) => (Array.isArray(item.icon?.paths) ? item.icon.paths : BUTTON_ICONS[item.icon]) ?? null;
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline) || shows('body', props.data.body));
 const nothing = computed(() => !items.value.length && !hasHead.value);
 const hasPhoto = computed(() => look.value === 'photo' && (canvas || Boolean(props.data.image?.src)));
</script>

<template>
 <section class="tb-section nw-am" :class="`nw-am--${look}`" :hidden="nothing && !canvas ? true : undefined">
  <div class="tb-wrap">
   <p v-if="nothing" class="nw-am__hint">Add a few words and what else the place has.</p>
   <div v-else class="nw-am__inner" :class="{ 'nw-am__inner--photo': hasPhoto }">
    <div v-if="hasPhoto" class="nw-am__photo">
     <TbImage :image="data.image" field="image" ratio="4 / 3" sizes="(min-width: 760px) 45vw, 100vw" class="nw-am__image" />
    </div>
    <div class="nw-am__main">
     <div v-if="hasHead" class="nw-am__words">
      <div class="nw-am__head">
       <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
       <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-am__headline" />
      </div>
      <TbRich v-if="shows('body', data.body)" :data="data" field="body" class="nw-am__body" />
     </div>
     <div v-if="look === 'photo' && items.length" class="nw-am__list">
      <TbText v-if="shows('list_label', data.list_label)" :data="data" field="list_label" tag="p" class="nw-am__label" />
      <ul class="nw-am__items" role="list">
       <li v-for="{ item, index } in items" :key="index" class="nw-am__item">
        <span v-if="iconPaths(item)" class="nw-am__icon" aria-hidden="true">
         <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in iconPaths(item)" :key="d" :d="d" /></svg>
        </span>
        <span class="nw-am__text">
         <TbText :data="data" :field="`items.${index}.title`" tag="strong" class="nw-am__title" />
         <TbText v-if="shows(`items.${index}.line`, item.line)" :data="data" :field="`items.${index}.line`" tag="span" class="nw-am__line" />
        </span>
       </li>
      </ul>
     </div>
    </div>
    <div v-if="look !== 'photo' && items.length" class="nw-am__list">
     <TbText v-if="shows('list_label', data.list_label)" :data="data" field="list_label" tag="p" class="nw-am__label" />
     <ul class="nw-am__items" role="list">
      <li v-for="{ item, index } in items" :key="index" data-motion-item class="nw-am__item">
       <span v-if="iconPaths(item)" class="nw-am__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in iconPaths(item)" :key="d" :d="d" /></svg>
       </span>
       <span class="nw-am__text">
        <TbText :data="data" :field="`items.${index}.title`" tag="strong" class="nw-am__title" />
        <TbText v-if="shows(`items.${index}.line`, item.line)" :data="data" :field="`items.${index}.line`" tag="span" class="nw-am__line" />
       </span>
      </li>
     </ul>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 .nw-am[hidden] {
  display: none;
 }

 .nw-am__hint {
  margin: 0;
  font-size: 14.5px;
  color: var(--site-muted);
 }

 .nw-am__headline {
  font-size: calc(clamp(30px, 3.2vw, 46px) * var(--site-heading-scale));
 }

 .nw-am__body {
  margin-top: 18px;
  max-width: 520px;
  font-size: clamp(16px, 0.3vw + 15px, 18px);
  line-height: 1.6;
  color: var(--site-body);
 }

 .nw-am__body p {
  margin: 0;
 }

 .nw-am__body p + p {
  margin-top: 10px;
 }

 .nw-am__label {
  margin: 0 0 10px;
  font-family: var(--site-font-display);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .nw-am__items {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-am__item {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
 }

 .nw-am__icon {
  display: grid;
  flex: none;
  place-items: center;
  color: var(--site-accent);
 }

 .nw-am__text {
  display: grid;
  gap: 2px;
  min-width: 0;
 }

 .nw-am__title {
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.4vw + 15px, 19px);
  font-weight: var(--site-heading-weight);
  line-height: 1.25;
  color: var(--site-heading);
 }

 .nw-am__line {
  font-size: 15.5px;
  line-height: 1.4;
  color: var(--site-body);
 }

 /* ── List: words left, icon rows right. ── */
 .nw-am--list .nw-am__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(40px, 6.5vw, 96px);
  /* Tops line up: the list's label sits level with the tagline. */
  align-items: start;
 }

 .nw-am--list .nw-am__items {
  display: grid;
  gap: 4px;
 }

 .nw-am--list .nw-am__item {
  padding: 10px 0;
 }

 .nw-am--list .nw-am__icon {
  width: 48px;
  height: 48px;
  border-radius: var(--site-control-radius, 0);
  background: color-mix(in srgb, var(--site-accent) 10%, transparent);
 }

 /* ── Photo: a photo left, the words and a compact list right. ── */
 .nw-am__inner--photo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(40px, 6vw, 88px);
  align-items: center;
 }

 .nw-am__photo {
  overflow: hidden;
  border-radius: var(--site-radius);
 }

 .nw-am .nw-am__image {
  display: block;
  width: 100%;
  border-radius: 0;
 }

 .nw-am--photo .nw-am__list {
  margin-top: 26px;
 }

 .nw-am--photo .nw-am__item {
  gap: 12px;
  padding: 6px 0;
 }

 .nw-am--photo .nw-am__title {
  font-family: var(--site-font-body);
  font-size: 17px;
 }

 /* ── A phone: everything stacks. ── */
 @media (max-width: 759px) {
  .nw-am--list .nw-am__inner,
  .nw-am__inner--photo {
   grid-template-columns: minmax(0, 1fr);
   gap: 28px;
  }
 }
</style>
