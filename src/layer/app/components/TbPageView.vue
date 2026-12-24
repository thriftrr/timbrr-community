<script setup>
 // A published page as a visitor sees it, from data already fetched: the site's header, the page's
 // blocks and the site's footer, in the site's brand color, the way the
 // studio's canvas draws it in Render view (the 1:1 rule). Both the
 // catch-all (pages/[...slug].vue) and a site's own front door (the
 // starter's pages/index.vue, which wins for /) draw through this, so the
 // home page never misses what every other page has: the language banner,
 // the members gate, the site chat, and Edit on a dev or staging address
 // (docs/preview-edit.md in the studio, TIM-81; TIM-89 was the home page
 // drawing its own copy without it).
 import { liveEdit } from '../composables/live-edit.js';

 const props = defineProps({
  site: { type: Object, required: true },
  page: { type: Object, required: true },
  blocks: { type: Array, required: true },
  pageStyle: { type: [Object, String], default: undefined },
 });

 // A locked page or entry (the studio's docs/members.md) comes as its teaser; the join box follows it.
 const locked = computed(() => (props.page?.access?.locked === true ? props.page.access : null));
 // As on the canvas: a site with no name or address to show isn't framed.
 const framed = computed(() => Boolean(props.site?.name || props.site?.domain));
 // Edit on a dev or staging address's bar: the same blocks, typed into in
 // place (TbLiveEditHost). Never on a live site: only the overlay turns it
 // on, and only those addresses load the overlay.
 const editing = computed(() => liveEdit.on && !locked.value);
</script>

<template>
 <div class="tb-page" :style="pageStyle">
  <a href="#main" class="tb-skip">Skip to main content</a>
  <TbLanguageBanner v-if="site.languages?.length" :languages="site.languages" />
  <TbSiteHeader v-if="framed" :site="site" />
  <main id="main" tabindex="-1" class="tb-page__main">
   <LazyTbLiveEditHost v-if="editing" :blocks="blocks" />
   <TbBlocks v-else :blocks="blocks" />
   <TbMembersGate v-if="locked" :access="locked" />
  </main>
  <TbSiteFooter v-if="framed" :site="site" />
  <LazyTbSiteChat v-if="site.chat" :name="site.chat.name" />
 </div>
</template>
