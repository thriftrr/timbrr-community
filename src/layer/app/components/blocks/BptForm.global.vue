<script setup>
 // Bar Pool Tables' form (blocks/bpt_form.js): one of the site's Forms, in the
 // pool hall's look. The form is found and drawn exactly as the Form block
 // does it (Form.global.vue): by its id in the page's forms (useTimbrrForms,
 // formNamed) and through TbForm, which steps, checks, sends and thanks. This
 // block draws nothing of the form itself; it is the frame, and it restyles
 // what TbForm draws from the outside, by TbForm's own classes.
 //
 // The frame: a section head of the block's own (TbForm is given an empty
 // heading and intro, so the form's title is its name for screen readers and
 // nothing is said twice), then the form on a sheet of white paper, like a
 // letter you fill in, or on a night-felt card with a brass inlay and a brass
 // button, for a short form. A few short lines can sit beside it.
 //
 // A phone stacks them: head, form, lines. From 900px the head and the lines
 // keep the left third and the form the right two thirds.
 //
 // In the studio's canvas the form is a picture (locked; one not yet published
 // is drawn from its draft and marked), and a block with no form says so. On
 // the site a block whose form isn't live draws nothing.
 //
 // The ground (page or night felt) is a band inside the root, not the root's
 // own tone, so the kit's page colours are still to hand for a paper sheet
 // laid on felt.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const forms = useTimbrrForms();
 const form = computed(() => formNamed(forms.value, props.data.form));
 const empty = computed(() => (props.data.form ? "This form isn't here any more. Pick another in the panel." : 'Pick a form in the panel, or make a new one.'));

 const tone = computed(() => (props.data.tone === 'felt' ? 'felt' : 'page'));
 const layout = computed(() => (props.data.layout === 'card' ? 'card' : 'felt'));

 const has = (value) => String(value ?? '').trim().length > 0;
 // On the site a line with no words is left out.
 const aside = computed(() => (props.data.aside ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || has(item.title) || has(item.text)));
 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
</script>

