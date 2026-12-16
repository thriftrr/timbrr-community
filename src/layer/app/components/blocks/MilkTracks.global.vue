<script setup>
 // MILK (LUCI): a list of beats (blocks/milk_tracks.js). The rows are
 // TrackRow, sharing the page's one player (utils/milk-audio.js). The chips
 // filter by mood in the browser; rows past `show` wait behind SHOW n MORE;
 // GET IT opens the licence panel under its row (one at a time), where the
 // lease goes in the bag (utils/milk-bag.js) and Exclusive is a link.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const scope = useBlockScope();
 useMilkClaim(scope);
 const canvas = useCanvas();

 // From the Beats collection: every beat, or (with `current`, the release's
 // {slug} in the Releases page design) the beats whose Release is that one.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_BEAT_KEYS);
 useMilkReadOnly(fromCollection);
 const listed = computed(() => (fromCollection.value && !standIn.value ? { ...props.data, rows: milkBeatsOn(entries.value, props.data.current).map(milkBeatRow) } : props.data));
 // [n] in the heading or eyebrow is how many beats the list has ("[n] beats").
 const d = computed(() => {
  const base = listed.value;
  if (!/\[n\]/.test(`${base.title ?? ''} ${base.eyebrow ?? ''}`)) return base;
  const n = (base.rows ?? []).length;
  return { ...base, title: milkFill(base.title, { n }), eyebrow: milkFill(base.eyebrow, { n }) };
 });
 // A release with no beats (its page design, `current`) draws nothing on the site.
 const empty = computed(() => fromCollection.value && hasWords(props.data.current) && !standIn.value && !(d.value.rows ?? []).length);
 const NuxtLink = resolveComponent('NuxtLink');

 const slug = (words) =>
  String(words ?? '')
   .toLowerCase()
   .normalize('NFKD')
   .replace(/[̀-ͯ]/g, '')
   .replace(/[^a-z0-9]+/g, '-')
   .replace(/^-|-$/g, '')
   .slice(0, 60);

 const chips = computed(() => (Array.isArray(d.value.chips) ? d.value.chips : []));
 const chip = ref(0);
 const wanted = computed(() => String(chips.value[chip.value]?.value ?? '').trim().toLowerCase());

 const rows = computed(() =>
  (Array.isArray(d.value.rows) ? d.value.rows : []).map((row, index) => {
   const price = Number.isFinite(Number(row.price)) && Number(row.price) > 0 ? Number(row.price) : Number(d.value.lease) || 0;
   return {
    row,
    index,
    price,
    num: String(index + 1).padStart(2, '0'),
    meta: [row.bpm ? `${row.bpm} BPM` : '', row.key].filter(Boolean).join(' · '),
    tags: (Array.isArray(row.tags) ? row.tags : []).filter(Boolean),
    track: { id: milkTrackId(scope, index), src: row.src, title: row.title, meta: [row.bpm ? `${row.bpm} BPM` : '', row.key].filter(Boolean).join(' · '), length: row.length, kind: 'row' },
   };
  }),
 );
 const matching = computed(() => (wanted.value ? rows.value.filter((entry) => entry.tags.some((tag) => tag.toLowerCase() === wanted.value)) : rows.value));
 const limit = computed(() => Math.max(1, Math.floor(Number(d.value.show) || 8)));
 const expanded = ref(false);
 const visible = computed(() => (expanded.value ? matching.value : matching.value.slice(0, limit.value)));
 const hidden = computed(() => matching.value.length - visible.value.length);
 const moreLabel = computed(() => milkFill(d.value.more_label || 'Show [n] more', { n: hidden.value }));

 function priceText(entry) {
  if (entry.row.out) return d.value.gone_label;
  const money = milkMoney(entry.price);
  return d.value.price_style === 'lease' ? `${money} lease` : `from ${money}`;
 }

 // ── Get it ──
 const open = ref(-1);
 const added = ref(-1);
 const panelId = (index) => `milk-tracks-${scope?.id ?? 'x'}-${index}`;
 function toggleGet(index) {
  open.value = open.value === index ? -1 : index;
  added.value = -1;
 }

 function lease(entry) {
  if (canvas || entry.row.out) return;
  const line = addToBag({
   id: entry.row.product_id || slug(entry.row.title) || `beat-${entry.index + 1}`,
   name: entry.row.title || 'Beat',
   option: 'Lease (WAV + MP3)',
   qty: 1,
   price: entry.price,
   kind: 'beat',
   digital: true,
   thumb: null,
   art: { kind: 'bars', tone: 'wall', print: '' },
   to: typeof window === 'undefined' ? '' : window.location.pathname,
  });
  if (line) added.value = entry.index;
 }

 const exclusive = computed(() => {
  const href = safeHref(d.value.exclusive_to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, d.value.exclusive_to_new_tab) } };
 });

 function pickChip(index) {
  chip.value = index;
  expanded.value = false;
  open.value = -1;
 }
