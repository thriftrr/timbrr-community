<script setup>
 // MILK (LUCI): small cards. `sketch`: dashed surface cards, each topped by a
 // little wireframe drawn in boxes and bars (release: a cover and a tracklist;
 // series: six numbered tiles, the fifth red and the sixth dashed; brand: a
 // wordmark bar, a red field and a shop row), then a red typed label, a caps
 // title and a line. Three across, stacked on a phone. `covers`: a head with a
 // link beside it, then four square covers (kit Art) with a caps title and a
 // typed line, each a link; two across on a phone.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // From the Releases collection (covers): each release a cover card linking
 // to its page; `current` (a Releases page design's {slug}) leaves that one
 // out, and `max` keeps the first few.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_RELEASE_KEYS);
 useMilkReadOnly(fromCollection);
 const d = computed(() => {
  if (!fromCollection.value || standIn.value) return props.data;
  const slug = milkCurrentSlug(props.data.current);
  const list = entries.value.filter((entry) => !slug || entry.slug !== slug).map(milkReleaseCard);
  return { ...props.data, cards: props.data.max > 0 ? list.slice(0, props.data.max) : list.slice(0, 8) };
 });

 const look = computed(() => (d.value.look === 'covers' ? 'covers' : 'sketch'));
 const cards = computed(() => (d.value.cards ?? []).map((card, index) => ({ card, index, href: canvas ? undefined : safeHref(card.to) })).filter(({ card }) => canvas || hasWords(card.title) || hasWords(card.text)));
 const hasHead = computed(() => shows('eyebrow', d.value.eyebrow) || shows('title', d.value.title));
 const asideHref = computed(() => (canvas ? undefined : safeHref(d.value.aside_to)));
 const NuxtLink = resolveComponent('NuxtLink');
 const is = (href, fallback = 'div') => (!href ? fallback : href.startsWith('/') ? NuxtLink : 'a');
 const attrs = (href, choice) => (!href ? {} : href.startsWith('/') ? { to: href } : { href, ...tabAttrs(href, choice ?? null) });
</script>

