<script setup>
 // The Ready-to-Play Package: one night-felt card on whatever ground the
 // page has. Photos (when there are any), a top rule that carries the rail's
 // sights, the brass rack-of-balls mark across from the price (the card's
 // one big numeral), the words, what's in it as a two-column list behind
 // brass diamonds, and one control: the
 // brass button, or, once the package is on the enquiry (state: added), the
 // outlined, ticked "Added to your table" with a small Remove link under it.
 // A filled Was is struck through above the price and a filled Offer is the
 // brass-outlined banner: Randy's deposit bonus.
 //
 // The card measures itself, not the window: from about 820px of room it
 // lies down, photos as the left third, and in a Split's column it stays
 // upright however wide the page is.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const photos = computed(() => ['photo', 'photo2'].filter((key) => safeSrc(props.data[key]?.src)));
 const added = computed(() => props.data.state === 'added');
 const buttonHref = computed(() => safeHref(props.data.button_to));
 const removeHref = computed(() => safeHref(props.data.remove_to));
 // The fifteen balls of a rack, row by row, on a 72 × 64 grid.
 const BALLS = [1, 2, 3, 4, 5].flatMap((row) => Array.from({ length: row }, (_, at) => ({ cx: 36 - 7 * (row - 1) + 14 * at, cy: 8 + 12 * (row - 1) })));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-pk-block">
  <div class="bpt-pk-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div class="bpt-pk bpt-felt" :class="{ 'bpt-pk--photos': photos.length, 'bpt-pk--added': added }">
    <div v-if="photos.length" class="bpt-pk-ph" :class="{ 'bpt-pk-ph--one': photos.length === 1 }">
     <TbImage v-for="key in photos" :key="key" :image="data[key]" :field="key" ratio="auto" sizes="(min-width: 900px) 320px, 100vw" />
    </div>
    <div class="bpt-pk-in">
     <p class="bpt-pk-rule" aria-hidden="true"><span class="bpt-sights"><i /><i /><i /></span></p>
     <div class="bpt-pk-top">
      <svg class="bpt-pk-mark" width="54" height="48" viewBox="0 0 72 64" aria-hidden="true">
       <g fill="currentColor"><circle v-for="ball in BALLS" :key="`${ball.cx}-${ball.cy}`" :cx="ball.cx" :cy="ball.cy" r="6" /></g>
      </svg>
      <p class="bpt-pk-pr">
       <s v-if="shows('was', data.was)" class="bpt-pk-was"><TbText :data="data" field="was" /></s>
       <TbText v-if="shows('price', data.price)" :data="data" field="price" class="bpt-pk-p" />
       <TbText v-if="shows('price_note', data.price_note)" :data="data" field="price_note" class="bpt-pk-pn" />
      </p>
     </div>
     <TbText v-if="shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" tag="p" class="bpt-eb" />
     <TbText v-if="shows('title', data.title)" :data="data" field="title" :tag="inColumn ? 'h3' : 'h2'" class="bpt-pk-t" />
     <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-pk-b" multiline />
     <TbText v-if="shows('offer', data.offer)" :data="data" field="offer" tag="p" class="bpt-pk-offer" multiline />
     <ul v-if="data.items.length" class="bpt-pk-l">
      <li v-for="(item, index) in data.items" :key="index"><i class="bpt-pk-dia" aria-hidden="true" /><TbText :data="data" :field="`items.${index}.text`" /></li>
     </ul>
     <div v-if="added" class="bpt-pk-act">
      <p class="bpt-pk-on">
       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
       <TbText :data="data" field="added_label" />
      </p>
      <a v-if="shows('remove_label', data.remove_label)" :href="removeHref" v-bind="tabAttrs(removeHref, data.remove_to_new_tab)" class="bpt-pk-rm"><TbText :data="data" field="remove_label" /></a>
     </div>
     <div v-else-if="shows('button_label', data.button_label)" class="bpt-pk-act">
      <a :href="buttonHref" v-bind="tabAttrs(buttonHref, data.button_to_new_tab)" class="bpt-btn bpt-btn--brass bpt-btn--wide bpt-pk-btn"><TbText :data="data" field="button_label" /></a>
     </div>
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-pk-wrap {
  container: bpt-pk / inline-size;
 }

 .bpt-pk {
  max-width: 960px;
  margin-inline: auto;
  border-radius: var(--bpt-r-card);
  overflow: hidden;
 }

 /* Inside the card the accent is brass: the eyebrow, the focus ring. */
 .bpt .bpt-pk a:focus-visible {
  outline-color: var(--bpt-brass);
 }

 /* ── Photos: a wide one and a narrow one, a hairline of felt between ── */
 .bpt-pk-ph {
  display: grid;
  grid-template-columns: 1.7fr 1fr;
  gap: 3px;
  height: 176px;
  background: var(--bpt-felt-line);
 }

 .bpt-pk-ph--one {
  grid-template-columns: 1fr;
 }

 .bpt-pk-ph .tb-image {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  max-width: none;
  object-fit: cover;
  border-radius: 0;
 }

 /* ── Words ── */
 .bpt-pk-in {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 24px 24px;
 }

 /* The top rule: the rail's sights, then a hairline to the card's edge. */
 .bpt-pk-rule {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 6px;
 }

 .bpt-pk-rule::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--bpt-felt-line);
 }

 .bpt-pk-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 6px;
 }

 .bpt-pk-mark {
  display: block;
  flex: none;
  color: var(--bpt-brass);
 }

 .bpt-pk-pr {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  margin: 0;
  text-align: right;
 }

 .bpt-pk-was {
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1;
  color: var(--bpt-felt-muted);
  text-decoration: line-through;
 }

 .bpt-pk-p {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-3xl);
  line-height: 0.95;
  letter-spacing: -0.035em;
  font-variant-numeric: lining-nums;
  color: var(--bpt-brass);
  white-space: nowrap;
 }

 /* Beside the big numeral, the small label. */
 .bpt-pk-pn {
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1.3;
  color: var(--bpt-felt-muted);
 }

 .bpt-pk-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--bpt-felt-ink);
  text-wrap: balance;
 }

 .bpt-pk-b {
  margin: 0;
  max-width: 52ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-felt-muted);
 }

 .bpt-pk-offer {
  margin: 4px 0 0;
  padding: 12px 14px;
  border: 1.5px solid var(--bpt-brass);
  border-radius: var(--bpt-r-thumb);
  color: var(--bpt-brass);
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  line-height: 1.35;
 }

 /* What's in it: two neat columns, each item behind one brass diamond. */
 .bpt-pk-l {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 20px;
  margin: 6px 0 0;
  padding: 16px 0 4px;
  list-style: none;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-pk-l li {
  display: flex;
  align-items: baseline;
  gap: 11px;
  min-width: 0;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.3;
  color: var(--bpt-felt-ink);
  overflow-wrap: anywhere;
 }

 .bpt-pk-dia {
  flex: none;
  width: 6px;
  height: 6px;
  margin-left: 2px;
  border-radius: 1px;
  background: var(--bpt-brass);
  transform: translateY(-2px) rotate(45deg);
 }

 /* ── The control ── */
 .bpt-pk-act {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  margin-top: 8px;
 }

 /* A long label (the deposit offer's) wraps rather than run off a phone. */
 .bpt-pk .bpt-pk-btn {
  padding: 10px 20px;
  line-height: 1.2;
  white-space: normal;
  text-align: center;
 }

 .bpt-pk-on {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  margin: 0;
  padding: 10px 20px;
  border: 1.5px solid var(--bpt-brass);
  border-radius: var(--bpt-r-control);
  color: var(--bpt-brass);
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.2;
  text-align: center;
 }

 .bpt-pk-on svg {
  flex: none;
 }

 .bpt-pk-rm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0 12px;
  color: var(--bpt-felt-ink);
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 /* ── With room: the card lies down, photos as its left third ── */
 @container bpt-pk (min-width: 820px) {
  .bpt-pk--photos {
   display: grid;
   grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }

  /* The photos take the height the words set, never the other way round:
     they're laid over their column, the wide one above the narrow one. */
  .bpt-pk-ph {
   position: relative;
   display: block;
   height: auto;
   min-height: 320px;
  }

  .bpt-pk-ph .tb-image {
   position: absolute;
   inset: 0 0 auto;
   height: calc(63% - 1.5px);
  }

  .bpt-pk-ph .tb-image + .tb-image {
   inset: auto 0 0;
   height: calc(37% - 1.5px);
  }

  .bpt-pk-ph--one .tb-image {
   inset: 0;
   height: 100%;
  }

  .bpt-pk-in {
   gap: 14px;
   padding: 32px 40px 36px;
  }

  .bpt-pk-l {
   gap: 14px 32px;
   padding-top: 20px;
  }

  .bpt-pk-p {
   font-size: calc(var(--bpt-t-3xl) * 1.1);
  }

  .bpt-pk-act {
   flex-direction: row;
   flex-wrap: wrap;
   align-items: center;
   gap: 8px 16px;
  }

  .bpt-pk .bpt-pk-btn,
  .bpt-pk-on {
   width: auto;
   min-width: 280px;
  }

  .bpt-pk .bpt-pk-btn {
   display: inline-flex;
  }
 }
</style>
