<script setup>
 // Open now at a location, on its own clock (📚 Library "Open status"): a dot
 // and the runtime's words, "Open until 10:00 pm", "Closes soon · 10:00 pm",
 // "Closed · opens 12:00 pm". `status` is useTimbrrLocation().status(location);
 // null draws nothing. `zone` ("MT") follows the words where the location's
 // clock isn't the site's, for the phone's short line.
 const props = defineProps({
  status: { type: Object, default: null },
  zone: { type: String, default: '' },
 });
 const state = computed(() => (!props.status ? '' : props.status.open ? (props.status.soon ? 'soon' : 'open') : 'closed'));
</script>

<template>
 <span v-if="status" class="tb-loc-status" :data-state="state">
  <span class="tb-loc-status__dot" aria-hidden="true"></span>
  <span>{{ zone ? `${status.label} ${zone}` : status.label }}</span>
 </span>
</template>

<style>
 /* Open in the brand color pulled toward the headings (as Visit's), closing
    soon in the warm eyebrow color, closed in the body's own words with a
    hollow dot: all from the site's --site-* tokens, so any theme keeps its
    contrast. */
 .tb-loc-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 650;
  line-height: 1.3;
  white-space: nowrap;
  color: color-mix(in srgb, var(--site-accent) 70%, var(--site-heading));
 }

 .tb-loc-status__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
 }

 .tb-loc-status[data-state='soon'] {
  color: color-mix(in srgb, var(--site-eyebrow, var(--site-accent)) 62%, var(--site-heading));
 }

 .tb-loc-status[data-state='closed'] {
  color: color-mix(in srgb, var(--site-heading) 72%, var(--site-bg));
 }

 .tb-loc-status[data-state='closed'] .tb-loc-status__dot {
  background: transparent;
  box-shadow: inset 0 0 0 1.5px currentColor;
 }
</style>
