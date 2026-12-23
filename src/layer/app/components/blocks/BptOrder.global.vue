<script setup>
 // Bar Pool Tables: the order page (blocks/bpt_order.js), where the cart
 // sends a buyer once their order is in.
 //
 // The head is night felt, under the lamp: the rail's sights, the order's
 // number stamped like a table's tag, "Order sent." with its italic phrase,
 // and the phone number Randy will call. Under it, on the page's ground:
 // what was sent (each line as the cart drew it, and the sum), then the next
 // steps on numbered balls, a Call Randy button and a quiet link back to the
 // tables.
 //
 // The order comes from this browser (bptOrderRead, app/utils/bpt-cart.js):
 // the number in ?n=, or the last one sent. So it's drawn only in the
 // browser: the server draws the head, never anyone's order. An order that
 // isn't here (another device, storage cleared) gets one calm line and the
 // call link. On the canvas it's a sample order, and the words are typed
 // into as they're kept, [phone] and all.
 //
 // A phone stacks them: head, order, steps. From 900px the order is on the
 // left and the steps on the right.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const route = useRoute();
 const headingTag = useHeadingTag();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();

 const ready = ref(Boolean(canvas));
 const order = ref(canvas ? { number: 'BPT-7KQ2', lines: bptCartSample(), subtotal: bptCartSubtotal(bptCartSample()), phone: '(555) 555-0123' } : null);
 onMounted(() => {
  if (!canvas) {
   const n = String(route.query.n ?? '').trim();
   order.value = n ? bptOrderRead(n) : bptOrderLast();
  }
  ready.value = true;
 });

 const lines = computed(() => (Array.isArray(order.value?.lines) ? order.value.lines : []));
 const subtotal = computed(() => bptCartSubtotal(lines.value));
 const phone = computed(() => String(order.value?.phone ?? '').trim());
 // "He'll call [phone]": on the site, with the buyer's own number.
 const callLine = computed(() => (phone.value ? String(props.data.call_line ?? '').replace(/\[phone\]|\{phone\}/g, phone.value).trim() : ''));
 const steps = computed(() => (props.data.steps ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || String(item?.title ?? '').trim() || String(item?.text ?? '').trim()));

 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href, ...tabAttrs(href, newTab) };
 }
 const callHref = computed(() => safeHref(props.data.call_to));
 const hasCall = computed(() => shows('call_label', props.data.call_label));
 const hasBack = computed(() => shows('back_label', props.data.back_label));
 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
</script>

