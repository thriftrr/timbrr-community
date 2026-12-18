<script setup>
 // MILK's "How this works" strip (app/utils/milk-flow.js): the four steps of
 // buying here, numbered, in a row (stacked on a phone), the step the visitor
 // is on marked with `flow_here` ("You're here") and the ones before it done.
 // The block's own `flow` group holds the words, so it's typed into on the
 // canvas; the fourth step follows `delivery` (ships / picked up / emailed).
 const props = defineProps({
  data: { type: Object, required: true },
  current: { type: Number, default: 1 },
  delivery: { type: String, default: 'ship' },
 });
 const shows = useFieldShown();
 const steps = computed(() => milkFlowSteps(props.data.flow, props.delivery));
</script>

<template>
 <section class="milk-flow" :aria-label="data.flow_eyebrow || 'How this works'">
  <MilkKitEyebrow v-if="shows('flow_eyebrow', data.flow_eyebrow)" :data="data" field="flow_eyebrow" class="milk-flow__eyebrow" />
  <ol class="milk-flow__list">
   <li v-for="step in steps" :key="step.n" class="milk-flow__step" :class="{ 'milk-flow__step--done': step.n < current, 'milk-flow__step--on': step.n === current }" :aria-current="step.n === current ? 'step' : undefined">
    <span class="milk-flow__n" aria-hidden="true">{{ String(step.n).padStart(2, '0') }}</span>
    <div class="milk-flow__words">
     <TbText :data="data" :field="step.titleField" tag="b" class="milk-flow__title" />
     <TbText v-if="shows(step.textField, step.text)" :data="data" :field="step.textField" tag="span" class="milk-flow__text" />
    </div>
    <TbText v-if="step.n === current && shows('flow_here', data.flow_here)" :data="data" field="flow_here" class="milk-flow__here" />
   </li>
  </ol>
 </section>
</template>

<style>
 .milk-flow {
  display: flex;
  flex-direction: column;
  gap: 12px;
 }

 .milk-flow .milk-flow__eyebrow {
  margin: 0;
 }

 .milk-flow__list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border: 2px solid var(--site-heading);
 }

 .milk-flow__step {
  position: relative;
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 16px 18px 18px;
  border-left: 1px solid var(--site-border);
  color: var(--site-body);
 }

 .milk-flow__step:first-child {
  border-left: 0;
 }

 .milk-flow__n {
  flex: none;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(28px * var(--site-heading-scale));
  line-height: 1;
  color: var(--milk-red-text);
 }

 .milk-flow__words {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
 }

 .milk-flow__title {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  line-height: 1.3;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-flow__text {
  font-size: var(--milk-t-small);
  line-height: 1.5;
 }

 .milk-flow__step--done {
  opacity: 0.55;
 }

 .milk-flow__step--on {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-flow__step--on .milk-flow__n,
 .milk-flow__step--on .milk-flow__title {
  color: var(--milk-red-ink);
 }

 .milk-flow__here {
  position: absolute;
  top: -11px;
  right: 12px;
  padding: 2px 8px;
  background: var(--site-heading);
  color: var(--site-bg);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: calc(10 * var(--milk-u));
  letter-spacing: 0.14em;
  text-transform: uppercase;
 }

 @media (max-width: 900px) {
  .milk-flow__list {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .milk-flow__step:nth-child(3) {
   border-left: 0;
  }

  .milk-flow__step:nth-child(n + 3) {
   border-top: 1px solid var(--site-border);
  }
 }

 @media (max-width: 600px) {
  .milk-flow__list {
   grid-template-columns: minmax(0, 1fr);
  }

  .milk-flow__step {
   border-left: 0;
   border-top: 1px solid var(--site-border);
   padding: 12px 14px 14px;
  }

  .milk-flow__step:first-child {
   border-top: 0;
  }

  .milk-flow__n {
   font-size: calc(22px * var(--site-heading-scale));
  }

  .milk-flow__here {
   position: static;
   flex: none;
   align-self: flex-start;
   margin-left: auto;
  }
 }
</style>
