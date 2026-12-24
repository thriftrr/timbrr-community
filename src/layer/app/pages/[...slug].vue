<script setup>
 // A published page: whatever the studio has published at this address,
 // drawn by TbPageView (header, blocks, footer, the members gate, and
 // Edit on a dev or staging address). useTimbrrPage fetches it (on the
 // server for a first visit, so crawlers get the whole page; in the browser
 // as the menu moves between pages) and sets its head tags. An address with
 // nothing published is a 404 (error.vue). A site's own page wins over this
 // one for its address, like the starter's index.vue for /: draw it through
 // TbPageView too, so it keeps everything this has.
 definePageMeta({ layout: false });
 useKeepablePage(); // the same for every visitor, so the page cache may keep it

 const { site, page, blocks, style } = await useTimbrrPage();
</script>

<template>
 <TbPageView :site="site" :page="page" :blocks="blocks" :page-style="style" />
</template>
