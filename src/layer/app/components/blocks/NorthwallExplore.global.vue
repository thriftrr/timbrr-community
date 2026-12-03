<script setup>
 // North Wall's "Explore North Wall": two to four tiles across under a big
 // headline. A tile is a framed photo (the gym's hard offset shadow, as the
 // Prices & visit tiles have it) over a title, a line of summary, a short
 // list of facts and a text link. The photo and the title go where the text
 // link goes; the tile as a whole is not a link, so its words can be
 // selected and, on the canvas, typed into.
 //
 // Tiles come typed into the block or from a collection, each entry read
 // from the fields the owner names (app/utils/northwall-explore.js). What an
 // entry holds is drawn as text, never as markup.
 //
 // Nothing is drawn that has nothing in it: an empty summary, fact or link
 // is left out, and with no tiles at all the block is hidden on the site
 // (the canvas says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 // On the site a link goes through the router (NuxtLink takes an outside
 // address too). On the canvas it's a plain anchor the studio keeps still.
 const NuxtLink = resolveComponent('NuxtLink');
 const link = (href) => (canvas ? { is: 'a', bind: { href } } : { is: NuxtLink, bind: { to: href } });

 const fromCollection = computed(() => props.data.from === 'collection');
 const source = computed(() => props.data.source ?? {});
 // On the site the collection's fields come first, so the list can ask for
 // just the ones a tile reads. The canvas gets the studio's own copy.
 const wantsMeta = props.data.from === 'collection' && !canvas && Boolean(source.value.collection);
 const meta = wantsMeta ? await useCollection(computed(() => source.value.collection)) : null;
 const asked = computed(() => nwxKeys(props.data.read, meta?.fields.value ?? []));
 const listSource = computed(() => {
  if (!fromCollection.value) return {};
  const out = { ...source.value };
  const need = nwxFieldKeys(asked.value);
  if (need.length) out.show = [...new Set([...(out.show ?? []), ...need])].slice(0, 12);
  return out;
 });
 const { entries, standIn } = await useEntries(listSource);
 const keys = computed(() => nwxKeys(props.data.read, meta?.fields.value?.length ? meta.fields.value : (entries.value[0]?.fields ?? [])));

 const across = computed(() => nwxColumns(props.data.columns));
 const tiles = computed(() => {
  let list;
  if (!fromCollection.value) {
   // On the canvas every typed tile and fact stays, so it can be typed into.
   list = nwxTypedTiles(props.data.items, () => Boolean(canvas));
  } else if (standIn.value) {
   list = Array.from({ length: Math.min(across.value, source.value.limit || across.value) }, (_, index) => ({
    id: `stand-in-${index}`,
    title: `${source.value.collection || 'Entry'} ${index + 1}`,
    summary: '',
    image: { src: '', alt: '' },
    to: '',
    link_label: '',
    facts: [],
    standIn: true,
   }));
  } else {
   list = nwxEntryTiles(entries.value, keys.value);
  }
  return list.map((tile) => ({ ...tile, at: tile.at ?? '', href: safeHref(tile.to) }));
 });
 // What the canvas says where tiles would be.
 const hint = computed(() => {
  if (!canvas || tiles.value.length) return '';
  if (fromCollection.value) return source.value.collection ? 'No published entries in this collection yet.' : 'Pick the collection the tiles come from.';
  return 'Add a tile: a photo, a title, a few facts and a link.';
 });

 // A tile's words: typed ones are typed into in place (TbText), a collection's drawn as text.
 const at = (row, key) => (row.at ? `${row.at}.${key}` : '');
 const has = (row, key) => (row.at ? shows(at(row, key), row[key]) : Boolean(row[key]));
 // The photo goes where the title goes, so it's left out of the tab order:
 // one stop a tile, not two.
 // The text link: its words, and somewhere to go (the canvas keeps one whose address isn't typed yet).
 const hasLink = (tile) => has(tile, 'link_label') && Boolean(tile.href || (canvas && tile.at));
</script>