</script>

<template>
 <MilkKitBlock v-if="!empty || canvas" class="milk-tracks">
  <div class="milk-k-wrap">
   <MilkKitHead :data="d" eyebrow-field="eyebrow" title-field="title">
    <template v-if="shows('aside', d.aside)" #aside><TbText :data="d" field="aside" /></template>
   </MilkKitHead>

   <div v-if="chips.length || shows('sort_label', d.sort_label)" class="milk-tracks__bar">
    <div v-if="chips.length" class="milk-tracks__chips" role="group" aria-label="Filter by mood">
     <button v-for="(entry, index) in chips" :key="index" type="button" class="milk-tracks__chip" :aria-pressed="chip === index ? 'true' : 'false'" @click="pickChip(index)">
      <MilkKitTag :tone="chip === index ? 'paper' : 'line'" :data="d" :field="`chips.${index}.label`" />
     </button>
    </div>
    <span v-if="shows('sort_label', d.sort_label)" class="milk-tracks__sort">Sort: <TbText :data="d" field="sort_label" tag="b" /></span>
   </div>

   <div class="milk-tracks__list" :class="{ 'milk-tracks__list--gap': !chips.length && !shows('sort_label', d.sort_label) }">
    <template v-for="(entry, at) in visible" :key="entry.index">
     <MilkTrackRow
      data-motion-item
      :style="{ '--milk-i': at }"
      :track="entry.track"
      :num="entry.num"
      :meta="entry.meta"
      :price="priceText(entry)"
      :get-label="d.get_label"
      :out="entry.row.out"
      :open="open === entry.index"
      :panel="panelId(entry.index)"
      :data="d"
      :path="`rows.${entry.index}`"
      @get="toggleGet(entry.index)"
     >
      <template #tags>
       <MilkKitTag v-for="tag in entry.tags" :key="tag" tone="line" :text="tag" />
       <MilkKitTag v-if="entry.row.out && d.out_tag" tone="ink" :text="d.out_tag" />
      </template>
     </MilkTrackRow>
     <div v-if="open === entry.index && !entry.row.out" :id="panelId(entry.index)" class="milk-tracks__panel">
      <div class="milk-k-options milk-tracks__choices">
       <MilkKitOption :state="added === entry.index ? 'on' : 'off'" @pick="lease(entry)">{{ d.lease_label }} · {{ milkMoney(entry.price) }}</MilkKitOption>
       <component :is="exclusive.is" v-bind="exclusive.attrs" class="milk-k-option milk-tracks__exclusive">{{ d.exclusive_label }}</component>
      </div>
      <p v-if="added === entry.index" class="milk-tracks__added" role="status">In the stash.</p>
      <TbText v-if="shows('licence_note', d.licence_note)" :data="d" field="licence_note" tag="p" class="milk-tracks__note" />
     </div>
    </template>
   </div>

   <div v-if="hidden > 0" class="milk-tracks__more">
    <MilkKitButton type="button" tone="outline" :arrow="false" @click="expanded = true">{{ moreLabel }}</MilkKitButton>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* Sits under the block above with no room of its own on top (the design's
    sections pad below only); Space above still sets some. */
 .milk-tracks.milk-k-block {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-tracks__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  margin-top: 36px;
  padding-bottom: 18px;
 }

 .milk-tracks__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .milk-tracks__chip {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
 }

 .milk-tracks__chip[aria-pressed='false']:hover .milk-k-tag {
  border-color: var(--site-heading);
 }

 .milk-tracks__sort {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-tracks__sort b {
  color: var(--site-heading);
 }

 .milk-tracks__list {
  border-top: 2px solid var(--site-heading);
 }

 .milk-tracks__list--gap {
  margin-top: 36px;
 }

 .milk-tracks__panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 16px 20px 112px;
  border-bottom: 1px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-tracks__choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 a.milk-tracks__exclusive {
  text-decoration: none;
 }

 .milk-tracks__added,
 .milk-tracks__note {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
  letter-spacing: 0.04em;
  color: var(--site-muted);
 }

 .milk-tracks__added {
  font-weight: 700;
  color: var(--milk-red-text);
 }

 .milk-tracks__more {
  display: flex;
  justify-content: center;
  margin-top: 32px;
 }

 @media (max-width: 600px) {
  .milk-tracks__bar {
   margin-top: 28px;
  }

  /* A 44px touch target without spacing the chips apart. */
  .milk-tracks__chip {
   position: relative;
  }

  .milk-tracks__chip::after {
   content: "";
   position: absolute;
   inset: -10px -4px;
  }

  .milk-tracks__panel {
   padding: 14px 4px 18px;
  }
 }
</style>
