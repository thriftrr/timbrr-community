<script setup>
 // A location's own page (blocks/location_page.js, docs/locations.md § The
 // location page): the built-in design the studio serves at /locations/<slug>.
 // Everything search engines need is drawn on the server, the same for every
 // visitor: the name (the page's h1), where it is, address, phone and email,
 // what's there, its photo, the week with each day's note and special days
 // ahead (all on the location's own clock, its zone named once when it
 // isn't the site's), and a map that opens Google Maps. In the browser:
 // open now, today marked in the week, and "Make {name} my {word}" (or
 // "Your {word}" when it is), each in room kept for it (CLS 0).
 const props = defineProps({ data: { type: Object, required: true } });

 const canvas = useCanvas();
 const site = useTimbrrSite();
 const loc = useTimbrrLocation();
 const heading = useHeadingTag();
 const list = computed(() => loc.locations.value);
 const word = computed(() => loc.word.value);
 const location = computed(() => list.value.find((one) => one.slug === props.data.location) ?? null);
 const photo = computed(() => (location.value ? locationPhotos(site?.value)[location.value.slug] : null));
 const short = computed(() => locationShortNames(list.value));
 const shortName = computed(() => short.value[location.value?.slug] ?? location.value?.name ?? '');

 const mounted = ref(false);
 onMounted(() => (mounted.value = true));
 const ready = computed(() => mounted.value && !canvas && loc.ready.value);
 const chosen = computed(() => (ready.value ? loc.chosen.value : null));
 const status = computed(() => (mounted.value && location.value ? loc.status(location.value) : null));
 const weekday = computed(() => (mounted.value && location.value ? locationWeekday(location.value, loc.now.value) : -1));

 const address = computed(() => locationFullAddress(location.value));
 const place = computed(() => locationPlace(location.value));
 const tel = computed(() => telHref(location.value?.phone));
 const mail = computed(() => mailHref(location.value?.email));
 const mapHref = computed(() => safeHref(locationMapHref(location.value)));
 const rows = computed(() => locationWeek(location.value).map((row) => ({ ...row, today: row.index === weekday.value, todayMark: row.index === weekday.value })));
 const specials = computed(() => (location.value ? locationSpecialDays(location.value, new Date(), 60).map((day) => ({ day: day.when, note: day.note, hours: day.hours, closed: day.closed, special: true })) : []));
 const zone = computed(() => (location.value ? loc.zoneWords(location.value) : ''));
 const zoneLine = computed(() => (zone.value ? `${location.value.city || shortName.value}’s time · ${zone.value.replace(/ time$/, '')}` : ''));
 // The breadcrumb's first step links to the site's own /locations page when it has one.
 const listPage = computed(() => (site?.value?.nav ?? []).some((item) => item?.to === '/locations'));
 const pins = computed(() => (location.value ? [{ slug: location.value.slug, name: location.value.name, x: 50, y: 50, on: true }] : []));

 const pick = () => location.value && locationPick(loc, location.value.slug, 'location-page');
</script>

