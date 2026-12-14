<script setup>
 // Visit with a Location source (docs/locations.md § The blocks, TIM-99),
 // on a site with two or more locations. Visit.global.vue hands over here
 // only then; a block with no source (every block saved before locations)
 // and every one-location site keep Visit exactly as it was.
 //
 //   one      the location picked in the inspector, all on the server.
 //   all      every location as a short list (open now, today, its page),
 //            with every pin on one map.
 //   visitor  the one the visitor chose. The server draws the page as for
 //            somebody who hasn't (`before`: every location with Choose, or
 //            the primary), so it's one cacheable, crawlable page; the
 //            browser then draws the chosen one over it in the same cell of
 //            a grid. Both stay in that cell (the one not shown is hidden,
 //            not removed), so the block is as tall as the taller of them and
 //            nothing below moves (CLS 0); the chosen state's room is kept
 //            from the start (locationRoom). A visitor who remembered a
 //            location (<html data-loc> from the head check, before paint)
 //            sees a quiet loading state, not the list, until it's drawn.
 //
 // The canvas always shows nobody chosen ("Showing: no gym chosen" in the
 // inspector): that's what the page is for everyone until the browser knows.
 const props = defineProps({
  data: { type: Object, required: true },
 });

 const canvas = useCanvas();
 const loc = useTimbrrLocation();
 const shows = useFieldShown();

 const list = computed(() => loc.locations.value);
 const word = computed(() => loc.word.value);
 const source = computed(() => locationSource(props.data.location, list.value));
 const primary = computed(() => locationPrimary(list.value));
 const fixed = computed(() => (source.value.source === 'one' ? list.value.find((one) => one.slug === source.value.slug) : null));
 const on = (part) => (props.data.show ? props.data.show.includes(part) : props.data[`show_${part}`] !== false);
 const showHours = computed(() => on('hours'));
 const showMap = computed(() => on('map'));

 // In the browser only: the clock, and the visitor's choice. Never on the canvas.
 const mounted = ref(false);
 onMounted(() => (mounted.value = true));
 const ready = computed(() => mounted.value && !canvas && loc.ready.value);
 const chosen = computed(() => (ready.value && source.value.source === 'visitor' ? loc.chosen.value : null));
 const statusOf = (one) => (mounted.value && one ? loc.status(one) : null);
 const weekdayOf = (one) => (mounted.value && one ? locationWeekday(one, loc.now.value) : -1);
 const zoneOf = (one) => (one ? loc.zoneWords(one) : '');

 // The nearest hint, asked once (the owner can turn it off), only while nobody is chosen.
 const nearest = ref(null);
 onMounted(async () => {
  if (canvas || source.value.source !== 'visitor' || source.value.before !== 'ask') return;
  const hint = await loc.nearestHint();
  nearest.value = hint?.location?.slug ?? null;
 });

 const pins = computed(() => {
  const at = locationPins(list.value);
  return list.value.map((one) => ({ slug: one.slug, name: one.name, ...at[one.slug], on: false }));
 });
 const mapAll = computed(() => safeHref(locationMapHref(primary.value)));
 const room = computed(() => locationRoom(list.value));

 function change() {
  if (!locationOpenPicker('visit')) loc.forget();
 }
 const pick = (slug) => locationPick(loc, slug, 'visit');

 const mode = computed(() => source.value.source);
 const baseList = computed(() => mode.value === 'all' || (mode.value === 'visitor' && source.value.before === 'ask'));
</script>

