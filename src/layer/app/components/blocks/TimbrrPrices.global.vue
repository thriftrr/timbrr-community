<script setup>
 // Timbrr's own prices (blocks/timbrr_prices.js), from the studio's catalog
 // through /__timbrr/prices: never a typed number. The picker is a real form:
 // a quick pick ticks a pack, a checkbox per add-on (Coming soon ones have
 // none), and the receipt is the bill the studio would send, worked out by
 // its bestMix (app/utils/timbrr-prices.js). Drawn on the server with the
 // first quick pick ticked, so without JavaScript it's still every price and
 // one worked example; the boxes only take a click once the page is running.
 // On a phone the total is a bar stuck to the bottom of the block, and the
 // list shows the first few add-ons until "Show all". On the studio's canvas
 // it holds still, so a click selects the block.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const { data: raw } = await useFetch('/__timbrr/prices', { key: 'tb-timbrr-prices', default: () => null });
 const catalog = computed(() => readPricesCatalog(raw.value));

 // The quick picks the owner kept, in the tray's order.
 const presetLabel = (key) => PRICE_PRESETS[key]?.label ?? key;
 const presets = computed(() => PRICE_PRESET_KEYS.filter((key) => props.data.presets?.includes(key)));
 const ticked = ref([]);
 const preset = ref('');
 function pick(key) {
  preset.value = key;
  ticked.value = catalog.value ? pricesPresetKeys(key, catalog.value) : [];
 }
 watch([catalog, () => presets.value[0] ?? ''], ([, first]) => pick(first), { immediate: true });

 const running = ref(false);
 onMounted(() => {
  running.value = !canvas;
 });
 function toggle(key, on) {
  const set = new Set(ticked.value);
  if (on) set.add(key);
  else set.delete(key);
  ticked.value = catalog.value.addons.filter((one) => set.has(one.key)).map((one) => one.key);
  // Still a quick pick's set? Then that one stays pressed.
  preset.value = presets.value.find((key) => {
   const keys = pricesPresetKeys(key, catalog.value);
   return keys.length === ticked.value.length && keys.every((one) => set.has(one));
  }) ?? '';
 }

 // Phones see this many add-ons, the ticked ones always, until Show all.
 const FIRST = 6;
 const all = ref(false);
 const folded = (one, index) => running.value && !all.value && index >= FIRST && !ticked.value.includes(one.key);

 const names = computed(() => Object.fromEntries((catalog.value?.addons ?? []).map((one) => [one.key, one.name])));
 const mix = computed(() => (catalog.value ? pricesBestMix(ticked.value, catalog.value) : null));
 const total = computed(() => (catalog.value && mix.value ? catalog.value.base + mix.value.cents : 0));
 const oneByOne = computed(() => (catalog.value && mix.value ? catalog.value.base + mix.value.oneByOne : 0));
 const said = computed(() => {
  if (!mix.value) return '';
  const saves = mix.value.saves > 0 ? `One by one ${pricesUsd(oneByOne.value)}, so the mix saves ${pricesUsd(mix.value.saves)}. ` : '';
  return `${saves}Today you pay $0.`;
 });
 const lineName = (item) => (item.kind === 'pack' ? `${item.name} pack` : item.name);
 const lineHas = (item) => (item.kind !== 'pack' ? '' : item.covers.map((key) => names.value[key]).join(', '));

 const href = computed(() => safeHref(props.data.link_to));
 const linkShows = computed(() => Boolean(href.value) && shows('link_label', props.data.link_label));

 // Packs: each one's one-by-one price and whether it waits on a Coming soon add-on.
 const soon = computed(() => new Set((catalog.value?.addons ?? []).filter((one) => one.soon).map((one) => one.key)));
 const packs = computed(() =>
  (catalog.value?.packs ?? []).map((pack) => {
   const was = pack.addons.reduce((sum, key) => sum + (catalog.value.addons.find((one) => one.key === key)?.cents ?? 0), 0);
   return { ...pack, was, saves: was - pack.cents, waits: pack.addons.some((key) => soon.value.has(key)), has: pack.addons.map((key) => names.value[key]).join(' · ') };
  }),
 );
 const every = computed(() => (catalog.value ? pricesEverything(catalog.value) : null));
 const singles = computed(() => (catalog.value ? pricesAddonsByPrice(catalog.value) : []));
