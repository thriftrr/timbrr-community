<script setup>
 // MILK's kit: the stamped tag (Doop "Tag"): 1 OF 1, NEW, SOLD, ON HOLD,
 // LEASE, a mood. tone brand (red), ink (black on paper), paper (paper on
 // dark), line (an outline, for moods and genres). Words from `text`, the
 // default slot, or `data` + `field` through TbText.
 //
 // Its CSS is in KitBlock.vue with the other shared primitives, so the
 // milk-k-tag classes work on any MILK page, also where a piece uses them
 // without this component (FlyerCard's stamps, MilkIntro's filter chips).
 const props = defineProps({
  tone: { type: String, default: 'brand' }, // brand | ink | paper | line
  text: { type: String, default: '' },
  data: { type: Object, default: null },
  field: { type: String, default: '' },
 });

 const tone = computed(() => (['ink', 'paper', 'line'].includes(props.tone) ? props.tone : 'brand'));
</script>

<template>
 <span class="milk-k-tag" :class="`milk-k-tag--${tone}`">
  <TbText v-if="data && field" :data="data" :field="field" />
  <slot v-else>{{ text }}</slot>
 </span>
</template>
