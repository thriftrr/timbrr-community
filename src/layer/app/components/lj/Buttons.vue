<script setup>
 // A block's buttons: the shared TbButton in Lake Julian's shapes (KitBlock,
 // .lj-buttons). Rows with no words or no link aren't drawn on the site; on
 // the canvas every row stays, so it can be typed into.
 const props = defineProps({
  data: { type: Object, required: true },
  field: { type: String, default: 'buttons' },
 });
 const canvas = useCanvas();
 const list = computed(() => valueAt(props.data, props.field) ?? []);
 const shown = computed(() => list.value.map((button, index) => ({ button, index })).filter(({ button }) => canvas || (button.label?.trim() && safeHref(button.to))));
</script>

<template>
 <div v-if="shown.length" class="lj-buttons">
  <TbButton v-for="{ index } in shown" :key="index" :data="data" :field="`${field}.${index}`" />
 </div>
</template>
