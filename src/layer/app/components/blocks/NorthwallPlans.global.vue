<script setup>
 // North Wall's membership options as a ladder (blocks/northwall_plans.js):
 // a featured plan as a card with a blue top rule and its perks, the rest
 // as ruled rows. No prices and no button; the rate card beside it has both.
 // In a Split column it draws compact (no band of its own), and its perks
 // stack to one column when the column is narrow.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // A plan with nothing in it is left out on the site; on the canvas every
 // plan shows, so a new one can be typed into.
 const plans = computed(() =>
  (props.data.items ?? []).flatMap((plan, index) =>
   canvas || hasWords(plan.title) || hasWords(plan.summary)
    ? [{ ...plan, at: `items.${index}`, perks: (plan.perks ?? []).flatMap((perk, p) => (canvas || hasWords(perk.text) ? [{ at: `items.${index}.perks.${p}.text` }] : [])) }]
    : [],
  ),
 );
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
</script>

<template>
 <section class="tb-section nw-plans">
  <div class="tb-wrap">
   <header v-if="hasHead" class="tb-section__head nw-plans__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
   </header>
   <div v-if="plans.length" class="nw-plans__list">
    <article v-for="plan in plans" :key="plan.at" class="nw-plans__plan" :class="{ 'nw-plans__plan--featured': plan.featured }">
     <div v-if="shows(`${plan.at}.kicker`, plan.kicker) || (plan.featured && shows(`${plan.at}.badge`, plan.badge))" class="nw-plans__top">
      <TbText v-if="shows(`${plan.at}.kicker`, plan.kicker)" :data="data" :field="`${plan.at}.kicker`" tag="p" class="nw-plans__kicker" />
      <TbText v-if="plan.featured && shows(`${plan.at}.badge`, plan.badge)" :data="data" :field="`${plan.at}.badge`" tag="p" class="nw-plans__badge" />
     </div>
     <TbText :data="data" :field="`${plan.at}.title`" tag="h3" class="nw-plans__title" />
     <TbText v-if="shows(`${plan.at}.summary`, plan.summary)" :data="data" :field="`${plan.at}.summary`" tag="p" class="nw-plans__summary" />
     <template v-if="plan.featured">
      <ul v-if="plan.perks.length" class="nw-plans__perks" role="list">
       <li v-for="perk in plan.perks" :key="perk.at" class="nw-plans__perk">
        <svg class="nw-plans__tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" /></svg>
        <TbText :data="data" :field="perk.at" />
       </li>
      </ul>
      <TbRich v-if="shows(`${plan.at}.extra`, plan.extra)" :data="data" :field="`${plan.at}.extra`" class="nw-plans__extra" />
     </template>
    </article>
   </div>
  </div>
 </section>
</template>

<style>
 .nw-plans__head {
  margin-inline: 0;
  text-align: left;
 }

 .nw-plans__list {
  display: flex;
  flex-direction: column;
 }

 .nw-plans__plan {
  padding: clamp(20px, 2vw, 26px) 0;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-plans__plan:last-child {
  border-bottom: 0;
  padding-bottom: 0;
 }

 /* The featured plan is a card: a hairline frame, a blue rule on top. */
 .nw-plans__plan--featured {
  margin-bottom: 8px;
  padding: clamp(22px, 2.6vw, 32px);
  border: 1px solid var(--site-border);
  border-top: 4px solid var(--site-accent);
  background: var(--site-bg);
 }

 .nw-plans__plan--featured:last-child {
  padding-bottom: clamp(22px, 2.6vw, 32px);
  border-bottom: 1px solid var(--site-border);
 }

 .nw-plans__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
 }

 .nw-plans__kicker {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-eyebrow, var(--site-accent));
 }

 .nw-plans__badge {
  flex: none;
  margin: 0;
  padding: 5px 9px;
  font-family: var(--site-font-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-accent);
  background: color-mix(in srgb, var(--site-accent) 14%, var(--site-bg));
 }

 .nw-plans__title {
  margin: 6px 0 0;
  font-family: var(--site-font-display);
  font-size: clamp(20px, 0.6vw + 17px, 23px);
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
  color: var(--site-heading);
 }

 .nw-plans__plan--featured .nw-plans__title {
  margin-top: 12px;
  font-size: clamp(24px, 1vw + 19px, 30px);
 }

 .nw-plans__summary {
  margin: 6px 0 0;
  font-size: clamp(15.5px, 0.2vw + 14.5px, 17px);
  line-height: 1.55;
  color: var(--site-body);
 }

 .nw-plans__perks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 28px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
  font-size: 15px;
  line-height: 1.45;
  color: var(--site-body);
 }

 .nw-plans__perk {
  display: flex;
  align-items: flex-start;
  gap: 10px;
 }

 .nw-plans__tick {
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 3px;
  fill: none;
  stroke: var(--site-accent);
  stroke-width: 3;
  stroke-linecap: square;
 }

 .nw-plans__extra {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--site-border);
  font-size: 14px;
  line-height: 1.55;
  color: var(--site-body);
 }

 .nw-plans__extra p {
  margin: 0;
 }

 .nw-plans__extra strong {
  color: var(--site-heading);
 }

 /* A narrow column, or a phone: the perks stack. */
 @container tb-col (max-width: 520px) {
  .nw-plans__perks {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 @media (max-width: 560px) {
  .nw-plans__perks {
   grid-template-columns: minmax(0, 1fr);
  }
 }
</style>
