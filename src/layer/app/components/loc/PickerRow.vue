<script setup>
 // One location in the visitor's picker (📚 Library "Location picker row"):
 // a radio look, the name, the address line, open now and today's note on
 // the location's own clock, and "Set as my gym" or, for the chosen one,
 // "Your gym". The whole row is one button, so a tap anywhere picks it; the
 // picker moves between rows with the arrow keys. `short` is the name
 // without the words every location shares ("Evanston"), for phones.
 defineProps({
  location: { type: Object, required: true },
  short: { type: String, default: '' },
  status: { type: Object, default: null },
  zone: { type: String, default: '' }, // 'Mountain time' where it isn't the site's clock
  word: { type: String, default: 'location' },
  chosen: { type: Boolean, default: false },
  nearest: { type: Boolean, default: false },
  distance: { type: String, default: '' }, // '3 mi', after "Use my location"
 });
 defineEmits(['pick']);
</script>

<template>
 <button type="button" class="tb-loc-row" :class="{ 'is-chosen': chosen, 'is-nearest': nearest }" :aria-current="chosen ? 'true' : undefined" :data-loc-row="location.slug" @click="$emit('pick', location.slug)">
  <span class="tb-loc-row__radio" aria-hidden="true"></span>
  <span class="tb-loc-row__main">
   <span class="tb-loc-row__top">
    <span class="tb-loc-row__name">
     <span class="tb-loc-wide">{{ location.name }}</span>
     <span class="tb-loc-narrow">{{ short || location.name }}</span>
    </span>
    <span v-if="nearest" class="tb-loc-row__near">Nearest</span>
    <span v-if="distance" class="tb-loc-row__dist">{{ distance }}</span>
   </span>
   <span v-if="location.street || location.city" class="tb-loc-row__addr">{{ [location.street, location.city].filter(Boolean).join(', ') }}</span>
   <span v-if="status || status?.today?.note || zone" class="tb-loc-row__st">
    <LocOpenStatus :status="status" />
    <span v-if="status?.today?.note" class="tb-loc-row__note">{{ status.today.note }}</span>
    <span v-if="zone" class="tb-loc-row__note">{{ zone }}</span>
   </span>
  </span>
  <span v-if="chosen" class="tb-loc-row__yours">
   <span class="tb-loc-wide">Your {{ word }}</span>
   <span class="tb-loc-narrow">Yours</span>
  </span>
  <span v-else class="tb-loc-row__act">
   <span class="tb-loc-wide">Set as my {{ word }}</span>
   <span class="tb-loc-narrow">Set</span>
  </span>
 </button>
</template>

<style>
 .tb-loc-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  width: 100%;
  min-height: 44px;
  margin: 0;
  padding: 13px 14px;
  border: 1.5px solid transparent;
  border-radius: calc(var(--site-control-radius, 9px) + 1px);
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--site-heading);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
 }

 .tb-loc-row:hover {
  background: color-mix(in srgb, var(--site-heading) 4%, var(--site-bg));
 }

 .tb-loc-row:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 1px;
 }

 .tb-loc-row.is-nearest {
  background: color-mix(in srgb, var(--site-heading) 5%, var(--site-bg));
 }

 .tb-loc-row.is-chosen {
  border-color: var(--site-heading);
  background: var(--site-bg);
 }

 .tb-loc-row__radio {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 2px;
  border: 1.5px solid color-mix(in srgb, var(--site-heading) 50%, var(--site-bg));
  border-radius: 50%;
  background: var(--site-bg);
 }

 .tb-loc-row.is-chosen .tb-loc-row__radio {
  border: 6px solid var(--site-heading);
 }

 .tb-loc-row__main {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
 }

 .tb-loc-row__top {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
  align-items: center;
 }

 .tb-loc-row__name {
  font-family: var(--site-font-display);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.25;
 }

 .tb-loc-row__near {
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--site-accent) 12%, var(--site-bg));
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1.4;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--site-accent) 62%, var(--site-heading));
 }

 .tb-loc-row__dist,
 .tb-loc-row__addr,
 .tb-loc-row__note {
  font-size: 14px;
  line-height: 1.4;
  color: var(--tb-loc-mute);
 }

 .tb-loc-row__dist,
 .tb-loc-row__note {
  font-size: 13px;
 }

 .tb-loc-row__st {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: center;
  margin-top: 2px;
 }

 .tb-loc-row__act {
  align-self: center;
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .tb-loc-row__yours {
  align-self: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--site-heading);
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--site-bg);
 }
</style>
