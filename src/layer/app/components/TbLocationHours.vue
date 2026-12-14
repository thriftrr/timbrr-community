<script setup>
 // A location's hours as the location blocks list them (docs/locations.md §
 // The blocks): one line a day or a run of days, with the day's note
 // ("Members only 6–9am") between the day and the time. Times are always the
 // location's own clock; when its zone isn't the site's, the block says so
 // once, above the list (`zone`), not on every line. Today's line is marked
 // (`today` on a row); a special day's note is set apart (`special`).
 defineProps({
  rows: { type: Array, default: () => [] },
  title: { type: String, default: '' },
  zone: { type: String, default: '' },
 });
</script>

<template>
 <div class="tb-loc-hours">
  <p v-if="title || zone" class="tb-loc-hours__head">
   <b v-if="title">{{ title }}</b>
   <span v-if="zone">{{ zone }}</span>
  </p>
  <dl class="tb-loc-hours__list">
   <div v-for="(row, index) in rows" :key="index" class="tb-loc-hours__row" :class="{ 'is-today': row.today, 'is-closed': row.closed, 'is-special': row.special }">
    <dt class="tb-loc-hours__day">{{ row.day }}<span v-if="row.todayMark" class="tb-loc-hours__mark"> · today</span></dt>
    <dd class="tb-loc-hours__note">{{ row.note }}</dd>
    <dd class="tb-loc-hours__time">{{ row.hours }}</dd>
   </div>
  </dl>
 </div>
</template>

<style>
 .tb-loc-hours__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  margin: 0;
  padding: 0 10px 8px;
  border-bottom: 1px solid var(--site-border);
 }

 .tb-loc-hours__head b {
  font-family: var(--site-font-display);
  font-size: 19px;
  font-weight: var(--site-heading-weight);
  color: var(--site-heading);
 }

 .tb-loc-hours__head span {
  font-size: 13px;
  color: var(--site-muted);
 }

 .tb-loc-hours__list {
  display: grid;
  margin: 0;
 }

 .tb-loc-hours__row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-height: 34px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--site-border);
  font-size: 15px;
  line-height: 1.3;
  color: var(--site-ink);
 }

 /* Wide enough for "Mon · today" on one line, so marking today moves nothing. */
 .tb-loc-hours__day {
  flex: none;
  width: 108px;
  white-space: nowrap;
  font-weight: 600;
  color: var(--site-heading);
 }

 .tb-loc-hours__note {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 13px;
  color: var(--site-muted);
 }

 .tb-loc-hours__time {
  margin: 0 0 0 auto;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
 }

 /* Today: a soft band in the brand color. Only colors, nothing that changes
    a line's size, so marking it after load moves nothing. */
 .tb-loc-hours__row.is-today {
  border-bottom-color: transparent;
  border-radius: 6px;
  background: color-mix(in srgb, var(--site-accent) 9%, var(--site-bg));
 }

 .tb-loc-hours__row.is-today .tb-loc-hours__day {
  color: color-mix(in srgb, var(--site-accent) 75%, var(--site-heading));
 }

 .tb-loc-hours__row.is-today .tb-loc-hours__time {
  color: var(--site-heading);
 }

 .tb-loc-hours__row.is-closed .tb-loc-hours__time {
  color: var(--site-muted);
 }

 .tb-loc-hours__row.is-special .tb-loc-hours__note {
  font-weight: 600;
  color: var(--site-eyebrow);
 }

 /* Phones: a day's note on its own line under it, so a line is always one
    of two heights the blocks can keep room for (locationRoom). */
 @media (max-width: 720px) {
  .tb-loc-hours__row {
   flex-wrap: wrap;
   row-gap: 0;
  }

  .tb-loc-hours__note {
   flex-basis: 100%;
   order: 3;
  }

  .tb-loc-hours__note:empty {
   display: none;
  }
 }
</style>
