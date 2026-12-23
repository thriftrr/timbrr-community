<script setup>
 // Bar Pool Tables: the night-felt band that closes a page, under the lamp.
 //
 // Phones, top to bottom: the rail's sights, a small line, the headline (its
 // last phrase in the italic), a line of body, the brass button at full
 // width, then "or call" and the phone number, set big in the display face
 // as a link of its own: calling is the brand's second call to action.
 //
 // From 900px the words are on the left; the button and the number stand on
 // the right behind a thin felt line, their foot level with the words' foot.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();

 const buttonHref = computed(() => safeHref(props.data.button_to));
 const phoneHref = computed(() => safeHref(props.data.phone_to));
 const hasButton = computed(() => shows('button_label', props.data.button_label));
 const hasPhone = computed(() => shows('phone', props.data.phone));
</script>

<template>
 <BptKitBlock tone="felt" class="bpt-cl" :class="{ 'bpt-cl--act': hasButton || hasPhone }">
  <div class="bpt-wrap bpt-cl-in">
   <div class="bpt-head bpt-cl-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <h2 class="bpt-h2 bpt-cl-h"><TbText :data="data" field="headline" /> <TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" /></h2>
    <TbText v-if="shows('body', data.body)" :data="data" field="body" tag="p" class="bpt-lede bpt-cl-b" multiline />
   </div>

   <div v-if="hasButton || hasPhone" class="bpt-cl-act">
    <a v-if="hasButton" :href="buttonHref" v-bind="tabAttrs(buttonHref, data.button_to_new_tab)" class="bpt-btn bpt-btn--brass bpt-cl-btn"><TbText :data="data" field="button_label" /></a>
    <p v-if="hasPhone" class="bpt-cl-call">
     <TbText v-if="shows('phone_label', data.phone_label)" :data="data" field="phone_label" class="bpt-meta bpt-cl-or" />
     <a :href="phoneHref" v-bind="tabAttrs(phoneHref, data.phone_to_new_tab)" class="bpt-cl-phone"><TbText :data="data" field="phone" /></a>
    </p>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-cl-in {
  display: flex;
  flex-direction: column;
  gap: 32px;
 }

 .bpt-cl .bpt-cl-head {
  gap: 14px;
  margin-bottom: 0;
 }

 /* The band's headline is the page's last word: a size up from a section's. */
 .bpt-cl .bpt-cl-h {
  font-size: var(--bpt-t-3xl);
  line-height: 1.04;
  letter-spacing: -0.025em;
  overflow-wrap: break-word;
 }

 .bpt-cl-b {
  margin-top: 4px;
 }

 .bpt-cl-act {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
 }

 .bpt-cl-btn {
  width: 100%;
 }

 .bpt-cl-call {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-cl-or {
  color: var(--bpt-felt-muted);
 }

 /* The number: big, in the display face, the whole line a link to call. */
 .bpt-cl .bpt-cl-phone {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(clamp(34px, 9.2vw, 50px) * var(--site-heading-scale));
  font-variant-numeric: lining-nums;
  line-height: 1.05;
  letter-spacing: -0.025em;
  white-space: nowrap;
  color: var(--bpt-felt-ink);
  text-decoration: underline;
  text-decoration-color: var(--bpt-brass);
  text-decoration-thickness: 2px;
  text-underline-offset: 0.16em;
  transition: color 0.2s ease;
 }

 .bpt-cl .bpt-cl-phone:hover {
  color: var(--bpt-brass);
 }

 .bpt .bpt-cl-act a:focus-visible {
  outline-offset: 4px;
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-cl .bpt-cl-phone {
   transition: none;
  }
 }

 /* ── From 900px: words left, the button and the number right, feet level ── */
 @media (min-width: 900px) {
  .bpt-cl--act .bpt-cl-in {
   display: grid;
   grid-template-columns: minmax(0, 1.3fr) minmax(0, auto);
   column-gap: clamp(40px, 5vw, 80px);
   align-items: end;
  }

  .bpt-cl-act {
   align-items: flex-start;
   gap: 20px;
   padding-left: clamp(32px, 4vw, 56px);
   border-left: 1px solid var(--bpt-felt-line);
  }

  .bpt-cl-btn {
   width: auto;
   min-width: 200px;
  }

  .bpt-cl-call {
   padding-top: 0;
   border-top: 0;
  }

  .bpt-cl .bpt-cl-phone {
   font-size: var(--bpt-t-2xl);
  }
 }
</style>
