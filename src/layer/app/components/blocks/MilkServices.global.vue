<script setup>
 // MILK (LUCI): "Pick what you need" (Doop "Service tile", Studio step 1).
 // Each tile is a toggle button; what's ticked is kept by the tiles' `need`
 // (the Hire form's option labels) in sessionStorage and sent as the window
 // event milk:brief:needs, which the Studio brief listens to (and sends back
 // when its "Change ↑" is used). On load: the session's picks, then ?need=.
 // The bar under the tiles adds up the picked tiles' typical prices.
 //
 // On the canvas the tiles are plain boxes (their words type in place) and
 // nothing is ticked.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // From a collection (Studio services): its entries, in its order, read by key
 // (app/utils/milk-collections.js). Not typed into on the canvas.
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_SERVICE_KEYS);
 useMilkReadOnly(fromCollection);
 const d = computed(() => (fromCollection.value && !standIn.value ? { ...props.data, tiles: entries.value.map(milkServiceTile).slice(0, 9) } : props.data));
 const route = useRoute();
 const scope = useBlockScope();

 const tiles = computed(() => (d.value.tiles ?? []).map((tile, index) => ({ tile, index, need: (tile.need || tile.title || '').trim() })).filter(({ tile }) => canvas || hasWords(tile.title)));
 const picked = ref([]);
 const on = (need) => Boolean(need) && picked.value.includes(need);

 const chosen = computed(() => tiles.value.filter(({ need }) => on(need)));
 const typical = computed(() => {
  let sum = 0;
  let ask = false;
  for (const { tile } of chosen.value) {
   const value = Number(String(tile.typical ?? '').replace(/[^\d.]/g, ''));
   if (String(tile.typical ?? '').trim() !== '' && Number.isFinite(value) && value > 0) sum += value;
   else ask = true;
  }
  return { sum, ask };
 });
 const names = computed(() => chosen.value.map(({ tile }) => tile.title || tile.need).join(' + '));
 const price = computed(() => {
  const { sum, ask } = typical.value;
  if (!sum) return 'ask';
  const unit = (d.value.summary_unit ?? '').trim();
  return `${milkMoney(sum)}${unit ? ` ${unit}` : ''}${ask ? ' + ask' : ''}`;
 });

 const me = () => scope?.id ?? 'milk_services';
 function toggle(need) {
  if (canvas || !need) return;
  picked.value = on(need) ? picked.value.filter((item) => item !== need) : [...picked.value, need];
  // Picks that aren't tiles here (a ?need= only the brief offers) stay.
  writeNeeds([...readNeeds().filter((item) => !known().includes(item)), ...picked.value], me());
 }

 const known = () => tiles.value.map(({ need }) => need).filter(Boolean);
 const ours = (list) => list.filter((need) => known().includes(need));

 function heard(event) {
  if (event.detail?.from === me()) return;
  picked.value = ours(Array.isArray(event.detail?.needs) ? event.detail.needs : []);
 }

 // The session's picks, then any ?need= (all of it is kept for the brief;
 // the tiles light up for theirs).
 onMounted(() => {
  if (canvas) return;
  const asked = needsFromQuery(route.query.need);
  picked.value = ours(asked.length ? writeNeeds([...readNeeds(), ...asked], me()) : readNeeds());
  window.addEventListener(MILK_NEEDS_EVENT, heard);
 });
 onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener(MILK_NEEDS_EVENT, heard);
 });
</script>

