<script setup>
 // A published page as pages/[...slug].vue draws it, for the routes the
 // layer keeps (/members, /join, /account) when the owner published a page of
 // their own at that address: theirs wins. Drawn by TbPageView, like every
 // published page, so it has Edit on a dev or staging address too (TIM-89).
 const { site, page, blocks, style } = await useTimbrrPage();
</script>

<template>
 <TbPageView :site="site" :page="page" :blocks="blocks" :page-style="style" />
</template>
