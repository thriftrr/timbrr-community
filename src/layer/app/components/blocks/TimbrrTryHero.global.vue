<script setup>
 // timbrr.app's opener with a website address field (blocks/timbrr_try_hero.js):
 // the Hero, with the field and "See my site" where its buttons go. A GET
 // form to the studio's try page, so the address arrives as `?url=` and the
 // page starts by itself; it never calls anything here, and works without
 // JavaScript. On the studio's canvas it doesn't go anywhere, so a click
 // selects the block or its words.

 // The studio's "See your site on Timbrr" page (its docs/try-your-site.md):
 // it reads ?url=, fills the field in and starts after a 3-second countdown
 // once the person check passes. Fixed, not a field: nothing else reads it so.
 const TRY_PATH = '/forestrr/start/try';

 defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const id = useId();
 const linkHref = (to) => safeHref(to);
</script>

<template>
 <BlocksHero :data="data">
  <template #action>
   <form class="tb-try" :action="TRY_PATH" method="get" @submit="canvas && $event.preventDefault()">
    <div class="tb-try__row">
     <label :for="`${id}-url`" class="tb-try__sr">{{ data.field_label || 'Your website address' }}</label>
     <span class="tb-try__field">
      <svg class="tb-try__globe" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
      <input :id="`${id}-url`" class="tb-try__input" name="url" type="text" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" maxlength="2000" required :placeholder="data.placeholder" :readonly="Boolean(canvas)" />
     </span>
     <button type="submit" class="tb-button tb-button--solid tb-try__go">
      <TbText :data="data" field="button_label" tag="span" />
     </button>
    </div>
    <p v-if="shows('link_lead', data.link_lead) || (shows('link_label', data.link_label) && linkHref(data.link_to))" class="tb-try__more">
     <TbText v-if="shows('link_lead', data.link_lead)" :data="data" field="link_lead" tag="span" />
     {{ ' ' }}
     <a v-if="shows('link_label', data.link_label) && linkHref(data.link_to)" :href="canvas ? undefined : linkHref(data.link_to)" class="tb-try__link">
      <TbText :data="data" field="link_label" tag="span" />
     </a>
    </p>
   </form>
  </template>
 </BlocksHero>
</template>

<style>
 .tb-try {
  margin-top: 26px;
  max-width: 34em;
 }

 .tb-hero--centered .tb-try {
  margin-inline: auto;
 }

 .tb-try__row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .tb-try__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }

 .tb-try__field {
  flex: 1 1 220px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 14px;
  border: 1px solid color-mix(in srgb, var(--site-ink) 45%, transparent);
  border-radius: calc(var(--site-control-radius) + 2px);
  background: var(--site-bg);
  color: var(--site-muted);
 }

 .tb-try__field:focus-within {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 .tb-try__globe {
  flex: none;
 }

 .tb-try__input {
  flex: 1;
  min-width: 0;
  height: 50px;
  border: 0;
  background: transparent;
  color: var(--site-ink);
  font: inherit;
  font-size: 16px;
  outline: none;
 }

 .tb-try__input::placeholder {
  color: var(--site-muted);
 }

 .tb-try .tb-try__go {
  justify-content: center;
  min-height: 52px;
  padding-inline: 20px;
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
 }

 .tb-try__more {
  margin: 10px 0 0;
  font-size: 13.5px;
  color: var(--site-body);
 }

 .tb-try__link {
  display: inline-block;
  padding-block: 12px;
  margin-block: -12px;
  color: var(--site-accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 /* Full bleed: the field stays light on the dark wash. */
 .tb-hero--bleed .tb-try__field {
  background: var(--site-dark-ink);
  color: var(--site-dark);
 }

 .tb-hero--bleed .tb-try__input {
  color: var(--site-dark);
 }

 @media (max-width: 520px) {
  .tb-try .tb-try__go {
   flex: 1 1 100%;
  }
 }
</style>
