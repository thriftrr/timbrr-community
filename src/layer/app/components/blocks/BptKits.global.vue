<script setup>
 // Play kits, good, better, best. Each kit is a card: a numbered pool ball
 // (the kit's .bpt-ball[data-ball], its real colour) beside the rank, the
 // name in the display font, a line ("Everything in Base, plus:"), a
 // checklist with the chalk tick of the Checklist block, and a button at the
 // foot. The featured kit is night felt with a brass edge and a brass
 // button; the others are white cards with the green button.
 //
 // It measures itself, not the window: from about 820px of room the kits sit
 // side by side (up to four), all one height, the buttons level along the
 // bottom. Narrower, and in a Split's column, they stack.
 //
 // A price shows only when one is typed. On the site a kit with no name and
 // nothing in it isn't drawn (the canvas keeps it, to type into).
 //
 // Motion (the kit's, KitBlock.vue § Motion): the cards rise one after
 // another, each ball pops as its card lands; none with less motion.

 const props = defineProps({ data: { type: Object, required: true } });
 // One thing per line; empty lines are dropped.
 const checkLines = (lines) => String(lines ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
 const shows = useFieldShown();
 const canvas = useCanvas();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const kits = computed(() =>
  (props.data.kits ?? []).flatMap((item, index) => {
   const rows = checkLines(item.items);
   return canvas || rows.length || hasWords(item.name) ? [{ item, index, rows, href: safeHref(item.button_to) }] : [];
  }),
 );
 const ballOf = (item) => Math.min(8, Math.max(1, Number(item.ball) || 1));
 const hasHead = computed(() => ['tagline', 'headline', 'headline_em', 'lede'].some((key) => shows(key, props.data[key])));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-kt-block">
  <div class="bpt-kt-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div v-if="hasHead" class="bpt-head bpt-kt-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </h2>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
   </div>

   <ul v-if="kits.length" class="bpt-kt" role="list" :style="{ '--bpt-kt-n': Math.min(kits.length, 4) }">
    <li v-for="({ item, index, rows, href }, at) in kits" :key="index" class="bpt-kt-card" :class="{ 'bpt-kt-card--on': item.featured }" data-motion-item data-bpt-rise :style="{ '--i': at * 2 }">
     <div class="bpt-kt-top">
      <span class="bpt-ball bpt-kt-ball" :data-ball="ballOf(item)" aria-hidden="true" data-bpt-pop :style="{ '--i': at * 2 + 2 }"
       ><span>{{ ballOf(item) }}</span></span
      >
      <TbText v-if="shows(`kits.${index}.rank`, item.rank)" :data="data" :field="`kits.${index}.rank`" tag="p" class="bpt-eb bpt-kt-rank" />
     </div>
     <TbText v-if="shows(`kits.${index}.name`, item.name)" :data="data" :field="`kits.${index}.name`" tag="h3" class="bpt-kt-name" />
     <TbText v-if="shows(`kits.${index}.price`, item.price)" :data="data" :field="`kits.${index}.price`" tag="p" class="bpt-kt-price" />
     <TbText v-if="shows(`kits.${index}.line`, item.line)" :data="data" :field="`kits.${index}.line`" tag="p" class="bpt-kt-line" />
     <ul v-if="rows.length" class="bpt-kt-l" role="list">
      <li v-for="(row, n) in rows" :key="n">
       <svg class="bpt-kt-tick" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <path class="bpt-kt-dust" d="M4.9 13.4c1.6 1 3.2 2.8 4.6 5.3 2.3-5.3 5.8-9.6 10.9-13" />
        <path d="M4 12.6c1.7 1 3.4 2.9 4.9 5.6C11.3 12.4 14.9 8 20.2 4.6" />
       </svg>
       <span>{{ row }}</span>
      </li>
     </ul>
     <p v-else-if="canvas" class="bpt-kt-hint">Type what’s in this kit in the panel, one thing per line.</p>
     <div v-if="shows(`kits.${index}.button_label`, item.button_label)" class="bpt-kt-foot">
      <a :href="href" v-bind="tabAttrs(href, item.button_to_new_tab)" class="bpt-btn bpt-btn--wide" :class="{ 'bpt-btn--brass': item.featured }"><TbText :data="data" :field="`kits.${index}.button_label`" /></a>
     </div>
    </li>
   </ul>
   <p v-else-if="canvas" class="bpt-kt-hint">Add a kit in the panel.</p>

   <TbText v-if="shows('note', data.note)" :data="data" field="note" tag="p" class="bpt-kt-note" />
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-kt-wrap {
  container: bpt-kt / inline-size;
 }

 .bpt-kt {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 /* ── A card ── */
 .bpt-kt-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 24px 22px 22px;
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-card);
  background: var(--bpt-card);
  color: var(--bpt-body);
 }

 .bpt-kt-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 4px;
 }

 .bpt-kt-ball {
  width: 40px;
  height: 40px;
 }

 .bpt-kt-ball > span {
  width: 22px;
  height: 22px;
  font-size: 14px;
 }

 .bpt-kt-name {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--bpt-heading);
 }

 .bpt-kt-price {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-lg);
  color: var(--bpt-heading);
 }

 .bpt-kt-line {
  margin: 0;
  font-weight: 600;
  font-size: var(--bpt-t-base);
  line-height: 1.45;
  color: var(--bpt-body);
 }

 .bpt-kt-l {
  display: flex;
  flex-direction: column;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-kt-l li {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  column-gap: 11px;
  align-items: start;
  padding: 11px 0;
  border-bottom: 1px solid var(--bpt-line);
  font-weight: 600;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-ink);
  overflow-wrap: anywhere;
 }

 .bpt-kt-tick {
  display: block;
  margin-top: calc((1.4em - 20px) / 2);
  color: var(--bpt-accent);
  stroke-width: 2.5;
 }

 .bpt-kt-dust {
  stroke-width: 1.4;
  opacity: 0.34;
 }

 /* The button sits at the foot, level across the row. */
 .bpt-kt-foot {
  margin-top: auto;
  padding-top: 14px;
 }

 .bpt-kt-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 .bpt-kt-note {
  margin: 20px 0 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 /* ── The featured kit: night felt, a brass edge ── */
 .bpt-kt-card--on {
  border: 2px solid var(--bpt-brass);
  background:
   radial-gradient(120% 70% at 50% -12%, color-mix(in srgb, var(--bpt-felt-ink) 11%, transparent), transparent 62%),
   repeating-linear-gradient(118deg, color-mix(in srgb, var(--bpt-felt-ink) 2.2%, transparent) 0 1px, transparent 1px 4px),
   var(--bpt-felt);
  color: var(--bpt-felt-muted);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--bpt-brass) 22%, transparent);
 }

 .bpt-kt-card--on .bpt-kt-rank {
  color: var(--bpt-brass);
 }

 .bpt-kt-card--on .bpt-kt-name,
 .bpt-kt-card--on .bpt-kt-price {
  color: var(--bpt-felt-ink);
 }

 .bpt-kt-card--on .bpt-kt-line {
  color: var(--bpt-felt-muted);
 }

 .bpt-kt-card--on .bpt-kt-l,
 .bpt-kt-card--on .bpt-kt-l li {
  border-color: var(--bpt-felt-line);
 }

 .bpt-kt-card--on .bpt-kt-l li {
  color: var(--bpt-felt-ink);
 }

 .bpt-kt-card--on .bpt-kt-tick {
  color: var(--bpt-brass);
 }

 /* On a felt band every card stays readable: the plain ones lift a shade. */
 .bpt-felt .bpt-kt-card:not(.bpt-kt-card--on) {
  border-color: var(--bpt-felt-line);
  background: var(--bpt-felt-raised);
  color: var(--bpt-felt-muted);
 }

 .bpt-felt .bpt-kt-card:not(.bpt-kt-card--on) .bpt-kt-name,
 .bpt-felt .bpt-kt-card:not(.bpt-kt-card--on) .bpt-kt-l li {
  color: var(--bpt-felt-ink);
 }

 .bpt-felt .bpt-kt-card:not(.bpt-kt-card--on) .bpt-kt-l,
 .bpt-felt .bpt-kt-card:not(.bpt-kt-card--on) .bpt-kt-l li {
  border-color: var(--bpt-felt-line);
 }

 /* ── With room: side by side, all one height ── */
 @container bpt-kt (min-width: 820px) {
  .bpt-kt {
   grid-template-columns: repeat(var(--bpt-kt-n, 3), minmax(0, 1fr));
   gap: clamp(16px, 2.4cqi, 28px);
   align-items: stretch;
  }

  .bpt-kt-card {
   padding: 28px 26px 26px;
  }
 }
</style>
