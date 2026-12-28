<script setup>
 // Quick answers (blocks/lj_faq.js). Real <details>, so it all works without
 // script; the chips only hide rows. A question opened from the address
 // (#faq-3) opens and scrolls into view.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const route = useRoute();
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.question)));
 const topics = computed(() => [...new Set(items.value.map(({ item }) => String(item.topic ?? '').trim()).filter(Boolean))]);
 const picked = ref('');
 const showsRow = (item) => !picked.value || String(item.topic ?? '').trim() === picked.value;
 const card = computed(() => shows('card_title', props.data.card_title) || shows('card_body', props.data.card_body) || (props.data.buttons ?? []).length);
 const openOne = ref(-1);
 onMounted(() => {
  const match = /^#faq-(\d+)$/.exec(route.hash ?? '');
  if (!match) return;
  openOne.value = Number(match[1]) - 1;
  nextTick(() => document.getElementById(`faq-${match[1]}`)?.scrollIntoView({ block: 'center' }));
 });
</script>

<template>
 <LjKitBlock class="lj-sec lj-faq" :tone="data.tone">
  <div class="lj-wrap lj-faq__in">
   <div class="lj-faq__side">
    <LjHead :data="data" />
    <div v-if="card" class="lj-faq__card">
     <span class="lj-icon-tile"><LjIcon name="phone" :size="22" /></span>
     <TbText v-if="shows('card_title', data.card_title)" :data="data" field="card_title" tag="p" class="lj-h3 lj-faq__ct" />
     <TbText v-if="shows('card_body', data.card_body)" :data="data" field="card_body" tag="p" class="lj-faq__cb" multiline />
     <LjButtons :data="data" />
    </div>
   </div>
   <div class="lj-faq__main">
    <div v-if="data.topics && topics.length > 1" class="lj-faq__chips" role="group" aria-label="Topics">
     <button type="button" class="lj-faq__chip" :aria-pressed="picked === '' ? 'true' : 'false'" @click="picked = ''">{{ data.all_label || 'All' }}</button>
     <button v-for="topic in topics" :key="topic" type="button" class="lj-faq__chip" :aria-pressed="picked === topic ? 'true' : 'false'" @click="picked = topic">{{ topic }}</button>
    </div>
    <div class="lj-faq__list">
     <details v-for="{ item, index } in items" v-show="showsRow(item)" :id="`faq-${index + 1}`" :key="index" class="lj-faq__q" :open="canvas || openOne === index || undefined" data-motion-item>
      <summary class="lj-faq__s">
       <TbText :data="data" :field="`items.${index}.question`" class="lj-faq__qt" />
       <span class="lj-faq__plus" aria-hidden="true"></span>
      </summary>
      <TbRich :data="data" :field="`items.${index}.answer`" class="lj-faq__a" />
     </details>
    </div>
   </div>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-faq__in { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: clamp(36px, 6vw, 88px); align-items: start; }
 .lj-faq__side { display: flex; flex-direction: column; gap: 32px; position: sticky; top: 120px; }

 .lj-faq__card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 26px;
  border-radius: var(--lj-r-lg);
  background: var(--lj-soft);
  box-shadow: inset 0 0 0 1px var(--lj-line);
 }

 [data-tone='soft'] .lj-faq__card { background: var(--lj-paper); }
 [data-tone='spring'] .lj-faq__card { background: var(--lj-spring-2); box-shadow: inset 0 0 0 1px var(--lj-veil-line); }
 .lj-faq__ct { margin: 6px 0 0; }
 .lj-faq__cb { margin: 0 0 6px; color: var(--lj-body); }
 [data-tone='spring'] .lj-faq__cb { color: color-mix(in srgb, var(--lj-on-spring) 82%, transparent); }
 .lj-faq__card .lj-buttons { gap: 10px 18px; }

 .lj-faq__chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }

 .lj-faq__chip {
  min-height: 38px;
  padding: 0 16px;
  border: 1.5px solid var(--lj-line);
  border-radius: var(--lj-r-pill);
  background: transparent;
  color: var(--lj-ink);
  font: 500 var(--lj-text-sm) / 1 var(--lj-font-body);
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
 }

 .lj-faq__chip:hover { border-color: var(--lj-heading); }
 .lj-faq__chip[aria-pressed='true'] { background: var(--lj-heading); border-color: var(--lj-heading); color: var(--lj-paper); }
 [data-tone='spring'] .lj-faq__chip { border-color: var(--lj-veil-line); color: var(--lj-on-spring); }
 [data-tone='spring'] .lj-faq__chip[aria-pressed='true'] { background: var(--lj-on-spring); color: var(--lj-spring); }

 .lj-faq__list { border-top: 1px solid var(--lj-line); }
 [data-tone='spring'] .lj-faq__list,
 [data-tone='spring'] .lj-faq__q { border-color: var(--lj-veil-line); }
 .lj-faq__q { border-bottom: 1px solid var(--lj-line); scroll-margin-top: 140px; }

 .lj-faq__s {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 22px 0;
  cursor: pointer;
  list-style: none;
 }

 .lj-faq__s::-webkit-details-marker { display: none; }

 .lj-faq__qt {
  font-family: var(--lj-font-display);
  font-size: calc(21 * var(--lj-hu));
  font-weight: var(--lj-heading-weight);
  line-height: 1.25;
  letter-spacing: var(--lj-heading-tracking);
  color: var(--lj-heading);
  transition: color 0.2s;
 }

 .lj-faq__s:hover .lj-faq__qt { color: var(--lj-trout); }
 [data-tone='spring'] .lj-faq__qt { color: var(--lj-on-spring); }

 .lj-faq__plus {
  flex: none;
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--lj-blush);
  transition: background-color 0.3s, transform 0.4s var(--lj-ease);
 }

 .lj-faq__plus::before,
 .lj-faq__plus::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 14px;
  height: 2px;
  margin: -1px 0 0 -7px;
  border-radius: 2px;
  background: var(--lj-trout);
  transition: transform 0.4s var(--lj-ease), background-color 0.3s;
 }

 .lj-faq__plus::after { transform: rotate(90deg); }
 .lj-faq__q[open] .lj-faq__plus { background: var(--lj-trout); transform: rotate(180deg); }
 .lj-faq__q[open] .lj-faq__plus::before,
 .lj-faq__q[open] .lj-faq__plus::after { background: var(--lj-on-trout); }
 .lj-faq__q[open] .lj-faq__plus::after { transform: rotate(0deg); }
 [data-tone='spring'] .lj-faq__plus { background: var(--lj-veil); }

 .lj-faq__a { padding: 0 56px 24px 0; color: var(--lj-body); max-width: 62ch; }
 .lj-faq__a p { margin: 0 0 0.8em; }
 .lj-faq__a p:last-child { margin: 0; }
 [data-tone='spring'] .lj-faq__a { color: color-mix(in srgb, var(--lj-on-spring) 85%, transparent); }
 .lj-faq__q[open] .lj-faq__a { animation: lj-faq-open 0.45s var(--lj-ease); }

 @keyframes lj-faq-open {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: none; }
 }

 @media (max-width: 900px) {
  .lj-faq__in { grid-template-columns: 1fr; }
  .lj-faq__side { position: static; }
  .lj-faq__card { order: 2; }
  .lj-faq__a { padding-right: 0; }
 }
</style>
