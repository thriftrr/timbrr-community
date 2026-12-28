<script setup>
 // How it works (blocks/lj_steps.js). The line is one dashed rule behind the
 // bobbers; each bobber bobs a little, one after another, when the row comes
 // into view (the motion item marks), and on hover.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || hasWords(item.title)));
</script>

<template>
 <LjKitBlock class="lj-sec lj-steps" :tone="data.tone">
  <div class="lj-wrap">
   <LjHead :data="data" />
   <ol class="lj-steps__row" :style="{ '--n': items.length || 1 }">
    <li v-for="{ item, index } in items" :key="index" class="lj-steps__item" data-motion-item>
     <span class="lj-steps__bob" aria-hidden="true">
      <span class="lj-steps__stem"></span>
      <span class="lj-steps__ball"><span class="lj-steps__n">{{ index + 1 }}</span></span>
     </span>
     <TbText :data="data" :field="`items.${index}.title`" tag="h3" class="lj-h3 lj-steps__t" />
     <TbRich :data="data" :field="`items.${index}.body`" class="lj-steps__b" />
    </li>
   </ol>
   <TbText v-if="shows('note', data.note)" :data="data" field="note" tag="p" class="lj-script lj-steps__note" />
  </div>
  <LjWave v-if="data.edge !== 'none'" :to="data.edge" />
 </LjKitBlock>
</template>

<style>
 .lj-steps__row {
  margin: clamp(40px, 6vw, 64px) 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  gap: clamp(24px, 4vw, 56px);
  position: relative;
 }

 /* The fishing line: a dashed rule through the bobbers. */
 .lj-steps__row::before {
  content: '';
  position: absolute;
  left: 30px;
  right: 0;
  top: 40px;
  border-top: 2px dashed color-mix(in srgb, var(--lj-heading) 22%, transparent);
 }

 [data-tone='spring'] .lj-steps__row::before { border-top-color: var(--lj-veil-line); }

 .lj-steps__item { position: relative; display: flex; flex-direction: column; gap: 12px; }

 .lj-steps__bob {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 60px;
  margin-bottom: 8px;
  transform-origin: 50% 40px;
  transition: transform 0.6s var(--lj-ease);
 }

 .lj-steps__item:hover .lj-steps__bob { transform: rotate(-8deg) translateY(-3px); }

 .lj-steps__stem { width: 3px; height: 14px; border-radius: 2px; background: var(--lj-heading); }

 .lj-steps__ball {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(180deg, var(--lj-trout) 0 50%, var(--lj-paper) 50% 100%);
  box-shadow: 0 0 0 3px var(--lj-heading) inset, 0 12px 20px -12px color-mix(in srgb, var(--lj-spring) 70%, transparent);
 }

 [data-tone='spring'] .lj-steps__stem { background: var(--lj-on-spring); }
 [data-tone='spring'] .lj-steps__ball { box-shadow: 0 0 0 3px var(--lj-on-spring) inset; }

 .lj-steps__n {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--lj-paper);
  color: var(--lj-heading);
  font-family: var(--lj-font-display);
  font-size: 16px;
  font-weight: 600;
  box-shadow: 0 0 0 2px var(--lj-heading);
 }

 .lj-steps__t { margin-top: 4px; }
 .lj-steps__b { color: var(--lj-body); max-width: 34ch; }
 .lj-steps__b p { margin: 0; }
 [data-tone='spring'] .lj-steps__b { color: color-mix(in srgb, var(--lj-on-spring) 85%, transparent); }

 .lj-steps__note { margin: clamp(32px, 5vw, 48px) 0 0; transform: rotate(-1.5deg); }
 .lj-steps__note::before { content: '— '; }

 @media (max-width: 800px) {
  .lj-steps__row { grid-template-columns: 1fr; gap: 28px; }
  .lj-steps__row::before { left: 29px; right: auto; top: 30px; bottom: 30px; border-top: 0; border-left: 2px dashed color-mix(in srgb, var(--lj-heading) 22%, transparent); }
  .lj-steps__item { padding-left: 84px; min-height: 72px; }
  .lj-steps__bob { position: absolute; left: 0; top: 0; }
  .lj-steps__t { margin-top: 18px; }
 }
</style>
