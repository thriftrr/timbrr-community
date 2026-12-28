<script setup>
 // A chapter of the story (blocks/lj_story.js). The print sits in a white
 // mat, turned a degree or two; it straightens a little on hover.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');
 const more = computed(() => {
  const href = safeHref(props.data.to);
  if (!href) return null;
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, props.data.to_new_tab) } };
 });
 const second = computed(() => canvas || Boolean(safeSrc(props.data.photo2?.src)));
</script>

<template>
 <LjKitBlock class="lj-sec lj-story" :class="`lj-story--${data.side}`" :tone="data.tone">
  <div class="lj-wrap lj-story__in">
   <figure class="lj-story__prints">
    <div class="lj-story__print">
     <div class="lj-story__img"><TbImage :image="data.photo" field="photo" ratio="7 / 5" sizes="(min-width: 1000px) 560px, 100vw" /></div>
     <TbText v-if="shows('caption', data.caption)" :data="data" field="caption" tag="figcaption" class="lj-script lj-story__cap" />
    </div>
    <div v-if="second" class="lj-story__print lj-story__print--small">
     <div class="lj-story__img"><TbImage :image="data.photo2" field="photo2" ratio="1 / 1" sizes="240px" /></div>
    </div>
   </figure>
   <div class="lj-story__words">
    <LjHead :data="data" />
    <TbRich :data="data" field="body" class="lj-story__body" />
    <blockquote v-if="shows('quote', data.quote)" class="lj-story__quote">
     <TbText :data="data" field="quote" tag="p" class="lj-story__q" multiline />
     <TbText v-if="shows('quote_by', data.quote_by)" :data="data" field="quote_by" tag="footer" class="lj-script lj-story__by" />
    </blockquote>
    <component :is="more.is" v-if="more && shows('more', data.more)" v-bind="more.attrs" class="lj-link"><TbText :data="data" field="more" /><LjIcon name="arrow" :size="16" /></component>
    <span v-else-if="canvas && shows('more', data.more)" class="lj-link"><TbText :data="data" field="more" /><LjIcon name="arrow" :size="16" /></span>
   </div>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-story__in {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(40px, 7vw, 96px);
  align-items: center;
 }

 .lj-story--right .lj-story__prints { order: 2; }

 .lj-story__prints { position: relative; margin: 0; padding: 12px 0 48px; }

 .lj-story__print {
  position: relative;
  padding: 12px 12px 14px;
  border-radius: var(--lj-r-sm);
  background: color-mix(in srgb, var(--lj-paper) 80%, white);
  box-shadow: 0 30px 60px -30px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.12);
  transform: rotate(-2.2deg);
  transition: transform 0.7s var(--lj-ease);
 }

 .lj-story__prints:hover .lj-story__print { transform: rotate(-0.8deg); }
 .lj-story--right .lj-story__print { transform: rotate(2deg); }
 .lj-story__img { aspect-ratio: 7 / 5; overflow: hidden; border-radius: max(2px, calc(var(--lj-r-sm) - 8px)); background: var(--lj-soft); }
 .lj-story__img img { width: 100%; height: 100%; object-fit: cover; filter: saturate(0.9) contrast(1.02); }

 .lj-story__cap { display: block; padding: 10px 6px 0; color: var(--lj-heading) !important; font-size: calc(25 * var(--lj-u)); }

 .lj-story__print--small {
  position: absolute;
  right: -10px;
  bottom: 0;
  width: 38%;
  padding: 8px;
  transform: rotate(6deg) !important;
 }

 .lj-story--right .lj-story__print--small { right: auto; left: -10px; transform: rotate(-6deg) !important; }
 .lj-story__print--small .lj-story__img { aspect-ratio: 1; }

 .lj-story__words { display: flex; flex-direction: column; align-items: flex-start; gap: 22px; }
 .lj-story__body { max-width: 52ch; }
 .lj-story__body p { margin: 0 0 1em; }
 .lj-story__body p:last-child { margin-bottom: 0; }
 [data-tone='spring'] .lj-story__body { color: color-mix(in srgb, var(--lj-on-spring) 86%, transparent); }
 [data-tone='spring'] .lj-story__body a { color: var(--lj-trout-pale); }

 .lj-story__quote {
  margin: 6px 0 0;
  padding: 0 0 0 22px;
  border-left: 3px solid var(--lj-trout);
  display: flex;
  flex-direction: column;
  gap: 6px;
 }

 [data-tone='spring'] .lj-story__quote { border-left-color: var(--lj-trout-pale); }

 .lj-story__q {
  margin: 0;
  font-family: var(--lj-font-display);
  font-style: italic;
  font-size: calc(22 * var(--lj-hu));
  line-height: 1.35;
  color: var(--lj-heading);
 }

 [data-tone='spring'] .lj-story__q { color: var(--lj-on-spring); }
 .lj-story__by::before { content: '— '; }

 @media (max-width: 900px) {
  .lj-story__in { grid-template-columns: 1fr; }
  .lj-story--right .lj-story__prints { order: 0; }
  .lj-story__prints { max-width: 560px; }
  .lj-story__print--small { right: 4px; width: 34%; }
  .lj-story--right .lj-story__print--small { left: 4px; }
 }
</style>