</script>

<template>
 <section class="tb-section tb-prices" :class="`tb-prices--${data.view}`">
  <div class="tb-wrap tb-prices__inner">
   <p v-if="!catalog" class="tb-prices__missing">
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="strong" class="tb-prices__missing-head" />
    Prices are on their way. Try this page again in a minute.
   </p>

   <!-- Picker -->
   <div v-else-if="data.view === 'picker'" class="tb-prices__card">
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-prices__title" />
    <div v-if="presets.length" class="tb-prices__presets" role="group" aria-label="Start from">
     <button v-for="key in presets" :key="key" type="button" class="tb-prices__preset" :aria-pressed="preset === key ? 'true' : 'false'" :disabled="!running" @click="pick(key)">
      {{ presetLabel(key) }}
     </button>
    </div>
    <fieldset class="tb-prices__grid" :class="{ 'is-folded': running && !all }">
     <legend class="tb-prices__sr">Add-ons, a month each</legend>
     <template v-for="(one, index) in catalog.addons" :key="one.key">
      <div v-if="one.soon" class="tb-prices__chip tb-prices__chip--soon" :class="{ 'is-later': folded(one, index) }">
       <span class="tb-prices__chip-name">{{ one.name }}</span>
       <span class="tb-prices__chip-price">Coming soon</span>
      </div>
      <label v-else class="tb-prices__chip" :class="{ 'is-on': ticked.includes(one.key), 'is-later': folded(one, index) }">
       <input type="checkbox" :checked="ticked.includes(one.key)" :disabled="!running" @change="toggle(one.key, $event.target.checked)" />
       <span class="tb-prices__chip-name">{{ one.name }}</span>
       <span class="tb-prices__chip-price">{{ pricesUsd(one.cents) }}</span>
      </label>
     </template>
    </fieldset>
    <button v-if="running && !all && catalog.addons.length > FIRST" type="button" class="tb-prices__more" @click="all = true">
     Show all {{ catalog.addons.length }} add-ons
    </button>
    <div class="tb-prices__receipt">
     <dl class="tb-prices__lines">
      <div class="tb-prices__line">
       <dt>Timbrr site</dt>
       <dd>{{ pricesUsd(catalog.base) }}</dd>
      </div>
      <div v-for="item in mix.items" :key="`${item.kind}-${item.key}`" class="tb-prices__line">
       <dt>
        <b>{{ lineName(item) }}</b><span v-if="lineHas(item)" class="tb-prices__has"> · {{ lineHas(item) }}</span>
       </dt>
       <dd>
        <s v-if="item.oneByOne > item.cents" class="tb-prices__was"><span class="tb-prices__sr">one by one </span>{{ pricesUsd(item.oneByOne) }}</s>
        {{ pricesUsd(item.cents) }}
       </dd>
      </div>
     </dl>
     <div class="tb-prices__total">
      <span>A month, once it’s live</span>
      <b class="tb-prices__sum">{{ pricesUsd(total) }}</b>
     </div>
     <div class="tb-prices__foot">
      <p class="tb-prices__said">{{ said }}</p>
      <a v-if="linkShows" :href="canvas ? undefined : href" class="tb-prices__go">
       <TbText :data="data" field="link_label" tag="span" />
      </a>
     </div>
     <p class="tb-prices__sr" aria-live="polite" aria-atomic="true">{{ running ? `${pricesUsd(total)} a month once it’s live. ${said}` : '' }}</p>
    </div>
    <div class="tb-prices__bar">
     <div class="tb-prices__bar-text">
      <span><b class="tb-prices__bar-sum">{{ pricesUsd(total) }}</b> a month once live</span>
      <span class="tb-prices__bar-said">{{ mix.saves > 0 ? `Saves ${pricesUsd(mix.saves)} · today $0` : 'Today $0' }}</span>
     </div>
     <a v-if="linkShows" :href="canvas ? undefined : href" class="tb-prices__bar-go">{{ data.link_label }}</a>
    </div>
   </div>

   <!-- Packs -->
   <template v-else-if="data.view === 'packs'">
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading tb-prices__head" />
    <ul class="tb-prices__packs" role="list">
     <li v-for="pack in packs" :key="pack.key" class="tb-prices__pack" :class="{ 'is-waiting': pack.waits }">
      <h3 class="tb-prices__pack-name">{{ pack.name }}</h3>
      <p v-if="pack.blurb" class="tb-prices__pack-blurb">{{ pack.blurb }}</p>
      <p class="tb-prices__pack-has">{{ pack.has }}</p>
      <p class="tb-prices__pack-price">
       <b class="tb-prices__pack-sum">{{ pricesUsd(pack.cents) }}</b>
       <span class="tb-prices__per">/month</span>
       <s v-if="pack.saves > 0" class="tb-prices__was"><span class="tb-prices__sr">one by one </span>{{ pricesUsd(pack.was) }}</s>
       <span class="tb-prices__pack-saves">{{ pack.waits ? 'Coming soon' : pack.saves > 0 ? `Saves ${pricesUsd(pack.saves)}` : '' }}</span>
      </p>
     </li>
    </ul>
   </template>

   <!-- Everything -->
   <div v-else-if="data.view === 'everything' && catalog.everything" class="tb-prices__every">
    <div class="tb-prices__every-text">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-prices__every-head" />
     <p v-if="catalog.everything.blurb" class="tb-prices__every-blurb">{{ catalog.everything.blurb }}</p>
    </div>
    <div class="tb-prices__every-price">
     <p><b class="tb-prices__every-sum">{{ pricesUsd(every.with) }}</b> a month in all</p>
     <p class="tb-prices__every-was">{{ pricesUsd(every.all) }} one by one, so it saves {{ pricesUsd(every.saves) }}</p>
    </div>
    <a v-if="linkShows" :href="canvas ? undefined : href" class="tb-prices__every-go">
     <TbText :data="data" field="link_label" tag="span" />
    </a>
   </div>

   <!-- Every add-on -->
   <template v-else-if="data.view === 'addons'">
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading tb-prices__head" />
    <ul class="tb-prices__singles" role="list">
     <li v-for="one in singles" :key="one.key" class="tb-prices__single">
      <b class="tb-prices__single-name">{{ one.name }}</b>
      <span class="tb-prices__single-blurb">{{ one.blurb }}</span>
      <span class="tb-prices__single-price">{{ one.soon ? `Coming soon · ${pricesUsd(one.cents)}` : pricesUsd(one.cents) }}</span>
     </li>
    </ul>
   </template>

   <TbText v-if="catalog && shows('note', data.note)" :data="data" field="note" tag="p" class="tb-note tb-prices__note" />
  </div>
 </section>