<template>
 <BptKitBlock pad="none" class="bpt-od">
  <div class="bpt-felt bpt-od-top">
   <div class="bpt-wrap">
    <header class="bpt-head bpt-od-head">
     <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
     <p v-if="ready && order" class="bpt-od-no"><span class="bpt-sr">Order number </span><span class="bpt-tag">{{ order.number }}</span></p>
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
     <component :is="headingTag" v-if="hasHeadline" class="bpt-h2 bpt-od-h" data-bpt-rise :style="{ '--i': 1 }">
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
     </component>
     <TbText v-if="canvas && shows('call_line', data.call_line)" :data="data" field="call_line" tag="p" class="bpt-od-call" />
     <p v-else-if="ready && callLine" class="bpt-od-call">{{ callLine }}</p>
    </header>
   </div>
  </div>

  <div class="bpt-od-body">
   <div class="bpt-wrap">
    <div v-if="!ready" class="bpt-od-wait" aria-hidden="true"></div>

    <div v-else-if="!order" class="bpt-od-missing">
     <TbText :data="data" field="missing" tag="p" class="bpt-od-missing__line" multiline />
     <div v-if="hasCall || hasBack" class="bpt-od-act">
      <a v-if="hasCall" :href="callHref" class="bpt-btn bpt-od-btn"><TbText :data="data" field="call_label" /></a>
      <component :is="linkTo(data.back_to, data.back_to_new_tab).is" v-if="hasBack" v-bind="linkTo(data.back_to, data.back_to_new_tab)" class="bpt-more"><TbText :data="data" field="back_label" /></component>
     </div>
    </div>

    <div v-else class="bpt-od-lay">
     <section class="bpt-od-sent" :aria-labelledby="`${uid}-sent`">
      <TbText :id="`${uid}-sent`" :data="data" field="lines_title" tag="h3" class="bpt-h3 bpt-od-t" />
      <div class="bpt-od-lines">
       <BptCartLine v-for="line in lines" :key="line.key" :line="line" />
      </div>
      <div class="bpt-od-sum">
       <TbText :data="data" field="sum_label" class="bpt-od-sum__l" />
       <b class="bpt-od-sum__n">{{ bptCartMoney(subtotal) }}</b>
      </div>
      <TbText v-if="shows('sum_note', data.sum_note)" :data="data" field="sum_note" tag="p" class="bpt-od-sum__note" multiline />
     </section>

     <section class="bpt-od-next" :aria-labelledby="`${uid}-next`">
      <TbText :id="`${uid}-next`" :data="data" field="steps_title" tag="h3" class="bpt-h3 bpt-od-t" />
      <ol v-if="steps.length" class="bpt-od-steps" role="list">
       <li v-for="({ item, index }, at) in steps" :key="index" class="bpt-od-step">
        <span class="bpt-ball" aria-hidden="true"><span>{{ at + 1 }}</span></span>
        <div class="bpt-od-step__words">
         <TbText v-if="shows(`steps.${index}.title`, item.title)" :data="data" :field="`steps.${index}.title`" tag="p" class="bpt-od-step__t" />
         <TbText v-if="shows(`steps.${index}.text`, item.text)" :data="data" :field="`steps.${index}.text`" tag="p" class="bpt-od-step__b" multiline />
        </div>
       </li>
      </ol>
      <div v-if="hasCall || hasBack" class="bpt-od-act">
       <a v-if="hasCall" :href="callHref" class="bpt-btn bpt-btn--outline bpt-od-btn"><TbText :data="data" field="call_label" /></a>
       <component :is="linkTo(data.back_to, data.back_to_new_tab).is" v-if="hasBack" v-bind="linkTo(data.back_to, data.back_to_new_tab)" class="bpt-more"><TbText :data="data" field="back_label" /></component>
      </div>
     </section>
    </div>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 /* ── The head: night felt ── */
 .bpt-od-top {
  padding-block: var(--site-space-above, clamp(48px, 7vw, 88px)) clamp(40px, 6vw, 72px);
 }

 .bpt-od .bpt-od-head {
  gap: 14px;
  margin-bottom: 0;
 }

 .bpt-od-no {
  margin: 0;
  line-height: 0;
 }

 /* The page's last word on the matter: a size up from a section's. */
 .bpt-od .bpt-od-h {
  font-size: var(--bpt-t-3xl);
  line-height: 1.04;
  letter-spacing: -0.025em;
  overflow-wrap: break-word;
 }

 .bpt-od-call {
  margin: 4px 0 0;
  font-weight: 500;
  font-size: var(--bpt-t-lg);
  line-height: 1.4;
  font-variant-numeric: lining-nums;
  color: var(--bpt-felt-ink);
 }

 /* ── Under it, on the page ── */
 .bpt-od-body {
  padding-block: clamp(36px, 5vw, 64px) var(--site-space-below, var(--bpt-space));
 }

 /* Before the browser has read the order: room held, nothing drawn. */
 .bpt-od-wait {
  min-height: 40vh;
 }

 .bpt-od-missing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 24px;
 }

 .bpt-od-missing__line {
  max-width: 30ch;
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.25;
  letter-spacing: -0.015em;
  color: var(--bpt-heading);
  text-wrap: balance;
 }

 .bpt-od-lay {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 48px;
 }

 .bpt-od-sent,
 .bpt-od-next {
  min-width: 0;
 }

 .bpt-od .bpt-od-t {
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
 }

 /* ── What was sent ── */
 .bpt-od-lines {
  margin-top: 8px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-od-sum {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1.5px solid var(--bpt-heading);
 }

 .bpt-od-lines + .bpt-od-sum {
  margin-top: 0;
  border-top: 0;
 }

 .bpt-od-sum__l {
  font-weight: 700;
  font-size: var(--bpt-t-base);
  color: var(--bpt-heading);
 }

 .bpt-od-sum__n {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  font-variant-numeric: lining-nums;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-od-sum__note {
  max-width: 44ch;
  margin: 10px 0 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-muted);
  text-wrap: pretty;
 }

 /* ── What happens next ── */
 .bpt-od-steps {
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin: 22px 0 0;
  padding: 0;
  list-style: none;
 }

 .bpt-od-step {
  display: flex;
  align-items: flex-start;
  gap: 16px;
 }

 .bpt-od-step__words {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-top: 8px;
 }

 .bpt-od-step__t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--bpt-heading);
 }

 .bpt-od-step__b {
  max-width: 40ch;
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-body);
 }

 .bpt-od-act {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  margin-top: 32px;
 }

 .bpt-od-missing .bpt-od-act {
  margin-top: 0;
 }

 .bpt-od-btn {
  width: 100%;
 }

 @media (min-width: 640px) {
  .bpt-od-act {
   flex-direction: row;
   align-items: center;
   gap: 28px;
  }

  .bpt-od-btn {
   width: auto;
  }
 }

 /* The order on the left, the steps on the right. */
 @media (min-width: 900px) {
  .bpt-od-lay {
   grid-template-columns: minmax(0, 1fr) minmax(0, 26rem);
   align-items: start;
   gap: clamp(40px, 6vw, 88px);
  }
 }
</style>
