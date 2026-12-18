<script setup>
 // North Wall's "Explore North Wall": two to four tiles under a big headline.
 // A tile is a photo (framed, with the gym's hard offset shadow), a title, a
 // line of summary, its facts as one quiet line and a text link: no boxes and
 // no rules between its parts. The look (`look`) only moves those parts:
 //  columns    a small square photo beside each title, two to four across
 //  rows       one a row: photo, words, link at the right; one rule between rows
 //  alternate  a half-width photo beside the words, swapping sides each row
 //  index      the first tile's photo large, beside a numbered list
 //  strip      words in columns, the photos edge to edge beneath them
 // The photo and the title go where the text link goes; the tile as a whole
 // is not a link, so its words can be selected and, on the canvas, typed into.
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
 // Another site opens in a new tab unless the box says otherwise
 // (app/utils/new-tab.js).
 const NuxtLink = resolveComponent('NuxtLink');
 const link = (href, newTab) => {
  const tab = tabAttrs(href, newTab);
  return canvas ? { is: 'a', bind: { href, ...tab } } : { is: NuxtLink, bind: { to: href, ...tab } };
 };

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

 const look = computed(() => nwxLook(props.data.look));
 const across = computed(() => nwxColumns(props.data.columns));
 // Index and Photo strip draw the photos apart from the words.
 const apart = computed(() => look.value === 'index' || look.value === 'strip');
 const ratio = computed(() => ({ columns: '1 / 1', alternate: '16 / 10' })[look.value] ?? '4 / 3');
 const sizes = computed(() => ({ columns: '120px', rows: '(min-width: 700px) 260px, 112px', alternate: '(min-width: 760px) 50vw, 100vw' })[look.value] ?? '(min-width: 700px) 33vw, 100vw');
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
 // Index: the first tile with a photo, large.
 const lead = computed(() => tiles.value.find((tile) => tile.image?.src) ?? tiles.value[0]);
 const hasLink = (tile) => has(tile, 'link_label') && Boolean(tile.href || (canvas && tile.at));
</script>

