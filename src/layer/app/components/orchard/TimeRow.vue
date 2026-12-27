<script setup>
 // Service-time row (molecule): a round icon, a small label, the value and a
 // quiet note. `field` is the row's path in the block's data ('rows.0').
 const props = defineProps({
  data: { type: Object, required: true },
  field: { type: String, required: true },
 });
 const shows = useFieldShown();
 const row = computed(() => valueAt(props.data, props.field) ?? {});
</script>

<template>
 <div class="or-st">
  <span class="or-st__icon"><OrchardIcon :name="row.icon" /></span>
  <span class="or-st__text">
   <TbText v-if="shows(`${field}.label`, row.label)" :data="data" :field="`${field}.label`" class="or-st__label" />
   <TbText :data="data" :field="`${field}.value`" class="or-st__value" />
   <TbText v-if="shows(`${field}.note`, row.note)" :data="data" :field="`${field}.note`" class="or-st__note" />
  </span>
 </div>
</template>
