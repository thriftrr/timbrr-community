<script setup>
 // Whether a location is open now, on its own clock (useTimbrrLocation's
 // status, docs/locations.md): a dot and "Open until 10:00 pm", "Closes soon ·
 // 4:00 pm" or "Closed · opens Mon 9:00 am". It's this minute's answer, so it
 // is only ever worked out in the browser: the server and the first render
 // draw the line empty, at its full height, and the words come in without
 // moving anything (CLS 0). `status` is the answer, or null to keep the line
 // empty.
 defineProps({
  status: { type: Object, default: null },
  tag: { type: String, default: 'p' },
 });
</script>

<template>
 <component :is="tag" class="tb-loc-status" :data-open="status ? (status.open ? (status.soon ? 'soon' : 'yes') : 'no') : undefined" :aria-live="'polite'">
  <template v-if="status">
   <span class="tb-loc-status__dot" aria-hidden="true"></span>
   <span class="tb-loc-status__words">{{ status.label }}</span>
  </template>
 </component>
</template>

<style>
 /* One line tall whether or not it has words yet. */
 .tb-loc-status {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 1.5em;
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .tb-loc-status__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
 }

 .tb-loc-status[data-open='yes'],
 .tb-loc-status[data-open='soon'] {
  color: color-mix(in srgb, var(--site-accent) 75%, var(--site-heading));
 }

 .tb-loc-status[data-open='yes'] .tb-loc-status__dot,
 .tb-loc-status[data-open='soon'] .tb-loc-status__dot {
  border-color: transparent;
  background: var(--site-accent);
 }

 .tb-loc-status__words {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
 }
</style>