<template>
 <MilkKitBlock class="milk-cards" :class="`milk-cards--${look}`">
  <div class="milk-k-wrap">
   <MilkKitHead v-if="hasHead" :data="d" eyebrow-field="eyebrow" title-field="title" class="milk-cards__head">
    <template v-if="shows('aside_label', d.aside_label)" #aside>
     <component :is="is(asideHref, 'span')" v-bind="attrs(asideHref, d.aside_to_new_tab)" class="milk-k-link"><TbText :data="d" field="aside_label" /></component>
    </template>
   </MilkKitHead>

   <div v-if="look === 'sketch'" class="milk-cards__grid">
    <div v-for="{ card, index } in cards" :key="index" data-motion-item class="milk-cards__card">
     <div class="milk-cards__sk" :class="`milk-cards__sk--${card.sketch}`" aria-hidden="true">
      <template v-if="card.sketch === 'series'">
       <span v-for="n in 6" :key="n" class="milk-cards__cell" :class="{ 'milk-cards__cell--on': n === 5, 'milk-cards__cell--next': n === 6 }">{{ String(n).padStart(2, '0') }}{{ n === 6 ? '?' : '' }}</span>
      </template>
      <template v-else-if="card.sketch === 'brand'">
       <span class="milk-cards__bar"><i class="milk-cards__ln" style="width: 28px"></i><b class="milk-cards__mark">{{ card.meta }}</b><i class="milk-cards__ln" style="width: 28px"></i></span>
       <span class="milk-cards__field"></span>
       <span class="milk-cards__shop"><i class="milk-cards__ln"></i><i class="milk-cards__ln"></i><i class="milk-cards__ln"></i></span>
      </template>
      <template v-else>
       <span class="milk-cards__cover"><span class="milk-cards__disc"></span></span>
       <span class="milk-cards__list">
        <i class="milk-cards__ln milk-cards__ln--head"></i>
        <i class="milk-cards__ln milk-cards__ln--red"></i>
        <i class="milk-cards__ln" style="width: 90%"></i>
        <i class="milk-cards__ln" style="width: 70%"></i>
        <i class="milk-cards__ln" style="width: 85%"></i>
        <i class="milk-cards__ln" style="width: 60%"></i>
       </span>
      </template>
     </div>
     <TbText v-if="shows(`cards.${index}.label`, card.label)" :data="d" :field="`cards.${index}.label`" class="milk-cards__label" />
     <TbText v-if="shows(`cards.${index}.title`, card.title)" :data="d" :field="`cards.${index}.title`" tag="h3" class="milk-cards__title" />
     <TbText v-if="shows(`cards.${index}.text`, card.text)" :data="d" :field="`cards.${index}.text`" tag="p" class="milk-cards__text" />
    </div>
   </div>

   <div v-else class="milk-cards__covers">
    <component :is="is(href)" v-for="{ card, index, href } in cards" :key="index" v-bind="attrs(href, card.to_new_tab)" data-motion-item class="milk-cards__item">
     <MilkKitArt :image="card.image" :field="`cards.${index}.image`" :kind="card.art_kind" :tone="card.art_tone" ratio="1x1" caption="Cover" :alt="card.title" sizes="(min-width: 1120px) 260px, 45vw" />
     <TbText :data="d" :field="`cards.${index}.title`" tag="h3" class="milk-cards__name" />
     <TbText v-if="shows(`cards.${index}.meta`, card.meta)" :data="d" :field="`cards.${index}.meta`" class="milk-cards__meta" />
    </component>
   </div>
   <p v-if="!cards.length && canvas" class="milk-k-hint">Add the cards in the panel on the right.</p>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-cards {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-k-block.milk-cards--sketch {
  padding-top: var(--site-space-above, 56px);
  padding-bottom: var(--site-space-below, 96px);
 }

 .milk-cards__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;
 }

 .milk-cards__head + .milk-cards__grid,
 .milk-cards__head + .milk-cards__covers {
  margin-top: 40px;
 }

 .milk-cards__card {
  border-radius: var(--site-radius);
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 18px;
  border: 2px dashed var(--site-border);
  background: var(--site-surface);
 }

 .milk-cards__sk {
  display: flex;
  gap: 10px;
  height: 150px;
  padding: 12px;
  border: 1.5px solid var(--site-muted);
  opacity: 0.85;
 }

 .milk-cards__ln {
  display: block;
  height: 6px;
  background: var(--site-muted);
  opacity: 0.6;
 }

 .milk-cards__cover {
  display: grid;
  place-items: center;
  flex: none;
  width: 120px;
  border: 1.5px solid var(--site-muted);
 }

 .milk-cards__disc {
  width: 56px;
  height: 56px;
  border: 1.5px solid var(--site-muted);
  border-radius: 50%;
 }

 .milk-cards__list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 9px;
  padding-top: 4px;
 }

 .milk-cards__ln--head {
  width: 80%;
  height: 10px;
  opacity: 0.9;
 }

 .milk-cards__ln--red {
  width: 100%;
  height: 14px;
  background: var(--milk-red);
  opacity: 0.8;
 }

 .milk-cards__sk--series {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
 }

 .milk-cards__cell {
  display: grid;
  place-items: center;
  border: 1.5px solid var(--site-muted);
  font-family: var(--site-font-mono);
  font-size: calc(11 * var(--milk-u));
  color: var(--site-muted);
 }

 .milk-cards__cell--on {
  border-color: var(--milk-red);
  background: var(--milk-red);
  color: var(--milk-red-ink);
  opacity: 0.8;
 }

 .milk-cards__cell--next {
  border-style: dashed;
 }

 .milk-cards__sk--brand {
  flex-direction: column;
 }

 .milk-cards__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 1.5px solid var(--site-muted);
 }

 .milk-cards__mark {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(16px * var(--site-heading-scale));
  line-height: 1.2;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-cards__field {
  flex: 1;
  background: var(--milk-red);
  opacity: 0.35;
 }

 .milk-cards__shop {
  display: flex;
  gap: 8px;
 }

 .milk-cards__shop .milk-cards__ln {
  flex: 1;
  height: 22px;
 }

 .milk-cards__label {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-cards__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(22px * var(--site-heading-scale));
  line-height: 1;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-cards__text {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.45;
  color: var(--site-body);
 }

 /* Covers */
 .milk-cards__covers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
 }

 .milk-cards__item {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
 }

 .milk-cards__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  line-height: 0.9;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 a.milk-cards__item:hover .milk-cards__name {
  color: var(--milk-red-text);
 }

 .milk-cards__meta {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 @media (max-width: 900px) {
  .milk-cards__grid {
   grid-template-columns: 1fr;
   max-width: 520px;
  }

  .milk-cards__covers {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 600px) {
  .milk-k-block.milk-cards--sketch {
   padding-top: var(--site-space-above, 40px);
   padding-bottom: var(--site-space-below, 64px);
  }

  .milk-cards__covers {
   gap: 20px 16px;
  }

  .milk-cards__head + .milk-cards__grid,
  .milk-cards__head + .milk-cards__covers {
   margin-top: 28px;
  }
 }
</style>
