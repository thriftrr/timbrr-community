<script setup>
 defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
</script>

<template>
 <OrchardKitBlock class="or-sec or-cta" data-tone="ground">
  <div class="or-wrap or-cta__in">
   <img v-if="data.mark && safeSrc(data.mark_image?.src)" :src="safeSrc(data.mark_image.src)" alt="" class="or-cta__mark" width="116" height="64" />
   <h2 class="or-h2 or-cta__title"><TbText :data="data" field="title" /><template v-if="shows('emphasis', data.emphasis)">{{ ' ' }}<TbText :data="data" field="emphasis" tag="em" class="or-em" /></template></h2>
   <TbText v-if="shows('lead', data.lead)" :data="data" field="lead" tag="p" class="or-lead or-cta__lead" multiline />
   <OrchardButtons :data="data" />
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-cta__in { display: flex; flex-direction: column; align-items: center; gap: 20px; text-align: center; }
 .or-cta__mark { height: calc(64 * var(--or-u)); width: auto; }
 .or-cta__title { max-width: 18ch; }
 .or-cta__lead { max-width: 44ch; }
 .or-cta .or-buttons { justify-content: center; margin-top: 6px; }
</style>
