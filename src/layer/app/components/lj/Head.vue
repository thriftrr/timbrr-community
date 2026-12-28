<script setup>
 // A section head: eyebrow, title with its italic ending, intro. The title is
 // an h2 unless `level` says otherwise; `align` centers it.
 const props = defineProps({
  data: { type: Object, required: true },
  level: { type: Number, default: 2 },
  align: { type: String, default: 'start' },
  prefix: { type: String, default: '' },
 });
 const shows = useFieldShown();
 const key = (name) => `${props.prefix}${name}`;
 const value = (name) => valueAt(props.data, key(name));
</script>

<template>
 <div v-if="shows(key('eyebrow'), value('eyebrow')) || shows(key('title'), value('title')) || shows(key('lead'), value('lead'))" class="lj-head" :data-align="align">
  <TbText v-if="shows(key('eyebrow'), value('eyebrow'))" :data="data" :field="key('eyebrow')" tag="p" class="lj-eyebrow" />
  <component :is="`h${level}`" v-if="shows(key('title'), value('title')) || shows(key('emphasis'), value('emphasis'))" :class="level === 1 ? 'lj-h1' : 'lj-h2'">
   <TbText :data="data" :field="key('title')" /><template v-if="shows(key('emphasis'), value('emphasis'))">{{ ' ' }}<TbText :data="data" :field="key('emphasis')" tag="em" class="lj-em" /></template>
  </component>
  <TbText v-if="shows(key('lead'), value('lead'))" :data="data" :field="key('lead')" tag="p" class="lj-lead" multiline />
 </div>
</template>
