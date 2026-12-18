<script setup>
 // MILK (LUCI): numbered steps (kit Step: a heavy rule, a red typed number, a
 // caps title, words), two to four across and stacked on a phone, under an
 // optional head with a line or a link beside it. Looks: plain; boxed (a
 // framed surface panel, 48 inside, as Wear's "No checkout. Just me."); band
 // (plain with a line above and below, on the Soft background, as /bag and
 // Purpose). `room_above` off starts it where the block above ends.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const gap = computed(() => (['tight', 'wide'].includes(props.data.gap) ? props.data.gap : 'normal'));
 const look = computed(() => (['boxed', 'band'].includes(props.data.look) ? props.data.look : 'plain'));
 const steps = computed(() => (props.data.steps ?? []).map((step, index) => ({ step, index })).filter(({ step }) => canvas || hasWords(step.title) || hasWords(step.text)));
 const hasHead = computed(() => shows('eyebrow', props.data.eyebrow) || shows('title', props.data.title));
 const link = computed(() => hasWords(props.data.aside_label) || shows('aside_label', props.data.aside_label));
 const href = computed(() => (canvas ? undefined : safeHref(props.data.aside_to)));
 const NuxtLink = resolveComponent('NuxtLink');
 const linkIs = computed(() => (!href.value ? 'span' : href.value.startsWith('/') ? NuxtLink : 'a'));
 const linkAttrs = computed(() => (!href.value ? {} : href.value.startsWith('/') ? { to: href.value } : { href: href.value, ...tabAttrs(href.value, props.data.aside_to_new_tab ?? null) }));
</script>

<template>
 <MilkKitBlock class="milk-steps" :class="[`milk-steps--${look}`, `milk-steps--gap-${gap}`, { 'milk-steps--room': data.room_above, 'milk-steps--headless': !hasHead }]">
  <div class="milk-k-wrap">
   <div class="milk-steps__frame">
    <MilkKitHead v-if="hasHead" :data="data" eyebrow-field="eyebrow" title-field="title">
     <template v-if="link" #aside>
      <component :is="linkIs" v-bind="linkAttrs" class="milk-k-link milk-steps__link"><TbText :data="data" field="aside_label" /></component>
     </template>
     <template v-else-if="shows('aside', data.aside)" #aside><TbText :data="data" field="aside" class="milk-steps__aside" /></template>
    </MilkKitHead>
    <div v-if="steps.length" class="milk-steps__grid" :class="{ 'milk-steps__grid--4': steps.length >= 4 }" :style="{ '--milk-steps-n': Math.min(Math.max(steps.length, 2), 4) }">
     <MilkKitStep v-for="{ index } in steps" :key="index" data-motion-item :data="data" :num-field="`steps.${index}.num`" :title-field="`steps.${index}.title`" :text-field="`steps.${index}.text`" />
    </div>
    <p v-else-if="canvas" class="milk-k-hint milk-steps__grid">Add the steps in the panel on the right.</p>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-steps {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-k-block.milk-steps--room {
  padding-top: var(--site-space-above, var(--milk-space));
 }

 .milk-k-block.milk-steps--band {
  border-top: 1px solid var(--site-border);
  border-bottom: 1px solid var(--site-border);
 }

 .milk-k-block.milk-steps--band.milk-steps--room {
  padding-top: var(--site-space-above, clamp(56px, 7.5vw, 96px));
 }

 .milk-steps--boxed .milk-steps__frame {
  border-radius: var(--site-radius);
  padding: 48px;
  border: 2px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-steps__aside {
  display: block;
  max-width: 34ch;
 }

 /* The design's "Questions? Email me →": the kit link (mono caps, one rule
    under it). Just the one line (Jon, 16 Dec: no double underline): no text
    underline over the rule, and not the head's double rule on phones. */
 .milk-steps .milk-k-head__aside .milk-steps__link {
  text-decoration: none;
  border-bottom-style: solid;
  border-bottom-width: 2px;
 }

 a.milk-steps__link:hover {
  color: var(--milk-red-text);
 }

 .milk-steps__grid {
  display: grid;
  grid-template-columns: repeat(var(--milk-steps-n, 3), minmax(0, 1fr));
  gap: 32px;
  margin-top: 44px;
 }

 .milk-steps__grid--4 {
  gap: 28px;
 }

 .milk-steps--gap-tight .milk-steps__grid {
  gap: 24px;
 }

 .milk-steps--gap-wide .milk-steps__grid {
  gap: 40px;
 }

 .milk-steps--boxed .milk-steps__grid {
  margin-top: 40px;
 }

 .milk-steps--band .milk-steps__grid {
  margin-top: 52px;
 }

 .milk-steps--headless .milk-steps__grid {
  margin-top: 0;
 }

 @media (max-width: 900px) {
  .milk-steps__grid {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 600px) {
  .milk-steps--boxed .milk-steps__frame {
   padding: 28px 20px;
  }

  .milk-k-block.milk-steps .milk-steps__grid {
   grid-template-columns: 1fr;
   gap: 28px;
   margin-top: 32px;
  }

  .milk-steps--band .milk-steps__grid {
   margin-top: 36px;
  }
 }
</style>
