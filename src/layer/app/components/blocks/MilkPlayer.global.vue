<script setup>
 // MILK (LUCI): a song to press play on (blocks/milk_player.js). Featured is
 // Home's centred "Hear what I do"; compare is Studio's "Hear the
 // difference", a head with each track labelled. The bars are SoundBar,
 // sharing the page's one player (utils/milk-audio.js).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const scope = useBlockScope();
 useMilkClaim(scope);
 const NuxtLink = resolveComponent('NuxtLink');

 const compare = computed(() => props.data.layout === 'compare');
 const tracks = computed(() =>
  (Array.isArray(props.data.tracks) ? props.data.tracks : []).map((track, index) => ({
   ...track,
   id: milkTrackId(scope, index),
  })),
 );
 const links = computed(() => (Array.isArray(props.data.links) ? props.data.links : []).filter((link, index) => shows(`links.${index}.label`, link.label)));

 function linkOf(link) {
  const href = safeHref(link.to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, link.to_new_tab) } };
 }
</script>

<template>
 <MilkKitBlock class="milk-player" :class="`milk-player--${compare ? 'compare' : 'featured'}`">
  <div v-if="compare" class="milk-k-wrap">
   <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title">
    <template v-if="shows('aside', data.aside)" #aside><TbText :data="data" field="aside" /></template>
   </MilkKitHead>
   <div class="milk-player__list">
    <div v-for="(track, index) in tracks" :key="index" data-motion-item class="milk-player__item">
     <TbText v-if="shows(`tracks.${index}.label`, track.label)" :data="data" :field="`tracks.${index}.label`" tag="p" class="milk-player__label" :class="{ 'milk-player__label--red': track.red }" />
     <MilkSoundBar :track="track" :data="data" :path="`tracks.${index}`" />
    </div>
   </div>
   <p v-if="shows('note', data.note)" class="milk-player__note"><i aria-hidden="true"></i><TbText :data="data" field="note" /></p>
  </div>

  <div v-else class="milk-k-wrap milk-player__center">
   <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title" align="center" size="h1" />
   <TbText v-if="shows('sub', data.sub)" :data="data" field="sub" tag="p" class="milk-player__sub" />
   <div v-for="(track, index) in tracks" :key="index" data-motion-item class="milk-player__bar">
    <MilkSoundBar :track="track" :data="data" :path="`tracks.${index}`" />
   </div>
   <div v-if="links.length" class="milk-player__links">
    <component
     :is="linkOf(link).is"
     v-for="(link, index) in links"
     :key="index"
     v-bind="linkOf(link).attrs"
     class="milk-k-link"
     :class="{ 'milk-k-link--red': link.red, 'milk-player__link--wide': !link.phone }"
    >
     <TbText :data="data" :field="`links.${index}.label`" />
    </component>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* Both layouts are a band in the design: 96px above and below (56 on a
    phone) with a hairline top and bottom. Space above/below still win. */
 .milk-player.milk-k-block {
  padding-block: var(--site-space-above, clamp(56px, 7.5vw, 96px)) var(--site-space-below, clamp(56px, 7.5vw, 96px));
  border-block: 1px solid var(--site-border);
 }

 .milk-player__center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  max-width: 920px;
  text-align: center;
 }

 /* KitHead's h1 size loses to .milk-k-h when the kit's styles load in the other order. */
 .milk-player__center .milk-k-head__title {
  font-size: var(--milk-t-h1);
 }

 .milk-player__sub {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-player__bar {
  width: 100%;
  margin-top: 16px;
 }

 .milk-player__bar + .milk-player__bar {
  margin-top: 0;
 }

 .milk-player__links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px 28px;
  margin-top: 12px;
 }

 .milk-player__list {
  display: grid;
  gap: 28px;
  max-width: 860px;
  margin-top: 44px;
 }

 .milk-player__item {
  display: flex;
  flex-direction: column;
  gap: 14px;
 }

 .milk-player__label {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-player__label--red {
  color: var(--milk-red-text);
 }

 .milk-player__note {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 22px 0 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-body);
 }

 .milk-player__note i {
  flex: none;
  width: 8px;
  height: 8px;
  background: var(--milk-red);
 }

 @media (max-width: 600px) {
  .milk-player__center {
   gap: 14px;
  }

  /* A narrower measure, so "Hear what I do" breaks as the design's
     "Hear what / I do" does. */
  .milk-player__center .milk-k-head__title {
   max-width: 270px;
   font-size: calc(40px * var(--site-heading-scale));
  }

  .milk-player__sub {
   font-size: calc(11 * var(--milk-u));
  }

  .milk-player__bar {
   margin-top: 8px;
  }

  .milk-player__links {
   margin-top: 10px;
  }

  .milk-player__links .milk-k-link {
   font-size: var(--milk-t-label);
   padding-bottom: 3px;
  }

  .milk-player__link--wide {
   display: none;
  }
 }
</style>
