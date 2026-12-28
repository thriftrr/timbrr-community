<script setup>
 // The ponds (blocks/lj_ponds.js): a grid of cards. The whole card is one
 // link when it has one (the title carries it; the card's ::after stretches
 // it), the photo eases in on hover and the tag swings a little.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.title)));
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href || canvas) return null;
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, newTab) } };
 }
</script>

<template>
 <LjKitBlock class="lj-sec lj-ponds" :tone="data.tone">
  <div class="lj-wrap">
   <LjHead :data="data" />
   <ul class="lj-ponds__grid" :style="{ '--n': items.length || 1 }">
    <li v-for="{ item, index } in items" :key="index" class="lj-ponds__card" data-motion-item>
     <div class="lj-ponds__media">
      <TbImage :image="item.photo" :field="`items.${index}.photo`" ratio="4 / 3" sizes="(min-width: 1000px) 400px, 100vw" />
      <TbText v-if="shows(`items.${index}.tag`, item.tag)" :data="data" :field="`items.${index}.tag`" class="lj-tag lj-ponds__tag" />
     </div>
     <div class="lj-ponds__body">
      <h3 class="lj-h3 lj-ponds__t">
       <component :is="linkTo(item.to, item.to_new_tab).is" v-if="linkTo(item.to, item.to_new_tab)" v-bind="linkTo(item.to, item.to_new_tab).attrs" class="lj-ponds__a"><TbText :data="data" :field="`items.${index}.title`" /></component>
       <TbText v-else :data="data" :field="`items.${index}.title`" />
      </h3>
      <TbRich :data="data" :field="`items.${index}.body`" class="lj-ponds__b" />
      <dl v-if="item.specs.length" class="lj-ponds__specs">
       <div v-for="(row, at) in item.specs" :key="at" class="lj-ponds__spec">
        <TbText :data="data" :field="`items.${index}.specs.${at}.label`" tag="dt" />
        <span class="lj-ponds__dots" aria-hidden="true"></span>
        <TbText :data="data" :field="`items.${index}.specs.${at}.value`" tag="dd" />
       </div>
      </dl>
      <span v-if="shows(`items.${index}.more`, item.more) && (canvas || safeHref(item.to))" class="lj-link lj-ponds__more" aria-hidden="true">
       <TbText :data="data" :field="`items.${index}.more`" />
       <LjIcon name="arrow" :size="16" />
      </span>
     </div>
    </li>
   </ul>
  </div>
  <LjWave v-if="data.edge !== 'none'" :to="data.edge" />
 </LjKitBlock>
</template>

<style>
 .lj-ponds__grid {
  margin: clamp(36px, 5vw, 56px) 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(min(var(--n), 3), minmax(0, 1fr));
  gap: clamp(18px, 2.4vw, 28px);
 }

 .lj-ponds__card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: var(--lj-r-lg);
  background: var(--lj-paper);
  box-shadow: 0 0 0 1px var(--lj-line), 0 18px 40px -30px color-mix(in srgb, var(--lj-spring) 60%, transparent);
  overflow: hidden;
  transition: transform 0.45s var(--lj-ease), box-shadow 0.45s var(--lj-ease);
 }

 .lj-ponds__card:has(.lj-ponds__a):hover { transform: translateY(-4px); box-shadow: 0 0 0 1px var(--lj-line), 0 28px 50px -30px color-mix(in srgb, var(--lj-spring) 70%, transparent); }
 [data-tone='spring'] .lj-ponds__card { background: var(--lj-spring-2); box-shadow: 0 0 0 1px var(--lj-veil-line); }

 .lj-ponds__media { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: var(--lj-shallows); }
 .lj-ponds__media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.9s var(--lj-ease); }
 .lj-ponds__card:hover .lj-ponds__media img { transform: scale(1.05); }

 .lj-ponds__tag { position: absolute; left: 16px; top: 16px; transform-origin: 9px 50%; transition: transform 0.6s var(--lj-ease); }
 .lj-ponds__card:hover .lj-ponds__tag { transform: rotate(-4deg); }

 .lj-ponds__body { display: flex; flex-direction: column; gap: 12px; flex: 1; padding: 22px 24px 24px; }
 .lj-ponds__a { color: inherit; text-decoration: none; }
 .lj-ponds__a::after { content: ''; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
 .lj-ponds__b { color: var(--lj-body); font-size: calc(16 * var(--lj-u)); }
 .lj-ponds__b p { margin: 0; }
 [data-tone='spring'] .lj-ponds__b { color: color-mix(in srgb, var(--lj-on-spring) 82%, transparent); }

 .lj-ponds__specs { margin: 4px 0 0; display: flex; flex-direction: column; gap: 8px; }
 .lj-ponds__spec { display: flex; align-items: baseline; gap: 8px; font-size: calc(14.5 * var(--lj-u)); }
 .lj-ponds__spec dt { color: var(--lj-muted); }
 .lj-ponds__spec dd { margin: 0; color: var(--lj-heading); font-weight: 600; text-align: right; }
 .lj-ponds__dots { flex: 1; min-width: 16px; border-bottom: 2px dotted color-mix(in srgb, var(--lj-heading) 22%, transparent); transform: translateY(-4px); }
 [data-tone='spring'] .lj-ponds__spec dt { color: color-mix(in srgb, var(--lj-on-spring) 70%, transparent); }
 [data-tone='spring'] .lj-ponds__spec dd { color: var(--lj-on-spring); }

 .lj-ponds__more { margin-top: auto; padding-top: 10px; align-self: flex-start; border-bottom: 0; }
 .lj-ponds__card:hover .lj-ponds__more { gap: 12px; }

 @media (max-width: 1000px) { .lj-ponds__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
 @media (max-width: 640px) { .lj-ponds__grid { grid-template-columns: 1fr; } }
</style>
