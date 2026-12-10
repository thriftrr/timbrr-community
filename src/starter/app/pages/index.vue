<script setup>
 // The site's front door. With a site set up here (NUXT_PUBLIC_SITE, or the
 // address on a dev or staging host) it's the published home page, drawn by
 // the same TbPublishedPage that pages/[...slug].vue draws every other
 // address with: a site's own index.vue wins over the catch-all for /, so
 // without this the home page published in the studio would never show.
 // Drawing its own copy here is how the home page lost Edit on the preview,
 // the language banner, the members gate and the site chat (TIM-89).
 // With no site (the shared canvas, `make dev`) it's the shelf: every block
 // this site has with its starting content, the community shelf at a
 // glance, and a quick check that they all render.
 import { definitions } from '#timbrr/blocks';

 definePageMeta({ layout: false });

 const slug = String(useRuntimeConfig().public.site ?? '').trim();
 if (!slug) useHead({ title: 'Timbrr starter — every block' });

 const shelf = definitions.map(({ def }) => ({ id: def.type, type: def.type, data: def.defaults ?? {} }));
 // A Split on the shelf holds a few blocks, so it shows what a column does to them (docs/sub-blocks.md).
 const inSplit = shelf.find((block) => block.type === 'split');
 if (inSplit) {
  const child = (type) => ({ id: `shelf-${type}`, type, data: definitions.find(({ def }) => def.type === type)?.def.defaults ?? {} });
  inSplit.data = { ...inSplit.data, ratio: '35-65', columns: [[child('cta')], [child('cards'), child('carousel')]] };
 }
 const published = slug ? await useTimbrrPage('/') : null;
 const site = published?.site;
 const page = published?.page;
 const blocks = published?.blocks;
 const style = published?.style;
</script>

<template>
 <TbPublishedPage v-if="published" :site="site" :page="page" :blocks="blocks" :page-style="style" />
 <main v-else id="main">
  <TbBlocks :blocks="shelf" />
 </main>
</template>