<template>
 <div v-if="location || canvas" class="tb-lp">
  <section v-if="location" class="tb-section tb-lp__top">
   <div class="tb-wrap tb-lp__grid">
    <div class="tb-lp__words">
     <p class="tb-lp__crumbs">
      <a v-if="listPage" href="/locations">{{ locationWords('{Words}', word) }}</a><span v-else>{{ locationWords('{Words}', word) }}</span>
      <span aria-hidden="true"> / </span><span>{{ shortName }}</span>
     </p>
     <p v-if="place" class="tb-eyebrow tb-lp__place">{{ place }}</p>
     <component :is="heading" class="tb-heading tb-lp__name">{{ location.name }}</component>
     <TbLocationStatus :status="status" />
     <address v-if="address" class="tb-lp__address">{{ address }}</address>
     <p v-if="location.phone || location.email" class="tb-lp__contact">
      <a v-if="tel" :href="tel">{{ location.phone }}</a><span v-else-if="location.phone">{{ location.phone }}</span>
      <template v-if="location.phone && location.email"> · </template>
      <a v-if="mail" :href="mail">{{ location.email }}</a>
     </p>
     <TbLocationChips class="tb-lp__chips" :items="location.amenities" :label="`What’s at ${shortName}`" />
     <div class="tb-lp__actions">
      <a v-if="mapHref" :href="mapHref" target="_blank" rel="noopener" class="tb-button tb-button--solid">Directions</a>
      <button type="button" class="tb-button tb-button--outline tb-lp__mine" :class="{ 'is-theirs': chosen?.slug === location.slug }" :disabled="chosen?.slug === location.slug" @click="pick">
       <span class="tb-lp__mine-words">{{ chosen?.slug === location.slug ? `Your ${word}` : `Make ${shortName} my ${word}` }}</span>
      </button>
     </div>
     <p class="tb-lp__theirs" aria-live="polite">
      <template v-if="chosen && chosen.slug !== location.slug">Your {{ word }} is <a :href="locationPagePath(chosen)">{{ short[chosen.slug] ?? chosen.name }}</a>.</template>
     </p>
    </div>
    <div class="tb-lp__photo">
     <TbImage v-if="photo" :image="photo" ratio="auto" eager sizes="(min-width: 1120px) 540px, 100vw" />
     <TbLocationArt v-else />
    </div>
   </div>
  </section>

  <section v-if="location" class="tb-section tb-lp__band">
   <div class="tb-wrap tb-lp__cols">
    <div v-if="rows.length" class="tb-lp__col">
     <h2 class="tb-lp__h">Hours</h2>
     <p v-if="zoneLine" class="tb-lp__sub">{{ zoneLine }}</p>
     <TbLocationHours :rows="rows" />
    </div>
    <div class="tb-lp__col">
     <h2 class="tb-lp__h">Special days</h2>
     <p class="tb-lp__sub">{{ specials.length ? 'Next 60 days' : 'None in the next 60 days' }}</p>
     <TbLocationHours v-if="specials.length" :rows="specials" />
    </div>
    <div class="tb-lp__col">
     <h2 class="tb-lp__h">Find us</h2>
     <p class="tb-lp__sub">{{ address }}</p>
     <TbLocationMap v-if="mapHref" class="tb-lp__map" :pins="pins" :href="mapHref" :label="`Map: ${address}`" />
    </div>
   </div>
  </section>

  <section v-if="!location && canvas" class="tb-section">
   <div class="tb-wrap"><p class="tb-lp__missing">This {{ word }} isn’t on the site any more.</p></div>
  </section>
 </div>
</template>

<style>
 .tb-lp__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(28px, 5vw, 56px);
  align-items: stretch;
 }

 .tb-lp__words {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
 }

 .tb-lp__crumbs {
  margin: 0 0 8px;
  font-size: 14.5px;
  color: var(--site-body);
 }

 .tb-lp__crumbs a {
  color: inherit;
 }

 .tb-lp__place {
  margin: 0;
 }

 .tb-lp__name {
  margin: 0 0 6px;
  font-size: calc(clamp(34px, 5vw, 56px) * var(--site-heading-scale));
 }

 .tb-lp__address {
  margin: 4px 0 0;
  font-size: 18px;
  font-style: normal;
  color: var(--site-heading);
 }

 .tb-lp__contact {
  margin: 0;
  font-size: 17px;
  color: var(--site-body);
 }

 .tb-lp__contact a {
  color: inherit;
  text-decoration: none;
 }

 .tb-lp__words .tb-lp__chips {
  margin-top: 10px;
 }

 .tb-lp__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
 }

 .tb-lp__mine {
  font-family: inherit;
  cursor: pointer;
 }

 .tb-lp__mine.is-theirs {
  cursor: default;
  opacity: 0.85;
 }

 .tb-lp__theirs {
  min-height: 1.5em;
  margin: 4px 0 0;
  font-size: 14.5px;
  color: var(--site-body);
 }

 .tb-lp__theirs a {
  font-weight: 700;
  color: var(--site-heading);
 }

 .tb-lp__photo {
  min-height: 320px;
  overflow: hidden;
  border-radius: calc(var(--site-radius) + 2px);
 }

 .tb-lp__photo .tb-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
 }

 .tb-lp__band {
  background: var(--site-surface);
 }

 .tb-lp__cols {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(28px, 4vw, 48px);
 }

 .tb-lp__h {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 24px;
  font-weight: var(--site-heading-weight);
  color: var(--site-heading);
 }

 .tb-lp__sub {
  margin: 4px 0 10px;
  font-size: 14.5px;
  color: var(--site-body);
 }

 .tb-lp__map {
  min-height: 300px;
 }

 .tb-lp__missing {
  margin: 0;
  color: var(--site-muted);
 }

 @media (max-width: 860px) {
  .tb-lp__cols {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 @media (max-width: 720px) {
  .tb-lp__grid {
   grid-template-columns: minmax(0, 1fr);
  }

  .tb-lp__photo {
   order: 0;
   min-height: 200px;
   height: 200px;
  }

  .tb-lp__actions {
   flex-direction: column;
  }

  .tb-lp__actions .tb-button {
   justify-content: center;
  }

  .tb-lp__map {
   min-height: 200px;
  }
 }
</style>
