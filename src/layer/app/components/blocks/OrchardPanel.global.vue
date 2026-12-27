<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const cardTo = computed(() => safeHref(props.data.card_to));
 const tone = computed(() => (props.data.look === 'dark' ? 'dark' : 'honey'));
</script>

<template>
 <OrchardKitBlock class="or-panelsec">
  <div class="or-wrap">
   <div class="or-panel" :data-tone="tone" :data-side="data.side">
    <OrchardHead :data="data">
     <OrchardButtons :data="data" />
    </OrchardHead>
    <figure v-if="data.side === 'verse'" class="or-verse or-panel__verse">
     <TbText :data="data" field="quote" tag="blockquote" class="or-verse__q" multiline />
     <TbText v-if="shows('ref', data.ref)" :data="data" field="ref" tag="figcaption" class="or-verse__ref" />
    </figure>
    <div v-else-if="data.side === 'card'" class="or-panel__card">
     <TbText v-if="shows('card_label', data.card_label)" :data="data" field="card_label" tag="p" class="or-panel__label" />
     <TbText :data="data" field="card_title" tag="p" class="or-panel__title" multiline />
     <TbText v-if="shows('card_text', data.card_text)" :data="data" field="card_text" tag="p" class="or-panel__text" multiline />
     <a v-if="cardTo && shows('card_link', data.card_link)" :href="cardTo" class="or-link" target="_blank" rel="noopener"><TbText :data="data" field="card_link" /></a>
    </div>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-panelsec { padding-block: 0 var(--or-section); }
 .or-panelsec:first-child { padding-top: var(--or-section); }

 .or-panel {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: clamp(32px, 5vw, 56px);
  align-items: center;
  padding: clamp(32px, 6vw, 64px);
  border-radius: var(--radius-lg);
  background: var(--color-honey-soft);
  color: var(--color-ink);
 }

 .or-panel[data-tone='dark'] { background: var(--color-leaf-deep); color: var(--color-on-dark); }
 .or-panel[data-side='none'] { grid-template-columns: 1fr; }
 .or-panel .or-head { gap: 18px; }
 .or-panel .or-lead { font-size: var(--text-base); max-width: 48ch; }

 .or-panel__card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 28px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-ground) 50%, transparent);
  border: 1px solid var(--color-line);
 }

 .or-panel[data-tone='dark'] .or-panel__card { background: var(--color-veil); border-color: var(--color-veil-line); }
 .or-panel__label { margin: 0; font-family: var(--font-label); font-size: calc(12 * var(--or-u)); font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-eyebrow); }
 .or-panel[data-tone='dark'] .or-panel__label { color: var(--color-honey); }
 .or-panel__title { margin: 0; font-family: var(--font-display); font-weight: var(--or-heading-weight); font-size: var(--text-h4); line-height: 1.3; white-space: pre-line; }
 .or-panel__text { margin: 0; font-size: var(--text-sm); opacity: 0.88; }

 @media (max-width: 860px) {
  .or-panel { grid-template-columns: 1fr; }
 }
</style>
