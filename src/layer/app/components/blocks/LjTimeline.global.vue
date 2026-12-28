<script setup>
 // The story by decade (blocks/lj_timeline.js).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.year) || hasWords(item.title)));
 const hasPhoto = (item) => canvas || Boolean(safeSrc(item.photo?.src));
</script>

<template>
 <LjKitBlock class="lj-sec lj-tl" :tone="data.tone">
  <div class="lj-wrap">
   <LjHead :data="data" align="center" />
   <ol class="lj-tl__list">
    <li v-for="{ item, index } in items" :key="index" class="lj-tl__era" :class="{ 'lj-tl__era--flip': index % 2 }" data-motion-item>
     <div class="lj-tl__words">
      <TbText :data="data" :field="`items.${index}.title`" tag="h3" class="lj-h3" />
      <TbRich :data="data" :field="`items.${index}.body`" class="lj-tl__body" />
     </div>
     <span class="lj-tl__year"><TbText :data="data" :field="`items.${index}.year`" /></span>
     <figure v-if="hasPhoto(item)" class="lj-tl__print">
      <div class="lj-tl__img"><TbImage :image="item.photo" :field="`items.${index}.photo`" ratio="4 / 3" sizes="(min-width: 900px) 460px, 90vw" /></div>
      <TbText v-if="shows(`items.${index}.caption`, item.caption)" :data="data" :field="`items.${index}.caption`" tag="figcaption" class="lj-script lj-tl__cap" />
     </figure>
     <span v-else aria-hidden="true"></span>
    </li>
   </ol>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-tl__list { position: relative; margin: clamp(40px, 6vw, 72px) 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: clamp(40px, 7vw, 88px); }

 /* The stream: a soft gradient line down the middle. */
 .lj-tl__list::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 4px;
  margin-left: -2px;
  border-radius: 4px;
  background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--lj-spring) 35%, transparent) 6%, color-mix(in srgb, var(--lj-spring) 35%, transparent) 94%, transparent);
 }

 [data-tone='spring'] .lj-tl__list::before { background: var(--lj-veil-line); }

 .lj-tl__era { position: relative; display: grid; grid-template-columns: 1fr 96px 1fr; column-gap: 28px; align-items: center; }
 .lj-tl__words { grid-column: 1; text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
 .lj-tl__print { grid-column: 3; }
 .lj-tl__era--flip .lj-tl__words { grid-column: 3; grid-row: 1; text-align: left; align-items: flex-start; }
 .lj-tl__era--flip .lj-tl__print { grid-column: 1; grid-row: 1; justify-self: end; }
 .lj-tl__body { max-width: 40ch; color: var(--lj-body); }
 .lj-tl__body p { margin: 0; }
 [data-tone='spring'] .lj-tl__body { color: color-mix(in srgb, var(--lj-on-spring) 85%, transparent); }

 .lj-tl__year {
  grid-column: 2;
  grid-row: 1;
  justify-self: center;
  display: grid;
  place-items: center;
  min-width: 80px;
  height: 80px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--lj-spring);
  color: var(--lj-on-spring);
  font-family: var(--lj-font-display);
  font-size: calc(20 * var(--lj-hu));
  font-weight: var(--lj-heading-weight);
  box-shadow: 0 0 0 6px var(--lj-paper), 0 0 0 7px var(--lj-line);
  z-index: 1;
 }

 [data-tone='soft'] .lj-tl__year { box-shadow: 0 0 0 6px var(--lj-soft), 0 0 0 7px var(--lj-line); }
 [data-tone='spring'] .lj-tl__year { background: var(--lj-trout); color: var(--lj-on-trout); box-shadow: 0 0 0 6px var(--lj-spring); }

 .lj-tl__print { margin: 0; max-width: 460px; padding: 10px 10px 12px; border-radius: var(--lj-r-sm); background: color-mix(in srgb, var(--lj-paper) 80%, white); box-shadow: 0 24px 48px -28px rgba(0, 0, 0, 0.5); transform: rotate(1.6deg); }
 .lj-tl__era--flip .lj-tl__print { transform: rotate(-1.6deg); }
 .lj-tl__img { aspect-ratio: 4 / 3; overflow: hidden; border-radius: max(2px, calc(var(--lj-r-sm) - 6px)); background: var(--lj-soft); }
 .lj-tl__img img { width: 100%; height: 100%; object-fit: cover; }
 .lj-tl__cap { display: block; padding: 8px 4px 0; color: var(--lj-heading) !important; font-size: calc(22 * var(--lj-u)); }

 @media (max-width: 800px) {
  .lj-tl__list::before { left: 36px; }
  .lj-tl__era,
  .lj-tl__era--flip { grid-template-columns: 72px 1fr; row-gap: 18px; align-items: start; }
  .lj-tl__year,
  .lj-tl__era--flip .lj-tl__year { grid-column: 1; grid-row: 1; min-width: 64px; height: 64px; font-size: 16px; }
  .lj-tl__words,
  .lj-tl__era--flip .lj-tl__words { grid-column: 2; grid-row: 1; text-align: left; align-items: flex-start; padding-top: 12px; }
  .lj-tl__print,
  .lj-tl__era--flip .lj-tl__print { grid-column: 2; grid-row: 2; justify-self: start; }
 }
</style>
