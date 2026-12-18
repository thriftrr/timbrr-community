<script setup>
 // Prices in groups that open and close. Each group's name is a line to
 // press, with a plus that becomes a minus while its prices show. Prices
 // with no group come first, always showing. With "first open", one group
 // shows at a time; on the canvas they're all open, so every price can be
 // typed into. It's the browser's own <details>, so it works with no script.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const fold = useId();

 // Each group with its rows, and where each row's words live in the data
 // (TbText edits by that path). A block from before groups were their own
 // thing has none: its prices are grouped by the name each one carried.
 const groups = computed(() => {
  const own = props.data.groups ?? [];
  if (own.length) {
   return own.map((group, g) => ({ name: String(group.name ?? '').trim(), at: `groups.${g}.name`, rows: (group.prices ?? []).map((row, index) => ({ row, at: `groups.${g}.prices.${index}` })) }));
  }
  return groupRows(props.data.prices ?? [], 'group').map((group) => ({ name: group.name, at: '', rows: group.rows.map(({ row, index }) => ({ row, at: `prices.${index}` })) }));
 });
 const firstNamed = computed(() => groups.value.findIndex((group) => group.name));
 const all = computed(() => Boolean(canvas) || props.data.opens === 'all');

 // ── The Card look ──
 // The groups as tabs, the first one showing. A group with Counter on is a
 // stepper over its rows: each row with People is one count, and the total
 // is that row's price, plus the add-on for each person when it's ticked
 // (app/utils/northwall-rates.js). Rows with People 0 list under it. On the
 // canvas the counted rows list too, so every price can be typed into.
 const card = computed(() => props.data.look === 'card');
 const tabs = computed(() => groups.value.filter((group) => group.name || canvas));
 const picked = ref(0);
 // The tab showing: the one picked, or the last if tabs were removed.
 const tab = computed({ get: () => Math.min(picked.value, Math.max(tabs.value.length - 1, 0)), set: (value) => (picked.value = value) });
 const tabId = useId();
 const counts = reactive({});
 const addons = reactive({});
 const button = computed(() => shows('buttons.0.label', props.data.buttons?.[0]?.label));
 // Arrow keys, Home and End move between the tabs (the tabs pattern).
 const tabList = ref(null);
 function onTabKey(event) {
  if (event.target?.isContentEditable) return;
  const last = tabs.value.length - 1;
  const to = { ArrowRight: tab.value + 1, ArrowLeft: tab.value - 1, Home: 0, End: last }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  tab.value = (to + last + 1) % (last + 1);
  nextTick(() => tabList.value?.querySelectorAll('[role="tab"]')[tab.value]?.focus());
 }
 const asideHref = computed(() => safeHref(props.data.aside_to));

 function counter(g) {
  const source = props.data.groups?.[g];
  if (!source?.counter) return null;
  const { steps, listed } = nwCounterSteps(source.prices ?? []);
  if (!steps.length) return null;
  const people = steps.some((step) => step.people === counts[g]) ? counts[g] : steps[0].people;
  const at = steps.findIndex((step) => step.people === people);
  const each = nwAmount(source.addon_price);
  const addon = String(source.addon ?? '').trim();
  const withAddon = Boolean(addon && addons[g] && Number.isFinite(each));
  const total = nwCounterTotal(steps, people, each, withAddon);
  const unit = String(source.unit || 'person').trim();
  // "$89 for 2 climbers, plus $40 for 2 × gear rental." only with the add-on:
  // without it the sum is the total again.
  const thing = addon.replace(/^add\s+/i, '');
  const sum = withAddon ? `${nwMoney(total.base, total.sign)} for ${nwCount(people, unit)}, plus ${nwMoney(total.extra, total.sign)} for ${people > 1 ? `${people} × ` : ''}${thing}.` : '';
  return {
   people,
   unit,
   total,
   sum,
   listed,
   addon,
   addonEach: addon && Number.isFinite(each) ? nwMoney(each, total.sign) : '',
   per: String(source.per ?? '').trim(),
   atMost: steps.length > 1 && at === steps.length - 1,
   fewer: at > 0 ? steps[at - 1].people : null,
   more: at < steps.length - 1 ? steps[at + 1].people : null,
  };
 }

 // Each tab's group, its index in the data, and its stepper (or none).
 // ── The Board look ──
 // Groups with several prices side by side; a group with one price is the
 // deal, drawn as a band across under them, its group name left out (it's
 // the deal's own name again). Then one quiet line and its link.
 const board = computed(() => props.data.look === 'board');
 const columns = computed(() => groups.value.filter((group) => group.rows.length !== 1));
 const deals = computed(() => groups.value.filter((group) => group.rows.length === 1));

 const panels = computed(() => (card.value ? tabs.value.map((group) => { const g = groups.value.indexOf(group); return { group, g, calc: props.data.groups?.length ? counter(g) : null }; }) : []));
