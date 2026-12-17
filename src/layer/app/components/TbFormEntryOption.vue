<script setup>
 // One choice of a From a collection question drawn as the card its owner
 // designed (TIM-121; the studio's docs/forms.md): `layout` row (a thumbnail
 // beside the words), tile (a big photo over them) or compact (a chip). The
 // card is the label of a real radio or checkbox, so it's picked with a tap,
 // the keyboard or a screen reader like any other choice. A fixed extra
 // ("Not sure yet") has no card and draws as a plain dashed choice. A choice
 // the studio said had gone at send (it sold, or was taken down) stays where
 // it was, struck through and switched off, so the visitor sees why.
 const props = defineProps({
  option: { type: Object, required: true },
  kind: { type: String, default: 'radio' }, // radio | checkbox
  layout: { type: String, default: 'row' }, // row | tile | compact
  name: { type: String, required: true },
  checked: { type: Boolean, default: false },
  gone: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
 });
 const emit = defineEmits(['pick']);
 const card = computed(() => (props.option.x ? null : (props.option.c ?? null)));
 const sizes = computed(() => (props.layout === 'tile' ? '(min-width: 720px) 240px, 50vw' : '96px'));
</script>

<template>
 <label
  class="tb-form-card"
  :class="[card ? `tb-form-card--${layout}` : 'tb-form-card--plain', { 'is-on': checked && !gone, 'is-gone': gone, 'is-extra': option.x }]"
 >
  <span v-if="card && layout !== 'compact'" class="tb-form-card__art" aria-hidden="true">
   <TbImage :image="card.img" :ratio="layout === 'tile' ? '4 / 3' : '5 / 4'" :sizes="sizes" />
  </span>
  <span v-else-if="card" class="tb-form-card__dot" aria-hidden="true">
   <TbImage :image="card.img" ratio="1 / 1" sizes="64px" />
  </span>
  <span class="tb-form-card__words">
   <span class="tb-form-card__title">{{ card?.title || option.l }}</span>
   <span v-if="card?.line" class="tb-form-card__line">{{ card.line }}</span>
   <span v-if="card?.meta && layout !== 'compact'" class="tb-form-card__meta">{{ card.meta }}</span>
  </span>
  <span v-if="gone" class="tb-form-card__gone">Gone</span>
  <input
   v-else
   :type="kind"
   :name="name"
   :value="option.l"
   :checked="checked"
   :aria-invalid="invalid || undefined"
   class="tb-form__tick tb-form-card__tick"
   @change="emit('pick', option.l)"
  />
 </label>
</template>

<style>
 .tb-form-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  border: 1px solid var(--site-border);
  border-radius: var(--site-control-radius);
  padding: 8px 14px 8px 8px;
  background: var(--site-bg);
  color: var(--site-heading);
  cursor: pointer;
  transition:
   border-color 120ms ease,
   background-color 120ms ease;
 }

 .tb-form-card:hover {
  border-color: var(--site-muted);
 }

 .tb-form-card:focus-within {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 /* Picked: a 1px accent border and a tint, all the way round. */
 .tb-form-card.is-on {
  border-color: var(--site-accent);
  background: color-mix(in srgb, var(--site-accent) 9%, var(--site-bg));
 }

 .tb-form-card--plain {
  padding: 12px 14px;
 }

 .tb-form-card.is-extra {
  border-style: dashed;
 }

 .tb-form-card__art {
  flex: none;
  width: 84px;
  overflow: hidden;
  border-radius: calc(var(--site-control-radius) * 0.75);
 }

 .tb-form-card__art .tb-image,
 .tb-form-card__dot .tb-image {
  margin: 0;
 }

 .tb-form-card__words {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
 }

 .tb-form-card__title {
  font-family: var(--site-font-display);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--site-heading);
  overflow-wrap: anywhere;
 }

 .tb-form-card--plain .tb-form-card__title {
  font-family: inherit;
  font-size: 16px;
  font-weight: 600;
 }

 .tb-form-card__line {
  font-size: 15px;
  line-height: 1.4;
  color: var(--site-body);
 }

 .tb-form-card__meta {
  font-family: var(--site-font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .tb-form-card__tick {
  width: 22px;
  height: 22px;
 }

 /* A tile: the photo across the top, the tick on it. */
 .tb-form-card--tile {
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  overflow: hidden;
  padding: 0;
 }

 .tb-form-card--tile .tb-form-card__art {
  width: 100%;
  border-radius: 0;
 }

 .tb-form-card--tile .tb-form-card__words {
  padding: 12px 14px 14px;
 }

 .tb-form-card--tile .tb-form-card__tick,
 .tb-form-card--tile .tb-form-card__gone {
  position: absolute;
  top: 10px;
  right: 10px;
 }

 .tb-form-card--tile .tb-form-card__tick {
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--site-bg);
  background: var(--site-bg);
 }

 /* A compact chip: a round thumbnail, the title and its line, wrapping. */
 .tb-form-card--compact {
  display: inline-flex;
  gap: 10px;
  border-radius: 999px;
  padding: 5px 14px 5px 5px;
 }

 .tb-form-card__dot {
  flex: none;
  width: 38px;
  overflow: hidden;
  border-radius: 50%;
 }

 .tb-form-card--compact .tb-form-card__words {
  display: flex;
  align-items: baseline;
  gap: 8px;
 }

 .tb-form-card--compact .tb-form-card__title {
  font-size: 15px;
 }

 .tb-form-card--compact .tb-form-card__line {
  font-family: var(--site-font-mono);
  font-size: 12px;
  color: var(--site-muted);
 }

 /* Gone at send: struck through and switched off, with the reason on it. */
 .tb-form-card.is-gone {
  border-color: var(--site-alert, #a2463a);
  background: color-mix(in srgb, var(--site-alert, #a2463a) 8%, var(--site-bg));
  cursor: not-allowed;
 }

 .tb-form-card.is-gone .tb-form-card__title {
  text-decoration: line-through;
  color: var(--site-muted);
 }

 .tb-form-card.is-gone .tb-form-card__art,
 .tb-form-card.is-gone .tb-form-card__dot {
  filter: grayscale(1);
  opacity: 0.6;
 }

 .tb-form-card__gone {
  flex: none;
  border: 1px solid var(--site-alert, #a2463a);
  border-radius: 999px;
  padding: 2px 10px;
  background: var(--site-bg);
  font-family: var(--site-font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-alert, #a2463a);
 }

 @media (max-width: 480px) {
  .tb-form-card__art {
   width: 72px;
  }
 }
</style>