<template>
 <BptKitBlock v-if="form || canvas" pad="none" class="bpt-fm" :class="[`bpt-fm--${layout}`, { 'bpt-fm--solo': !hasHead && !aside.length, 'bpt-fm--nohead': !hasHead }]">
  <div class="bpt-fm-ground" :class="{ 'bpt-felt': tone === 'felt' }">
   <div class="bpt-wrap bpt-fm-lay">
    <header v-if="hasHead" class="bpt-head bpt-fm-head" data-bpt-rise>
     <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
     <h2 v-if="hasHeadline" class="bpt-h2">
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
     </h2>
     <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
    </header>

    <div class="bpt-fm-stage" data-bpt-rise :style="{ '--i': 1 }">
     <div class="bpt-fm-card" :class="layout === 'felt' ? 'bpt-felt bpt-fm-card--felt' : 'bpt-fm-card--paper'">
      <template v-if="form">
       <p v-if="canvas && form.draft" class="bpt-fm-draft">Draft form</p>
       <TbForm :form="form" heading="" intro="" :locked="Boolean(canvas)" />
      </template>
      <p v-else class="bpt-fm-empty">{{ empty }}</p>
     </div>
    </div>

    <ul v-if="aside.length" class="bpt-fm-aside" role="list">
     <li v-for="({ item, index }, at) in aside" :key="index" class="bpt-fm-line" data-bpt-rise :style="{ '--i': at + 2 }">
      <span class="bpt-fm-line__mark" aria-hidden="true"></span>
      <div class="bpt-fm-line__words">
       <TbText v-if="shows(`aside.${index}.title`, item.title)" :data="data" :field="`aside.${index}.title`" tag="p" class="bpt-fm-line__title" />
       <TbText v-if="shows(`aside.${index}.text`, item.text)" :data="data" :field="`aside.${index}.text`" tag="p" class="bpt-fm-line__text" />
      </div>
     </li>
    </ul>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 /* ── The ground and the lay ── */
 .bpt-fm-ground {
  padding-block: var(--site-space-above, var(--bpt-space)) var(--site-space-below, var(--bpt-space));
 }

 .bpt-fm-lay {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
 }

 .bpt-fm .bpt-fm-head {
  margin-bottom: 0;
 }

 .bpt-fm-stage {
  min-width: 0;
 }

 /* ── The lines beside the form: a sight, a line, a few words ── */
 .bpt-fm-aside {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0;
  padding: 22px 0 0;
  border-top: 1px solid var(--site-border);
  list-style: none;
 }

 .bpt-fm-line {
  display: flex;
  align-items: flex-start;
  gap: 16px;
 }

 .bpt-fm-line__mark {
  flex: none;
  width: 7px;
  height: 7px;
  margin-top: calc(var(--bpt-t-lg) * 0.6 - 3px);
  border-radius: 1px;
  background: var(--bpt-accent);
  transform: rotate(45deg);
 }

 .bpt-felt .bpt-fm-line__mark {
  background: var(--bpt-brass);
 }

 .bpt-fm-line__words {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
 }

 .bpt-fm-line__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--site-heading);
 }

 .bpt-fm-line__text {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--site-body);
 }

 /* ── The frame ──
    Both frames set the few colours the fields are drawn from, and repaint
    the --site-* variables TbForm reads, so whatever of the form isn't
    restyled below still lands in the frame's own colours. */
 .bpt-fm-card {
  position: relative;
  min-width: 0;
 }

 /* Paper: a white sheet, a hairline, room to write. A short rule in the
    brand's colour heads it, like a letterhead. On a felt ground the page's
    own colours come back for what's on the sheet. */
 .bpt-fm-card--paper {
  --bpt-fm-line: var(--bpt-line-strong);
  --bpt-fm-field: var(--bpt-card);
  --bpt-fm-on: var(--bpt-accent);
  --bpt-fm-on-ink: var(--bpt-accent-ink);
  --bpt-fm-quiet: var(--bpt-muted);
  --site-bg: var(--bpt-card);
  --site-surface: var(--bpt-sunk);
  --site-heading: var(--bpt-heading);
  --site-ink: var(--bpt-ink);
  --site-body: var(--bpt-body);
  --site-muted: var(--bpt-muted);
  --site-border: var(--bpt-line);
  --site-accent: var(--bpt-accent);
  --site-accent-ink: var(--bpt-accent-ink);
  padding: 28px 22px 26px;
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  box-shadow: 0 1px 0 var(--bpt-line);
  color: var(--bpt-body);
 }

 .bpt-fm-card--paper::before {
  content: '';
  display: block;
  width: 44px;
  height: 2px;
  margin-bottom: 24px;
  background: var(--bpt-accent);
 }

 /* Felt: a night-felt card (the kit's .bpt-felt paints the cloth and turns
    the accent to brass) with a brass line inlaid just inside its edge, as in
    a table's rail. */
 .bpt-fm-card--felt {
  --bpt-fm-line: color-mix(in srgb, var(--bpt-felt-ink) 44%, var(--bpt-felt));
  --bpt-fm-field: color-mix(in srgb, var(--bpt-felt-ink) 6%, var(--bpt-felt));
  --bpt-fm-on: var(--bpt-brass);
  --bpt-fm-on-ink: var(--bpt-brass-ink);
  --bpt-fm-quiet: var(--bpt-felt-muted);
  /* The brand's alert is mixed for a light page: on felt, a mistake is said in the pale amber. */
  --site-alert: var(--bpt-hold-soft);
  padding: 32px 24px 28px;
  border: 1px solid var(--bpt-felt-line);
  border-radius: calc(var(--bpt-r-card) + 6px);
 }

 .bpt-fm-card--felt::before {
  content: '';
  position: absolute;
  inset: 7px;
  border: 1px solid color-mix(in srgb, var(--bpt-brass) 46%, transparent);
  border-radius: var(--bpt-r-card);
  pointer-events: none;
 }

 /* A felt card on a felt ground: the card is the raised cloth. */
 .bpt-fm-ground.bpt-felt .bpt-fm-card--felt {
  background:
   repeating-linear-gradient(118deg, color-mix(in srgb, var(--bpt-felt-ink) 2.2%, transparent) 0 1px, transparent 1px 4px),
   var(--bpt-felt-raised);
  --bpt-fm-field: var(--bpt-felt);
 }

 /* In the studio: a form not yet published, and a block with no form. */
 .bpt-fm-draft {
  display: inline-flex;
  align-items: center;
  height: 26px;
  margin: 0 0 16px;
  padding: 0 9px;
  border: 1px solid var(--bpt-fm-line);
  border-radius: 6px;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1;
  color: var(--site-heading);
 }

 .bpt-fm-empty {
  margin: 0;
  padding: 28px 20px;
  border: 1.5px dashed var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  text-align: center;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-fm-quiet);
 }

 /* ── TbForm, restyled from the outside ──
    Every selector below is a class TbForm.vue (or TbFormEntryOption.vue, or
    site.css's .tb-button) draws. They are written under .bpt .bpt-fm-card so
    they win over TbForm's own rules whichever stylesheet loads first. */
 .bpt .bpt-fm-card .tb-form__body {
  font-family: var(--site-font-body);
 }

 .bpt .bpt-fm-card .tb-form__grid {
  gap: 20px 16px;
  margin-top: 0;
 }

 .bpt .bpt-fm-card .tb-form__progress {
  margin: 0 0 24px;
 }

 .bpt .bpt-fm-card .tb-form__bar {
  height: 3px;
  background: var(--bpt-fm-line);
 }

 .bpt .bpt-fm-card .tb-form__bar.is-done {
  background: var(--bpt-fm-on);
 }

 .bpt .bpt-fm-card .tb-form__step {
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bpt-fm-quiet);
 }

 /* Labels: 15px, bold. */
 .bpt .bpt-fm-card .tb-form__label {
  margin-bottom: 8px;
  font-size: var(--bpt-t-sm);
  font-weight: 700;
  line-height: 1.35;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__optional {
  font-size: var(--bpt-t-xs);
  font-weight: 500;
  color: var(--bpt-fm-quiet);
 }

 /* Fields: 56px tall, a 1.5px line, never under 16px type (phones zoom in on less). */
 .bpt .bpt-fm-card .tb-form__control {
  min-height: 56px;
  padding: 14px 16px;
  border: 1.5px solid var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-fm-field);
  font-size: max(16px, var(--bpt-t-base));
  font-weight: 500;
  line-height: 1.4;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__control::placeholder {
  color: var(--bpt-fm-quiet);
 }

 .bpt .bpt-fm-card .tb-form__control:hover {
  border-color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__control:focus,
 .bpt .bpt-fm-card .tb-form__drop:focus-within {
  border-color: var(--bpt-fm-on);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--bpt-fm-on) 22%, transparent);
  outline: 2px solid var(--bpt-fm-on);
  outline-offset: 1px;
 }

 .bpt .bpt-fm-card .tb-form__control[aria-invalid='true'] {
  border-color: var(--site-alert, var(--bpt-hold));
  border-width: 2px;
 }

 .bpt .bpt-fm-card .tb-form__long {
  min-height: 136px;
 }

 .bpt .bpt-fm-card .tb-form__picker select {
  padding-right: 46px;
 }

 .bpt .bpt-fm-card .tb-form__arrow {
  right: 18px;
  color: var(--site-heading);
 }

 /* Choices: big rows to press, filled when chosen. */
 .bpt .bpt-fm-card .tb-form__options {
  gap: 10px;
 }

 .bpt .bpt-fm-card .tb-form__option {
  gap: 12px;
  min-height: 56px;
  padding: 12px 16px;
  border: 1.5px solid var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-fm-field);
  font-size: max(16px, var(--bpt-t-base));
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__option:hover {
  border-color: var(--bpt-fm-on);
 }

 .bpt .bpt-fm-card .tb-form__option:focus-within {
  outline: 2px solid var(--bpt-fm-on);
  outline-offset: 2px;
 }

 .bpt .bpt-fm-card .tb-form__option.is-on,
 .bpt .bpt-fm-card .tb-form__option:has(.tb-form__tick:checked) {
  border-color: var(--bpt-fm-on);
  background: var(--bpt-fm-on);
  color: var(--bpt-fm-on-ink);
 }

 .bpt .bpt-fm-card .tb-form__tick {
  width: 20px;
  height: 20px;
  accent-color: var(--bpt-fm-on);
 }

 /* On a filled row the tick is drawn in the row's ink. */
 .bpt .bpt-fm-card .tb-form__option.is-on .tb-form__tick,
 .bpt .bpt-fm-card .tb-form__option:has(.tb-form__tick:checked) .tb-form__tick {
  accent-color: var(--bpt-fm-on-ink);
 }

 .bpt .bpt-fm-card .tb-form__price {
  font-size: var(--bpt-t-sm);
  font-weight: 700;
  color: var(--bpt-fm-quiet);
 }

 .bpt .bpt-fm-card .tb-form__option.is-on .tb-form__price,
 .bpt .bpt-fm-card .tb-form__option:has(.tb-form__tick:checked) .tb-form__price {
  color: inherit;
 }

 /* Choices from a collection (TbFormEntryOption): the same line and corners. */
 .bpt .bpt-fm-card .tb-form-card {
  border: 1.5px solid var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-fm-field);
 }

 .bpt .bpt-fm-card .tb-form-card:hover {
  border-color: var(--bpt-fm-on);
 }

 .bpt .bpt-fm-card .tb-form-card.is-on {
  border-color: var(--bpt-fm-on);
  background: color-mix(in srgb, var(--bpt-fm-on) 14%, var(--bpt-fm-field));
  box-shadow: inset 0 0 0 1px var(--bpt-fm-on);
 }

 .bpt .bpt-fm-card .tb-form__consent-row {
  gap: 12px;
  font-size: var(--bpt-t-sm);
  font-weight: 500;
  line-height: 1.5;
  color: var(--site-body);
 }

 .bpt .bpt-fm-card .tb-form__drop {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 56px;
  padding: 14px 16px;
  border: 1.5px dashed var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-fm-field);
 }

 .bpt .bpt-fm-card .tb-form__total {
  border-radius: var(--bpt-r-thumb);
  background: color-mix(in srgb, var(--bpt-fm-on) 12%, var(--bpt-fm-field));
  font-family: var(--site-font-display);
  font-size: var(--bpt-t-xl);
  font-weight: var(--site-heading-weight);
  font-variant-numeric: lining-nums;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__help,
 .bpt .bpt-fm-card .tb-form__saved {
  font-size: calc(14 * var(--bpt-u));
  font-weight: 500;
  color: var(--bpt-fm-quiet);
 }

 /* A mistake: bold, with a sight before it. */
 .bpt .bpt-fm-card .tb-form__error {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-top: 8px;
  font-size: calc(14 * var(--bpt-u));
  font-weight: 700;
  line-height: 1.4;
 }

 .bpt .bpt-fm-card .tb-form__error::before {
  content: '';
  flex: none;
  width: 6px;
  height: 6px;
  margin-left: 2px;
  border-radius: 1px;
  background: currentColor;
  transform: translateY(-1px) rotate(45deg);
 }

 .bpt .bpt-fm-card .tb-form__field--alert {
  border-width: 1.5px;
  border-radius: calc(var(--bpt-r-thumb) + 4px);
 }

 /* "N things to fix": a note with a rule down its side. */
 .bpt .bpt-fm-card .tb-form__summary {
  margin: 0 0 24px;
  padding: 16px 18px;
  border-left: 3px solid var(--site-alert, var(--bpt-hold));
  border-radius: 4px var(--bpt-r-thumb) var(--bpt-r-thumb) 4px;
  font-size: var(--bpt-t-sm);
 }

 .bpt .bpt-fm-card--felt .tb-form__summary {
  background: color-mix(in srgb, var(--bpt-hold-soft) 12%, var(--bpt-felt));
  color: var(--bpt-hold-soft);
 }

 .bpt .bpt-fm-card .tb-form__summary-title {
  font-weight: 800;
 }

 /* What an earlier visit left. */
 .bpt .bpt-fm-card .tb-form__kept {
  margin-bottom: 24px;
  padding: 16px 18px;
  border: 1px solid var(--bpt-fm-line);
  border-radius: var(--bpt-r-thumb);
  background: color-mix(in srgb, var(--bpt-fm-on) 9%, var(--bpt-fm-field));
 }

 .bpt .bpt-fm-card .tb-form__kept-title {
  font-weight: 700;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__kept-note {
  font-size: calc(14 * var(--bpt-u));
  color: var(--bpt-fm-quiet);
 }

 .bpt .bpt-fm-card .tb-form__link {
  min-height: 44px;
  font-weight: 700;
  color: var(--site-heading);
  text-underline-offset: 4px;
 }

 /* Send: one button the full width of the form, 52px tall: the brand's
    colour on paper, brass on felt. Back, on a form with steps, keeps its
    own width beside it. */
 .bpt .bpt-fm-card .tb-form__actions {
  gap: 12px;
  margin-top: 28px;
 }

 .bpt .bpt-fm-card .tb-form__submit,
 .bpt .bpt-fm-card .tb-form__back,
 .bpt .bpt-fm-card .tb-form__retry,
 .bpt .bpt-fm-card .tb-form__kept .tb-button {
  justify-content: center;
  min-height: 52px;
  padding: 0 24px;
  border-radius: var(--bpt-r-control);
  font-size: var(--bpt-t-base);
  font-weight: 700;
  line-height: 1;
 }

 .bpt .bpt-fm-card .tb-form__submit {
  flex: 1 1 12rem;
  border-color: var(--bpt-fm-on);
  background-color: var(--bpt-fm-on);
  color: var(--bpt-fm-on-ink);
 }

 .bpt .bpt-fm-card .tb-form__kept .tb-button {
  min-height: 44px;
  border-color: var(--bpt-fm-on);
  background-color: var(--bpt-fm-on);
  color: var(--bpt-fm-on-ink);
 }

 .bpt .bpt-fm-card .tb-form__back,
 .bpt .bpt-fm-card .tb-form__retry {
  flex: 0 0 auto;
  border-color: var(--bpt-fm-line);
  background-color: transparent;
  color: var(--site-heading);
 }

 .bpt .bpt-fm-card .tb-form__submit:disabled {
  opacity: 0.6;
 }

 .bpt .bpt-fm-card--felt .tb-button:focus-visible,
 .bpt .bpt-fm-card--felt .tb-form__link:focus-visible,
 .bpt .bpt-fm-card--felt a:focus-visible {
  outline-color: var(--bpt-brass);
 }

 /* Sent: the thank-you, as the closing line of a letter. Its first line in
    display type under a short rule, the rest as written. */
 .bpt .bpt-fm-card .tb-form__sent {
  font-size: var(--bpt-t-base);
  font-weight: 500;
  line-height: 1.55;
  color: var(--site-body);
 }

 .bpt .bpt-fm-card .tb-form__sent:focus {
  outline: none;
 }

 .bpt .bpt-fm-card--felt .tb-form__sent::before {
  content: '';
  display: block;
  width: 44px;
  height: 2px;
  margin-bottom: 22px;
  background: var(--bpt-brass);
 }

 .bpt .bpt-fm-card .tb-form__sent p {
  margin: 0;
  max-width: 46ch;
  text-wrap: pretty;
 }

 .bpt .bpt-fm-card .tb-form__sent p + p {
  margin-top: 10px;
 }

 .bpt .bpt-fm-card .tb-form__sent p:first-child {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--site-heading);
  text-wrap: balance;
 }

 .bpt .bpt-fm-card .tb-form__sent a {
  color: var(--bpt-fm-on);
  font-weight: 700;
  text-underline-offset: 4px;
 }

 .bpt .bpt-fm-card--paper .tb-form__sent a {
  color: var(--bpt-accent);
 }

 /* ── With room: the head (and the lines) on the left third, the form on
    the right two thirds ── */
 @media (min-width: 640px) {
  .bpt-fm-card--paper {
   padding: 40px 40px 36px;
  }

  .bpt-fm-card--felt {
   padding: 44px 40px 40px;
  }

  .bpt-fm-card--felt::before {
   inset: 9px;
  }
 }

 @media (min-width: 900px) {
  .bpt-fm-lay {
   grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
   grid-template-rows: auto 1fr;
   grid-template-areas:
    'head form'
    'aside form';
   align-items: start;
   gap: 32px clamp(40px, 6vw, 88px);
  }

  .bpt-fm-head {
   grid-area: head;
  }

  .bpt-fm-stage {
   grid-area: form;
  }

  .bpt-fm-aside {
   grid-area: aside;
  }

  /* No head: the lines start level with the form. */
  .bpt-fm--nohead .bpt-fm-lay {
   grid-template-rows: auto;
   grid-template-areas: 'aside form';
  }

  .bpt-fm--nohead .bpt-fm-aside {
   padding-top: 0;
   border-top: 0;
  }

  /* Nothing beside it: the form alone, at a width a form reads well. */
  .bpt-fm--solo .bpt-fm-lay {
   grid-template-columns: minmax(0, 760px);
   grid-template-rows: auto;
   grid-template-areas: 'form';
  }

  .bpt-fm-card--paper {
   padding: 48px 48px 44px;
  }

  .bpt-fm-card--paper::before {
   margin-bottom: 28px;
  }
 }
</style>
