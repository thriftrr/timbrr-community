<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const more = computed(() => safeHref(props.data.more_to));
 const fromCollection = computed(() => props.data.from === 'collection');
 const source = computed(() => (fromCollection.value ? props.data.source : { collection: '' }));
 const { entries } = await useEntries(source);

 const fieldOf = (entry, key) => entry.fields?.find((field) => field.key === key);
 const firstOf = (entry, kinds) => entry.fields?.find((field) => kinds.includes(field.kind));
 const textOf = (field) => (typeof field?.text === 'string' ? field.text : typeof field?.value === 'string' ? field.value : '');

 // A collection's entries as cards: photo, chip, title, words, link.
 const items = computed(() =>
  (entries.value ?? []).map((entry) => {
   const picture = firstOf(entry, ['image'])?.value;
   return {
    id: entry.id,
    photo: picture && typeof picture === 'object' ? picture : null,
    chip: props.data.chip_field ? textOf(fieldOf(entry, props.data.chip_field)) : '',
    title: entry.title,
    text: textOf(props.data.text_field ? fieldOf(entry, props.data.text_field) : firstOf(entry, ['textarea', 'text'])),
    to: entry.path || '',
   };
  }),
 );
</script>

<template>
 <OrchardKitBlock class="or-sec or-cards" :data-tone="data.tone">
  <div class="or-wrap">
   <div class="or-head-row">
    <OrchardHead :data="data" />
    <a v-if="more && shows('more_label', data.more_label)" :href="more" class="or-link"><TbText :data="data" field="more_label" /><OrchardIcon name="arrow" /></a>
   </div>
   <ul class="or-cards__grid" :data-cols="data.columns">
    <template v-if="!fromCollection">
     <li v-for="(card, index) in data.cards" :key="index" data-motion-item>
      <article class="or-card">
       <div v-if="canvas || safeSrc(card.photo?.src)" class="or-card__media"><TbImage :image="card.photo" :field="`cards.${index}.photo`" ratio="3 / 2" sizes="(min-width: 1200px) 380px, 100vw" /></div>
       <div class="or-card__body">
        <TbText v-if="shows(`cards.${index}.chip`, card.chip)" :data="data" :field="`cards.${index}.chip`" class="or-chip" />
        <TbText :data="data" :field="`cards.${index}.title`" tag="h3" class="or-h3 or-card__title" />
        <TbText v-if="shows(`cards.${index}.text`, card.text)" :data="data" :field="`cards.${index}.text`" tag="p" class="or-card__text" multiline />
        <a v-if="safeHref(card.to) && shows(`cards.${index}.link`, card.link)" :href="safeHref(card.to)" class="or-link or-card__link"><TbText :data="data" :field="`cards.${index}.link`" /><span class="or-card__hit" aria-hidden="true"></span></a>
       </div>
      </article>
     </li>
    </template>
    <template v-else>
     <li v-for="card in items" :key="card.id" data-motion-item>
      <article class="or-card">
       <div v-if="card.photo" class="or-card__media"><TbImage :image="card.photo" ratio="3 / 2" sizes="(min-width: 1200px) 380px, 100vw" /></div>
       <div class="or-card__body">
        <span v-if="card.chip" class="or-chip">{{ card.chip }}</span>
        <h3 class="or-h3 or-card__title">{{ card.title }}</h3>
        <p v-if="card.text" class="or-card__text">{{ card.text }}</p>
        <a v-if="card.to" :href="card.to" class="or-link or-card__link">{{ data.link || 'Learn more' }}<span class="or-sr">: {{ card.title }}</span><span class="or-card__hit" aria-hidden="true"></span></a>
       </div>
      </article>
     </li>
    </template>
   </ul>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-cards__grid {
  margin: clamp(32px, 5vw, 48px) 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 28px;
 }

 .or-cards__grid[data-cols='2'] { grid-template-columns: repeat(2, 1fr); }
 .or-cards__grid[data-cols='4'] { grid-template-columns: repeat(4, 1fr); gap: 22px; }

 .or-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-ground);
  transition: transform 0.2s, box-shadow 0.2s;
 }

 .or-card:has(.or-card__hit):hover { transform: translateY(-3px); box-shadow: 0 14px 30px -18px rgb(30 42 34 / 0.35); }

 .or-card__media { aspect-ratio: 3 / 2; overflow: hidden; background: var(--color-surface); }
 .or-card__media img { width: 100%; height: 100%; object-fit: cover; display: block; }

 .or-card__body { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 24px 24px 26px; flex: 1; }
 .or-card__title { margin-top: 4px; }
 .or-card__text { margin: 0; flex: 1; font-size: var(--text-sm); line-height: 1.6; color: var(--color-body); }
 .or-card__link { margin-top: 6px; }

 /* The whole card follows its link (one link, one tab stop). */
 .or-card__hit { position: absolute; inset: 0; }

 .or-cards[data-tone='surface'] .or-card { border-color: transparent; }


 @media (max-width: 1000px) {
  .or-cards__grid,
  .or-cards__grid[data-cols='4'] { grid-template-columns: repeat(2, 1fr); }
 }

 @media (max-width: 640px) {
  .or-cards__grid,
  .or-cards__grid[data-cols] { grid-template-columns: 1fr; gap: 16px; }
 }
</style>
