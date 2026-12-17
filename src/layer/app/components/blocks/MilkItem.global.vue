<script setup>
 // MILK (LUCI): a product's page (Doop j5TKMMFNSE, 503QVWlGDa). The name is
 // the page's h1 when this block opens the page.
 //
 // Wide: the breadcrumb, then the big photo with every photo as a thumbnail
 // under it, in order (a click shows one big, marks its thumbnail and brings
 // the big photo back into view) beside the buying column, which
 // sticks while the photos scroll: tags, name, price, the spec table, the
 // 1-of-1 hold note, sizes, Grab one, the small print and how it gets to
 // you. Under a rule, the story of the piece and a back link.
 //
 // Phone: the photos are a swipe carousel from edge to edge with dots, the
 // breadcrumb comes after it, and a bar with the price and Grab one sticks
 // to the bottom of the window while the main button is out of view.
 //
 // Grab one goes through the kit's bag (addToBag). With sizes, it waits
 // for one; a one-of-one already in the bag says "In the stash" (pressing it
 // opens the bag); just added, it says the added label until the bag changes
 // again; sold, it says Sold and can't be pressed; on hold (someone ordered
 // it and hasn't paid), it says On hold, can't be pressed and the hold words
 // show; with no price yet (0, or a "[$]" stand-in) it says No price yet. Soon.
 // and can't be pressed. Nothing is added on the canvas.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const heading = useHeadingTag();
 const route = useRoute();
 const NuxtLink = resolveComponent('NuxtLink');
 const bag = useMilkBag();

 // From an entry (the Wear or Art page design, `entry_slug` {slug}): the
 // product is that entry's (app/utils/milk-collections.js milkProductItem),
 // over this block's own words; on the canvas with no entry, the first.
 const fromEntry = computed(() => props.data.from === 'entry');
 const { entries, standIn } = await useMilkEntries(() => (fromEntry.value ? props.data.source : null), MILK_PRODUCT_ITEM_KEYS);
 useMilkReadOnly(fromEntry);
 const entry = computed(() => (fromEntry.value && !standIn.value ? milkCurrentEntry(entries.value, props.data.entry_slug, { canvas: Boolean(canvas) }) : null));
 const d = computed(() => (entry.value ? milkProductItem(entry.value, props.data.source?.collection, props.data) : props.data));

 function linkTo(to, newTab) {
  const address = safeHref(to);
  if (!address) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(address)) return { is: NuxtLink, attrs: { to: address } };
  return { is: 'a', attrs: { href: address, ...tabAttrs(address, newTab) } };
 }

 // ── Photos ──
 const gallery = computed(() => d.value.gallery ?? []);
 // The thumbnails keep their order; the one in the big slot is marked.
 const shown = ref(0);
 const mainIndex = computed(() => (shown.value < gallery.value.length ? shown.value : 0));
 const thumbs = computed(() => (gallery.value.length > 1 ? gallery.value.map((_, index) => index) : []));
 const galleryEl = ref(null);
 // A click shows that photo big and, when the page has scrolled away from
 // it, brings the big photo back into view under the sticky header.
 const show = (index) => {
  shown.value = index;
  const el = galleryEl.value;
  if (canvas || !el) return;
  const room = 120;
  const top = el.getBoundingClientRect().top;
  if (top >= room - 1 && top < window.innerHeight / 2) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.max(0, window.scrollY + top - room), behavior: reduced ? 'auto' : 'smooth' });
 };
 const photoOf = (index) => gallery.value[index] ?? {};
 const altOf = (index, where) => `${d.value.name || 'Photo'}${where ? `, ${where}` : ''}`;

 // The phone carousel's dots follow the swipe.
 const track = ref(null);
 const slide = ref(0);
 const onTrack = () => {
  const el = track.value;
  if (!el || !el.clientWidth) return;
  slide.value = Math.round(el.scrollLeft / el.clientWidth);
 };
 const goSlide = (index) => {
  const el = track.value;
  if (!el) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollTo({ left: index * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
 };

 // ── Words ──
 const crumbs = computed(() => (d.value.crumbs ?? []).flatMap((crumb, index) => (canvas || hasWords(crumb.label) ? [{ crumb, index }] : [])));
 const tags = computed(() => (d.value.tags ?? []).flatMap((tag, index) => (canvas || hasWords(tag.text) ? [{ tag, index }] : [])));
 const specs = computed(() => (d.value.specs ?? []).flatMap((spec, index) => (canvas || hasWords(spec.value) ? [{ spec, index }] : [])));
 const delivery = computed(() => (d.value.delivery ?? []).flatMap((row, index) => (canvas || hasWords(row.text) ? [{ row, index }] : [])));
 const one = computed(() => Boolean(d.value.one));
 const sold = computed(() => Boolean(d.value.sold));
 const held = computed(() => !sold.value && Boolean(d.value.hold));
 const holdNote = computed(() => one.value && !sold.value && !held.value && shows('one_note', d.value.one_note));
 const heldNote = computed(() => held.value && shows('hold_text', d.value.hold_text));
 const hasStory = computed(() => shows('story_title', d.value.story_title) || shows('story', d.value.story) || shows('story_small', d.value.story_small));
 const back = computed(() => (shows('back_label', d.value.back_label) ? linkTo(d.value.back_to, d.value.back_to_new_tab) : null));

 // ── Sizes and the bag ──
 const sizes = computed(() => (d.value.sizes ?? []).filter((size) => canvas || hasWords(size.label)));
 const size = ref('');
 const slug = (value) =>
  String(value ?? '')
   .toLowerCase()
   .replace(/[^a-z0-9]+/g, '-')
   .replace(/^-|-$/g, '');
 const id = computed(() => d.value.product_id || slug(d.value.name) || 'item');
 const kind = computed(() => (MILK_KINDS.includes(d.value.kind) ? d.value.kind : 'other'));
 // A size can carry its own price (a print: 11×14 $35, 18×24 $60). Then the
 // picked size's price is shown and charged, and the bag line is the size's
 // label alone, as milk_flyers writes it, so a print added from its flyer and
 // from its page is the same line. Before a size is picked: "Price as shown"
 // (from $35), else the price.
 const sizedPrices = computed(() => sizes.value.some((item) => Number(item.price) > 0));
 const pickedPrice = computed(() => Number(sizes.value.find((item) => item.label === size.value)?.price) || 0);
 const unitPrice = computed(() => pickedPrice.value || Number(d.value.price) || 0);
 const price = computed(() => (pickedPrice.value ? milkMoney(pickedPrice.value) : hasWords(d.value.price_label) ? d.value.price_label : milkMoney(Number(d.value.price) || 0)));
 const priced = computed(() => Number(d.value.price) > 0 || sizes.value.some((item) => !item.out && Number(item.price) > 0));
 const option = computed(() => {
  if (one.value) return ['1 of 1', d.value.fit_short].filter(hasWords).join(' · ');
  if (sizedPrices.value) return size.value;
  return [d.value.color, size.value ? `Size ${size.value}` : ''].filter(hasWords).join(' · ');
 });
 const inBag = computed(() => one.value && bag.lines.some((line) => line.id === id.value));
 const needsSize = computed(() => sizes.value.length > 0 && !size.value);
 const added = ref(false);
 let adding = false;
 const onChanged = () => {
  if (!adding) added.value = false;
 };

 const state = computed(() => (sold.value ? 'sold' : held.value ? 'hold' : !priced.value ? 'price' : added.value ? 'added' : inBag.value ? 'in' : needsSize.value ? 'size' : 'add'));
 // Can't be bought now: sold, on hold, or no price yet.
 const locked = computed(() => ['sold', 'hold', 'price'].includes(state.value));
 const label = computed(() => {
  if (state.value === 'sold') return one.value ? 'Sold' : 'All gone';
  if (state.value === 'hold') return 'On hold';
  if (state.value === 'price') return 'No price yet. Soon.';
  if (state.value === 'in') return 'In the stash';
  if (state.value === 'added') return d.value.added_label || 'Added ✓';
  return d.value.add_label || (one.value ? 'Grab it' : 'Grab one');
 });

 function add() {
  if (canvas || sold.value || held.value || !priced.value) return;
  if (inBag.value) {
   window.dispatchEvent(new CustomEvent('milk:bag:open', { detail: {} }));
   return;
  }
  if (needsSize.value || !unitPrice.value) return;
  const first = gallery.value[0] ?? {};
  adding = true;
  const lines = addToBag({
   id: id.value,
   name: d.value.name,
   short: d.value.short_name,
   option: option.value,
   qty: 1,
   price: unitPrice.value,
   kind: kind.value,
   one: one.value,
   digital: false,
   ship: d.value.ship_size,
   thumb: safeSrc(first.image?.src) ? { src: first.image.src, alt: first.image.alt || d.value.name } : null,
   art: { kind: first.art_kind, tone: first.art_tone, print: first.art_print },
   to: route.path,
  });
  adding = false;
  if (lines) added.value = true;
 }

 // ── The phone's sticky bar: shown while the main button is out of view ──
 const buy = ref(null);
 const barShown = ref(false);
 let observer = null;
 onMounted(() => {
  window.addEventListener('milk:bag:changed', onChanged);
  if (canvas || !buy.value || !('IntersectionObserver' in window)) return;
  observer = new IntersectionObserver(([entry]) => (barShown.value = !entry.isIntersecting));
  observer.observe(buy.value);
 });
 onBeforeUnmount(() => {
  window.removeEventListener('milk:bag:changed', onChanged);
  observer?.disconnect();
 });
</script>

<template>
 <MilkKitBlock class="milk-item" :class="{ 'milk-item--sold': sold, 'milk-item--hold': held }">
  <!-- Phone: the swipe carousel, edge to edge -->
  <div v-if="gallery.length" class="milk-item__carousel">
   <div ref="track" class="milk-item__track" @scroll.passive="onTrack">
    <div v-for="(item, index) in gallery" :key="index" class="milk-item__slide">
     <MilkKitArt :image="item.image" :kind="item.art_kind" :tone="item.art_tone" ratio="1x1" :caption="item.art_caption" :caption-short="item.art_caption_short" :print="item.art_print" :field="`gallery.${index}.image`" :alt="altOf(index)" sizes="100vw" :eager="index === 0" />
    </div>
   </div>
   <div v-if="gallery.length > 1" class="milk-item__dots">
    <button
     v-for="(item, index) in gallery"
     :key="index"
     type="button"
     class="milk-item__dot"
     :class="{ 'milk-item__dot--on': index === slide }"
     :aria-label="`Photo ${index + 1} of ${gallery.length}`"
     :aria-current="index === slide ? 'true' : undefined"
     @click="goSlide(index)"
    ></button>
   </div>
  </div>

  <div class="milk-k-wrap">
   <nav v-if="crumbs.length" class="milk-item__crumbs" aria-label="Breadcrumb">
    <template v-for="({ crumb, index }, at) in crumbs" :key="index">
     <span v-if="at > 0" class="milk-item__sep" :class="{ 'milk-item__last': at === crumbs.length - 1 }" aria-hidden="true"> / </span>
     <b v-if="at === crumbs.length - 1" class="milk-item__last" aria-current="page"><TbText :data="d" :field="`crumbs.${index}.label`" /></b>
     <component :is="linkTo(crumb.to, crumb.to_new_tab).is" v-else v-bind="linkTo(crumb.to, crumb.to_new_tab).attrs" class="milk-item__crumb"><TbText :data="d" :field="`crumbs.${index}.label`" /></component>
    </template>
   </nav>

   <div class="milk-item__grid">
    <!-- Wide: the big photo and the thumbnails -->
    <div v-if="gallery.length" ref="galleryEl" class="milk-item__gallery">
     <MilkKitArt
      :key="`main-${mainIndex}`"
      class="milk-item__main"
      :image="photoOf(mainIndex).image"
      :kind="photoOf(mainIndex).art_kind"
      :tone="photoOf(mainIndex).art_tone"
      ratio="4x5"
      :caption="photoOf(mainIndex).art_caption"
      :print="photoOf(mainIndex).art_print"
      :field="`gallery.${mainIndex}.image`"
      :alt="altOf(mainIndex)"
      sizes="(min-width: 1120px) 580px, 55vw"
      eager
     />
     <div v-if="thumbs.length" class="milk-item__thumbs" :style="{ '--milk-thumbs': thumbs.length }">
      <button
       v-for="index in thumbs"
       :key="index"
       type="button"
       data-motion-item
       class="milk-item__thumb"
       :class="{ 'milk-item__thumb--on': index === mainIndex }"
       :style="{ '--milk-i': index }"
       :aria-label="`Show photo ${index + 1}`"
       :aria-pressed="index === mainIndex ? 'true' : 'false'"
       @click="show(index)"
      >
       <MilkKitArt
        :image="photoOf(index).image"
        :kind="photoOf(index).art_kind"
        :tone="photoOf(index).art_tone"
        ratio="1x1"
        :caption="photoOf(index).art_caption"
        :print="photoOf(index).art_print"
        :field="`gallery.${index}.image`"
        :alt="altOf(index)"
        sizes="(min-width: 1120px) 120px, 12vw"
       />
      </button>
     </div>
    </div>

    <div class="milk-item__buy">
     <div v-if="tags.length" class="milk-item__tags">
      <MilkKitTag v-for="{ tag, index } in tags" :key="index" :tone="tag.tone" :data="d" :field="`tags.${index}.text`" />
     </div>
     <div class="milk-item__head">
      <TbText :data="d" field="name" :tag="heading" class="milk-k-h milk-item__name" />
      <p class="milk-item__price">{{ price }}</p>
     </div>

     <dl v-if="specs.length" class="milk-item__specs">
      <template v-for="{ spec, index } in specs" :key="index">
       <dt>
        <TbText :data="d" :field="`specs.${index}.label`" :class="{ 'milk-item__wideonly': hasWords(spec.label_short) }" />
        <TbText v-if="hasWords(spec.label_short)" :data="d" :field="`specs.${index}.label_short`" class="milk-item__phoneonly" />
       </dt>
       <dd>
        <TbText :data="d" :field="`specs.${index}.value`" :class="{ 'milk-item__wideonly': hasWords(spec.value_short) }" />
        <TbText v-if="hasWords(spec.value_short)" :data="d" :field="`specs.${index}.value_short`" class="milk-item__phoneonly" />
       </dd>
      </template>
     </dl>

     <div v-if="holdNote" class="milk-item__hold">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      <TbRich :data="d" field="one_note" class="milk-item__hold-text" />
     </div>

     <div v-if="heldNote" class="milk-item__hold">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      <TbText :data="d" field="hold_text" tag="p" class="milk-item__hold-text" />
     </div>

     <div v-if="sizes.length && !sold && !held" class="milk-item__sizes">
      <p :id="`${id}-size`" class="milk-item__sizes-label">Size<span v-if="size">: {{ size }}</span></p>
      <div class="milk-k-options" role="group" :aria-labelledby="`${id}-size`">
       <MilkKitOption v-for="(item, index) in sizes" :key="index" :state="item.out ? 'disabled' : size === item.label ? 'on' : 'off'" :text="item.label" @pick="size = item.label" />
      </div>
     </div>

     <div ref="buy" class="milk-item__add">
      <MilkKitButton
       type="button"
       block
       :tone="locked ? 'outline' : 'primary'"
       :disabled="locked || state === 'size'"
       :arrow="state === 'add' || state === 'size'"
       class="milk-item__button"
       :class="`milk-item__button--${state}`"
       :aria-live="'polite'"
       @click="add"
      >{{ label }}</MilkKitButton>
      <TbText v-if="shows('small', d.small)" :data="d" field="small" tag="p" class="milk-item__small" />
     </div>

     <div v-if="delivery.length" class="milk-item__how">
      <div v-for="{ row, index } in delivery" :key="index" class="milk-item__how-row">
       <TbText :data="d" :field="`delivery.${index}.label`" tag="b" />
       <TbText :data="d" :field="`delivery.${index}.text`" />
      </div>
     </div>
    </div>
   </div>

   <div v-if="hasStory" class="milk-item__story">
    <div class="milk-item__story-head">
     <MilkKitEyebrow :data="d" field="story_eyebrow" />
     <TbText v-if="shows('story_title', d.story_title)" :data="d" field="story_title" tag="h2" class="milk-k-h milk-item__story-title" />
    </div>
    <div class="milk-item__story-body">
     <TbRich v-if="shows('story', d.story)" :data="d" field="story" class="milk-item__story-text" />
     <TbText v-if="shows('story_small', d.story_small)" :data="d" field="story_small" tag="p" class="milk-item__story-small" />
     <component :is="back.is" v-if="back" v-bind="back.attrs" class="milk-k-link milk-item__back"><span aria-hidden="true">← </span><TbText :data="d" field="back_label" /></component>
    </div>
   </div>
  </div>

  <!-- Phone: the sticky buy bar -->
  <div v-if="!canvas" class="milk-item__bar" :class="{ 'milk-item__bar--on': barShown }" :aria-hidden="barShown ? undefined : 'true'">
   <div class="milk-item__bar-words">
    <span class="milk-item__bar-note">{{ held ? 'On hold' : one ? '1 of 1' : size ? `Size ${size}` : d.color }}</span>
    <span class="milk-item__bar-price">{{ price }}</span>
   </div>
   <MilkKitButton
    type="button"
    block
    :tone="locked ? 'outline' : 'primary'"
    :disabled="locked"
    :tabindex="barShown ? undefined : -1"
    class="milk-item__button"
    :class="`milk-item__button--${state}`"
    @click="state === 'size' ? buy?.scrollIntoView({ block: 'center' }) : add()"
   >{{ state === 'size' ? 'Pick your size first' : label }}</MilkKitButton>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-item {
  padding-top: var(--site-space-above, 40px);
  padding-bottom: var(--site-space-below, clamp(56px, 7.5vw, 96px));
 }

 /* ── Breadcrumb ── */
 .milk-item__crumbs {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-item__crumb {
  color: var(--site-muted);
  text-decoration: none;
 }

 .milk-item__crumb:hover {
  color: var(--site-heading);
 }

 .milk-item__crumbs b {
  font-weight: 700;
  color: var(--site-heading);
 }

 /* ── The two columns ── */
 .milk-item__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 64px;
  align-items: start;
  margin-top: 32px;
 }

 .milk-item__gallery {
  display: flex;
  flex-direction: column;
  gap: 16px;
 }

 .milk-item__thumbs {
  display: grid;
  grid-template-columns: repeat(var(--milk-thumbs, 4), minmax(0, 1fr));
  gap: 12px;
 }

 .milk-item__thumb {
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
 }

 .milk-item__thumb {
  outline: 2px solid transparent;
  outline-offset: 3px;
  transition: outline-color 0.15s ease, opacity 0.15s ease;
 }

 .milk-item__thumb:hover {
  opacity: 0.85;
 }

 /* The photo in the big slot. */
 .milk-item__thumb--on,
 .milk-item__thumb--on:hover {
  opacity: 1;
  outline-color: var(--site-heading);
 }

 .milk-item__thumb:focus-visible {
  outline-color: var(--milk-red, var(--site-heading));
 }

 .milk-item__carousel {
  display: none;
 }

 .milk-item__buy {
  position: sticky;
  top: 120px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
 }

 .milk-item__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .milk-item__head {
  display: flex;
  flex-direction: column;
  gap: 24px;
 }

 .milk-item .milk-item__name {
  font-size: 56px;
  line-height: 0.9;
 }

 .milk-item__price {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: 28px;
  line-height: 1.2;
  color: var(--site-heading);
 }

 .milk-item--sold .milk-item__price {
  text-decoration: line-through;
  color: var(--site-muted);
 }

 .milk-item__specs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px 24px;
  margin: 0;
  padding: 20px 0;
  border-top: 1px solid var(--site-border);
  border-bottom: 1px solid var(--site-border);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
 }

 .milk-item__specs dt {
  padding-top: 2px;
  font-size: var(--milk-t-label);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-item__specs dd {
  margin: 0;
  color: var(--site-ink);
 }

 .milk-item .milk-item__phoneonly {
  display: none;
 }

 .milk-item__hold {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 18px;
  border-left: 4px solid var(--milk-red);
  background: var(--site-surface);
  color: var(--milk-red-text);
 }

 .milk-item__hold svg {
  flex: none;
  margin-top: 2px;
 }

 .milk-item__hold-text {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-ink);
 }

 .milk-item__hold-text p {
  margin: 0;
 }

 .milk-item__sizes {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .milk-item__sizes-label {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-item__add {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .milk-item .milk-item__button--added,
 .milk-item .milk-item__button--in {
  background: var(--milk-red-hover);
  border-color: var(--milk-red-hover);
 }

 .milk-item__small {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.06em;
  text-align: center;
  color: var(--site-muted);
 }

 .milk-item__how {
  display: flex;
  flex-direction: column;
 }

 .milk-item__how-row {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--site-border);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-item__how-row b {
  padding-top: 3px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 /* ── The story ── */
 .milk-item__story {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  gap: 64px;
  margin-top: clamp(64px, 8.75vw, 112px);
  padding-top: 56px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-item__story-head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
 }

 .milk-item__story-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
 }

 .milk-item__story-text {
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-item__story-text p {
  margin: 0 0 18px;
 }

 .milk-item__story-text p:last-child {
  margin-bottom: 0;
 }

 .milk-item__story-small {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.6;
  color: var(--site-muted);
 }

 .milk-item__back {
  margin-top: 8px;
 }

 .milk-item__bar {
  display: none;
 }

 @media (max-width: 900px) {
  .milk-item__grid,
  .milk-item__story {
   grid-template-columns: minmax(0, 1fr);
   gap: 40px;
  }

  .milk-item__buy {
   position: static;
  }
 }

 /* ── Phone ── */
 @media (max-width: 600px) {
  .milk-item .milk-item__wideonly {
   display: none;
  }

  .milk-item .milk-item__phoneonly {
   display: inline;
  }

  .milk-item {
   padding-top: 0;
  }

  .milk-item__carousel {
   position: relative;
   display: block;
  }

  .milk-item__track {
   display: flex;
   overflow-x: auto;
   overscroll-behavior-x: contain;
   scroll-snap-type: x mandatory;
   scrollbar-width: none;
  }

  .milk-item__track::-webkit-scrollbar {
   display: none;
  }

  .milk-item__slide {
   flex: none;
   width: 100%;
   scroll-snap-align: start;
  }

  .milk-item__slide:first-child .milk-k-art__caption::after {
   content: ' (swipe for more)';
  }

  .milk-item__dots {
   position: absolute;
   right: 0;
   bottom: 44px;
   left: 0;
   display: flex;
   justify-content: center;
   gap: 6px;
  }

  .milk-item__dot {
   position: relative;
   width: 6px;
   height: 6px;
   margin: 0;
   padding: 0;
   border: 0;
   border-radius: 0;
   background: var(--milk-paper);
   opacity: 0.5;
   cursor: pointer;
  }

  .milk-item__dot::before {
   content: '';
   position: absolute;
   inset: -19px -3px;
  }

  .milk-item__dot--on {
   width: 22px;
   opacity: 1;
  }

  .milk-item__gallery {
   display: none;
  }

  .milk-item__crumbs {
   margin-top: 24px;
   font-size: 11px;
  }

  .milk-item__last {
   display: none;
  }

  .milk-item__grid {
   gap: 18px;
   margin-top: 18px;
  }

  .milk-item__buy {
   gap: 18px;
  }

  .milk-item__head {
   flex-direction: row;
   align-items: flex-end;
   justify-content: space-between;
   gap: 16px;
  }

  .milk-item .milk-item__name {
   font-size: 40px;
   line-height: 0.92;
  }

  .milk-item__price {
   flex: none;
   font-size: 22px;
  }

  .milk-item__specs {
   gap: 8px 18px;
   padding: 16px 0;
   font-size: 13px;
  }

  .milk-item__specs dt {
   font-size: 11px;
  }

  .milk-item__hold {
   gap: 12px;
   padding: 14px 16px;
  }

  .milk-item__hold svg {
   display: none;
  }

  .milk-item__how-row {
   grid-template-columns: 76px 1fr;
   gap: 12px;
   padding: 12px 0;
  }

  .milk-item__how-row b {
   font-size: 11px;
  }

  .milk-item__story {
   margin-top: 56px;
   padding-top: 40px;
  }

  .milk-item__story-text {
   font-size: var(--milk-t-body);
  }

  .milk-item__bar {
   position: fixed;
   right: 0;
   bottom: 0;
   left: 0;
   z-index: 40;
   display: flex;
   align-items: center;
   gap: 14px;
   padding: 14px 20px 22px;
   border-top: 1px solid var(--site-border);
   background: var(--site-bg);
   box-shadow: 0 -12px 24px rgba(0, 0, 0, 0.6);
   transform: translateY(110%);
   visibility: hidden;
   transition: transform 0.2s ease, visibility 0.2s;
  }

  .milk-item__bar--on {
   transform: none;
   visibility: visible;
  }

  .milk-item__bar-words {
   display: flex;
   flex-direction: column;
   flex: none;
  }

  .milk-item__bar-note {
   font-family: var(--site-font-mono);
   font-size: 11px;
   letter-spacing: 0.08em;
   text-transform: uppercase;
   color: var(--site-muted);
  }

  .milk-item__bar-price {
   font-family: var(--site-font-mono);
   font-weight: 700;
   font-size: 18px;
   color: var(--site-heading);
  }

  .milk-item__bar .milk-item__button {
   flex: 1;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-item__bar {
   transition: none;
  }
 }
</style>
