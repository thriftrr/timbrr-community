<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const photo = computed(() => Boolean(canvas) || Boolean(safeSrc(props.data.photo?.src)));
 const dark = (index) => props.data.last_dark && index === props.data.items.length - 1;
</script>

<template>
 <OrchardKitBlock class="or-sec or-terms" :data-tone="data.tone">
  <div v-if="data.look === 'tiles'" class="or-wrap">
   <OrchardHead :data="data" />
   <ul class="or-terms__tiles" :data-cols="data.columns">
    <li v-for="(item, index) in data.items" :key="index" class="or-term" :data-look="dark(index) ? 'dark' : 'tile'" data-motion-item>
     <i class="or-term__seed" aria-hidden="true"></i>
     <TbText :data="data" :field="`items.${index}.term`" tag="h3" class="or-term__t" />
     <TbText v-if="shows(`items.${index}.text`, item.text)" :data="data" :field="`items.${index}.text`" tag="p" class="or-term__d" multiline />
    </li>
   </ul>
  </div>
  <div v-else class="or-wrap or-terms__split">
   <div class="or-terms__side">
    <OrchardHead :data="data" />
    <div v-if="photo" class="or-photo or-terms__photo"><TbImage :image="data.photo" field="photo" ratio="3 / 2" sizes="(min-width: 1200px) 560px, 100vw" /></div>
   </div>
   <ul class="or-terms__rows">
    <li v-for="(item, index) in data.items" :key="index" class="or-terms__row" data-motion-item>
     <TbText v-if="shows(`items.${index}.tag`, item.tag)" :data="data" :field="`items.${index}.tag`" class="or-terms__tag" />
     <span v-else class="or-terms__tag" aria-hidden="true"></span>
     <span>
      <TbText :data="data" :field="`items.${index}.term`" tag="h3" class="or-h3" />
      <TbText v-if="shows(`items.${index}.text`, item.text)" :data="data" :field="`items.${index}.text`" tag="p" class="or-terms__text" multiline />
     </span>
    </li>
   </ul>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-terms__tiles { margin: clamp(32px, 5vw, 48px) 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
 .or-terms__tiles[data-cols='2'] { grid-template-columns: repeat(2, 1fr); }
 .or-terms__tiles[data-cols='4'] { grid-template-columns: repeat(4, 1fr); }

 .or-terms__split { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(32px, 6vw, 72px); align-items: start; }
 .or-terms__side { display: flex; flex-direction: column; gap: 28px; }
 .or-terms__photo { aspect-ratio: 3 / 2; }

 .or-terms__rows { margin: 8px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--color-line); }
 .or-terms__row { display: grid; grid-template-columns: 120px 1fr; gap: 24px; padding: 22px 0; border-bottom: 1px solid var(--color-line); }
 .or-terms__tag { padding-top: 5px; font-family: var(--font-label); font-size: var(--text-xs); font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-eyebrow); }
 .or-terms__text { margin: 4px 0 0; font-size: var(--text-sm); color: var(--color-muted); }

 @media (max-width: 1000px) {
  .or-terms__tiles,
  .or-terms__tiles[data-cols='4'] { grid-template-columns: repeat(2, 1fr); }
 }

 @media (max-width: 860px) {
  .or-terms__split { grid-template-columns: 1fr; }
 }

 @media (max-width: 560px) {
  .or-terms__tiles,
  .or-terms__tiles[data-cols] { grid-template-columns: 1fr; }
  .or-terms__row { grid-template-columns: 1fr; gap: 4px; }
 }
</style>
