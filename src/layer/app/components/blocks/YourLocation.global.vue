<script setup>
 // The "Your location" spotlight (blocks/your_location.js, docs/locations.md
 // § The blocks). Three states in one cell of a grid, so the block is the
 // same size whichever shows (CLS 0):
 //   choose   nobody chosen: what the server draws for everyone and what
 //            search engines read. "Pick your {word}", Choose (the header's
 //            picker, TIM-98) and the soft nearest suggestion, never set.
 //   loading  a visitor who remembered a location (<html data-loc>, set
 //            before paint): quiet bones until the browser draws it.
 //   chosen   their location: photo, open now, address, phone, the week
 //            (today on its own line), what's there, its page and
 //            Directions. Drawn only in the browser.
 // The room the chosen state needs is worked out on the server from every
 // location (locationRoom), so it is kept from the start, on phones too.
 // The canvas always shows nobody chosen, as the page is served. A site
 // that acts as one location draws nothing (the canvas says why).
 const props = defineProps({ data: { type: Object, required: true } });

 const canvas = useCanvas();
 const site = useTimbrrSite();
 const loc = useTimbrrLocation();
 const list = computed(() => loc.locations.value);
 const word = computed(() => loc.word.value);
 const say = (text) => locationWords(text, word.value);
 const on = (part) => (Array.isArray(props.data.show) ? props.data.show.includes(part) : true);

 const mounted = ref(false);
 onMounted(() => (mounted.value = true));
 const ready = computed(() => mounted.value && !canvas && loc.ready.value);
 const chosen = computed(() => (ready.value ? loc.chosen.value : null));

 const photos = computed(() => locationPhotos(site?.value));
 const short = computed(() => locationShortNames(list.value));
 const room = computed(() => locationRoom(list.value));
 // The longest name, unseen, so the heading keeps room for whichever comes.
 const longest = computed(() => list.value.reduce((most, one) => (one.name.length > most.length ? one.name : most), ''));

 const status = computed(() => (chosen.value ? loc.status(chosen.value) : null));
 const weekday = computed(() => (chosen.value ? locationWeekday(chosen.value, loc.now.value) : -1));
 const rows = computed(() => (chosen.value ? locationWeekGroups(chosen.value, weekday.value).map((row) => ({ ...row, todayMark: false })) : []));
 const zone = computed(() => (chosen.value ? loc.zoneWords(chosen.value) : ''));
 const address = computed(() => locationFullAddress(chosen.value));
 const tel = computed(() => telHref(chosen.value?.phone));
 const mapHref = computed(() => safeHref(locationMapHref(chosen.value)));
 const page = computed(() => locationPagePath(chosen.value));

 // The nearest suggestion: asked once, only while nobody is chosen.
 const nearest = ref(null);
 onMounted(async () => {
  if (canvas) return;
  const hint = await loc.nearestHint();
  nearest.value = hint?.location ?? null;
 });

 // Choose: the header's picker. Without one on the page, the locations are
 // listed right here, in the same box.
 const inline = ref(false);
 function choose() {
  if (!locationOpenPicker('spotlight')) inline.value = true;
 }
 function change() {
  if (!locationOpenPicker('spotlight')) {
   inline.value = true;
   loc.forget();
  }
 }
 const pick = (slug) => {
  inline.value = false;
  return locationPick(loc, slug, 'spotlight');
 };
</script>

