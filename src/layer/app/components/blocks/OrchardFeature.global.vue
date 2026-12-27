<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const two = computed(() => Boolean(canvas) || Boolean(safeSrc(props.data.photo_two?.src)));
</script>

<template>
 <OrchardKitBlock class="or-sec or-feature" :data-tone="data.tone">
  <div class="or-wrap or-feature__in" :data-side="data.side">
   <div class="or-feature__media" :data-two="two || undefined">
    <div class="or-photo or-feature__a"><TbImage :image="data.photo" field="photo" :ratio="two ? '4 / 5' : '4 / 3'" sizes="(min-width: 1200px) 360px, 60vw" /></div>
    <div v-if="two" class="or-photo or-feature__b"><TbImage :image="data.photo_two" field="photo_two" ratio="3 / 4" sizes="(min-width: 1200px) 280px, 40vw" /></div>
   </div>
   <OrchardHead :data="data">
    <ul v-if="data.chips.length" class="or-chips">
     <li v-for="(chip, index) in data.chips" :key="index" v-show="shows(`chips.${index}.text`, chip.text)" class="or-chip"><TbText :data="data" :field="`chips.${index}.text`" /></li>
    </ul>
    <OrchardButtons :data="data" />
   </OrchardHead>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-feature__in {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(36px, 6vw, 72px);
  align-items: center;
 }

 .or-feature__in[data-side='right'] .or-feature__media { order: 2; }

 .or-feature__media { display: grid; gap: 16px; align-items: end; }
 .or-feature__media[data-two] { grid-template-columns: 1.2fr 1fr; }

 .or-feature__a { aspect-ratio: 4 / 3; }
 .or-feature__media[data-two] .or-feature__a { aspect-ratio: 4 / 5; }
 .or-feature__b { aspect-ratio: 3 / 4; margin-bottom: 48px; }

 .or-feature .or-head { gap: 20px; }

 @media (max-width: 900px) {
  .or-feature__in { grid-template-columns: 1fr; }
  .or-feature__in[data-side='right'] .or-feature__media { order: 0; }
 }

 @media (max-width: 560px) {
  .or-feature__media[data-two] { grid-template-columns: 1fr; }
  .or-feature__media[data-two] .or-feature__a { aspect-ratio: 10 / 7; }
  .or-feature__b { display: none; }
 }
</style>
