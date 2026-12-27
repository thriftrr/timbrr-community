<script setup>
 defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
</script>

<template>
 <OrchardKitBlock class="or-sec or-verseband" :data-tone="data.tone">
  <div class="or-wrap or-verseband__in">
   <TbText v-if="shows('label', data.label)" :data="data" field="label" tag="p" class="or-verseband__label" />
   <figure class="or-verse" data-size="lg">
    <TbText :data="data" field="quote" tag="blockquote" class="or-verse__q" multiline />
    <TbText v-if="shows('ref', data.ref)" :data="data" field="ref" tag="figcaption" class="or-verse__ref" />
   </figure>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-verseband { padding-block: calc(clamp(48px, 7vw, 64px) * var(--or-space)); }
 .or-verseband__in { display: grid; grid-template-columns: 220px 1fr; gap: 48px; align-items: center; }
 .or-verseband__label { margin: 0; max-width: 14ch; font-family: var(--font-label); font-size: calc(12 * var(--or-u)); font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-eyebrow); }
 .or-verseband[data-tone='dark'] .or-verseband__label { color: var(--color-honey); }
 .or-verseband .or-verse { color: var(--color-ink); }
 .or-verseband[data-tone='dark'] .or-verse { color: var(--color-on-dark); }

 @media (max-width: 760px) {
  .or-verseband__in { grid-template-columns: 1fr; gap: 20px; }
 }
</style>
