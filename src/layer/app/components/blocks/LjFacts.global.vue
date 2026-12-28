<script setup>
 // At a glance (blocks/lj_facts.js): one card, the facts side by side with a
 // thin rule between them; two by two on phones.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.value) || hasWords(item.label)));
</script>

<template>
 <LjKitBlock class="lj-facts" :class="{ 'lj-facts--tuck': data.tuck }" :tone="data.tone">
  <div class="lj-wrap">
   <ul class="lj-facts__card" :style="{ '--n': items.length || 1 }">
    <li v-for="{ item, index } in items" :key="index" class="lj-facts__item" data-motion-item>
     <span class="lj-icon-tile"><LjIcon :name="item.icon" :size="22" /></span>
     <span class="lj-facts__text">
      <TbText :data="data" :field="`items.${index}.value`" class="lj-facts__value" />
      <TbText :data="data" :field="`items.${index}.label`" class="lj-facts__label" />
     </span>
    </li>
   </ul>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-facts { padding-block: calc(clamp(32px, 5vw, 56px) * var(--lj-space)); z-index: 3; }
 /* Tucked: the whole block rises over the foot of the one above, and its
    top band is clear, so the card sits on the photo itself and the page
    ground starts halfway down the card. (A negative margin on the card
    alone collapses through the section and drags its ground up with it.) */
 .lj-facts--tuck {
  --lj-tuck: clamp(36px, 5vw, 64px);
  margin-top: calc(-1 * var(--lj-tuck));
  padding-top: 0;
 }

 .lj.lj-facts--tuck[data-tone] { background: linear-gradient(to bottom, transparent 0 var(--lj-tuck), var(--lj-ground) var(--lj-tuck)); }
 .lj.lj-facts--tuck[data-tone]::before { top: var(--lj-tuck); }
 .lj-facts[data-tone='paper'] { --lj-ground: var(--lj-paper); }
 .lj-facts[data-tone='soft'] { --lj-ground: var(--lj-soft); }
 .lj-facts[data-tone='spring'] { --lj-ground: var(--lj-spring); }

 .lj-facts__card {
  margin: 0;
  padding: 10px;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  border-radius: var(--lj-r-lg);
  background: var(--lj-paper);
  box-shadow: 0 0 0 1px var(--lj-line), 0 24px 48px -28px color-mix(in srgb, var(--lj-spring) 45%, transparent);
 }

 [data-tone='paper'] .lj-facts__card { background: color-mix(in srgb, var(--lj-paper) 70%, white); }
 [data-tone='spring'] .lj-facts__card { background: var(--lj-spring-2); box-shadow: 0 0 0 1px var(--lj-veil-line); }

 .lj-facts__item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  position: relative;
 }

 .lj-facts__item + .lj-facts__item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 22%;
  bottom: 22%;
  width: 1px;
  background: var(--lj-line);
 }

 [data-tone='spring'] .lj-facts__item + .lj-facts__item::before { background: var(--lj-veil-line); }

 .lj-facts__text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }

 .lj-facts__value {
  font-family: var(--lj-font-display);
  font-size: calc(23 * var(--lj-hu));
  font-weight: var(--lj-heading-weight);
  letter-spacing: var(--lj-heading-tracking);
  line-height: 1.1;
  color: var(--lj-heading);
 }

 .lj-facts__label { font-size: calc(14 * var(--lj-u)); line-height: 1.35; color: var(--lj-muted); }
 [data-tone='spring'] .lj-facts__value { color: var(--lj-on-spring); }
 [data-tone='spring'] .lj-facts__label { color: color-mix(in srgb, var(--lj-on-spring) 75%, transparent); }

 @media (max-width: 900px) {
  .lj-facts__card { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .lj-facts__item { flex-direction: column; align-items: flex-start; gap: 10px; padding: 16px; }
  .lj-facts__item + .lj-facts__item::before { display: none; }
  .lj-facts__item:nth-child(n + 3) { border-top: 1px solid var(--lj-line); }
  .lj-facts__item:nth-child(even) { border-left: 1px solid var(--lj-line); }
 }
</style>
