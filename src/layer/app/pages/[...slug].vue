<script setup>
 // A published page: whatever the studio has published at this address,
 // drawn the way the studio's canvas draws it in Render view (the 1:1
 // rule): the site's header, the page's blocks and the site's footer, in
 // the site's brand color. useTimbrrPage fetches it (on the server for a
 // first visit, so crawlers get the whole page; in the browser as the menu
 // moves between pages) and sets its head tags. An address with nothing
 // published is a 404 (error.vue). A site's own page wins over this one for
 // its address, like the starter's index.vue for /.
 import { liveEdit } from '../composables/live-edit.js';

 definePageMeta({ layout: false });

 const { site, page, blocks, style } = await useTimbrrPage();
 // A locked page or entry (the studio's docs/members.md) comes as its teaser; the join box follows it.
 const locked = computed(() => (page.value.access?.locked === true ? page.value.access : null));

 // As on the canvas: a site with no name or address to show isn't framed.
 const framed = computed(() => Boolean(site.value.name || site.value.domain));
 // Edit on a dev or staging address's bar (docs/preview-edit.md in the studio):
 // the same blocks, typed into in place (TbLiveEditHost). Never on a live site:
 // only the overlay turns it on, and only those addresses load the overlay.
 const editing = computed(() => liveEdit.on && !locked.value);
</script>

<template>
 <div class="tb-page" :style="style">
  <a href="#main" class="tb-skip">Skip to main content</a>
  <TbLanguageBanner v-if="site.languages.length" :languages="site.languages" />
  <TbSiteHeader v-if="framed" :site="site" />
  <main id="main" tabindex="-1" class="tb-page__main">
   <TbLiveEditHost v-if="editing" :blocks="blocks" />
   <TbBlocks v-else :blocks="blocks" />
   <TbMembersGate v-if="locked" :access="locked" />
  </main>
  <TbSiteFooter v-if="framed" :site="site" />
  <LazyTbSiteChat v-if="site.chat" :name="site.chat.name" />
 </div>
</template>