<template>
 <MilkKitBlock class="milk-services" anchor="pick">
  <div class="milk-k-wrap">
   <MilkKitHead :data="d" eyebrow-field="eyebrow" title-field="title">
    <template v-if="shows('aside', d.aside)" #aside><TbText :data="d" field="aside" class="milk-services__aside" /></template>
   </MilkKitHead>

   <div v-if="tiles.length" class="milk-services__grid">
    <component
     :is="canvas ? 'div' : 'button'"
     v-for="{ tile, index, need } in tiles"
     :key="index"
     data-motion-item
     :style="{ '--milk-i': index }"
     class="milk-services__tile"
     :class="{ 'milk-services__tile--on': on(need) }"
     :type="canvas ? undefined : 'button'"
     :aria-pressed="canvas ? undefined : on(need) ? 'true' : 'false'"
     @click="toggle(need)"
    >
     <span class="milk-services__top">
      <span class="milk-services__check" aria-hidden="true">
       <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square"><path d="M5 12l5 5 9-10" /></svg>
      </span>
      <TbText v-if="shows(`tiles.${index}.from`, tile.from)" :data="d" :field="`tiles.${index}.from`" class="milk-services__from" />
     </span>
     <TbText :data="d" :field="`tiles.${index}.title`" class="milk-services__title" />
     <TbText v-if="shows(`tiles.${index}.text`, tile.text)" :data="d" :field="`tiles.${index}.text`" class="milk-services__text" />
    </component>
   </div>
   <p v-else-if="canvas" class="milk-k-hint milk-services__grid">Add the tiles in the panel on the right.</p>

   <div class="milk-services__bar" aria-live="polite">
    <p class="milk-services__sum">
     <template v-if="chosen.length">
      <b class="milk-services__count">{{ chosen.length }} picked:</b> {{ names }} · typically <b class="milk-services__price">{{ price }}</b>
     </template>
     <TbText v-else :data="d" field="none_text" />
    </p>
    <MilkKitButton v-if="shows('next_label', d.next_label)" tone="outline" size="sm" :to="d.next_to" :new-tab="d.next_to_new_tab ?? null" :data="d" field="next_label" />
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-services {
  padding-bottom: var(--site-space-below, 80px);
 }

 .milk-services__aside {
  display: block;
  text-align: right;
 }

 .milk-services__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-top: 44px;
 }

 .milk-services__tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  min-height: 200px;
  margin: 0;
  padding: 22px;
  border: 2px solid var(--site-border);
  border-radius: var(--site-radius);
  background: var(--site-surface);
  color: var(--site-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.12s ease;
 }

 div.milk-services__tile {
  cursor: default;
 }

 .milk-services__tile:hover {
  border-color: var(--site-heading);
 }

 .milk-services__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
 }

 .milk-services__check {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border: 2px solid var(--site-heading);
  color: transparent;
 }

 .milk-services__from {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  color: var(--milk-red-text);
 }

 .milk-services__title {
  margin-top: auto;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(30px * var(--site-heading-scale));
  line-height: 0.95;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-services__text {
  font-family: var(--site-font-body);
  font-size: var(--milk-t-small);
  line-height: 1.45;
  color: var(--site-body);
 }

 .milk-services__tile--on,
 .milk-services__tile--on:hover {
  border-color: var(--milk-red);
  background: var(--site-bg);
  box-shadow: inset 0 0 0 1px var(--milk-red);
 }

 .milk-services__tile--on .milk-services__check {
  border-color: var(--milk-red);
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-services__bar {
  border-radius: var(--site-radius);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: 24px;
  padding: 18px 22px;
  border: 2px solid var(--milk-red);
  background: var(--site-surface);
 }

 .milk-services__sum {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-ink);
 }

 .milk-services__count {
  color: var(--site-heading);
 }

 .milk-services__price {
  color: var(--milk-red-text);
 }

 @media (max-width: 900px) {
  .milk-services__grid {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 600px) {
  .milk-services__aside {
   text-align: left;
  }

  .milk-services__grid {
   grid-template-columns: 1fr;
   gap: 14px;
   margin-top: 32px;
  }

  .milk-services__tile {
   min-height: 0;
  }

  .milk-services__title {
   margin-top: 8px;
   font-size: calc(26px * var(--site-heading-scale));
  }

  .milk-services__bar {
   flex-direction: column;
   align-items: flex-start;
   gap: 14px;
  }
 }
</style>