<template>
 <section
  class="tb-section nw-x"
  :class="[`nw-x--${look}`, `nw-x--${across}`]"
  :style="look === 'strip' ? { '--nw-x-count': tiles.length || 1 } : undefined"
  :hidden="!tiles.length && !canvas ? true : undefined"
 >
  <div class="tb-wrap">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="nw-x__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-x__headline" />
   </header>
   <p v-if="hint" class="nw-x__hint">{{ hint }}</p>
   <div v-else-if="tiles.length" class="nw-x__body">
    <div v-if="look === 'index' && lead" class="nw-x__lead">
     <TbImage :image="lead.image" :field="at(lead, 'image')" ratio="auto" sizes="(min-width: 860px) 45vw, 100vw" class="nw-x__image" />
    </div>
    <component :is="look === 'index' ? 'ol' : 'ul'" class="nw-x__tiles" role="list">
     <li v-for="(tile, index) in tiles" :key="tile.at || tile.id || index" class="nw-x__tile" :class="{ 'is-stand-in': tile.standIn }">
      <component
       :is="tile.href ? link(tile.href).is : 'div'"
       v-if="!apart"
       v-bind="tile.href ? link(tile.href, tile.newTab).bind : {}"
       class="nw-x__photo"
       :tabindex="tile.href ? -1 : undefined"
       :aria-hidden="tile.href && !tile.image.alt ? 'true' : undefined"
      >
       <TbImage :image="tile.image" :field="at(tile, 'image')" :ratio="ratio" :sizes="sizes" class="nw-x__image" />
      </component>
      <span v-if="look === 'index'" class="nw-x__number" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
      <div class="nw-x__words">
       <h3 v-if="has(tile, 'title')" class="nw-x__title">
        <component :is="link(tile.href).is" v-if="tile.href" v-bind="link(tile.href, tile.newTab).bind" class="nw-x__title-link">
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
        <component :is="link(tile.href).is" v-bind="link(tile.href, tile.newTab).bind" class="nw-x__link">
         <span class="tb-spread" :data-spread="tile.link_label">
          <TbText v-if="tile.at" :data="data" :field="at(tile, 'link_label')" class="nw-x__label" />
          <span v-else class="nw-x__label">{{ tile.link_label }}</span>
         </span>
         <span class="nw-x__arrow" aria-hidden="true">→</span>
        </component>
       </p>
      </div>
     </li>
    </component>
   </div>
  </div>
  <div v-if="look === 'strip' && tiles.length && !hint" class="nw-x__strip">
   <TbImage v-for="(tile, index) in tiles" :key="tile.at || tile.id || index" :image="tile.image" :field="at(tile, 'image')" ratio="auto" sizes="(min-width: 700px) 33vw, 100vw" class="nw-x__image" />
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark
    band repaints the --site-* variables for what's inside (site.css, § The
    look of a block). The photo's frame keeps them, as the Prices & visit
    tiles do; the hard offset shadow is the page's heading color. On a band the part of
    the frame that would be lost against the fill takes the band's ink. */
 .nw-x {
  --nw-x-paper: var(--site-bg);
  --nw-x-ink: var(--site-heading);
  --nw-x-edge: var(--site-heading);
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
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-x__tile {
  min-width: 0;
  overflow-wrap: break-word;
 }

 .nw-x__tile.is-stand-in {
  opacity: 0.45;
 }

 /* The photo: framed, with the gym's hard offset shadow. */
 .nw-x__photo,
 .nw-x__lead {
  display: block;
  overflow: hidden;
  border: 2px solid var(--nw-x-ink);
  border-radius: var(--site-radius);
  background: var(--nw-x-paper);
  box-shadow: var(--nw-x-drop) var(--nw-x-drop) 0 var(--nw-x-edge);
 }

 .nw-x .nw-x__image {
  display: block;
  width: 100%;
  height: auto;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 .nw-x__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(23px, 1vw + 17px, 28px);
  font-weight: var(--site-heading-weight);
  line-height: 1.15;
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
  line-height: 1.55;
  color: var(--site-body);
 }

 /* The facts: one quiet line, a dot between them (Columns stacks them). */
 .nw-x__facts {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 14px;
  line-height: 1.6;
  color: var(--site-muted);
 }

 .nw-x__fact {
  display: inline;
 }

 .nw-x__fact + .nw-x__fact::before {
  content: ' · ';
 }

 .nw-x__fact-value {
  margin-left: 0.3em;
  font-weight: var(--site-heading-weight);
  white-space: nowrap;
 }

 .nw-x__more {
  margin: 16px 0 0;
 }

 .nw-x__link {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-family: var(--site-font-display);
  font-size: 15px;
  font-weight: 600;
  color: var(--site-accent);
  text-decoration: none;
  white-space: nowrap;
 }

 /* Only the words are underlined: the arrow sits clear of the line, so the
    gap between them doesn't break it. */
 .nw-x__label {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
 }

 /* The link moves as the site's buttons do (site.css, § Buttons). */
 .nw-x__label {
  transition: letter-spacing var(--site-button-time, 160ms) var(--site-button-ease, ease);
 }

 .nw-x__arrow {
  display: inline-block;
  transition: transform var(--site-button-time, 160ms) var(--site-button-ease, ease);
 }

 .nw-x__link:hover .nw-x__arrow {
  transform: translateX(var(--site-button-shift, 4px));
 }

 .nw-x__link:hover .nw-x__label {
  letter-spacing: var(--site-button-tracking);
 }

 .nw-x__title-link:focus-visible,
 .nw-x__link:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 4px;
 }

 /* Columns: two to four across, a small square photo beside each title, the
    facts a line each, the links lined up along the foot. */
 .nw-x--columns .nw-x__tiles,
 .nw-x--strip .nw-x__tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(36px, 4vw, 56px) clamp(28px, 3.6vw, 56px);
 }

 .nw-x--columns.nw-x--2 .nw-x__tiles,
 .nw-x--strip.nw-x--2 .nw-x__tiles {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .nw-x--columns.nw-x--4 .nw-x__tiles,
 .nw-x--strip.nw-x--4 .nw-x__tiles {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: clamp(24px, 2.6vw, 36px);
 }

 .nw-x--columns .nw-x__tile {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  grid-template-rows: auto auto auto 1fr;
  grid-template-areas: 'photo title' 'summary summary' 'facts facts' 'more more';
  column-gap: 18px;
  align-items: center;
 }

 .nw-x--columns .nw-x__words,
 .nw-x--rows .nw-x__words {
  display: contents;
 }

 .nw-x--columns .nw-x__photo {
  grid-area: photo;
  --nw-x-drop: 5px;
  margin-right: 5px;
 }

 .nw-x--columns .nw-x__title {
  grid-area: title;
 }

 .nw-x--columns .nw-x__summary {
  grid-area: summary;
  margin-top: 18px;
  font-size: 16.5px;
 }

 .nw-x--columns .nw-x__facts {
  grid-area: facts;
  margin-top: 10px;
 }

 .nw-x--columns .nw-x__fact {
  display: block;
 }

 .nw-x--columns .nw-x__fact + .nw-x__fact::before {
  content: none;
 }

 .nw-x--columns .nw-x__more {
  grid-area: more;
  align-self: end;
  margin: 0;
  padding-top: 18px;
 }

 /* Rows: the headline at the left of the rows on a wide screen; one a row,
    the photo at the left, the link at the right, and one rule between rows. */
 @media (min-width: 1100px) {
  .nw-x--rows .tb-wrap:has(> .nw-x__head) {
   display: grid;
   grid-template-columns: minmax(0, 1fr) minmax(0, 2.6fr);
   gap: clamp(48px, 5vw, 72px);
   align-items: start;
  }

  .nw-x--rows .nw-x__head {
   margin: 26px 0 0;
  }

  .nw-x--rows .nw-x__headline {
   font-size: calc(clamp(34px, 3.6vw, 56px) * var(--site-heading-scale));
  }
 }

 .nw-x--rows .nw-x__tile {
  display: grid;
  grid-template-columns: clamp(180px, 20vw, 260px) minmax(0, 1fr) auto;
  grid-template-rows: 1fr auto auto auto 1fr;
  grid-template-areas: 'photo . more' 'photo title more' 'photo summary more' 'photo facts more' 'photo . more';
  column-gap: clamp(24px, 3vw, 40px);
  padding: 26px var(--nw-x-drop) 26px 0;
 }

 .nw-x--rows .nw-x__tile + .nw-x__tile {
  border-top: 1px solid var(--site-border);
 }

 .nw-x--rows .nw-x__photo {
  grid-area: photo;
  --nw-x-drop: 5px;
  margin-bottom: 5px;
 }

 .nw-x--rows .nw-x__title {
  grid-area: title;
 }

 .nw-x--rows .nw-x__summary {
  grid-area: summary;
  margin-top: 6px;
 }

 .nw-x--rows .nw-x__facts {
  grid-area: facts;
 }

 .nw-x--rows .nw-x__more {
  grid-area: more;
  align-self: center;
  margin: 0;
 }

 /* Alternating: a half-width photo beside the words, swapping sides. */
 .nw-x--alternate .nw-x__tiles {
  display: grid;
  gap: clamp(48px, 6vw, 80px);
  padding-right: var(--nw-x-drop);
 }

 .nw-x--alternate .nw-x__tile {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(32px, 4.5vw, 64px);
  align-items: center;
 }

 .nw-x--alternate .nw-x__tile:nth-child(even) .nw-x__photo {
  order: 2;
 }

 .nw-x--alternate .nw-x__title {
  font-size: calc(clamp(28px, 2.4vw + 10px, 40px) * var(--site-heading-scale));
  letter-spacing: -0.01em;
 }

 .nw-x--alternate .nw-x__summary {
  max-width: 30em;
  margin-top: 12px;
  font-size: 18px;
 }

 .nw-x--alternate .nw-x__facts {
  margin-top: 12px;
  font-size: 15px;
 }

 .nw-x--alternate .nw-x__more {
  margin-top: 24px;
 }

 .nw-x--alternate .nw-x__link {
  font-size: 16px;
 }

 /* Index: the first photo large, beside a numbered list. */
 .nw-x--index .nw-x__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: clamp(36px, 4.5vw, 64px);
  align-items: stretch;
  padding-right: var(--nw-x-drop);
 }

 /* The photo fills the list's height, never sets it. */
 .nw-x--index .nw-x__lead {
  position: relative;
  min-height: 420px;
 }

 .nw-x--index .nw-x__lead .nw-x__image {
  position: absolute;
  inset: 0;
  height: 100%;
 }

 .nw-x--index .nw-x__tiles {
  border-top: 2px solid var(--site-heading);
 }

 .nw-x--index .nw-x__tile {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 18px;
  border-bottom: 1px solid var(--site-border);
  padding: 26px 0;
 }

 .nw-x__number {
  font-family: var(--site-font-display);
  font-size: 28px;
  font-weight: var(--site-heading-weight);
  line-height: 1.1;
  color: var(--site-eyebrow);
 }

 .nw-x--index .nw-x__more {
  margin-top: 10px;
 }

 /* Photo strip: words in columns, the photos edge to edge beneath them, the
    block's own room below given to the photos. */
 .nw-x--strip {
  padding-bottom: 0;
 }

 .nw-x--strip .nw-x__tile {
  display: flex;
  flex-direction: column;
 }

 .nw-x--strip .nw-x__words {
  display: flex;
  flex: 1;
  flex-direction: column;
 }

 .nw-x--strip .nw-x__title {
  font-size: clamp(25px, 1.2vw + 17px, 30px);
 }

 .nw-x--strip .nw-x__summary {
  margin-top: 12px;
  font-size: 16.5px;
 }

 .nw-x--strip .nw-x__facts {
  margin-top: 10px;
 }

 .nw-x--strip .nw-x__more {
  margin-top: auto;
  padding-top: 18px;
 }

 .nw-x__strip {
  display: grid;
  grid-template-columns: repeat(var(--nw-x-count), minmax(0, 1fr));
  margin-top: clamp(44px, 5vw, 64px);
 }

 .nw-x .nw-x__strip .nw-x__image {
  height: clamp(140px, 17vw, 240px);
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-x__label,
  .nw-x__arrow {
   transition: none;
  }
 }

 /* Tablets: four across fold to two, three stay while there's room; Index
    and Alternating stack, the photo first. */
 @media (max-width: 1000px) {
  .nw-x--4 .nw-x__tiles {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 860px) {
  .nw-x--columns.nw-x--3 .nw-x__tiles,
  .nw-x--strip.nw-x--3 .nw-x__tiles {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .nw-x--index .nw-x__body {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-x--index .nw-x__lead {
   min-height: 0;
  }

  .nw-x--index .nw-x__lead .nw-x__image {
   position: static;
   aspect-ratio: 16 / 10;
  }
 }

 @media (max-width: 760px) {
  .nw-x--alternate .nw-x__tile {
   grid-template-columns: minmax(0, 1fr);
   gap: 24px;
  }

  .nw-x--alternate .nw-x__tile:nth-child(even) .nw-x__photo {
   order: 0;
  }
 }

 /* Phones: one tile a row, a shorter shadow; Rows keeps a small photo at the
    left and puts the link under the words. */
 @media (max-width: 640px) {
  .nw-x {
   --nw-x-drop: 5px;
  }

  .nw-x.nw-x--columns .nw-x__tiles,
  .nw-x.nw-x--strip .nw-x__tiles {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-x--rows .nw-x__tile {
   grid-template-columns: 104px minmax(0, 1fr);
   grid-template-rows: auto;
   grid-template-areas: 'photo title' 'photo summary' 'photo facts' 'photo more';
   align-items: start;
   padding: 22px var(--nw-x-drop) 22px 0;
  }

  .nw-x--rows .nw-x__photo {
   --nw-x-drop: 4px;
  }

  .nw-x--rows .nw-x__more {
   align-self: start;
   margin-top: 12px;
  }

  .nw-x--index .nw-x__tile {
   grid-template-columns: 44px minmax(0, 1fr);
   gap: 12px;
  }

  .nw-x__number {
   font-size: 22px;
  }
 }
</style>
