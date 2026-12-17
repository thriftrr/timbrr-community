<script setup>
 // MILK (LUCI): the flyer wall. Product flyers (<MilkFlyerCard>) under a
 // section head, in a row that scrolls sideways (Home: four in view at 1280,
 // 1.5 on a phone, swiped) or a grid of four or three (Wear, Art). Under the
 // cards, optional facts in three typed columns (Art: framing, shipping, on
 // hold) and a typed line ("Sold out? Tell me you want it…").
 //
 // Filterable: the Page opener's chips (milk_intro) send `milk:filter`
 // { value } on the window, and the cards whose filter tags don't include it
 // hide. '' or 'all' shows them all. The canvas always shows every card.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // From a collection (wear, art): the cards are its entries, read by key
 // (app/utils/milk-collections.js); typed cards stand in while the canvas
 // waits for the studio's list. Those words can't be typed into here.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_PRODUCT_CARD_KEYS);
 useMilkReadOnly(fromCollection);
 const d = computed(() => (fromCollection.value && !standIn.value ? { ...props.data, cards: milkProductCards(entries.value, { current: props.data.current, match: props.data.match, max: props.data.max }) } : props.data));

 const layout = computed(() => (['row', 'grid3'].includes(d.value.layout) ? d.value.layout : 'grid4'));
 const cards = computed(() => (d.value.cards ?? []).flatMap((card, index) => (canvas || hasWords(card.name) || safeSrc(card.image?.src) ? [{ card, index }] : [])));
 const hasHead = computed(() => shows('eyebrow', d.value.eyebrow) || shows('title', d.value.title));
 const asideLink = computed(() => shows('aside_label', d.value.aside_label));
 const asideText = computed(() => !hasWords(d.value.aside_label) && shows('aside', d.value.aside));
 const facts = computed(() => (d.value.facts ?? []).flatMap((fact, index) => (canvas || hasWords(fact.title) || hasWords(fact.text) ? [{ fact, index }] : [])));
 // `foot_sold_only`: the line ("Sold out? Tell me…") only while a card is
 // sold out, or has a size that is. The canvas always shows it.
 const anySold = computed(() => (d.value.cards ?? []).some((card) => card.state === 'sold' || (card.sizes ?? []).some((size) => size.out)));
 const foot = computed(() => shows('foot', d.value.foot) && (canvas || !d.value.foot_sold_only || anySold.value));
 const anchor = computed(() => (/^[a-z][a-z0-9-]*$/.test(d.value.anchor ?? '') ? d.value.anchor : ''));
 const sizes = computed(() => (layout.value === 'grid3' ? '(min-width: 1120px) 340px, (min-width: 700px) 30vw, 45vw' : '(min-width: 1120px) 260px, (min-width: 700px) 30vw, 60vw'));

 // ── Filter (milk_intro's chips) ──
 const filter = ref('');
 const hidden = (card) => {
  if (canvas || !d.value.filterable) return false;
  const value = filter.value.trim().toLowerCase();
  if (!value || value === 'all') return false;
  return !(card.filter ?? []).some((tag) => String(tag).trim().toLowerCase() === value);
 };
 const onFilter = (event) => (filter.value = String(event?.detail?.value ?? ''));
 onMounted(() => window.addEventListener('milk:filter', onFilter));
 onBeforeUnmount(() => window.removeEventListener('milk:filter', onFilter));

 // ── The row's arrows on a wide screen are the section head's (none drawn
 // here: the design has none on the flyer rows); it scrolls by swipe, wheel
 // and keyboard (it's focusable when it overflows).
 const track = ref(null);
 const overflows = ref(false);
 let observer = null;
 const measure = () => {
  const el = track.value;
  overflows.value = Boolean(el && el.scrollWidth > el.clientWidth + 2);
 };
 onMounted(() => {
  if (layout.value !== 'row' || !track.value) return;
  measure();
  if ('ResizeObserver' in window) {
   observer = new ResizeObserver(measure);
   observer.observe(track.value);
  }
 });
 onBeforeUnmount(() => observer?.disconnect());

 const asideHref = computed(() => safeHref(d.value.aside_to));
 const NuxtLink = resolveComponent('NuxtLink');
 const asideIs = computed(() => (!asideHref.value ? 'span' : /^\/(?![/\\])/.test(asideHref.value) ? NuxtLink : 'a'));
 const asideAttrs = computed(() => {
  if (!asideHref.value) return {};
  return asideIs.value === 'a' ? { href: asideHref.value, ...tabAttrs(asideHref.value, d.value.aside_to_new_tab) } : { to: asideHref.value };
 });
</script>

