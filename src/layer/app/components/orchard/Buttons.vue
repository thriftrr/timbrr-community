<script setup>
 // A block's buttons (atoms): the shared TbButton in The Orchard's shapes
 // (orchard.css, .or-buttons). Rows with no words or no link aren't drawn on
 // the site; on the canvas every row stays, so it can be typed into.
 const props = defineProps({
  data: { type: Object, required: true },
  field: { type: String, default: 'buttons' },
 });
 const canvas = useCanvas();
 const list = computed(() => valueAt(props.data, props.field) ?? []);
 const shown = computed(() => list.value.map((button, index) => ({ button, index })).filter(({ button }) => canvas || (button.label?.trim() && safeHref(button.to))));
</script>

<template>
 <div v-if="shown.length" class="or-buttons">
  <TbButton v-for="{ index } in shown" :key="index" :data="data" :field="`${field}.${index}`" />
 </div>
</template>