<template>
 <section class="tb-section nw-x" :class="`nw-x--${across}`" :hidden="!tiles.length && !canvas ? true : undefined">
  <div class="tb-wrap">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="nw-x__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-x__headline" />
   </header>
   <p v-if="hint" class="nw-x__hint">{{ hint }}</p>
   <ul v-else-if="tiles.length" class="nw-x__tiles" role="list">
    <li v-for="(tile, index) in tiles" :key="tile.at || tile.id || index" class="nw-x__tile" :class="{ 'is-stand-in': tile.standIn }">
     <component :is="tile.href ? link(tile.href).is : 'div'" v-bind="tile.href ? link(tile.href).bind : {}" class="nw-x__photo" :tabindex="tile.href ? -1 : undefined" :aria-hidden="tile.href && !tile.image.alt ? 'true' : undefined">
      <TbImage :image="tile.image" :field="at(tile, 'image')" ratio="4 / 3" sizes="(min-width: 700px) 33vw, 100vw" class="nw-x__image" />
     </component>
     <h3 v-if="has(tile, 'title')" class="nw-x__title">
      <component :is="link(tile.href).is" v-if="tile.href" v-bind="link(tile.href).bind" class="nw-x__title-link">
       <TbText v-if="tile.at" :data="data" :field="at(tile, 'title')" />
       <template v-else>{{ tile.title }}</template>
      </component>
      <TbText v-else-if="tile.at" :data="data" :field="at(tile, 'title')" />
      <template v-else>{{ tile.title }}</template>
     </h3>
     <TbText v-if="tile.at && has(tile, 'summary')" :data="data" :field="at(tile, 'summary')" tag="p" class="nw-x__summary" />
     <p v-else-if="!tile.at && tile.summary" class="nw-x__summary">{{ tile.summary }}</p>
     <ul v-if="tile.facts.length" class="nw-x__facts" role="list">
      <li v-for="(fact, f) in tile.facts" :key="fact.at || f" class="nw-x__fact">
       <TbText v-if="fact.at" :data="data" :field="at(fact, 'label')" tag="span" class="nw-x__fact-label" />
       <span v-else class="nw-x__fact-label">{{ fact.label }}</span>
       <TbText v-if="fact.at && has(fact, 'value')" :data="data" :field="at(fact, 'value')" tag="strong" class="nw-x__fact-value" />
       <strong v-else-if="!fact.at && fact.value" class="nw-x__fact-value">{{ fact.value }}</strong>
      </li>
     </ul>
     <p v-if="hasLink(tile)" class="nw-x__more">
      <component :is="link(tile.href).is" v-bind="link(tile.href).bind" class="nw-x__link">
       <span class="nw-x__label">
        <TbText v-if="tile.at" :data="data" :field="at(tile, 'link_label')" />
        <template v-else>{{ tile.link_label }}</template>
       </span>
       <span class="nw-x__arrow" aria-hidden="true">→</span>
      </component>
     </p>
    </li>
   </ul>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark
    band repaints the --site-* variables for what's inside (site.css, § The
    look of a block). The photo's frame keeps them, as the Prices & visit
    tiles do; the hard offset shadow is the gym's own. On a band the part of
    the frame that would be lost against the fill takes the band's ink. */
 .nw-x {
  --nw-x-paper: var(--site-bg);
  --nw-x-ink: var(--site-heading);
  --nw-x-edge: var(--site-eyebrow);
  --nw-x-drop: 8px;
 }

 .nw-x.tb-look--brand {
  --nw-x-edge: var(--tb-look-ink);
 }

 .nw-x.tb-look--dark {
  --nw-x-ink: var(--tb-look-ink);
 }

 .nw-x[hidden] {
  display: none;
 }

 .nw-x__head {
  margin-bottom: clamp(28px, 4vw, 48px);
 }

 .nw-x__headline {
  font-size: calc(clamp(34px, 4.6vw, 60px) * var(--site-heading-scale));
 }

 .nw-x__hint {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-x__tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(36px, 4vw, 56px) clamp(28px, 3.4vw, 48px);
  margin: 0;
  /* Room for the last column's shadow, so it never spills past the page. */
  padding: 0 var(--nw-x-drop) 0 0;
  list-style: none;
 }

 .nw-x--2 .nw-x__tiles {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-x--4 .nw-x__tiles {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: clamp(24px, 2.6vw, 36px);
 }

 .nw-x__tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-wrap: break-word;
 }

 .nw-x__tile.is-stand-in {
  opacity: 0.45;
 }

 .nw-x__photo {
  display: block;
  overflow: hidden;
  border: 2px solid var(--nw-x-ink);
  border-radius: var(--site-radius);
  background: var(--nw-x-paper);
  box-shadow: var(--nw-x-drop) var(--nw-x-drop) 0 var(--nw-x-edge);
 }

 .nw-x__photo .nw-x__image {
  display: block;
  width: 100%;
  height: auto;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 .nw-x__title {
  margin: clamp(26px, 2.4vw, 32px) 0 0;
  font-family: var(--site-font-display);
  font-size: clamp(23px, 1vw + 17px, 28px);
  font-weight: 600;
  line-height: 1.2;
  color: var(--site-heading);
 }

 .nw-x__title-link {
  color: inherit;
  text-decoration: none;
 }

 .nw-x__title-link:hover {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
 }

 .nw-x__summary {
  margin: 8px 0 0;
  font-size: 16px;
  line-height: 1.5;
  color: var(--site-body);
 }

 .nw-x__facts {
  margin: 18px 0 0;
  border-top: 1px solid var(--site-border);
  padding: 0;
  list-style: none;
 }

 .nw-x__fact {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--site-border);
  padding: 10px 0;
  font-size: 15px;
  line-height: 1.4;
  color: var(--site-body);
 }

 .nw-x__fact-label {
  min-width: 0;
 }

 .nw-x__fact-value {
  flex: none;
  font-weight: 700;
  color: var(--site-heading);
  text-align: right;
  white-space: nowrap;
 }

 /* The link sits at the foot of its tile, so a row of tiles' links line up. */
 .nw-x__more {
  margin: auto 0 0;
  padding-top: 20px;
 }

 .nw-x__link {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: none;
 }

 /* Only the words are underlined: the arrow sits clear of the line, so the
    gap between them doesn't break it. */
 .nw-x__label {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
 }

 .nw-x__arrow {
  display: inline-block;
  transition: transform 160ms ease;
 }

 .nw-x__link:hover .nw-x__arrow {
  transform: translateX(4px);
 }

 .nw-x__title-link:focus-visible,
 .nw-x__link:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 4px;
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-x__arrow {
   transition: none;
  }
 }

 /* Tablets: four across fold to two, three stay while there's room. */
 @media (max-width: 1000px) {
  .nw-x--4 .nw-x__tiles {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 860px) {
  .nw-x--3 .nw-x__tiles {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 /* Phones: one tile a row, a shorter shadow. */
 @media (max-width: 640px) {
  .nw-x {
   --nw-x-drop: 5px;
  }

  .nw-x .nw-x__tiles {
   grid-template-columns: minmax(0, 1fr);
  }
 }
</style>