<template>
 <MilkKitBlock :wall="d.wall" :anchor="anchor" class="milk-flyers" :class="[`milk-flyers--${layout}`, { 'milk-flyers--head': hasHead }]">
  <div class="milk-k-wrap">
   <MilkKitHead v-if="hasHead || asideLink || asideText" :data="d" eyebrow-field="eyebrow" title-field="title" class="milk-flyers__head">
    <template v-if="asideLink || asideText" #aside>
     <component :is="asideIs" v-if="asideLink" v-bind="asideAttrs" class="milk-k-link"><TbText :data="d" field="aside_label" :class="{ 'milk-flyers__wideonly': hasWords(d.aside_label_short) }" /><TbText v-if="hasWords(d.aside_label_short)" :data="d" field="aside_label_short" class="milk-flyers__phoneonly" /><span aria-hidden="true"> →</span></component>
     <TbText v-else :data="d" field="aside" tag="p" class="milk-flyers__aside" />
    </template>
   </MilkKitHead>

   <p v-if="!cards.length && canvas" class="milk-k-hint">{{ fromCollection ? 'Nothing in this collection to show yet.' : 'Add a card: a name and a price, or a photo.' }}</p>
   <div
    v-else-if="cards.length"
    ref="track"
    class="milk-flyers__cards"
    :tabindex="layout === 'row' && overflows ? 0 : undefined"
    :role="layout === 'row' && overflows ? 'region' : undefined"
    :aria-label="layout === 'row' && overflows ? d.title || 'Products' : undefined"
   >
    <MilkFlyerCard
     v-for="{ card, index } in cards"
     v-show="!hidden(card)"
     :key="index"
     class="milk-flyers__card"
     data-motion-item
     :style="{ '--milk-i': index }"
     :card="card"
     :data="d"
     :path="`cards.${index}`"
     :index="index"
     :sizes="sizes"
     :wall="Boolean(d.wall)"
    />
   </div>

   <div v-if="facts.length" class="milk-flyers__facts">
    <p v-for="{ fact, index } in facts" :key="index" class="milk-flyers__fact">
     <TbText v-if="shows(`facts.${index}.title`, fact.title)" :data="d" :field="`facts.${index}.title`" tag="b" />
     <TbText :data="d" :field="`facts.${index}.text`" />
    </p>
   </div>

   <TbRich v-if="foot" :data="d" field="foot" class="milk-flyers__foot" />
  </div>
 </MilkKitBlock>
</template>

