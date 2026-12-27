<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const split = computed(() => props.data.layout === 'split' && shows('lead', props.data.lead));
</script>

<template>
 <OrchardKitBlock class="or-sec or-steps" :data-tone="data.tone">
  <div class="or-wrap">
   <div v-if="split" class="or-head-row">
    <OrchardHead :data="data" hide-lead />
    <TbText :data="data" field="lead" tag="p" class="or-steps__aside" multiline />
   </div>
   <OrchardHead v-else :data="data" />
   <ol class="or-steps__list" :style="{ '--n': data.steps.length }">
    <li v-for="(step, index) in data.steps" :key="index" class="or-step" data-motion-item>
     <span class="or-step__num" aria-hidden="true">{{ index + 1 }}</span>
     <TbText :data="data" :field="`steps.${index}.title`" tag="h3" class="or-h3 or-step__title" />
     <TbText v-if="shows(`steps.${index}.when`, step.when)" :data="data" :field="`steps.${index}.when`" tag="p" class="or-step__when" />
     <TbText v-if="shows(`steps.${index}.text`, step.text)" :data="data" :field="`steps.${index}.text`" tag="p" class="or-step__text" multiline />
    </li>
   </ol>
   <OrchardButtons :data="data" class="or-steps__cta" />
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-steps__aside { margin: 0; max-width: 40ch; color: var(--color-body); }

 .or-steps__list {
  position: relative;
  margin: clamp(40px, 6vw, 64px) 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(var(--n), 1fr);
  gap: 40px;
 }

 /* The branch line the steps hang from. */
 .or-steps__list::before {
  content: '';
  position: absolute;
  left: 26px;
  right: 26px;
  top: 25px;
  border-top: 2px dotted var(--color-line);
 }

 .or-step { position: relative; display: flex; flex-direction: column; gap: 10px; }

 .or-step__num {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin-bottom: 6px;
  border-radius: 50% 50% 50% var(--radius-sm);
  background: var(--color-leaf);
  color: var(--color-on-leaf);
  font-family: var(--font-display);
  font-size: var(--text-h4);
  font-weight: var(--or-heading-strong);
  box-shadow: 0 0 0 6px var(--or-step-ring, var(--color-ground));
 }

 .or-steps[data-tone='surface'] { --or-step-ring: var(--color-surface); }
 .or-steps[data-tone='sage'] { --or-step-ring: var(--color-sage); }
 .or-steps[data-tone='dark'] { --or-step-ring: var(--color-leaf-deep); }
 .or-steps[data-tone='dark'] .or-step__num { background: var(--color-honey); color: var(--color-ink); }

 .or-step__when {
  margin: 0;
  font-family: var(--font-label);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-eyebrow);
 }

 .or-steps[data-tone='dark'] .or-step__when { color: var(--color-honey); }

 .or-step__text { margin: 0; font-size: var(--text-sm); line-height: 1.6; color: var(--color-body); }
 .or-steps[data-tone='dark'] .or-step__text { color: var(--color-on-dark); opacity: 0.88; }

 .or-steps__cta { margin-top: clamp(40px, 5vw, 56px); }

 @media (max-width: 900px) {
  .or-steps__list { grid-template-columns: 1fr; gap: 30px; padding-left: 0; }
  .or-steps__list::before { left: 25px; right: auto; top: 26px; bottom: 26px; border-top: 0; border-left: 2px dashed var(--color-line); }
  .or-step { display: grid; grid-template-columns: 52px 1fr; column-gap: 20px; row-gap: 6px; }
  .or-step__num { grid-row: span 3; margin: 0; }
 }
</style>