<template>
 <section
  v-if="list.length"
  class="tb-section tb-ys"
  :class="{ 'is-ready': ready || Boolean(canvas), 'is-chosen': Boolean(chosen) }"
  :style="{ '--tb-ys-rows': room.rows, '--tb-ys-noted': room.noted, '--tb-ys-chips': on('amenities') ? room.chips : 0, '--tb-ys-hours': on('hours') ? 1 : 0, '--tb-ys-photo': on('photo') ? 1 : 0 }"
 >
  <div class="tb-wrap">
   <div class="tb-ys__head">
    <div class="tb-ys__titles">
     <p v-if="data.tagline" class="tb-eyebrow">{{ say(data.tagline) }}</p>
     <div class="tb-ys__heading">
      <h2 class="tb-heading tb-ys__h" :aria-hidden="chosen ? 'true' : undefined" :class="{ 'is-off': chosen }">{{ say(data.headline) }}</h2>
      <p class="tb-heading tb-ys__h tb-ys__sizer" aria-hidden="true">{{ longest }}</p>
      <h2 v-if="chosen" class="tb-heading tb-ys__h">{{ chosen.name }}</h2>
     </div>
    </div>
    <button type="button" class="tb-ys__change" :class="{ 'is-off': !chosen }" :tabindex="chosen ? undefined : -1" :aria-hidden="chosen ? undefined : 'true'" @click="change">Change {{ word }}</button>
   </div>

   <div class="tb-ys__stage">
    <!-- Nobody chosen: the server's, everyone's. -->
    <div class="tb-ys__state tb-ys__empty" :aria-hidden="chosen ? 'true' : undefined">
     <span class="tb-ys__pin" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" /><circle cx="12" cy="10" r="2.5" /></svg></span>
     <h3 class="tb-ys__prompt">{{ say(data.prompt_title) }}</h3>
     <p v-if="data.prompt_body" class="tb-ys__text">{{ say(data.prompt_body) }}</p>
     <div v-if="!inline" class="tb-ys__actions">
      <button type="button" class="tb-button tb-button--solid" @click="choose">Choose your {{ word }}</button>
     </div>
     <ul v-else class="tb-ys__picks" role="list">
      <li v-for="one in list" :key="one.slug"><button type="button" class="tb-ys__pick" @click="pick(one.slug)">{{ one.name }}</button></li>
     </ul>
     <p class="tb-ys__nearest">
      <template v-if="nearest && !inline">Nearest: <b>{{ short[nearest.slug] ?? nearest.name }}</b> · <button type="button" class="tb-ys__set" @click="pick(nearest.slug)">Set</button></template>
     </p>
    </div>

    <!-- Remembered, a moment before it's drawn. -->
    <div class="tb-ys__state tb-ys__skel" aria-hidden="true">
     <span class="tb-ys__bone tb-ys__bone--photo"></span>
     <span class="tb-ys__bones"><i></i><i></i><i></i><i></i><i></i></span>
    </div>

    <!-- Their location, in the browser. -->
    <div v-if="chosen" class="tb-ys__state tb-ys__chosen" :class="{ 'tb-ys__chosen--no-photo': !on('photo') }">
     <div v-if="on('photo')" class="tb-ys__photo">
      <TbImage v-if="photos[chosen.slug]" :image="photos[chosen.slug]" ratio="auto" sizes="(min-width: 1120px) 540px, 100vw" />
      <TbLocationArt v-else />
     </div>
     <div class="tb-ys__info">
      <TbLocationStatus :status="status" />
      <address v-if="address" class="tb-ys__address">{{ address }}</address>
      <p v-if="chosen.phone" class="tb-ys__phone"><a v-if="tel" :href="tel">{{ chosen.phone }}</a><span v-else>{{ chosen.phone }}</span></p>
      <p v-if="zone" class="tb-ys__zone">Hours in {{ zone }}</p>
      <TbLocationHours v-if="on('hours') && rows.length" class="tb-ys__hours" :rows="rows" />
      <TbLocationChips v-if="on('amenities')" class="tb-ys__chips" :items="chosen.amenities" />
      <div class="tb-ys__go">
       <a v-if="page" :href="page" class="tb-button tb-button--solid">{{ short[chosen.slug] ?? chosen.name }}’s page</a>
       <a v-if="mapHref" :href="mapHref" target="_blank" rel="noopener" class="tb-ys__directions">Directions</a>
      </div>
     </div>
    </div>
   </div>
  </div>
 </section>
 <section v-else-if="canvas" class="tb-section tb-loc-none">
  <div class="tb-wrap"><p>Your location shows once the site has two or more locations (Settings › Locations, with the Locations add-on).</p></div>
 </section>
</template>