</script>

<template>
 <section v-if="!card && !board" class="tb-section nw-prices">
  <div class="tb-wrap tb-wrap--narrow">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="tb-section__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
   </header>
   <div v-if="groups.length" class="nw-prices__groups">
    <component :is="group.name ? 'details' : 'div'" v-for="(group, at) in groups" :key="at" class="nw-prices__group" :name="group.name && !all ? fold : undefined" :open="group.name ? all || at === firstNamed : undefined">
     <summary v-if="group.name" class="nw-prices__group-name">
      <TbText v-if="group.at" :data="data" :field="group.at" />
      <template v-else>{{ group.name }}</template>
     </summary>
     <ul class="nw-prices__list" role="list">
      <li v-for="entry in group.rows" :key="entry.at" class="nw-prices__row">
       <div class="nw-prices__text">
        <TbText :data="data" :field="`${entry.at}.name`" tag="h3" class="nw-prices__name" />
        <TbText v-if="shows(`${entry.at}.detail`, entry.row.detail)" :data="data" :field="`${entry.at}.detail`" tag="p" class="nw-prices__detail" />
       </div>
       <p class="nw-prices__price">
        <TbText :data="data" :field="`${entry.at}.price`" class="nw-prices__amount" />
        <TbText v-if="shows(`${entry.at}.period`, entry.row.period)" :data="data" :field="`${entry.at}.period`" class="nw-prices__period" />
       </p>
      </li>
     </ul>
    </component>
   </div>
   <TbText v-if="shows('note', data.note)" :data="data" field="note" tag="p" class="nw-prices__note" />
  </div>
 </section>
 <section v-else-if="board" class="tb-section nw-board">
  <div class="tb-wrap">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="tb-section__head tb-section__head--start nw-board__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
   </header>
   <div v-if="columns.length" class="nw-board__cols" :style="{ '--nw-board-cols': Math.min(columns.length, 3) }">
    <div v-for="(group, at) in columns" :key="group.at || at" class="nw-board__col">
     <h3 v-if="group.name" class="nw-board__group">
      <TbText v-if="group.at" :data="data" :field="group.at" />
      <template v-else>{{ group.name }}</template>
     </h3>
     <ul class="nw-board__list" role="list">
      <li v-for="entry in group.rows" :key="entry.at" class="nw-board__row">
       <div class="nw-board__text">
        <TbText :data="data" :field="`${entry.at}.name`" tag="h4" class="nw-board__name" />
        <TbText v-if="shows(`${entry.at}.detail`, entry.row.detail)" :data="data" :field="`${entry.at}.detail`" tag="p" class="nw-board__detail" />
       </div>
       <p class="nw-board__price">
        <TbText :data="data" :field="`${entry.at}.price`" />
        <TbText v-if="shows(`${entry.at}.period`, entry.row.period)" :data="data" :field="`${entry.at}.period`" class="nw-board__period" />
       </p>
      </li>
     </ul>
    </div>
   </div>
   <div v-for="(group, at) in deals" :key="`d-${group.at || at}`" class="nw-board__deal">
    <div class="nw-board__text">
     <h3 class="nw-board__deal-name">
      <TbText :data="data" :field="`${group.rows[0].at}.name`" />
      <TbText v-if="shows(`${group.rows[0].at}.badge`, group.rows[0].row.badge)" :data="data" :field="`${group.rows[0].at}.badge`" class="nw-board__badge" />
     </h3>
     <TbText v-if="shows(`${group.rows[0].at}.detail`, group.rows[0].row.detail)" :data="data" :field="`${group.rows[0].at}.detail`" tag="p" class="nw-board__detail" />
    </div>
    <p class="nw-board__price">
     <TbText :data="data" :field="`${group.rows[0].at}.price`" />
     <TbText v-if="shows(`${group.rows[0].at}.period`, group.rows[0].row.period)" :data="data" :field="`${group.rows[0].at}.period`" class="nw-board__period" />
    </p>
   </div>
   <p v-if="shows('aside', data.aside) || shows('aside_label', data.aside_label)" class="nw-board__aside">
    <TbText v-if="shows('aside', data.aside)" :data="data" field="aside" />{{ ' ' }}<a v-if="shows('aside_label', data.aside_label)" :href="asideHref" v-bind="tabAttrs(asideHref, data.aside_to_new_tab)" class="nw-board__link"><TbText :data="data" field="aside_label" /></a>
   </p>
  </div>
 </section>
 <section v-else class="tb-section nw-rate">
  <div class="tb-wrap">
   <div class="nw-rate__card">
    <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="nw-rate__head">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow nw-rate__eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="nw-rate__headline" />
    </header>
    <div v-if="tabs.length > 1" ref="tabList" class="nw-rate__tabs" role="tablist" @keydown="onTabKey">
     <component :is="canvas ? 'div' : 'button'" v-for="(group, t) in tabs" :id="`${tabId}-tab-${t}`" :key="group.at || t" :type="canvas ? undefined : 'button'" role="tab" class="nw-rate__tab" :aria-selected="tab === t" :aria-controls="`${tabId}-panel-${t}`" :tabindex="tab === t ? 0 : -1" @click="tab = t">
      <TbText v-if="group.at" :data="data" :field="group.at" />
      <template v-else>{{ group.name }}</template>
     </component>
    </div>
    <template v-for="({ group, g, calc }, t) in panels" :key="`p-${group.at || t}`">
     <div v-show="tab === t || tabs.length === 1" :id="`${tabId}-panel-${t}`" class="nw-rate__panel" :role="tabs.length > 1 ? 'tabpanel' : undefined" :aria-labelledby="tabs.length > 1 ? `${tabId}-tab-${t}` : undefined">
       <div v-if="calc" class="nw-rate__calc">
        <div class="nw-rate__controls">
         <div class="nw-rate__stepper">
          <button type="button" class="nw-rate__step" :disabled="calc.fewer === null" :aria-label="`One fewer ${calc.unit.replace(/s$/i, '')}`" @click="counts[g] = calc.fewer">
           <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
          </button>
          <output class="nw-rate__count" aria-live="polite">{{ nwCount(calc.people, calc.unit) }}</output>
          <button type="button" class="nw-rate__step" :disabled="calc.more === null" :aria-label="`One more ${calc.unit.replace(/s$/i, '')}`" @click="counts[g] = calc.more">
           <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
          </button>
         </div>
         <label v-if="calc.addon && calc.addonEach" class="nw-rate__addon">
          <input v-model="addons[g]" type="checkbox" />
          <span>{{ calc.addon }}</span>
          <span class="nw-rate__each">+{{ calc.addonEach }} each</span>
         </label>
        </div>
        <p v-if="calc.total" class="nw-rate__total" aria-live="polite">
         <span class="nw-rate__amount">{{ nwMoney(calc.total.amount, calc.total.sign) }}</span>
         <span v-if="calc.per" class="nw-rate__per">{{ calc.per }}</span>
        </p>
        <p v-if="calc.sum || calc.atMost" class="nw-rate__sum">
         {{ calc.sum }}<template v-if="calc.atMost">{{ calc.sum ? ' ' : '' }}That’s the most on one plan.</template>
        </p>
       </div>
       <ul v-if="calc ? calc.listed.length || canvas : group.rows.length" class="nw-rate__rows" role="list">
        <li v-for="entry in calc && !canvas ? calc.listed.map(({ index }) => group.rows[index]) : group.rows" :key="entry.at" class="nw-rate__row">
         <div class="nw-rate__text">
          <TbText :data="data" :field="`${entry.at}.name`" tag="h3" class="nw-rate__name" />
          <TbText v-if="shows(`${entry.at}.detail`, entry.row.detail)" :data="data" :field="`${entry.at}.detail`" tag="p" class="nw-rate__detail" />
         </div>
         <p class="nw-rate__price">
          <TbText :data="data" :field="`${entry.at}.price`" class="nw-rate__row-amount" />
          <TbText v-if="shows(`${entry.at}.period`, entry.row.period)" :data="data" :field="`${entry.at}.period`" class="nw-rate__period" />
         </p>
        </li>
       </ul>
     </div>
    </template>
    <TbRich v-if="shows('fine', data.fine)" :data="data" field="fine" class="nw-rate__fine" />
    <div v-if="button" class="tb-buttons nw-rate__buttons">
     <TbButton :data="data" field="buttons.0" offsite-new-tab />
    </div>
    <p v-if="shows('aside', data.aside)" class="nw-rate__aside">
     <TbText :data="data" field="aside" />
     <template v-if="shows('aside_label', data.aside_label)">
      {{ ' ' }}<a :href="asideHref" v-bind="tabAttrs(asideHref, data.aside_to_new_tab)" class="nw-rate__aside-link"><TbText :data="data" field="aside_label" /></a>
     </template>
    </p>
   </div>
  </div>
 </section>
