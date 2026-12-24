<script setup>
 // Blocks drawn with the full definitions (docs/serving.md, "Less script up
 // front"): the canvas, live edit, a preview link, and on the live site any
 // list whose data its server didn't fill (TbBlocks loads this on its own
 // only then, so the definitions and the schema library reach a visitor's
 // browser only for such a list). Everything inside sees the definitions too.
 import { definitions } from '#timbrr/blocks';
 import { checkOwnBlock, ownBlockDef } from '../../schema/own-block.js';

 defineProps({
  blocks: { type: Array, default: () => [] },
  // Whether this list is a page's own (not inside another TbBlocks), for its h1 and motion.
  top: { type: Boolean, default: false },
 });
 provide(BLOCK_DEFS_KEY, { definitions, checkOwnBlock, ownBlockDef });
</script>

<template>
 <TbBlocks :blocks="blocks" :top="top" />
</template>
