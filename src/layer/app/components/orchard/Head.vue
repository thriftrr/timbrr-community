<script setup>
 // Section head (molecule): eyebrow, the title with its italic ending, intro.
 // `prefix` is where the four fields sit in the block's data ('' for the top
 // level). `level` is the heading's level: a page hero's is the page's h1.
 const props = defineProps({
  data: { type: Object, required: true },
  prefix: { type: String, default: '' },
  level: { type: Number, default: 2 },
  align: { type: String, default: 'left' },
  hideLead: { type: Boolean, default: false },
 });
 const shows = useFieldShown();
 const key = (name) => (props.prefix ? `${props.prefix}.${name}` : name);
 const value = (name) => valueAt(props.data, key(name));
</script>

<template>
 <div class="or-head" :data-align="align">
  <TbText v-if="shows(key('eyebrow'), value('eyebrow'))" :data="data" :field="key('eyebrow')" tag="p" class="or-eyebrow" />
  <component :is="`h${level}`" v-if="shows(key('title'), value('title')) || shows(key('emphasis'), value('emphasis'))" :class="level === 1 ? 'or-h1' : 'or-h2'">
   <TbText :data="data" :field="key('title')" /><template v-if="shows(key('emphasis'), value('emphasis'))">{{ ' ' }}<TbText :data="data" :field="key('emphasis')" tag="em" class="or-em" /></template>
  </component>
  <TbText v-if="!hideLead && shows(key('lead'), value('lead'))" :data="data" :field="key('lead')" tag="p" class="or-lead" multiline />
  <slot />
 </div>
</template>