<style>
 /* On a wall the flyers hang on a board: a faint fibreboard grain with a few
    old pin holes, behind the cards only (isolated, so it never covers them
    or the block's own background). */
 .milk-flyers.milk-wall {
  --milk-board-grain:
   radial-gradient(circle at 12% 18%, rgba(0, 0, 0, 0.55) 0 1.5px, transparent 2.5px),
   radial-gradient(circle at 63% 9%, rgba(0, 0, 0, 0.5) 0 1.5px, transparent 2.5px),
   radial-gradient(circle at 88% 74%, rgba(0, 0, 0, 0.5) 0 1.5px, transparent 2.5px),
   radial-gradient(circle at 37% 91%, rgba(0, 0, 0, 0.45) 0 1.5px, transparent 2.5px),
   url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='b'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65 0.12' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.85 0 0 0 0 0.8 0 0 0 0 0.7 0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23b)'/%3E%3C/svg%3E");
 }

 .milk-flyers.milk-wall .milk-flyers__cards {
  position: relative;
  isolation: isolate;
 }

 /* Grids: the board reaches a little past the cards. */
 .milk-flyers.milk-wall:not(.milk-flyers--row) .milk-flyers__cards::before {
  content: '';
  position: absolute;
  inset: -28px -20px;
  z-index: -1;
  pointer-events: none;
  border: 1px solid color-mix(in srgb, var(--site-border) 70%, transparent);
  background-color: color-mix(in srgb, var(--site-surface) 55%, transparent);
  background-image: var(--milk-board-grain);
  background-size: 100% 100%, 100% 100%, 100% 100%, 100% 100%, 220px 220px;
 }

 /* A row scrolls, so the board is the scroller's own background (it stays
    put while the flyers slide over it), with room for the angled tape. */
 .milk-flyers.milk-wall.milk-flyers--row .milk-flyers__cards {
  margin: -30px -16px;
  padding: 30px 16px 26px;
  scroll-padding-inline: 16px;
  border: 1px solid color-mix(in srgb, var(--site-border) 70%, transparent);
  background-color: color-mix(in srgb, var(--site-surface) 55%, transparent);
  background-image: var(--milk-board-grain);
  background-size: 100% 100%, 100% 100%, 100% 100%, 100% 100%, 220px 220px;
 }

 @media (max-width: 600px) {
  .milk-flyers.milk-wall:not(.milk-flyers--row) .milk-flyers__cards::before {
   inset: -18px -10px;
  }

  .milk-flyers.milk-wall.milk-flyers--row .milk-flyers__cards {
   margin: -26px calc(-1 * var(--milk-gutter));
   padding: 26px var(--milk-gutter) 22px;
   border-inline: 0;
   scroll-padding-inline: var(--milk-gutter);
  }
 }

 .milk-flyers__head {
  margin-bottom: 56px;
 }

 .milk-flyers__aside {
  margin: 0;
 }

 .milk-flyers__cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 64px 28px;
  align-items: start;
 }

 .milk-flyers--grid3 .milk-flyers__cards {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 64px 36px;
 }

 /* A row: four in view, the rest scroll sideways. Room above and to the
    sides so the tape and the tilt aren't clipped. */
 .milk-flyers--row .milk-flyers__cards {
  display: flex;
  gap: 28px;
  margin: -16px -10px;
  padding: 16px 10px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 10px;
  scrollbar-width: none;
 }

 .milk-flyers--row .milk-flyers__cards::-webkit-scrollbar {
  display: none;
 }

 .milk-flyers--row .milk-flyers__card {
  flex: none;
  width: calc((100% - 3 * 28px) / 4);
  scroll-snap-align: start;
 }

 .milk-flyers__facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;
  margin-top: 64px;
  padding-top: 28px;
  border-top: 1px solid var(--site-border);
 }

 .milk-flyers__fact {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-flyers__fact b {
  display: block;
  margin-bottom: 6px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-flyers__foot {
  margin-top: 56px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-flyers__foot p {
  margin: 0;
 }

 .milk-flyers__foot a {
  color: var(--site-heading);
 }

 /* The room around it, as the frames: unset look fields only (Timbrr's Space
    above / below still win). Two rows in a row share less room (Home); a
    wall under a page opener starts closer (Wear, Art); under an item, the
    item's story sets the room (j5TKMMFNSE). */
 .milk-intro + .milk-flyers,
 [data-block-id]:has(> .milk-intro) + [data-block-id] > .milk-flyers {
  padding-top: var(--site-space-above, 64px);
 }

 .milk-intro + .milk-flyers--head,
 [data-block-id]:has(> .milk-intro) + [data-block-id] > .milk-flyers--head {
  padding-top: var(--site-space-above, 72px);
 }

 .milk-flyers--row + .milk-flyers--row,
 [data-block-id]:has(> .milk-flyers--row) + [data-block-id] > .milk-flyers--row {
  padding-top: var(--site-space-above, clamp(28px, 5.625vw, 72px));
 }

 .milk-flyers--row:has(+ .milk-flyers--row),
 [data-block-id]:has(+ [data-block-id] > .milk-flyers--row) > .milk-flyers--row {
  padding-bottom: var(--site-space-below, clamp(28px, 5.625vw, 72px));
 }

 .milk-item + .milk-flyers,
 [data-block-id]:has(> .milk-item) + [data-block-id] > .milk-flyers {
  padding-top: var(--site-space-above, 0px);
 }

 @media (max-width: 1000px) {
  .milk-flyers__cards,
  .milk-flyers--grid3 .milk-flyers__cards {
   grid-template-columns: repeat(3, minmax(0, 1fr));
   gap: 48px 24px;
  }

  .milk-flyers--row .milk-flyers__card {
   width: calc((100% - 2 * 24px) / 2.6);
  }
 }

 @media (max-width: 700px) {
  .milk-flyers__cards,
  .milk-flyers--grid3 .milk-flyers__cards {
   grid-template-columns: repeat(2, minmax(0, 1fr));
   gap: 40px 16px;
  }

  .milk-flyers__facts {
   grid-template-columns: minmax(0, 1fr);
   gap: 20px;
  }
 }

 @media (max-width: 600px) {
  .milk-flyers__head {
   margin-bottom: 36px;
  }

  /* Swiped: 228px cards from screen edge to screen edge. */
  .milk-flyers--row .milk-flyers__cards {
   gap: 16px;
   margin: -12px calc(-1 * var(--milk-gutter));
   padding: 12px var(--milk-gutter);
   scroll-padding-inline: var(--milk-gutter);
  }

  .milk-flyers--row .milk-flyers__card {
   width: 228px;
  }

  /* Grids on a phone: big originals (grid3) one to a row; a grid of four
     stays two across, with the price under the name so a name like
     "BASEMENT HYMN" breaks between words, not inside one. */
  .milk-flyers--grid3 .milk-flyers__cards {
   grid-template-columns: minmax(0, 1fr);
   gap: 48px;
  }

  .milk-flyers--grid4 .milk-flyer__meta {
   flex-direction: column;
   gap: 6px;
  }

  .milk-flyers--grid4 .milk-flyer__name {
   font-size: 17px;
  }

  .milk-flyers--grid4 .milk-flyer__stamp {
   top: 18px;
   left: 16px;
  }

  .milk-flyers__foot {
   margin-top: 40px;
  }
 }

 @media (prefers-reduced-motion: no-preference) {
  .milk-flyers--row .milk-flyers__cards {
   scroll-behavior: smooth;
  }
 }
 .milk-flyers .milk-flyers__phoneonly {
  display: none;
 }

 @media (max-width: 600px) {
  .milk-flyers .milk-flyers__wideonly {
   display: none;
  }

  .milk-flyers .milk-flyers__phoneonly {
   display: inline;
  }
 }
</style>
