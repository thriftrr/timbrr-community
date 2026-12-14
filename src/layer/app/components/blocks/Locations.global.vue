<script setup>
 // Locations list (blocks/locations.js, docs/locations.md § The blocks):
 // every location, the owner's order, as cards or rows. Everything but the
 // live parts is on the server, links to each location's page included, so
 // the list is the same for everyone and search engines follow it. In the
 // browser: open now and today's line (each in a line kept for it), the
 // visitor's location marked (an outline and a tag over the photo, nothing
 // that takes room), "Set as my {word}" on the rest, and "Sort by nearest".
 // "Theirs first" moves their card to the front with CSS order: a rule per
 // location keyed on <html data-loc>, which the head check sets before the
 // first paint for a visitor who remembered one, so it's never a jump.
 const props = defineProps({ data: { type: Object, required: true } });

 const canvas = useCanvas();
 const site = useTimbrrSite();
 const loc = useTimbrrLocation();
 const shows = useFieldShown();
 const list = computed(() => loc.locations.value);
 const word = computed(() => loc.word.value);
 const say = (text) => locationWords(text, word.value);
 const photos = computed(() => locationPhotos(site?.value));

 const mounted = ref(false);
 onMounted(() => (mounted.value = true));
 const ready = computed(() => mounted.value && !canvas && loc.ready.value);
 const chosenSlug = computed(() => (ready.value ? (loc.chosen.value?.slug ?? '') : ''));
 const statusOf = (one) => (mounted.value ? loc.status(one) : null);
 const todayOf = (one) => (mounted.value ? (loc.status(one)?.today?.line ?? '') : '');
 const zoneOf = (one) => loc.zoneWords(one);

 // Sort by nearest: on a tap only, the browser asks the visitor; the order
 // lasts until they leave the page.
 const sorted = ref(null); // [slug] nearest first
 const sorting = ref('');
 async function byNearest() {
  sorting.value = 'busy';
  const answer = await loc.useMyLocation();
  sorting.value = answer.ok ? '' : answer.reason;
  if (answer.ok) sorted.value = answer.sorted.map((one) => one.location.slug);
 }
 const shown = computed(() => (sorted.value ? sorted.value.map((slug) => list.value.find((one) => one.slug === slug)).filter(Boolean) : list.value));

 // "Theirs first" before the first paint: their card's order is -1.
 const theirsFirst = computed(() => props.data.order === 'theirs' && !sorted.value);
 const scope = `tb-locs-${useId()}`;
 const firstRules = computed(() =>
  theirsFirst.value ? list.value.map((one) => `:root[data-loc="${one.slug}"] .${scope} [data-loc-item="${one.slug}"]{order:-1}`).join('') : '',
 );
 useHead(() => (firstRules.value ? { style: [{ key: scope, innerHTML: firstRules.value }] } : {}));

 const pick = (slug) => locationPick(loc, slug, 'locations');
</script>

<template>
 <section v-if="list.length" class="tb-section tb-locs" :class="[scope, `tb-locs--${data.layout}`, { 'is-ready': ready }]">
  <div class="tb-wrap">
   <div class="tb-locs__head">
    <div>
     <p v-if="data.tagline" class="tb-eyebrow">{{ say(data.tagline) }}</p>
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
    </div>
    <div v-if="data.nearest" class="tb-locs__sort">
     <button type="button" class="tb-locs__nearest" :disabled="sorting === 'busy'" @click="byNearest">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
      Sort by nearest
     </button>
     <p class="tb-locs__sort-note" aria-live="polite">{{ sorting === 'denied' ? 'Your browser didn’t share where you are.' : sorting && sorting !== 'busy' ? 'Couldn’t tell where you are.' : '' }}</p>
    </div>
   </div>
   <ul class="tb-locs__list" role="list">
    <li v-for="one in shown" :key="one.slug" class="tb-locs__item" :data-loc-item="one.slug" :class="{ 'is-theirs': chosenSlug === one.slug }">
     <article class="tb-locs__card">
      <div v-if="data.layout === 'cards'" class="tb-locs__photo">
       <TbImage v-if="photos[one.slug]" :image="photos[one.slug]" ratio="auto" sizes="(min-width: 1120px) 270px, (min-width: 720px) 50vw, 100vw" />
       <TbLocationArt v-else />
       <span class="tb-locs__tag">Your {{ word }}</span>
      </div>
      <div class="tb-locs__body">
       <h3 class="tb-locs__name"><a :href="locationPagePath(one)">{{ one.name }}</a></h3>
       <p class="tb-locs__address">{{ locationAddressLine(one) }}<template v-if="zoneOf(one)"> · {{ zoneOf(one) }}</template></p>
       <TbLocationStatus :status="statusOf(one)" />
       <p class="tb-locs__today">{{ todayOf(one) }}</p>
       <div class="tb-locs__foot">
        <a :href="locationPagePath(one)" class="tb-locs__page">{{ say('{Word} page') }}</a>
        <button type="button" class="tb-locs__set" :class="{ 'is-off': chosenSlug === one.slug }" :tabindex="chosenSlug === one.slug ? -1 : undefined" :aria-hidden="chosenSlug === one.slug ? 'true' : undefined" @click="pick(one.slug)">Set as my {{ word }}</button>
       </div>
      </div>
     </article>
    </li>
   </ul>
  </div>
 </section>
 <section v-else-if="canvas" class="tb-section tb-loc-none">
  <div class="tb-wrap"><p>The locations list shows once the site has two or more locations (Settings › Locations, with the Locations add-on).</p></div>
 </section>
