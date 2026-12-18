<script setup>
 // MILK (LUCI): who's behind it (blocks/milk_about.js). Portrait is
 // Purpose's taped photo beside the words and three numbers; liner is a
 // tape's notes, credits and tags beside the artist's card.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');

 const liner = computed(() => props.data.layout === 'liner');
 const list = (key) => (Array.isArray(props.data[key]) ? props.data[key] : []);
 const stats = computed(() => list('stats'));
 const credits = computed(() => list('credits').map((line, index) => ({ ...line, index })).filter((line) => shows(`credits.${line.index}.text`, line.text)));
 const tags = computed(() => list('tags').map((tag, index) => ({ ...tag, index })).filter((tag) => shows(`tags.${tag.index}.text`, tag.text)));
 const links = computed(() => list('card_links').map((entry, index) => ({ ...entry, index })).filter((entry) => shows(`card_links.${entry.index}.label`, entry.label)));

 function linkOf(entry) {
  const href = safeHref(entry.to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, entry.to_new_tab) } };
 }
</script>

<template>
 <MilkKitBlock class="milk-about" :class="`milk-about--${liner ? 'liner' : 'portrait'}`">
  <div v-if="!liner" class="milk-k-wrap milk-about__grid">
   <MilkKitPaper :tilt="-1.2" tape="top" class="milk-about__flyer">
    <MilkKitArt :image="data.image" field="image" kind="portrait" tone="paper" ratio="4x5" :caption="data.art_caption" sizes="(min-width: 1120px) 420px, 100vw" />
    <TbText v-if="shows('photo_line', data.photo_line)" :data="data" field="photo_line" tag="p" class="milk-about__photoline" />
   </MilkKitPaper>
   <div class="milk-about__words">
    <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title" align="stack" />
    <TbRich v-if="shows('text', data.text)" :data="data" field="text" class="milk-about__lead" />
    <div v-if="stats.length" class="milk-about__stats">
     <div v-for="(stat, index) in stats" :key="index" data-motion-item class="milk-about__stat">
      <TbText :data="data" :field="`stats.${index}.value`" tag="b" class="milk-k-h" />
      <TbText :data="data" :field="`stats.${index}.label`" />
     </div>
    </div>
   </div>
  </div>

  <div v-else class="milk-k-wrap milk-about__liner">
   <div class="milk-about__notes">
    <div class="milk-about__intro">
     <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title" align="stack" />
     <TbRich v-if="shows('text', data.text)" :data="data" field="text" class="milk-about__lead milk-about__lead--liner" />
     <TbRich v-if="shows('small', data.small)" :data="data" field="small" class="milk-about__small" />
    </div>
    <div v-if="credits.length || tags.length" class="milk-about__facts">
     <div v-if="credits.length" class="milk-about__fact">
      <TbText :data="data" field="credits_label" class="milk-about__label" />
      <p class="milk-about__credits">
       <template v-for="(line, index) in credits" :key="line.index">
        <br v-if="index" />
        <TbText :data="data" :field="`credits.${line.index}.text`" />
       </template>
      </p>
     </div>
     <div v-if="tags.length" class="milk-about__fact">
      <TbText :data="data" field="tags_label" class="milk-about__label" />
      <div class="milk-about__tags">
       <MilkKitTag v-for="tag in tags" :key="tag.index" tone="line" :data="data" :field="`tags.${tag.index}.text`" />
      </div>
      <TbText v-if="shows('tags_note', data.tags_note)" :data="data" field="tags_note" tag="p" class="milk-about__tagsnote" />
     </div>
    </div>
   </div>
   <aside class="milk-about__card">
    <MilkKitArt :image="data.card_image" field="card_image" kind="portrait" ratio="1x1" :caption="data.card_caption" :alt="data.card_name" sizes="(min-width: 1120px) 312px, 100vw" />
    <TbText v-if="shows('card_name', data.card_name)" :data="data" field="card_name" tag="h3" class="milk-k-h milk-about__name" />
    <TbText v-if="shows('card_meta', data.card_meta)" :data="data" field="card_meta" class="milk-about__label" />
    <TbText v-if="shows('card_text', data.card_text)" :data="data" field="card_text" tag="p" class="milk-about__cardtext" />
    <div v-if="links.length" class="milk-about__links">
     <component :is="linkOf(entry).is" v-for="entry in links" :key="entry.index" v-bind="linkOf(entry).attrs" class="milk-k-link" :class="{ 'milk-about__quiet': entry.quiet }">
      <TbText :data="data" :field="`card_links.${entry.index}.label`" />
     </component>
    </div>
   </aside>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* Liner sits under the block above (the design's sections pad below only);
    Space above still sets some. Portrait has the usual room both sides. */
 .milk-about--liner.milk-k-block {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-about__grid {
  display: grid;
  grid-template-columns: 440px minmax(0, 1fr);
  gap: 72px;
  align-items: start;
 }

 .milk-about__flyer {
  padding: 12px 12px 16px;
 }

 .milk-about__flyer .milk-k-paper__tape {
  width: 96px;
  height: 26px;
 }

 .milk-about__photoline {
  margin: 12px 0 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.08em;
  color: var(--milk-paper-muted);
 }

 .milk-about__words {
  display: flex;
  flex-direction: column;
  gap: 28px;
  min-width: 0;
  padding-top: 8px;
 }

 .milk-about__lead {
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-ink);
 }

 .milk-about__lead p {
  margin: 0;
 }

 .milk-about__lead p + p {
  margin-top: 28px;
 }

 .milk-about__lead--liner {
  max-width: 58ch;
 }

 .milk-about__lead a,
 .milk-about__small a {
  color: var(--site-heading);
 }

 .milk-about__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 12px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-about__stat {
  display: flex;
  flex-direction: column;
  padding: 18px 18px 0;
  border-right: 1px solid var(--site-border);
 }

 .milk-about__stat:first-child {
  padding-left: 0;
 }

 .milk-about__stat:last-child {
  padding-right: 0;
  border-right: 0;
 }

 .milk-about__stat b {
  display: block;
  font-size: calc(44px * var(--site-heading-scale));
  line-height: 0.9;
 }

 .milk-about__stat span {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 /* Liner notes */
 .milk-about__liner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 64px;
  align-items: start;
 }

 .milk-about__notes {
  display: flex;
  flex-direction: column;
  gap: 40px;
  min-width: 0;
 }

 .milk-about__intro {
  display: flex;
  flex-direction: column;
  gap: 18px;
 }

 .milk-about__small {
  max-width: 62ch;
  font-size: var(--milk-t-body);
  line-height: 1.6;
  color: var(--site-body);
 }

 .milk-about__small p {
  margin: 0;
 }

 .milk-about__small p + p {
  margin-top: 0.75em;
 }

 .milk-about__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px;
  padding-top: 28px;
  border-top: 1px solid var(--site-border);
 }

 .milk-about__fact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
 }

 .milk-about__label {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-about__credits {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.8;
  color: var(--site-ink);
 }

 .milk-about__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .milk-about__tagsnote {
  margin: 6px 0 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-about__card {
  border-radius: var(--site-radius);
  box-shadow: var(--site-shadow);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-about .milk-about__name {
  font-size: var(--milk-t-h3);
  line-height: 0.9;
 }

 .milk-about__cardtext {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-about__links {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  margin-top: 4px;
 }

 .milk-about__links .milk-about__quiet {
  border-bottom-color: var(--site-border);
 }

 @media (max-width: 1000px) {
  .milk-about__grid {
   grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
   gap: 48px;
  }

  .milk-about__liner {
   grid-template-columns: minmax(0, 1fr) 300px;
   gap: 40px;
  }
 }

 @media (max-width: 760px) {
  .milk-about__grid,
  .milk-about__liner {
   grid-template-columns: minmax(0, 1fr);
   gap: 40px;
  }

  .milk-about__flyer {
   width: min(100%, 420px);
   margin-inline: auto;
  }

  .milk-about__lead {
   font-size: calc(19 * var(--milk-u));
  }

  .milk-about__stat b {
   font-size: calc(34px * var(--site-heading-scale));
  }
 }

 @media (max-width: 480px) {
  .milk-about__facts {
   grid-template-columns: minmax(0, 1fr);
  }
 }
</style>
