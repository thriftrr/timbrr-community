<script setup>
 // A Section (blocks/container.js): the blocks it holds, one under another at
 // the page's width, drawn through TbSplitColumn (place 'section'), so each is
 // the same block it would be on the page, with its own look. The Section's
 // look goes on this root (TbBlockScope), so a background or room set on it
 // runs behind and around all of them. In the studio's canvas an empty one is
 // a drop zone, and its frame (dashed, with its name on a tag) is TbBlockScope's.
 const props = defineProps({ data: { type: Object, required: true } });
 const blocks = computed(() => (Array.isArray(props.data.columns?.[0]) ? props.data.columns[0] : []));
</script>

<template>
 <section class="tb-container">
  <TbSplitColumn :blocks="blocks" :index="0" place="section" />
 </section>
</template>

<style>
 .tb-container {
  margin: 0;
 }

 .tb-container__body {
  display: flow-root;
 }

 /* An empty Section in the studio's canvas: room to drop a block into. */
 .tb-container__drop {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 140px;
  margin: 18px;
  border: 1.5px dashed #b9c9b3;
  border-radius: 10px;
  font: 600 13px/1.3 'Public Sans', system-ui, sans-serif;
  color: #2f6b4f;
 }

 .tb-container__body.is-over > .tb-container__drop {
  border-color: #2f6b4f;
  background: rgb(47 107 79 / 0.06);
 }

 .tb-container__body.is-refused > .tb-container__drop {
  border-color: #a4452c;
  color: #a4452c;
 }

 .tb-container__body .tb-split__refusal {
  margin: 0 18px 12px;
  font: 600 12px/1.3 'Public Sans', system-ui, sans-serif;
  color: #a4452c;
 }
</style>
