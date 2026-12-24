<script setup>
 // The site's front door. With a site set up here (NUXT_PUBLIC_SITE, or the
 // address on a dev or staging host) it's the published home page, drawn by
 // the same TbPageView that pages/[...slug].vue draws every other
 // address with: a site's own index.vue wins over the catch-all for /, so
 // without this the home page published in the studio would never show.
 // Drawing its own copy here is how the home page lost Edit on the preview,
 // the language banner, the members gate and the site chat (TIM-89).
 // With no site (the shared canvas, `make dev`) it's the shelf
 // (components/StarterShelf.vue), loaded only then.
 definePageMeta({ layout: false });

 const slug = String(useRuntimeConfig().public.site ?? '').trim();
 if (slug) useKeepablePage(); // the published home page: the page cache may keep it
 const published = slug ? await useTimbrrPage('/') : null;
 const site = published?.site;
 const page = published?.page;
 const blocks = published?.blocks;
 const style = published?.style;
</script>

<template>
 <TbPageView v-if="published" :site="site" :page="page" :blocks="blocks" :page-style="style" />
 <LazyStarterShelf v-else />
</template>
