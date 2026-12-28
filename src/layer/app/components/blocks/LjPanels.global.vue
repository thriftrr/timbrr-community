<script setup>
 // Invitation panels (blocks/lj_panels.js). Each panel carries its own ground
 // (data-tone spring or trout, which the kit's type and buttons follow) and a
 // big faint drawing in its corner: a trout on spring water, a hook on trout.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const panels = computed(() => (props.data.panels ?? []).map((panel, index) => ({ panel, index })));
 const single = computed(() => panels.value.length === 1);
 const chips = (panel) => (panel.chips ?? []).map((chip, at) => ({ chip, at })).filter(({ chip }) => canvas || hasWords(chip.label));
 const toneOf = (look) => (look === 'paper' ? 'soft' : look === 'trout' ? 'trout' : 'spring');
</script>

<template>
 <LjKitBlock class="lj-sec lj-panels" :tone="data.tone" data-room="tight">
  <div class="lj-wrap lj-panels__grid" :class="{ 'lj-panels__grid--one': single }">
   <article v-for="{ panel, index } in panels" :key="index" class="lj-panels__p" :data-tone="toneOf(panel.look)" data-motion-item>
    <LjIcon :name="panel.look === 'trout' ? 'hook' : 'fish'" :size="260" class="lj-panels__art" />
    <div class="lj-panels__words">
     <TbText v-if="shows(`panels.${index}.eyebrow`, panel.eyebrow)" :data="data" :field="`panels.${index}.eyebrow`" tag="p" class="lj-eyebrow" />
     <h2 class="lj-h2 lj-panels__t">
      <TbText :data="data" :field="`panels.${index}.title`" />{{ ' ' }}<TbText v-if="shows(`panels.${index}.emphasis`, panel.emphasis)" :data="data" :field="`panels.${index}.emphasis`" tag="em" class="lj-em" />
     </h2>
     <TbText v-if="shows(`panels.${index}.body`, panel.body)" :data="data" :field="`panels.${index}.body`" tag="p" class="lj-lead lj-panels__b" multiline />
     <ul v-if="chips(panel).length" class="lj-chips">
      <li v-for="{ chip, at } in chips(panel)" :key="at" class="lj-chip"><LjIcon :name="chip.icon" :size="16" /><TbText :data="data" :field="`panels.${index}.chips.${at}.label`" /></li>
     </ul>
     <LjButtons :data="data" :field="`panels.${index}.buttons`" />
    </div>
    <div v-if="single && (canvas || safeSrc(panel.photo?.src))" class="lj-panels__photo">
     <TbImage :image="panel.photo" :field="`panels.${index}.photo`" ratio="4 / 3" sizes="(min-width: 1000px) 480px, 100vw" />
    </div>
   </article>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-panels__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(16px, 2vw, 24px); }
 .lj-panels__grid--one { grid-template-columns: 1fr; }

 .lj-panels__p {
  position: relative;
  overflow: hidden;
  display: flex;
  gap: clamp(28px, 5vw, 64px);
  align-items: center;
  padding: clamp(32px, 5vw, 60px);
  border-radius: var(--lj-r-lg);
  isolation: isolate;
 }

 .lj-panels__p[data-tone='spring'] { background: var(--lj-spring); color: var(--lj-on-spring); }
 .lj-panels__p[data-tone='soft'] { background: var(--lj-soft); }

 /* Trout: the brand color as a ground; words and buttons turn to the light ink. */
 .lj-panels__p[data-tone='trout'] { background: var(--lj-trout); color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='trout'] :is(.lj-h2, .lj-lead, .lj-eyebrow) { color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='trout'] .lj-em { color: color-mix(in srgb, var(--lj-on-trout) 80%, var(--lj-brass)); }
 .lj-panels__p[data-tone='trout'] .lj-lead { opacity: 0.92; }
 .lj-panels__p[data-tone='trout'] .lj-chip { background: color-mix(in srgb, var(--lj-on-trout) 16%, transparent); color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='trout'] .lj-chip .lj-icon { color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='trout'] .lj-buttons .tb-button--solid { background-color: var(--lj-paper); border-color: var(--lj-paper); color: var(--lj-trout); box-shadow: none; }
 .lj-panels__p[data-tone='trout'] .lj-buttons .tb-button--outline { border-color: color-mix(in srgb, var(--lj-on-trout) 65%, transparent); color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='trout'] .lj-buttons .tb-button--outline:hover { background-color: color-mix(in srgb, var(--lj-on-trout) 12%, transparent); border-color: var(--lj-on-trout); }
 .lj-panels__p[data-tone='spring'] .lj-buttons .tb-button--solid:hover { background-color: color-mix(in srgb, var(--lj-trout) 86%, white); }

 .lj-panels__art {
  position: absolute;
  right: -40px;
  bottom: -50px;
  z-index: -1;
  opacity: 0.09;
  stroke-width: 1;
  transform: rotate(-12deg);
  transition: transform 1.2s var(--lj-ease);
 }

 .lj-panels__p:hover .lj-panels__art { transform: rotate(-4deg) translateY(-8px); }

 .lj-panels__words { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 18px; flex: 1; }
 .lj-panels__t { font-size: clamp(calc(28 * var(--lj-hu)), calc(3.2vw * var(--site-heading-scale)), calc(42 * var(--lj-hu))); }
 .lj-panels__b { font-size: calc(17 * var(--lj-u)); max-width: 40ch; }
 .lj-panels__words .lj-buttons { margin-top: 6px; }

 .lj-panels__photo { flex: 0 0 42%; border-radius: var(--lj-r-md); overflow: hidden; transform: rotate(2deg); box-shadow: 0 30px 60px -30px rgba(0, 0, 0, 0.6); outline: 8px solid color-mix(in srgb, var(--lj-paper) 92%, transparent); }
 .lj-panels__photo img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }

 @media (max-width: 900px) {
  .lj-panels__grid { grid-template-columns: 1fr; }
  .lj-panels__p { flex-direction: column; align-items: stretch; }
  .lj-panels__photo { transform: none; }
 }
</style>
