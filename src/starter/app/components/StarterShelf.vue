<script setup>
 // The shelf (pages/index.vue with no site set up here): every block this
 // site has with its starting content, the community shelf at a glance, and
 // a quick check that they all render. Its own component, loaded only then,
 // so a published home page never ships the block definitions
 // (docs/serving.md, "Less script up front").
 import { definitions } from '#timbrr/blocks';

 useHead({ title: 'Timbrr starter — every block' });
 const shelf = definitions.map(({ def }) => ({ id: def.type, type: def.type, data: def.defaults ?? {} }));
 // A Split on the shelf holds a few blocks, so it shows what a column does to them (docs/sub-blocks.md).
 const inSplit = shelf.find((block) => block.type === 'split');
 if (inSplit) {
  const child = (type) => ({ id: `shelf-${type}`, type, data: definitions.find(({ def }) => def.type === type)?.def.defaults ?? {} });
  inSplit.data = { ...inSplit.data, ratio: '35-65', columns: [[child('cta')], [child('cards'), child('carousel')]] };
 }
</script>

<template>
 <main id="main">
  <TbBlockFull :blocks="shelf" top />
 </main>
</template>