<style>
 /* On the canvas, a site that acts as one location: why nothing shows. */
 .tb-loc-none p {
  margin: 0;
  font-size: 15px;
  color: var(--site-muted);
 }

 .tb-ys__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: clamp(18px, 2.4vw, 28px);
 }

 .tb-ys__titles {
  min-width: 0;
  flex: 1;
 }

 .tb-ys__titles .tb-eyebrow {
  margin-bottom: 6px;
 }

 /* The headline before they pick, the location's name after, and the
    longest name unseen: one cell, so the heading never changes height. */
 .tb-ys__heading {
  display: grid;
 }

 .tb-ys__heading > * {
  grid-area: 1 / 1;
 }

 .tb-ys__sizer,
 .tb-ys__h.is-off,
 .tb-ys__change.is-off {
  visibility: hidden;
 }

 .tb-ys__change,
 .tb-ys__set,
 .tb-ys__directions {
  border: 0;
  padding: 0;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: underline;
  text-underline-offset: 4px;
  white-space: nowrap;
  cursor: pointer;
 }

 .tb-ys__change {
  font-size: 15px;
 }

 /* The three states share one cell. The chosen state's room is kept from
    the start: the most hours lines and amenity rows any location has. */
 .tb-ys__stage {
  display: grid;
  min-height: max(380px, calc(150px + var(--tb-ys-hours) * (var(--tb-ys-rows) * 34px + 12px) + var(--tb-ys-chips) * 40px));
 }

 .tb-ys__state {
  grid-area: 1 / 1;
  min-width: 0;
 }

 .tb-ys.is-chosen .tb-ys__empty,
 .tb-ys__skel {
  visibility: hidden;
 }

 :root[data-loc] .tb-ys:not(.is-ready) .tb-ys__empty {
  visibility: hidden;
 }

 :root[data-loc] .tb-ys:not(.is-ready) .tb-ys__skel {
  visibility: visible;
 }

 .tb-ys__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 1.5px dashed color-mix(in srgb, var(--site-heading) 25%, transparent);
  border-radius: calc(var(--site-radius) + 2px);
  padding: 24px;
  background: var(--site-surface);
  text-align: center;
 }

 .tb-ys__pin {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--site-accent) 10%, var(--site-bg));
  color: var(--site-accent);
 }

 .tb-ys__pin svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
 }

 .tb-ys__prompt {
  margin: 6px 0 0;
  font-family: var(--site-font-display);
  font-size: 22px;
  font-weight: var(--site-heading-weight);
  color: var(--site-heading);
 }

 .tb-ys__text {
  max-width: 440px;
  margin: 0;
  font-size: 16px;
  line-height: 1.5;
  color: var(--site-body);
 }

 .tb-ys__actions {
  margin-top: 10px;
 }

 .tb-ys__actions .tb-button {
  cursor: pointer;
  font-family: inherit;
 }

 /* Always a line tall, so the suggestion arriving moves nothing. */
 .tb-ys__nearest {
  min-height: 1.5em;
  margin: 0;
  font-size: 15px;
  color: var(--site-body);
 }

 .tb-ys__nearest b {
  color: var(--site-heading);
 }

 .tb-ys__picks {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  max-width: 560px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
 }

 .tb-ys__pick {
  border: 1.5px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  padding: 7px 12px;
  background: var(--site-bg);
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  color: var(--site-heading);
  cursor: pointer;
 }

 .tb-ys__skel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(24px, 4vw, 48px);
 }

 .tb-ys__bone--photo {
  border-radius: calc(var(--site-radius) + 2px);
  background: color-mix(in srgb, var(--site-heading) 6%, var(--site-surface));
 }

 .tb-ys__bones {
  display: grid;
  align-content: start;
  gap: 14px;
  padding-top: 6px;
 }

 .tb-ys__bones i {
  display: block;
  height: 14px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--site-heading) 7%, var(--site-surface));
 }

 .tb-ys__bones i:nth-child(1) {
  width: 40%;
 }

 .tb-ys__bones i:nth-child(2) {
  width: 80%;
 }

 .tb-ys__bones i:nth-child(3) {
  width: 55%;
 }

 .tb-ys__bones i:nth-child(4) {
  width: 90%;
  height: 120px;
  border-radius: 10px;
 }

 .tb-ys__bones i:nth-child(5) {
  width: 50%;
 }

 .tb-ys__chosen {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(24px, 4vw, 48px);
 }

 .tb-ys__chosen--no-photo {
  grid-template-columns: minmax(0, 1fr);
  max-width: 640px;
 }

 .tb-ys__photo {
  min-height: 0;
  overflow: hidden;
  border-radius: calc(var(--site-radius) + 2px);
 }

 .tb-ys__photo .tb-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
 }

 .tb-ys__info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
 }

 .tb-ys__address {
  margin: 4px 0 0;
  font-size: 17px;
  font-style: normal;
  color: var(--site-ink);
 }

 .tb-ys__phone,
 .tb-ys__zone {
  margin: 0;
  font-size: 15px;
  color: var(--site-muted);
 }

 .tb-ys__phone a {
  color: inherit;
  text-decoration: none;
 }

 .tb-ys__hours {
  margin-top: 10px;
 }

 .tb-ys__info .tb-ys__chips {
  margin-top: 12px;
 }

 .tb-ys__go {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 22px;
  margin-top: auto;
  padding-top: 16px;
 }

 /* Phones: stacked, the photo above, the buttons full width. The room for
    the chosen state is still kept from the start. */
 @media (max-width: 720px) {
  .tb-ys__stage {
   min-height: calc(var(--tb-ys-photo) * 200px + 260px + var(--tb-ys-hours) * (var(--tb-ys-rows) * 34px + var(--tb-ys-noted) * 18px + 12px) + var(--tb-ys-chips) * 40px);
  }

  .tb-ys__chosen,
  .tb-ys__skel {
   grid-template-columns: minmax(0, 1fr);
   grid-template-rows: auto 1fr;
   gap: 20px;
  }

  .tb-ys__photo {
   height: 180px;
  }

  .tb-ys__bone--photo {
   height: 180px;
  }

  /* The room kept for the longest week sits under the buttons, not above. */
  .tb-ys__go {
   flex-direction: column;
   align-items: stretch;
   margin-top: 8px;
   text-align: center;
  }

  .tb-ys__go .tb-button {
   justify-content: center;
  }

  .tb-ys__directions {
   align-self: center;
   padding: 8px 0;
  }
 }
</style>