<template>
 <section
  class="tb-section tb-visit tb-vl"
  :class="[`tb-vl--${mode}`, { 'is-ready': ready || Boolean(canvas), 'is-chosen': Boolean(chosen) }]"
  :style="{ '--tb-vl-count': list.length, '--tb-vl-rows': room.week, '--tb-vl-noted': room.weekNoted }"
  :data-loc-block="mode === 'visitor' ? 'visit' : undefined"
 >
  <div class="tb-wrap">
   <!-- One location, on the server. -->
   <TbLocationDetails v-if="mode === 'one' && fixed" :data="data" :location="fixed" :word="word" :status="statusOf(fixed)" :weekday="weekdayOf(fixed)" :zone="zoneOf(fixed)" :show-hours="showHours" :show-map="showMap" />

   <div v-else class="tb-vl__stage">
    <!-- Nobody chosen: what the server draws for everyone. -->
    <div class="tb-vl__state tb-vl__base" :aria-hidden="chosen ? 'true' : undefined">
     <TbLocationDetails v-if="mode === 'visitor' && !baseList && primary" :data="data" :location="primary" :word="word" :status="statusOf(primary)" :weekday="weekdayOf(primary)" :zone="zoneOf(primary)" :show-hours="showHours" :show-map="showMap" which @change="change" />
     <div v-else class="tb-vl__grid tb-vl__grid--list" :class="{ 'tb-vl__grid--no-map': !showMap }">
      <div class="tb-vl__words">
       <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
       <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading tb-vl__headline" />
       <p v-if="mode === 'visitor'" class="tb-vl__ask">Which {{ word }} are you visiting?</p>
      </div>
      <ul class="tb-vl__list" role="list">
       <li v-for="one in list" :key="one.slug" class="tb-vl__row">
        <span v-if="mode === 'visitor'" class="tb-vl__radio" aria-hidden="true"></span>
        <div class="tb-vl__row-words">
         <p class="tb-vl__row-name">
          <a :href="locationPagePath(one)" class="tb-vl__row-link">{{ one.name }}</a>
          <span v-if="nearest === one.slug" class="tb-vl__tag">Nearest</span>
         </p>
         <p class="tb-vl__row-address">{{ locationAddressLine(one) }}<span v-if="zoneOf(one)" class="tb-vl__row-zone"> · {{ zoneOf(one) }}</span></p>
         <TbLocationStatus class="tb-vl__row-status" :status="statusOf(one)" />
        </div>
        <button v-if="mode === 'visitor'" type="button" class="tb-vl__choose" :aria-label="`Choose ${one.name}`" @click="pick(one.slug)">Choose</button>
        <a v-else-if="telHref(one.phone)" :href="telHref(one.phone)" class="tb-vl__row-phone">{{ one.phone }}</a>
       </li>
      </ul>
      <TbLocationMap v-if="showMap" class="tb-vl__map" :pins="pins" :href="mapAll" :label="`Map of every ${word}`" />
     </div>
    </div>

    <!-- A moment before the browser knows who was remembered. -->
    <div v-if="mode === 'visitor'" class="tb-vl__state tb-vl__skel" aria-hidden="true">
     <div class="tb-vl__grid">
      <div class="tb-vl__words">
       <p v-if="data.tagline" class="tb-eyebrow">{{ data.tagline }}</p>
       <p v-if="data.headline" class="tb-heading tb-vl__headline">{{ data.headline }}</p>
      </div>
      <div class="tb-vl__bones"><i v-for="n in 6" :key="n"></i></div>
      <div v-if="showMap" class="tb-vl__map tb-vl__map--blank"></div>
     </div>
    </div>

    <!-- The visitor's choice, in the browser. -->
    <div v-if="chosen" class="tb-vl__state tb-vl__chosen">
     <TbLocationDetails :data="data" :location="chosen" :word="word" :status="statusOf(chosen)" :weekday="weekdayOf(chosen)" :zone="zoneOf(chosen)" :show-hours="showHours" :show-map="showMap" which copy @change="change" />
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* ── Visit with a Location source ── */
 .tb-vl__stage {
  display: grid;
 }

 .tb-vl__state {
  grid-area: 1 / 1;
  min-width: 0;
 }

 /* Following the visitor, the block keeps the chosen state's room from the
    start: the most hours lines any location has, and the words. */
 .tb-vl--visitor .tb-vl__stage {
  min-height: calc(130px + var(--tb-vl-rows, 7) * 34px + 56px);
 }

 /* Who's shown: the chosen state over the one the server drew. The one
    underneath stays in its cell, unseen, so the block keeps its height. */
 .tb-vl.is-chosen .tb-vl__base,
 .tb-vl__skel {
  visibility: hidden;
 }

 /* Remembered (the head check set <html data-loc> before paint): the quiet
    loading state until the browser has drawn the choice. */
 :root[data-loc] .tb-vl--visitor:not(.is-ready) .tb-vl__base {
  visibility: hidden;
 }

 :root[data-loc] .tb-vl--visitor:not(.is-ready) .tb-vl__skel {
  visibility: visible;
 }

 .tb-vl__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1fr);
  gap: clamp(24px, 3.4vw, 40px);
  align-items: stretch;
  height: 100%;
 }

 .tb-vl__grid--list {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr);
 }

 .tb-vl__grid--no-map {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
 }

 .tb-vl__grid--no-hours {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
 }

 .tb-vl__grid--no-hours.tb-vl__grid--no-map {
  grid-template-columns: minmax(0, 1fr);
  max-width: 640px;
 }

 .tb-vl__words {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  overflow-wrap: break-word;
 }

 .tb-vl__words .tb-eyebrow {
  margin: 0;
 }

 .tb-vl__headline {
  margin: 0 0 6px;
 }

 .tb-vl__which {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--site-heading);
 }

 .tb-vl__which svg,
 .tb-loc-pin svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
 }

 .tb-vl__change,
 .tb-vl__choose {
  border: 0;
  padding: 0;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
 }

 .tb-vl__address {
  margin: 4px 0 0;
  font-size: 17px;
  font-style: normal;
  line-height: 1.45;
  color: var(--site-ink);
 }

 .tb-vl__phone {
  margin: 0;
  font-size: 15px;
  color: var(--site-muted);
 }

 .tb-vl__phone a {
  color: inherit;
  text-decoration: none;
 }

 .tb-vl__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  margin-top: auto;
  padding-top: 16px;
 }

 .tb-vl__call {
  font-weight: 700;
  color: var(--site-heading);
  text-underline-offset: 3px;
 }

 .tb-vl__ask {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 19px;
  font-weight: 700;
  color: var(--site-heading);
 }

 .tb-vl__list {
  display: grid;
  align-content: start;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-vl__row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 10px 0 12px;
 }

 .tb-vl__radio {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 3px;
  border: 1.5px solid var(--site-border);
  border-color: color-mix(in srgb, var(--site-heading) 30%, transparent);
  border-radius: 50%;
 }

 .tb-vl__row-words {
  flex: 1;
  min-width: 0;
 }

 .tb-vl__row-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.3;
 }

 .tb-vl__row-link {
  color: var(--site-heading);
  text-decoration: none;
 }

 .tb-vl__row-link:hover {
  text-decoration: underline;
 }

 .tb-vl__tag {
  border-radius: 999px;
  padding: 1px 8px;
  background: color-mix(in srgb, var(--site-accent) 10%, var(--site-bg));
  font-family: var(--site-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-accent);
 }

 .tb-vl__row-address {
  margin: 2px 0 0;
  font-size: 14.5px;
  color: var(--site-body);
 }

 .tb-vl__row-status.tb-loc-status {
  margin: 2px 0 0;
  font-size: 13px;
 }

 .tb-vl__row-zone {
  font-size: 13px;
  color: var(--site-muted);
 }

 .tb-vl__choose {
  flex: none;
  margin-top: 4px;
  font-size: 14.5px;
 }

 .tb-vl__row-phone {
  flex: none;
  margin-top: 4px;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: none;
 }

 .tb-vl__map {
  min-height: 260px;
 }

 .tb-vl__map--blank {
  border-radius: var(--site-radius);
  background: color-mix(in srgb, var(--site-accent) 7%, var(--site-surface));
 }

 .tb-vl__bones {
  display: grid;
  align-content: start;
  gap: 14px;
  padding-top: 10px;
 }

 .tb-vl__bones i {
  display: block;
  height: 14px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--site-heading) 7%, var(--site-surface));
 }

 .tb-vl__bones i:nth-child(odd) {
  width: 70%;
 }

 /* Phones: one column. The visitor's block keeps the chosen state's room. */
 @media (max-width: 720px) {
  .tb-vl__grid,
  .tb-vl__grid--list,
  .tb-vl__grid--no-map,
  .tb-vl__grid--no-hours {
   grid-template-columns: minmax(0, 1fr);
   align-content: start;
  }

  .tb-vl__actions {
   margin-top: 8px;
   padding-top: 4px;
  }

  .tb-vl__map {
   min-height: 180px;
   aspect-ratio: auto;
  }

  .tb-vl--visitor .tb-vl__stage {
   min-height: calc(330px + 44px + var(--tb-vl-rows, 7) * 34px + var(--tb-vl-noted, 0) * 18px + 24px * 2 + 180px);
  }
 }
</style>