</template>

<style>
 /* One rule between every line, names and prices alike, and one to close. */
 .nw-prices__groups {
  border-bottom: 1px solid var(--site-border);
 }

 .nw-prices__group-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-top: 1px solid var(--site-border);
  padding: clamp(15px, 1.8vw, 19px) 0;
  font-family: var(--site-font-display);
  font-size: clamp(19px, 0.6vw + 16px, 23px);
  font-weight: var(--site-heading-weight);
  line-height: 1.25;
  color: var(--site-heading);
  list-style: none;
  cursor: pointer;
 }

 .nw-prices__group-name::-webkit-details-marker {
  display: none;
 }

 /* The plus is two bars; open, the upright one goes and it's a minus. */
 .nw-prices__group-name::after {
  content: '';
  flex: none;
  width: 14px;
  height: 14px;
  background:
   linear-gradient(currentColor, currentColor) center / 14px 2px no-repeat,
   linear-gradient(currentColor, currentColor) center / 2px 14px no-repeat;
 }

 .nw-prices__group[open] > .nw-prices__group-name::after {
  background: linear-gradient(currentColor, currentColor) center / 14px 2px no-repeat;
 }

 .nw-prices__group-name:hover {
  color: var(--site-accent);
 }

 .nw-prices__group-name:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 .nw-prices__list {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 details.nw-prices__group > .nw-prices__list {
  padding-bottom: 6px;
 }

 .nw-prices__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 20px;
  border-top: 1px solid var(--site-border);
  padding: clamp(13px, 1.5vw, 16px) 0;
  overflow-wrap: break-word;
 }

 /* The first price under a name follows it with no rule between. */
 details.nw-prices__group .nw-prices__row:first-child {
  border-top: 0;
  padding-top: 0;
 }

 .nw-prices__text {
  flex: 1 1 auto;
  min-width: 0;
 }

 .nw-prices__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.4vw + 14.5px, 19px);
  font-weight: var(--site-heading-weight);
  line-height: 1.3;
  color: var(--site-heading);
 }

 .nw-prices__detail {
  margin: 3px 0 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-body);
 }

 .nw-prices__price {
  display: flex;
  flex: none;
  align-items: baseline;
  gap: 0 5px;
  max-width: 45%;
  margin: 0;
 }

 .nw-prices__amount {
  font-family: var(--site-font-display);
  font-size: clamp(18px, 0.5vw + 15.5px, 21px);
  font-weight: var(--site-heading-weight);
  line-height: 1.1;
  color: var(--site-heading);
 }

 .nw-prices__period {
  font-size: 14px;
  color: var(--site-muted);
 }

 .nw-prices__note {
  margin: 14px 0 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 /* ── The Card look: a blue rate card with a hard offset shadow. ── */
 .nw-rate__card {
  --nw-rate-ink: var(--site-accent-ink, #fff);
  --nw-rate-soft: color-mix(in srgb, var(--nw-rate-ink) 78%, transparent);
  --nw-rate-line: color-mix(in srgb, var(--nw-rate-ink) 24%, transparent);
  max-width: 640px;
  margin-inline: auto;
  padding: clamp(26px, 3.2vw, 44px);
  background: var(--site-accent);
  color: var(--nw-rate-ink);
  box-shadow: 8px 8px 0 var(--site-heading);
 }

 .tb-in-column .nw-rate__card {
  max-width: none;
  margin-right: clamp(8px, 1vw, 14px);
 }

 .nw-rate__head {
  margin-bottom: 4px;
 }

 .nw-rate__eyebrow {
  color: var(--nw-rate-soft);
 }

 .nw-rate__headline {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(28px, 1.4vw + 21px, 38px);
  font-weight: var(--site-heading-weight);
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--nw-rate-ink);
 }

 .nw-rate__tabs {
  display: flex;
  margin-top: clamp(18px, 2vw, 26px);
  border-bottom: 1px solid var(--nw-rate-line);
 }

 .nw-rate__tab {
  flex: 1 1 0;
  min-width: 0;
  margin-bottom: -1px;
  padding: 12px 6px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--nw-rate-soft);
  font-family: var(--site-font-display);
  font-size: clamp(14px, 0.3vw + 12.5px, 15.5px);
  font-weight: 600;
  cursor: pointer;
 }

 .nw-rate__tab[aria-selected='true'] {
  border-bottom-color: var(--nw-rate-ink);
  color: var(--nw-rate-ink);
 }

 .nw-rate__tab:hover {
  color: var(--nw-rate-ink);
 }

 .nw-rate__tab:focus-visible,
 .nw-rate__step:focus-visible,
 .nw-rate__addon input:focus-visible,
 .nw-rate__aside-link:focus-visible {
  outline: 2px solid var(--nw-rate-ink);
  outline-offset: 2px;
 }

 .nw-rate__calc {
  margin-top: clamp(20px, 2.4vw, 28px);
 }

 .nw-rate__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 24px;
 }

 .nw-rate__stepper {
  display: flex;
  align-items: center;
  border: 1px solid color-mix(in srgb, var(--nw-rate-ink) 50%, transparent);
 }

 .nw-rate__step {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--nw-rate-ink);
  cursor: pointer;
 }

 .nw-rate__step svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
 }

 .nw-rate__step:disabled {
  opacity: 0.35;
  cursor: default;
 }

 .nw-rate__count {
  min-width: 112px;
  text-align: center;
  font-family: var(--site-font-display);
  font-size: 15px;
  font-weight: 600;
 }

 .nw-rate__addon {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  cursor: pointer;
 }

 .nw-rate__addon input {
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--nw-rate-ink);
 }

 .nw-rate__each {
  color: var(--nw-rate-soft);
 }

 .nw-rate__total {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin: clamp(20px, 2.2vw, 26px) 0 0;
  font-family: var(--site-font-display);
 }

 .nw-rate__amount {
  font-size: clamp(52px, 3vw + 38px, 72px);
  font-weight: var(--site-heading-weight);
  line-height: 1;
  letter-spacing: -0.03em;
 }

 .nw-rate__per {
  font-size: 17px;
 }

 .nw-rate__sum {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--nw-rate-soft);
 }

 .nw-rate__rows {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
 }

 .nw-rate__calc + .nw-rate__rows {
  margin-top: 20px;
 }

 .nw-rate__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--nw-rate-line);
 }

 /* The fine print's rule closes the list, so the last row has none. */
 .nw-rate__row:last-child {
  border-bottom: 0;
 }

 .nw-rate__text {
  flex: 1 1 auto;
  min-width: 0;
 }

 .nw-rate__name {
  margin: 0;
  font-family: var(--site-font-body);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.4;
  color: var(--nw-rate-ink);
 }

 .nw-rate__detail {
  margin: 2px 0 0;
  font-size: 13.5px;
  color: var(--nw-rate-soft);
 }

 .nw-rate__price {
  display: flex;
  flex: none;
  align-items: baseline;
  gap: 0 5px;
  margin: 0;
 }

 .nw-rate__row-amount {
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
 }

 .nw-rate__period {
  font-size: 13px;
  color: var(--nw-rate-soft);
 }

 .nw-rate__fine {
  margin-top: clamp(22px, 2.4vw, 28px);
  padding-top: 20px;
  border-top: 1px solid var(--nw-rate-line);
  font-size: 14px;
  line-height: 1.6;
  color: color-mix(in srgb, var(--nw-rate-ink) 86%, transparent);
 }

 .nw-rate__fine p {
  margin: 0;
 }

 .nw-rate__fine p + p {
  margin-top: 8px;
 }

 .nw-rate__fine strong {
  color: var(--nw-rate-ink);
 }

 .nw-rate__fine a {
  color: var(--nw-rate-ink);
 }

 .nw-rate__buttons {
  margin-top: clamp(20px, 2.4vw, 26px);
 }

 /* On the blue, the brand's solid button turns white with blue words. */
 .nw-rate .tb-button--solid {
  --tb-button-fill: color-mix(in srgb, var(--site-accent) 12%, var(--nw-rate-ink));
  background-color: var(--nw-rate-ink);
  color: var(--site-accent);
 }

 .nw-rate__aside {
  margin: 18px 0 0;
  font-size: 14px;
  color: var(--nw-rate-soft);
 }

 .nw-rate__aside-link {
  font-weight: 700;
  color: var(--nw-rate-ink);
  text-underline-offset: 3px;
 }


 /* ── Board ── */
 .nw-board__head {
  margin-bottom: clamp(28px, 3vw, 44px);
 }

 .nw-board__head .tb-heading {
  margin: 0;
 }

 .nw-board__cols {
  display: grid;
  grid-template-columns: repeat(var(--nw-board-cols, 2), minmax(0, 1fr));
  gap: clamp(32px, 5vw, 72px);
  align-items: start;
 }

 .nw-board__group {
  margin: 0;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-board__list {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-board__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  padding: clamp(14px, 1.4vw, 18px) 0;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-board__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.4vw + 14px, 19px);
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-heading);
 }

 .nw-board__detail {
  margin: 3px 0 0;
  font-size: 14px;
  line-height: 1.45;
  color: var(--site-muted);
 }

 /* The price sits on the name's line, however long the detail under it. */
 .nw-board__price {
  flex: none;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(26px, 1.2vw + 18px, 34px);
  font-weight: var(--site-heading-weight);
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--site-heading);
 }

 .nw-board__period {
  margin-left: 4px;
  font-size: 0.45em;
  font-weight: 600;
  letter-spacing: 0;
  color: var(--site-muted);
 }

 .nw-board__deal {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: clamp(28px, 3vw, 40px);
  padding: clamp(20px, 2vw, 26px) clamp(20px, 2.4vw, 32px);
  background: var(--site-dark);
  color: var(--site-dark-ink, #fff);
 }

 .nw-board__deal + .nw-board__deal {
  margin-top: 12px;
 }

 .nw-board__deal-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(19px, 0.5vw + 16px, 22px);
  font-weight: 600;
  line-height: 1.3;
  color: inherit;
 }

 /* An outline in the band's own ink, words at 12px: readable on the dark band. */
 .nw-board__badge {
  padding: 5px 8px;
  border: 1.5px solid color-mix(in srgb, var(--site-dark-ink, #fff) 55%, transparent);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
  text-transform: uppercase;
 }

 .nw-board__deal .nw-board__detail {
  color: color-mix(in srgb, var(--site-dark-ink, #fff) 78%, transparent);
 }

 .nw-board__deal .nw-board__price {
  font-size: clamp(34px, 1.6vw + 22px, 44px);
  color: inherit;
 }

 .nw-board__deal .nw-board__period {
  color: inherit;
  opacity: 0.75;
 }

 .nw-board__aside {
  margin: clamp(20px, 2vw, 26px) 0 0;
  font-size: 0.95rem;
  color: var(--site-muted);
 }

 .nw-board__link {
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: none;
 }

 .nw-board__link:hover {
  text-decoration: underline;
 }

 @media (max-width: 760px) {
  .nw-board__cols {
   grid-template-columns: minmax(0, 1fr);
  }
 }
</style>
