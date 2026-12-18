<script setup>
 // MILK's kit: the button (Doop "Button"): Space Mono caps, square, an arrow
 // after the words. tone primary (red, one per view), outline (on the dark
 // wall), paper (paper fill on dark), ink (black, on paper cards). size md|sm.
 //
 // What it is: with `type` ('button' | 'submit') a <button>; otherwise a
 // link to `to`: a NuxtLink for a path on this site (/wear), an <a> for any
 // other safe address (safeHref), and a plain <span> when the address is
 // empty or unsafe, or the button is disabled. A link to another site opens
 // in a new tab unless `newTab` says otherwise (as a link field's
 // <key>_new_tab does). The label is `label`, the default slot, or, with
 // `data` and `field`, the block's data through TbText (typed on the canvas).
 const props = defineProps({
  tone: { type: String, default: 'primary' }, // primary | outline | paper | ink
  size: { type: String, default: 'md' }, // md | sm
  label: { type: String, default: '' },
  to: { type: String, default: '' },
  arrow: { type: Boolean, default: true },
  type: { type: String, default: null }, // 'button' | 'submit' | null (a link)
  disabled: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
  newTab: { type: Boolean, default: null },
  data: { type: Object, default: null },
  field: { type: String, default: '' },
 });

 const NuxtLink = resolveComponent('NuxtLink');
 const tone = computed(() => (['outline', 'paper', 'ink'].includes(props.tone) ? props.tone : 'primary'));
 const href = computed(() => (props.type || props.disabled ? undefined : safeHref(props.to)));
 const local = computed(() => Boolean(href.value && /^\/(?![/\\])/.test(href.value)));
 const is = computed(() => (props.type ? 'button' : !href.value ? 'span' : local.value ? NuxtLink : 'a'));
 const attrs = computed(() => {
  if (props.type) return { type: props.type, disabled: props.disabled || undefined };
  if (!href.value) return { 'aria-disabled': props.disabled ? 'true' : undefined };
  return local.value ? { to: href.value } : { href: href.value, ...tabAttrs(href.value, props.newTab) };
 });
</script>

<template>
 <component
  :is="is"
  v-bind="attrs"
  class="milk-k-button"
  :class="[`milk-k-button--${tone}`, { 'milk-k-button--sm': size === 'sm', 'milk-k-button--block': block, 'milk-k-button--disabled': disabled }]"
 >
  <TbText v-if="data && field" :data="data" :field="field" />
  <span v-else><slot>{{ label }}</slot></span>
  <svg v-if="arrow" class="milk-k-button__arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M3 12h16M13 6l6 6-6 6" /></svg>
 </component>
</template>

<style>
 .milk-k-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  margin: 0;
  padding: 16px 22px;
  border: 2px solid transparent;
  border-radius: var(--site-control-radius);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  line-height: 1;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease, color 0.12s ease;
 }

 .milk-k-button__arrow {
  flex: none;
 }

 .milk-k-button--sm {
  gap: 8px;
  padding: 10px 14px;
  font-size: var(--milk-t-label);
 }

 .milk-k-button--block {
  display: flex;
  width: 100%;
 }

 .milk-k-button--primary {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-k-button--primary:hover {
  background: var(--milk-red-hover);
  transform: translate(-3px, -3px);
  box-shadow: 3px 3px 0 var(--site-heading);
 }

 .milk-k-button--outline {
  background: transparent;
  border-color: var(--site-heading);
  color: var(--site-heading);
 }

 .milk-k-button--outline:hover {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .milk-k-button--paper {
  background: var(--milk-paper);
  color: var(--milk-paper-ink);
 }

 .milk-k-button--paper:hover {
  transform: translate(-3px, -3px);
  box-shadow: 3px 3px 0 var(--milk-red);
 }

 .milk-k-button--ink {
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-k-button--ink:hover {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-k-button--disabled,
 .milk-k-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-k-button:hover {
   transform: none;
  }
 }
</style>
