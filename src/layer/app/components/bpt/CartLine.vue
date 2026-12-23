<script setup>
 // Bar Pool Tables: one line of the cart (a line in the store's shape,
 // app/utils/bpt-cart.js). A table has its photo in a small matted well, its
 // name (a link to its page when it has one), its number under it and its
 // price on the right in the display face. An extra has a rail sight where
 // the photo would be and its price words in ordinary type: "Included",
 // "Price from Randy", "+ $50".
 //
 // `removable` adds a quiet Remove under the words. The line takes nothing
 // out itself: it emits `remove` with the line, and whoever draws it calls
 // bptCartRemove(line.key). Drawn inside any bpt block (it reads the kit's
 // --bpt-* variables), on the page's ground or on night felt.
 const props = defineProps({
  line: { type: Object, required: true },
  removable: { type: Boolean, default: false },
  removeLabel: { type: String, default: 'Remove' },
 });
 defineEmits(['remove']);

 const NuxtLink = resolveComponent('NuxtLink');
 const table = computed(() => props.line.kind !== 'extra');
 const src = computed(() => safeSrc(props.line.thumb?.src));
 const to = computed(() => {
  const href = safeHref(props.line.to);
  return href && /^\/(?![/\\])/.test(href) ? href : '';
 });
 const price = computed(() => props.line.priceText || (props.line.priceMode === 'set' ? bptCartMoney(props.line.price) : ''));
</script>

<template>
 <div class="bpt-cline" :class="[table ? 'bpt-cline--table' : 'bpt-cline--extra', `bpt-cline--${line.priceMode === 'set' ? 'set' : 'said'}`]">
  <span v-if="table" class="bpt-cline__thumb">
   <img v-if="src" :src="src" :alt="line.thumb.alt || ''" width="64" height="48" loading="lazy" decoding="async" />
  </span>
  <span v-else class="bpt-cline__mark" aria-hidden="true"></span>
  <div class="bpt-cline__words">
   <component :is="to ? NuxtLink : 'span'" :to="to || undefined" class="bpt-cline__name">{{ line.name }}</component>
   <span v-if="line.detail" class="bpt-cline__detail">{{ line.detail }}</span>
   <span v-if="price && line.priceMode !== 'set'" class="bpt-cline__price">{{ price }}</span>
   <button v-if="removable" type="button" class="bpt-cline__remove" :aria-label="`${removeLabel}: ${line.name}`" @click="$emit('remove', line)">{{ removeLabel }}</button>
  </div>
  <span v-if="price && line.priceMode === 'set'" class="bpt-cline__price">{{ price }}</span>
 </div>
</template>

<style>
 .bpt-cline {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 4px 16px;
  width: 100%;
  padding: 18px 0;
  border-bottom: 1px solid var(--site-border);
 }

 /* The photo: a 4:3 print in a thin mat (the kit's well, small). */
 .bpt-cline__thumb {
  display: block;
  width: 74px;
  padding: 4px;
  border: 1px solid var(--site-border);
  border-radius: calc(var(--bpt-r-thumb) + 4px);
  background: var(--bpt-card);
 }

 .bpt-felt .bpt-cline__thumb {
  background: var(--bpt-felt-raised);
 }

 .bpt-cline__thumb::before {
  content: '';
  display: block;
  aspect-ratio: 4 / 3;
  border-radius: var(--bpt-r-thumb);
  background: var(--site-surface);
 }

 .bpt-cline__thumb:has(img)::before {
  content: none;
 }

 .bpt-cline__thumb img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--bpt-r-thumb);
 }

 /* An extra: a rail sight where the photo would be. */
 .bpt-cline__mark {
  width: 7px;
  height: 7px;
  margin: calc(var(--bpt-t-base) * 0.7 - 3px) 4px 0 2px;
  border-radius: 1px;
  background: var(--bpt-accent);
  transform: rotate(45deg);
 }

 .bpt-felt .bpt-cline__mark {
  background: var(--bpt-brass);
 }

 .bpt-cline__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
 }

 .bpt-cline__name {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--site-heading);
  text-decoration: none;
  overflow-wrap: anywhere;
 }

 a.bpt-cline__name:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .bpt-cline--extra .bpt-cline__name {
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  letter-spacing: 0;
 }

 .bpt-cline__detail {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--site-muted);
 }

 /* Remove: quiet words, a full 44px to press. */
 .bpt-cline__remove {
  min-height: 44px;
  margin: 0 0 -12px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 600;
  font-size: var(--bpt-t-sm);
  color: var(--site-muted);
  text-decoration: underline;
  text-decoration-color: var(--site-border);
  text-underline-offset: 4px;
  cursor: pointer;
 }

 .bpt-cline__remove:hover {
  color: var(--site-heading);
  text-decoration-color: currentColor;
 }

 /* A set price is a numeral in the display face; "Included" and "Price from
    Randy" are said in ordinary type. */
 .bpt-cline__price {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  font-variant-numeric: lining-nums;
  line-height: 1.2;
  color: var(--site-heading);
  white-space: nowrap;
 }

 .bpt-cline--extra .bpt-cline__price {
  font-size: var(--bpt-t-base);
  line-height: 1.4;
 }

 /* Said prices can run long ("Included with a deposit today"): they sit under
    the words, not squeezed beside them. */
 .bpt-cline--said .bpt-cline__price {
  grid-column: 2 / -1;
  font-family: var(--site-font-body);
  font-weight: 600;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-accent);
  white-space: normal;
 }

 .bpt-felt .bpt-cline--said .bpt-cline__price {
  color: var(--bpt-brass);
 }
</style>
