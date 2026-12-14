<script setup>
 // One location as Visit draws it with a Location source (docs/locations.md §
 // The blocks): the words (the block's tagline and headline, which location
 // it is with Change when it follows the visitor, open now, address, phone,
 // Directions and Call), the week, and a drawn map. Visit (TbVisitLocations)
 // draws it for a fixed location on the server, and for the visitor's choice
 // in the browser, in the same room either way.
 //
 // `weekday` is today on the location's clock (Monday 0), -1 until the
 // browser says: the server never marks a day, so the page is the same for
 // everyone. `status` is useTimbrrLocation's, null until then.
 const props = defineProps({
  data: { type: Object, required: true },
  location: { type: Object, required: true },
  word: { type: String, default: 'location' },
  status: { type: Object, default: null },
  weekday: { type: Number, default: -1 },
  zone: { type: String, default: '' },
  which: { type: Boolean, default: false },
  showHours: { type: Boolean, default: true },
  showMap: { type: Boolean, default: true },
  // Only the visitor's chosen state is drawn twice in one block (over the
  // nobody-chosen state, which is hidden then): its words are plain, so the
  // canvas never has two boxes for one field. The canvas never draws it.
  copy: { type: Boolean, default: false },
 });
 const emit = defineEmits(['change']);
 const shows = useFieldShown();

 const address = computed(() => locationFullAddress(props.location));
 const tel = computed(() => telHref(props.location.phone));
 const mapHref = computed(() => safeHref(locationMapHref(props.location)));
 const rows = computed(() => locationWeek(props.location).map((row) => ({ ...row, today: row.index === props.weekday, todayMark: row.index === props.weekday })));
 const pins = computed(() => [{ slug: props.location.slug, name: props.location.name, x: 50, y: 50, on: true }]);
 const zoneLine = computed(() => (props.zone ? `${props.location.city || props.location.name}’s time · ${props.zone.replace(/ time$/, '')}` : ''));
</script>

<template>
 <div class="tb-vl__grid" :class="{ 'tb-vl__grid--no-hours': !showHours, 'tb-vl__grid--no-map': !showMap }">
  <div class="tb-vl__words">
   <template v-if="copy">
    <p v-if="data.tagline" class="tb-eyebrow">{{ data.tagline }}</p>
    <h2 v-if="data.headline" class="tb-heading tb-vl__headline">{{ data.headline }}</h2>
   </template>
   <template v-else>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading tb-vl__headline" />
   </template>
   <p v-if="which" class="tb-vl__which">
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
    <span>Showing {{ location.name }}</span>
    <button type="button" class="tb-vl__change" @click="emit('change')">Change {{ word }}</button>
   </p>
   <TbLocationStatus :status="status" />
   <address v-if="address" class="tb-vl__address">{{ address }}</address>
   <p v-if="location.phone" class="tb-vl__phone"><a v-if="tel" :href="tel">{{ location.phone }}</a><span v-else>{{ location.phone }}</span></p>
   <div class="tb-vl__actions">
    <a v-if="mapHref" :href="mapHref" target="_blank" rel="noopener" class="tb-button tb-button--solid">Directions</a>
    <a v-if="tel" :href="tel" class="tb-vl__call">Call {{ location.phone }}</a>
   </div>
  </div>
  <TbLocationHours v-if="showHours && rows.length" class="tb-vl__hours" :rows="rows" title="Hours" :zone="zoneLine" />
  <TbLocationMap v-if="showMap && mapHref" class="tb-vl__map" :pins="pins" :href="mapHref" :label="`Map: ${address}`" />
 </div>
</template>
