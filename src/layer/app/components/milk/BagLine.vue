<script>
 // The design's bag (Send order, the drawer, the order ticket) on the canvas,
 // where the visitor's own bag is empty: LUCI Hoodie and the bleach-drip
 // jacket, as in frames SrnFewHmSj, _LwfnDNi-z and Ot8Ramg3Im. Lines in the
 // store's shape (milkLine, app/utils/milk-bag.js).
 export function milkSampleLines() {
  return [
   { key: 'luci-hoodie|black|size-l', id: 'luci-hoodie', name: 'LUCI Hoodie', option: 'Black · Size L', qty: 1, price: 65, kind: 'hoodie', one: false, digital: false, thumb: null, art: { kind: 'hoodie', tone: 'paper', print: 'LUCI' }, to: '/wear/luci-hoodie' },
   { key: 'bleach-drip-work-jacket|1-of-1|fits-l', id: 'bleach-drip-work-jacket', name: 'Bleach-drip work jacket', option: '1 of 1 · fits L', qty: 1, price: 140, kind: 'oneoff', one: true, digital: false, thumb: null, art: { kind: 'hoodie', tone: 'red', print: '' }, to: '/wear/bleach-drip-work-jacket', short: 'jacket' },
  ];
 }
</script>

<script setup>
 // MILK (LUCI): one line of the bag (Doop "Bag line"): a 76px thumbnail (the
 // line's photo, or its stand-in drawing), the name in caps, the option and
 // the quantity typed under it, and the line's price (price × qty) on the
 // right. tone dark is the drawer's, paper the order ticket's. `removable`
 // adds a small typed Remove under the quantity (the drawer: it isn't drawn
 // in the frame, but the bag can't be emptied without it).
 const props = defineProps({
  line: { type: Object, required: true },
  tone: { type: String, default: 'dark' }, // dark | paper
  removable: { type: Boolean, default: false },
  removeLabel: { type: String, default: 'Put it back' },
  oneLabel: { type: String, default: 'Only one' },
  qtyLabel: { type: String, default: 'Qty' },
 });
 defineEmits(['remove']);

 const KINDS = { tee: 'tee', hoodie: 'hoodie', oneoff: 'jacket', original: 'painting', print: 'painting', sticker: 'face', beat: 'waves', tape: 'cover', other: 'painting' };
 const art = computed(() => ({
  kind: props.line.art?.kind || KINDS[props.line.kind] || 'painting',
  tone: props.line.art?.tone || 'paper',
  print: props.line.art?.print || '',
 }));
 const qty = computed(() => (props.line.one ? props.oneLabel : `${props.qtyLabel} ${props.line.qty}`));
 const price = computed(() => milkMoney((Number(props.line.price) || 0) * (Number(props.line.qty) || 0)));
</script>

<template>
 <div class="milk-bagline" :class="`milk-bagline--${tone === 'paper' ? 'paper' : 'dark'}`">
  <div class="milk-bagline__thumb">
   <MilkKitArt :image="line.thumb" :kind="art.kind" :tone="art.tone" :print="art.print" ratio="1x1" sizes="76px" :alt="line.name" />
  </div>
  <div class="milk-bagline__text">
   <b class="milk-bagline__name">{{ line.name }}</b>
   <span v-if="line.option" class="milk-bagline__note">{{ line.option }}</span>
   <span class="milk-bagline__note">{{ qty }}</span>
   <button v-if="removable" type="button" class="milk-bagline__remove" :aria-label="`${removeLabel}: ${line.name}`" @click="$emit('remove', line)">{{ removeLabel }}</button>
  </div>
  <span class="milk-bagline__price">{{ price }}</span>
 </div>
</template>

<style>
 .milk-bagline {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: start;
  width: 100%;
  padding: 16px 0;
  border-bottom: 1px solid var(--site-border);
  color: var(--site-ink);
 }

 .milk-bagline__thumb {
  width: 76px;
 }

 /* The stand-in's printed word is sized for a flyer: scaled to the thumb. */
 .milk-bagline__thumb .milk-k-art__print {
  font-size: calc(13 * var(--milk-u));
 }

 .milk-bagline__text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
 }

 .milk-bagline__name {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(18px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
  overflow-wrap: break-word;
 }

 .milk-bagline__note {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-bagline__price {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-heading);
 }

 .milk-bagline__remove {
  margin: 2px 0 0;
  padding: 0;
  min-height: 24px;
  border: 0;
  background: none;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--site-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
 }

 .milk-bagline__remove:hover {
  color: var(--milk-red-text);
 }

 .milk-bagline--paper {
  border-bottom-color: var(--milk-paper-line);
 }

 .milk-bagline--paper .milk-bagline__name,
 .milk-bagline--paper .milk-bagline__price {
  color: var(--milk-paper-ink);
 }

 .milk-bagline--paper .milk-bagline__note {
  color: var(--milk-paper-muted);
 }

 @media (max-width: 600px) {
  .milk-bagline__remove {
   min-height: 44px;
  }
 }
</style>