</template>

<style>
 /* On the canvas, a site that acts as one location: why nothing shows. */
 .tb-loc-none p {
  margin: 0;
  font-size: 15px;
  color: var(--site-muted);
 }

 .tb-locs__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: clamp(20px, 3vw, 32px);
 }

 .tb-locs__sort {
  position: relative;
  display: grid;
  justify-items: end;
 }

 .tb-locs__nearest {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  padding: 9px 16px;
  background: transparent;
  font: inherit;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--site-heading);
  white-space: nowrap;
  cursor: pointer;
 }

 .tb-locs__nearest svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
 }

 .tb-locs__sort-note {
  position: absolute;
  top: 100%;
  right: 0;
  margin: 6px 0 0;
  white-space: nowrap;
  font-size: 13px;
  color: var(--site-muted);
 }

 .tb-locs__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: clamp(16px, 2vw, 22px);
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-locs--rows .tb-locs__list {
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
 }

 .tb-locs__item {
  min-width: 0;
 }

 .tb-locs__card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--site-border);
  border-radius: calc(var(--site-radius) + 2px);
  background: var(--site-bg);
 }

 /* Theirs: an outline and a tag, nothing that takes room. */
 .tb-locs__item.is-theirs .tb-locs__card {
  box-shadow: 0 0 0 2px var(--site-heading);
 }

 .tb-locs__photo {
  position: relative;
  height: 150px;
  overflow: hidden;
 }

 .tb-locs__photo .tb-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
 }

 .tb-locs__tag {
  position: absolute;
  top: 12px;
  left: 12px;
  border-radius: 999px;
  padding: 4px 10px;
  background: var(--site-heading);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--site-bg);
  visibility: hidden;
 }

 .tb-locs__item.is-theirs .tb-locs__tag {
  visibility: visible;
 }

 .tb-locs__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px 18px;
 }

 .tb-locs__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
 }

 .tb-locs__name a {
  color: var(--site-heading);
  text-decoration: none;
 }

 .tb-locs__name a:hover {
  text-decoration: underline;
 }

 .tb-locs__address,
 .tb-locs__today {
  margin: 0;
  font-size: 14px;
  color: var(--site-body);
 }

 .tb-locs__body .tb-loc-status {
  font-size: 13.5px;
 }

 /* Two lines kept for today's line, whether or not it has come. */
 .tb-locs__today {
  min-height: 3em;
  line-height: 1.5;
 }

 .tb-locs__foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: auto;
  padding-top: 10px;
 }

 .tb-locs__page {
  white-space: nowrap;
  font-size: 14px;
  font-weight: 700;
  color: var(--site-heading);
  text-underline-offset: 4px;
 }

 .tb-locs__set {
  border: 1.5px solid var(--site-heading);
  border-radius: 8px;
  padding: 7px 12px;
  background: transparent;
  font: inherit;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--site-heading);
  white-space: nowrap;
  cursor: pointer;
 }

 .tb-locs__set.is-off {
  visibility: hidden;
 }

 /* Rows: one line a location, a rule between. */
 .tb-locs--rows .tb-locs__card {
  border: 0;
  border-bottom: 1px solid var(--site-border);
  border-radius: 0;
  background: transparent;
 }

 .tb-locs--rows .tb-locs__item.is-theirs .tb-locs__card {
  box-shadow: inset 3px 0 0 var(--site-heading);
 }

 .tb-locs--rows .tb-locs__body {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto;
  grid-template-areas: 'name status foot' 'address today foot';
  align-items: center;
  gap: 2px 20px;
  padding: 14px 4px 14px 14px;
 }

 .tb-locs--rows .tb-locs__name {
  grid-area: name;
  font-size: 18px;
 }

 .tb-locs--rows .tb-locs__address {
  grid-area: address;
 }

 .tb-locs--rows .tb-loc-status {
  grid-area: status;
 }

 .tb-locs--rows .tb-locs__today {
  grid-area: today;
  min-height: 1.5em;
 }

 .tb-locs--rows .tb-locs__foot {
  grid-area: foot;
  margin: 0;
  padding: 0;
 }

 @media (max-width: 720px) {
  .tb-locs__head {
   flex-direction: column;
   align-items: flex-start;
  }

  .tb-locs__sort {
   justify-items: start;
  }

  .tb-locs--rows .tb-locs__body {
   grid-template-columns: minmax(0, 1fr);
   grid-template-areas: 'name' 'address' 'status' 'today' 'foot';
  }

  .tb-locs--rows .tb-locs__foot {
   margin-top: 6px;
  }
 }
</style>