</template>

<style>
 .tb-prices {
  container-type: inline-size;
  font-variant-numeric: tabular-nums;
 }

 .tb-prices__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }

 .tb-prices__missing {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 20px;
  border: 1px dashed var(--site-border);
  border-radius: var(--site-radius);
  color: var(--site-body);
 }

 .tb-prices__missing-head {
  font-family: var(--site-font-display);
  color: var(--site-heading);
 }

 .tb-prices__was {
  color: var(--site-muted);
  font-weight: 400;
  margin-right: 6px;
 }

 /* ── Picker ── */

 .tb-prices__card {
  background: var(--site-bg);
  border: 1px solid var(--site-border);
  border-radius: calc(var(--site-radius) + 4px);
  box-shadow: var(--site-shadow);
  overflow: clip;
 }

 .tb-prices__title {
  margin: 0;
  padding: 22px 22px 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  color: var(--site-heading);
 }

 .tb-prices__presets {
  display: flex;
  gap: 8px;
  padding: 14px 22px 2px;
  overflow-x: auto;
  scrollbar-width: none;
 }

 .tb-prices__preset {
  flex: none;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid color-mix(in srgb, var(--site-ink) 45%, transparent);
  border-radius: 999px;
  background: var(--site-bg);
  color: var(--site-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
 }

 .tb-prices__preset[aria-pressed='true'] {
  background: var(--site-heading);
  border-color: var(--site-heading);
  color: var(--site-bg);
 }

 .tb-prices__preset:disabled {
  cursor: default;
 }

 .tb-prices__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 14px 22px 18px;
  border: 0;
  min-width: 0;
 }

 .tb-prices__chip {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--site-border);
  border-radius: var(--site-control-radius);
  background: var(--site-bg);
  font-size: 14px;
  color: var(--site-ink);
  cursor: pointer;
 }

 .tb-prices__chip input {
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--site-accent);
  cursor: inherit;
 }

 /* Before the page runs the boxes take no click, and look it: no greying. */
 .tb-prices__chip input:disabled {
  opacity: 1;
 }

 .tb-prices__chip:has(input:disabled) {
  cursor: default;
 }

 .tb-prices__chip:focus-within {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 .tb-prices__chip.is-on {
  border: 1.5px solid var(--site-accent);
  background: color-mix(in srgb, var(--site-accent) 8%, var(--site-bg));
  font-weight: 600;
  color: var(--site-heading);
 }

 .tb-prices__chip-name {
  flex: 1;
  min-width: 0;
 }

 .tb-prices__chip-price {
  font-size: 13px;
  color: var(--site-muted);
 }

 .tb-prices__chip--soon {
  cursor: default;
  background: var(--site-surface);
  border-style: dashed;
  color: var(--site-muted);
 }

 .tb-prices__more {
  display: none;
 }

 .tb-prices__receipt {
  padding: 16px 22px 20px;
  border-top: 1px solid var(--site-border);
  background: var(--site-surface);
  font-size: 14px;
 }

 .tb-prices__lines {
  margin: 0;
 }

 .tb-prices__line {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 0;
 }

 .tb-prices__line dt {
  color: var(--site-ink);
 }

 .tb-prices__line dt b {
  color: var(--site-heading);
 }

 .tb-prices__line dd {
  margin: 0;
  white-space: nowrap;
  font-weight: 700;
  color: var(--site-heading);
 }

 .tb-prices__has {
  color: var(--site-body);
 }

 .tb-prices__total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  margin-top: 10px;
  padding-top: 14px;
  border-top: 2px solid var(--site-heading);
  font-weight: 700;
  color: var(--site-heading);
 }

 .tb-prices__sum {
  font-family: var(--site-font-display);
  font-size: 32px;
  line-height: 1;
 }

 .tb-prices__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 4px 16px;
  margin-top: 8px;
 }

 .tb-prices__said {
  margin: 0;
  font-size: 13px;
  color: var(--site-body);
 }

 .tb-prices__go {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 .tb-prices__bar {
  display: none;
 }

 /* A narrow column or a phone: one column of add-ons, the first few until
    Show all, and the total in a bar stuck to the bottom while the block is
    on screen. */
 @container (max-width: 520px) {
  .tb-prices__grid {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 @media (max-width: 720px) {
  .tb-prices--picker > .tb-prices__inner {
   width: 100%;
  }

  .tb-prices__card {
   border-radius: 0;
   border-inline: 0;
   box-shadow: none;
   overflow: visible;
  }

  .tb-prices__grid {
   grid-template-columns: minmax(0, 1fr);
   padding-inline: 20px;
  }

  .tb-prices__chip.is-later,
  .tb-prices__chip--soon.is-later {
   display: none;
  }

  .tb-prices__more {
   display: flex;
   align-items: center;
   justify-content: center;
   width: calc(100% - 40px);
   min-height: 44px;
   margin: -6px 20px 16px;
   border: 1px solid color-mix(in srgb, var(--site-ink) 45%, transparent);
   border-radius: var(--site-control-radius);
   background: var(--site-bg);
   color: var(--site-heading);
   font: inherit;
   font-size: 14px;
   font-weight: 600;
   cursor: pointer;
  }

  .tb-prices__total,
  .tb-prices__foot {
   display: none;
  }

  .tb-prices__bar {
   position: sticky;
   bottom: 0;
   z-index: 5;
   display: flex;
   align-items: center;
   gap: 12px;
   padding: 12px 20px;
   background: var(--site-heading);
   color: var(--site-bg);
   box-shadow: 0 -8px 20px color-mix(in srgb, var(--site-heading) 18%, transparent);
  }

  .tb-prices__bar-text {
   flex: 1;
   display: grid;
   font-size: 13px;
  }

  .tb-prices__bar-sum {
   font-family: var(--site-font-display);
   font-size: 26px;
   line-height: 1.1;
  }

  .tb-prices__bar-said {
   opacity: 0.88;
  }

  .tb-prices__bar-go {
   display: inline-flex;
   align-items: center;
   min-height: 44px;
   padding: 0 16px;
   border-radius: var(--site-control-radius);
   background: var(--site-bg);
   color: var(--site-heading);
   font-weight: 700;
   font-size: 14px;
   text-decoration: none;
   white-space: nowrap;
  }
 }

 /* In a Split's column the card is the column's width. */
 .tb-in-column .tb-prices__inner {
  width: 100%;
 }

 /* ── Packs ── */

 .tb-prices__head {
  margin-bottom: 24px;
 }

 .tb-prices__packs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-prices__pack {
  display: flex;
  flex-direction: column;
  padding: 20px;
  border: 1px solid var(--site-border);
  border-radius: var(--site-radius);
  background: var(--site-bg);
 }

 .tb-prices__pack.is-waiting {
  background: var(--site-surface);
 }

 .tb-prices__pack-name {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 18px;
  color: var(--site-heading);
 }

 .tb-prices__pack-blurb {
  margin: 6px 0 0;
  font-size: 14px;
  color: var(--site-body);
 }

 .tb-prices__pack-has {
  margin: 12px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--site-border);
  font-size: 13px;
  color: var(--site-ink);
 }

 .tb-prices__pack-price {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin: auto 0 0;
  padding-top: 16px;
  font-size: 13px;
 }

 .tb-prices__pack-sum {
  font-family: var(--site-font-display);
  font-size: 28px;
  color: var(--site-heading);
 }

 .tb-prices__per {
  color: var(--site-muted);
  margin-right: 4px;
 }

 .tb-prices__pack-saves {
  margin-left: auto;
  font-weight: 700;
  color: var(--site-accent);
 }

 .tb-prices__pack.is-waiting .tb-prices__pack-saves {
  color: var(--site-muted);
 }

 @container (max-width: 860px) {
  .tb-prices__packs {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @container (max-width: 560px) {
  .tb-prices__packs {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 /* ── Everything ── */

 .tb-prices__every {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px 32px;
  padding: clamp(22px, 3vw, 32px);
  border-radius: calc(var(--site-radius) + 4px);
  background: var(--site-dark);
  color: var(--site-dark-ink);
 }

 .tb-prices__every-text {
  flex: 1 1 320px;
 }

 .tb-prices__every-head {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(22px * var(--site-heading-scale));
  color: var(--site-dark-ink);
 }

 .tb-prices__every-blurb {
  margin: 8px 0 0;
  font-size: 14px;
  opacity: 0.9;
 }

 .tb-prices__every-price p {
  margin: 0;
  font-size: 14px;
 }

 .tb-prices__every-sum {
  font-family: var(--site-font-display);
  font-size: 40px;
  line-height: 1;
 }

 .tb-prices__every-price .tb-prices__every-was {
  opacity: 0.85;
  font-size: 13px;
 }

 .tb-prices__every-go {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 18px;
  border: 1.5px solid color-mix(in srgb, var(--site-dark-ink) 70%, transparent);
  border-radius: var(--site-control-radius);
  color: var(--site-dark-ink);
  font-weight: 700;
  font-size: 14.5px;
  text-decoration: none;
 }

 /* ── Every add-on ── */

 .tb-prices__singles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 48px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-prices__single {
  display: grid;
  grid-template-columns: 9em minmax(0, 1fr) auto;
  gap: 12px;
  align-items: baseline;
  padding: 12px 0;
  border-bottom: 1px solid var(--site-border);
  font-size: 14px;
 }

 .tb-prices__single-name {
  color: var(--site-heading);
 }

 .tb-prices__single-blurb {
  color: var(--site-body);
  font-size: 13px;
 }

 .tb-prices__single-price {
  font-weight: 700;
  color: var(--site-heading);
  white-space: nowrap;
 }

 @container (max-width: 760px) {
  .tb-prices__singles {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 @container (max-width: 460px) {
  .tb-prices__single {
   grid-template-columns: minmax(0, 1fr) auto;
  }

  .tb-prices__single-blurb {
   grid-column: 1 / -1;
   grid-row: 2;
  }
 }

 .tb-prices__note {
  margin-top: 16px;
 }
</style>
