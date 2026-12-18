<script setup>
 // MILK (LUCI): the order page (frames Ot8Ramg3Im, M8-SiGwQ2N). The order
 // comes from this browser (readOrder, app/utils/milk-bag.js): the number in
 // ?n=, or the last one sent. So it's drawn only in the browser: the server
 // draws the heading, never anyone's order.
 //
 // The ticket: the amount, who to send it to, Open Venmo (venmoLink: the
 // amount and the order number filled in), the note with a Copy button, and,
 // on wide screens, a QR code of the same link to scan with a phone
 // (app/utils/milk-qr.js). Under it what was ordered, where it's going and,
 // for a 1 of 1, a live countdown to the end of the 48-hour hold. Then the
 // three next steps (the third by how it's delivered) and the help cards,
 // whose links are emails to Micah with the order number in the subject.
 //
 // Words fill in [order] [total] [handle] [email] [until] [name] on the site.
 // On the canvas they're typed into as they're kept, tokens and all, over the
 // design's sample order (LUCI-0142).
 import { milkSampleLines } from '../milk/BagLine.vue';

 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const route = useRoute();
 const headingTag = useHeadingTag();
 const TbText = resolveComponent('TbText');

 const ready = ref(Boolean(canvas));
 const order = ref(null);
 const now = ref(Date.now());
 let tick = 0;

 function sample() {
  const at = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const lines = milkSampleLines();
  return { number: 'LUCI-0142', at, lines, subtotal: 205, shipping: 8, total: 213, delivery: 'ship', name: 'Jordan Reyes', email: 'jordan.reyes@gmail.com', phone: '', address: '2418 N Halsted St, Apt 3\nChicago, IL 60614', venmo: '@jordan-reyes', notes: '', hold: holdUntil(at) };
 }
 if (canvas) order.value = sample();
 onMounted(() => {
  if (!canvas) {
   const n = String(route.query.n ?? '').trim();
   order.value = n ? readOrder(n) : lastOrder();
  }
  ready.value = true;
  tick = window.setInterval(() => (now.value = Date.now()), 1000);
 });
 onBeforeUnmount(() => window.clearInterval(tick));

 // ── Words ──
 const shownHandle = computed(() => String(props.data.handle_shown || props.data.handle || '').replace(/^@+/, ''));
 const oneLine = computed(() => order.value?.lines?.find((line) => line.one) ?? null);
 const holdEnd = computed(() => (order.value?.hold ? new Date(order.value.hold).getTime() : NaN));
 const left = computed(() => (Number.isFinite(holdEnd.value) ? Math.max(0, holdEnd.value - now.value) : 0));
 const holdOver = computed(() => Number.isFinite(holdEnd.value) && left.value <= 0);
 const countdown = computed(() => {
  const s = Math.floor(left.value / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
 });
 const until = computed(() => {
  if (!Number.isFinite(holdEnd.value)) return '';
  const d = new Date(holdEnd.value);
  const day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '');
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?([AP])M$/i, (m, x) => `${x.toLowerCase()}m`);
  return `${day}, ${time}`;
 });
 // [order] [total] [handle] [email] [until] [name] [countdown], or the older {order}… (milkFill).
 const fill = (value) =>
  milkFill(value, {
   order: order.value?.number ?? '',
   total: milkMoney(order.value?.total ?? 0),
   handle: shownHandle.value,
   email: order.value?.email ?? '',
   until: until.value,
   name: milkShortName(oneLine.value) || 'piece',
   countdown: countdown.value,
   box: order.value?.box ?? '',
  });

 // A field's words: typed into on the canvas, filled in on the site.
 const Words = defineComponent({
  props: { field: { type: String, required: true }, tag: { type: String, default: 'span' } },
  setup(own, { attrs }) {
   return () => (canvas ? h(TbText, { ...attrs, data: props.data, field: own.field, tag: own.tag }) : h(own.tag, attrs, fill(valueAt(props.data, own.field))));
  },
 });

 // ── Paying ──
 const payLink = computed(() => (order.value ? venmoLink({ handle: props.data.handle, amount: order.value.total, note: order.value.number }) : venmoLink({ handle: props.data.handle })));
 const qr = computed(() => (order.value ? milkQr(payLink.value) : null));
 const qrSide = computed(() => (qr.value ? qr.value.size + 8 : 0));
 const qrPath = computed(() => milkQrPath(qr.value, 4));

 const copied = ref(false);
 const noteEl = ref(null);
 let copiedTimer = 0;
 async function copy() {
  if (canvas || !order.value) return;
  try {
   await navigator.clipboard.writeText(order.value.number);
   copied.value = true;
   window.clearTimeout(copiedTimer);
   copiedTimer = window.setTimeout(() => (copied.value = false), 2000);
  } catch {
   // No clipboard here (an old browser, an insecure page): the number is selected to copy by hand.
   const range = document.createRange();
   range.selectNodeContents(noteEl.value);
   const selection = window.getSelection();
   selection.removeAllRanges();
   selection.addRange(range);
  }
 }

 // ── Delivery ──
 const delivery = computed(() => (['ship', 'pickup', 'digital'].includes(order.value?.delivery) ? order.value.delivery : 'ship'));
 const steps = computed(() => {
  const list = (props.data.steps ?? []).map((row, index) => ({ row, path: `steps.${index}` }));
  if (list.length >= 3 && delivery.value !== 'ship') list[2] = { row: props.data[`step3_${delivery.value}`], path: `step3_${delivery.value}` };
  return list;
 });

 // ── Help ──
 // A card shows only for the orders it's about (its `show_for`): one that ships,
 // is picked up, has things to ship or pick up, is all downloads, or holds a
 // 1 of 1. The canvas shows every card.
 function helpApplies(card) {
  if (canvas) return true;
  const way = delivery.value;
  switch (card?.show_for) {
   case 'ship':
    return way === 'ship';
   case 'pickup':
    return way === 'pickup';
   case 'goods':
    return way !== 'digital';
   case 'digital':
    return way === 'digital';
   case 'one':
    return Boolean(oneLine.value);
   default:
    return true;
  }
 }
 const helps = computed(() => (props.data.help ?? []).map((card, index) => ({ card, index })).filter(({ card }) => helpApplies(card)));
 // The phone help line: the short words go with the first card, so they show
 // only while it does; otherwise the first card shown, by its title.
 const helpFirst = computed(() => helps.value[0] ?? null);
 function helpHref(card) {
  const to = String(card.link_to ?? '').trim();
  if (to && to !== 'mailto:') return safeHref(to);
  const email = String(props.data.email ?? '').trim();
  if (!email) return undefined;
  const subject = `${order.value?.number ?? ''}: ${String(card.title ?? '').replace(/\?$/, '')}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
 }
 const NuxtLink = resolveComponent('NuxtLink');
 function linkTo(href) {
  if (!href) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href };
 }
 const addressLines = computed(() => String(order.value?.address ?? '').split(/\n|\s·\s/).map((line) => line.trim()).filter(Boolean));
</script>

<template>
 <MilkKitBlock pad="none" class="milk-ticket">
  <!-- Not found: another device, or the order was cleared. -->
  <div v-if="ready && !order" class="milk-k-wrap milk-ticket__head milk-ticket__head--missing">
   <component :is="headingTag" class="milk-k-h milk-ticket__title"><TbText :data="data" field="missing_title" /></component>
   <TbText v-if="shows('missing_text', data.missing_text)" class="milk-ticket__lead" tag="p" :data="data" field="missing_text" />
   <p v-if="shownHandle" class="milk-ticket__plain">Venmo @{{ shownHandle }}</p>
   <MilkKitButton :to="payLink" :label="data.open_label" :new-tab="true" />
  </div>

  <template v-else>
   <div class="milk-k-wrap milk-ticket__head">
    <MilkKitEyebrow v-if="canvas" :data="data" field="eyebrow" />
    <MilkKitEyebrow v-else-if="order" :text="fill(data.eyebrow)" />
    <component :is="headingTag" class="milk-k-h milk-ticket__title"><TbText :data="data" field="title" /></component>
    <TbText v-if="shows('lead', data.lead)" class="milk-ticket__lead" :class="{ 'milk-ticket__wideonly': hasWords(data.lead_short) }" tag="p" :data="data" field="lead" />
    <TbText v-if="hasWords(data.lead_short)" class="milk-ticket__lead milk-ticket__short" tag="p" :data="data" field="lead_short" />
   </div>
   <div v-if="data.flow_on !== false && (canvas || (ready && order))" class="milk-k-wrap milk-ticket__flow">
    <MilkPaySteps :data="data" :current="2" :delivery="delivery" />
   </div>

   <template v-if="ready && order">
    <div class="milk-k-wrap milk-ticket__paperwrap">
     <MilkKitPaper :tilt="-0.5" tape="corners" tag="article" class="milk-ticket__paper">
      <header class="milk-ticket__top">
       <Words class="milk-ticket__lbl" :class="{ 'milk-ticket__wideonly': hasWords(data.ticket_label_short) }" field="ticket_label" />
       <Words v-if="hasWords(data.ticket_label_short)" class="milk-ticket__lbl milk-ticket__short" field="ticket_label_short" />
       <span class="milk-ticket__num">#{{ order.number }}</span>
      </header>
      <div class="milk-ticket__perf"></div>

      <div class="milk-ticket__main">
       <div class="milk-ticket__pay">
        <div class="milk-ticket__send">
         <Words class="milk-ticket__lbl" field="send_label" />
         <p class="milk-ticket__amount">{{ milkMoney(order.total) }}</p>
         <Words class="milk-ticket__to" tag="p" field="to_line" />
        </div>
        <div class="milk-ticket__open">
         <MilkKitButton :to="payLink" :new-tab="true" class="milk-ticket__venmo" :data="canvas ? data : null" :field="canvas ? 'open_label' : ''" :label="data.open_label" />
         <Words v-if="shows('open_note', data.open_note)" class="milk-ticket__small" :class="{ 'milk-ticket__wideonly': hasWords(data.open_note_short) }" tag="p" field="open_note" />
         <Words v-if="hasWords(data.open_note_short)" class="milk-ticket__small milk-ticket__short" tag="p" field="open_note_short" />
        </div>
        <div class="milk-ticket__copier">
         <Words class="milk-ticket__lbl milk-ticket__cell" field="note_label" />
         <span ref="noteEl" class="milk-ticket__note">{{ order.number }}</span>
         <button type="button" class="milk-ticket__copy" @click="copy">
          <span aria-live="polite">{{ copied ? data.copied_label : data.copy_label }}</span>
         </button>
        </div>
        <div v-if="order.hold" class="milk-ticket__hold milk-ticket__hold--phone">
         <MilkKitTag :text="data.hold_tag_short" />
         <p v-if="holdOver">{{ fill(data.hold_over) }}</p>
         <p v-else>{{ fill(data.hold_short).split(countdown)[0] }}<b>{{ countdown }}</b>{{ fill(data.hold_short).split(countdown).slice(1).join(countdown) }}</p>
        </div>
        <TbRich v-if="shows('note_help', data.note_help)" class="milk-ticket__help" :data="data" field="note_help" />
       </div>
       <div v-if="qr" class="milk-ticket__qr">
        <div class="milk-ticket__qrbox">
         <svg :viewBox="`0 0 ${qrSide} ${qrSide}`" shape-rendering="crispEdges" role="img" :aria-label="`QR code: Venmo, ${milkMoney(order.total)} to @${shownHandle}, note ${order.number}`">
          <rect :width="qrSide" :height="qrSide" fill="#fff" />
          <path :d="qrPath" fill="var(--milk-paper-ink)" />
         </svg>
        </div>
        <Words v-if="shows('qr_caption', data.qr_caption)" class="milk-ticket__lbl milk-ticket__qrcap" tag="p" field="qr_caption" />
       </div>
      </div>

      <div class="milk-ticket__perf"></div>
      <div class="milk-ticket__lower">
       <div class="milk-ticket__ordered">
        <Words class="milk-ticket__lbl" field="ordered_label" />
        <MilkBagLine v-for="line in order.lines" :key="line.key" :line="line" tone="paper" />
        <div v-if="order.shipping" class="milk-ticket__shipline"><Words :field="order.box ? 'box_line' : 'ship_line'" /><span>{{ milkMoney(order.shipping) }}</span></div>
       </div>
       <div class="milk-ticket__where">
        <div v-if="delivery === 'ship'">
         <Words class="milk-ticket__lbl" field="ship_label" />
         <p class="milk-ticket__addr">
          {{ order.ship_to || order.name }}<template v-for="(line, i) in addressLines" :key="i"><br />{{ line }}</template>
         </p>
        </div>
        <div v-else-if="delivery === 'pickup'">
         <Words class="milk-ticket__lbl" field="pickup_label" />
         <Words class="milk-ticket__addr" tag="p" field="pickup_text" />
        </div>
        <div v-else>
         <Words class="milk-ticket__lbl" field="digital_label" />
         <p class="milk-ticket__addr">{{ order.email }}</p>
        </div>
        <div v-if="order.hold" class="milk-ticket__hold milk-ticket__hold--wide">
         <div class="milk-ticket__holdrow">
          <Words class="milk-ticket__holdtag" field="hold_tag" />
          <span class="milk-ticket__count" role="timer">{{ countdown }}</span>
         </div>
         <p v-if="holdOver">{{ fill(data.hold_over) }}</p>
         <Words v-else tag="p" field="hold_text" />
        </div>
       </div>
       <Words v-if="shows('qr_mobile_line', data.qr_mobile_line)" class="milk-ticket__small milk-ticket__phoneonly" tag="p" field="qr_mobile_line" />
      </div>
     </MilkKitPaper>
    </div>

    <div class="milk-k-wrap milk-ticket__next">
     <MilkKitHead class="milk-ticket__nexthead" :data="canvas ? data : null" :eyebrow="fill(data.next_eyebrow)" :title="fill(data.next_title)" eyebrow-field="next_eyebrow" title-field="next_title">
      <template v-if="shows('next_aside', data.next_aside)" #aside><Words class="milk-ticket__aside" field="next_aside" /></template>
     </MilkKitHead>
     <div class="milk-ticket__steps">
      <template v-for="{ row, path } in steps" :key="path">
       <MilkKitStep v-if="canvas" :data="data" :num-field="`${path}.num`" :title-field="`${path}.title`" :text-field="`${path}.text`" />
       <MilkKitStep v-else :num="fill(row.num)" :title="fill(row.title)" :text="fill(row.text)" :class="{ 'milk-ticket__step--short': hasWords(row.text_short) }">
        <p v-if="hasWords(row.text_short)" class="milk-k-step__text milk-ticket__steptext">{{ fill(row.text_short) }}</p>
       </MilkKitStep>
      </template>
     </div>
    </div>

    <div v-if="helps.length" class="milk-k-wrap milk-ticket__helps">
     <div v-for="{ card, index } in helps" :key="index" data-motion-item class="milk-ticket__card">
      <Words class="milk-ticket__ctitle" tag="h3" :field="`help.${index}.title`" />
      <Words class="milk-ticket__ctext" tag="p" :field="`help.${index}.text`" />
      <component :is="linkTo(helpHref(card)).is" v-if="shows(`help.${index}.link_label`, card.link_label)" v-bind="linkTo(helpHref(card))" class="milk-ticket__clink"><Words :field="`help.${index}.link_label`" /></component>
     </div>
     <p class="milk-ticket__helpline">
      <template v-if="helpFirst.index === 0 && shows('help_short', data.help_short)"><Words field="help_short" />{{ ' ' }}</template>
      <template v-else-if="helpFirst.index !== 0">{{ fill(helpFirst.card.title) }}{{ ' ' }}</template>
      <component :is="linkTo(helpHref(helpFirst.card)).is" v-bind="linkTo(helpHref(helpFirst.card))">{{ fill(helpFirst.card.link_label) }}</component>
     </p>
    </div>
   </template>
  </template>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-ticket {
  padding-block: var(--site-space-above, calc(72px * var(--site-space-scale, 1))) var(--site-space-below, var(--milk-space));
 }

 .milk-ticket__head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding-bottom: 56px;
  text-align: center;
 }

 .milk-ticket__flow {
  margin-bottom: 48px;
 }

 .milk-ticket__head .milk-k-eyebrow {
  margin: 0;
 }

 .milk-ticket__title.milk-k-h {
  font-size: var(--milk-t-h1);
  line-height: 0.9;
 }

 .milk-ticket__lead {
  max-width: 560px;
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-ticket__head--missing {
  padding-bottom: 0;
 }

 .milk-ticket__plain {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  color: var(--site-heading);
 }

 /* ── The ticket ── */
 .milk-ticket__paperwrap {
  padding: 16px 0 96px;
 }

 .milk-ticket__paper {
  max-width: 960px;
  margin-inline: auto;
  color: var(--milk-paper-ink);
 }

 .milk-ticket__lbl {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--milk-paper-muted);
 }

 .milk-ticket__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 36px 40px 22px;
 }

 .milk-ticket__num {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-lead);
  letter-spacing: 0.06em;
 }

 .milk-ticket__perf {
  height: 0;
  margin: 0 40px;
  border-top: 2px dashed var(--milk-paper-ink);
  opacity: 0.5;
 }

 .milk-ticket__main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 48px;
  align-items: start;
  padding: 40px 40px 36px;
 }

 .milk-ticket__pay {
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
 }

 .milk-ticket__send {
  display: flex;
  flex-direction: column;
  gap: 22px;
 }

 .milk-ticket__amount {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: calc(112px * var(--site-heading-scale));
  line-height: 0.85;
  letter-spacing: -0.04em;
 }

 .milk-ticket__to {
  margin: 0;
  max-width: 11.5em;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(34px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
 }

 .milk-ticket__open {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  margin-top: 6px;
 }

 .milk-ticket__small {
  max-width: 42ch;
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
  color: var(--milk-paper-muted);
 }

 .milk-ticket__copier {
  display: flex;
  align-items: stretch;
  margin-top: 4px;
  border: 2px solid var(--milk-paper-ink);
 }

 .milk-ticket__cell {
  display: flex;
  align-items: center;
  padding: 0 14px;
  border-right: 2px solid var(--milk-paper-ink);
 }

 .milk-ticket__note {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 14px 16px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-lead);
  user-select: all;
 }

 .milk-ticket__copy {
  display: flex;
  align-items: center;
  min-height: 44px;
  margin: 0;
  padding: 0 18px;
  border: 0;
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
 }

 .milk-ticket__copy:hover {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-ticket__help {
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--milk-paper-muted);
 }

 .milk-ticket__help p {
  margin: 0;
 }

 .milk-ticket__help strong {
  color: var(--milk-paper-ink);
 }

 .milk-ticket__qr {
  display: flex;
  flex-direction: column;
  gap: 12px;
 }

 .milk-ticket__qrbox {
  padding: 6px;
  background: #fff;
  border: 2px solid var(--milk-paper-ink);
 }

 .milk-ticket__qrbox svg {
  display: block;
  width: 100%;
  height: auto;
 }

 .milk-ticket__qrcap {
  margin: 0;
  text-align: center;
 }

 .milk-ticket__lower {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  padding: 28px 40px 40px;
 }

 .milk-ticket__ordered {
  min-width: 0;
 }

 .milk-ticket__shipline {
  display: flex;
  justify-content: space-between;
  padding-top: 12px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--milk-paper-muted);
 }

 .milk-ticket__where {
  display: flex;
  flex-direction: column;
  gap: 18px;
 }

 .milk-ticket__addr {
  margin: 8px 0 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--milk-paper-ink);
 }

 .milk-ticket__hold {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 18px;
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-ticket__hold p {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
 }

 .milk-ticket__holdrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
 }

 .milk-ticket__holdtag {
  padding: 4px 6px;
  background: var(--milk-red);
  color: var(--milk-red-ink);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: calc(11 * var(--milk-u));
  letter-spacing: 0.12em;
  text-transform: uppercase;
 }

 .milk-ticket__count {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-lead);
 }

 .milk-ticket__hold--phone,
 .milk-ticket__phoneonly,
 .milk-ticket__helpline,
 .milk-ticket .milk-ticket__short,
 .milk-ticket .milk-ticket__steptext {
  display: none;
 }

 /* ── Next ── */
 .milk-ticket__next {
  padding-bottom: 96px;
 }

 .milk-ticket__aside {
  display: block;
  max-width: 32ch;
 }

 .milk-ticket__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
  margin-top: 44px;
 }

 .milk-ticket__helps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
 }

 .milk-ticket__card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 26px;
  border: 2px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-ticket__ctitle {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--milk-t-h3);
  line-height: 0.95;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-ticket__ctext {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-ticket .milk-ticket__clink {
  margin-top: auto;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-heading);
  text-decoration: none;
 }

 .milk-ticket .milk-ticket__clink:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 @media (max-width: 1000px) {
  .milk-ticket__main {
   grid-template-columns: minmax(0, 1fr) 220px;
   gap: 32px;
  }

  .milk-ticket__amount {
   font-size: calc(88px * var(--site-heading-scale));
  }
 }

 /* ── Phones (frame M8-SiGwQ2N): one column, no QR code ── */
 @media (max-width: 760px) {
  .milk-k-block.milk-ticket {
   padding-top: var(--site-space-above, 36px);
   padding-bottom: var(--site-space-below, 48px);
  }

  .milk-ticket__head {
   align-items: flex-start;
   gap: 12px;
   padding-bottom: 16px;
   text-align: left;
  }

  .milk-ticket__title.milk-k-h {
   font-size: calc(52px * var(--site-heading-scale));
  }

  .milk-ticket__lead {
   font-size: calc(16 * var(--milk-u));
  }

  .milk-ticket__paperwrap {
   width: calc(100% - 32px);
   padding: 20px 0 40px;
  }

  .milk-ticket__paper {
   display: flex;
   flex-direction: column;
   gap: 16px;
   padding: 24px 20px 22px;
  }

  .milk-ticket__paper .milk-k-paper__tape--r {
   display: none;
  }

  .milk-ticket__top {
   align-items: baseline;
   padding: 0;
  }

  .milk-ticket__lbl {
   font-size: calc(11 * var(--milk-u));
  }

  .milk-ticket__num {
   font-size: calc(15 * var(--milk-u));
   letter-spacing: 0;
  }

  .milk-ticket__perf {
   margin: 0;
   opacity: 1;
  }

  .milk-ticket__main,
  .milk-ticket__lower {
   display: flex;
   flex-direction: column;
   gap: 16px;
   padding: 0;
  }

  .milk-ticket__send {
   gap: 6px;
  }

  .milk-ticket__amount {
   font-size: calc(64px * var(--site-heading-scale));
   line-height: 1;
   letter-spacing: -0.03em;
  }

  .milk-ticket__to {
   max-width: none;
   margin-top: 2px;
   font-size: calc(24px * var(--site-heading-scale));
   line-height: 0.9;
  }

  .milk-ticket__pay {
   gap: 16px;
  }

  .milk-ticket__open {
   align-items: stretch;
   gap: 10px;
   margin-top: 0;
  }

  .milk-ticket__small {
   font-size: calc(11 * var(--milk-u));
   line-height: 1.5;
  }

  .milk-ticket__note {
   padding: 12px;
   font-size: calc(17 * var(--milk-u));
  }

  .milk-ticket__cell {
   padding: 0 12px;
  }

  .milk-ticket__copy {
   padding: 0 14px;
   font-size: calc(11 * var(--milk-u));
   letter-spacing: 0.1em;
  }

  .milk-ticket__qr,
  .milk-ticket__help,
  .milk-ticket__where,
  .milk-ticket__nexthead,
  .milk-ticket__card {
   display: none;
  }

  .milk-ticket__hold--phone {
   display: flex;
   flex-direction: row;
   align-items: flex-start;
   gap: 10px;
   padding: 12px 14px;
  }

  .milk-ticket__hold--phone .milk-k-tag {
   flex: none;
  }

  .milk-ticket__phoneonly {
   display: block;
   font-size: calc(11 * var(--milk-u));
  }

  /* The phone copy, where it's filled in, replaces the desktop words. */
  .milk-ticket .milk-ticket__wideonly,
  .milk-ticket .milk-ticket__step--short > .milk-k-step__text:not(.milk-ticket__steptext) {
   display: none;
  }

  .milk-ticket .milk-ticket__short,
  .milk-ticket .milk-ticket__steptext {
   display: block;
  }

  .milk-ticket span.milk-ticket__short {
   display: inline;
  }

  .milk-ticket__shipline {
   font-size: calc(13 * var(--milk-u));
  }

  .milk-ticket__next {
   padding-bottom: 0;
  }

  .milk-ticket__steps {
   grid-template-columns: minmax(0, 1fr);
   gap: 22px;
   margin-top: 0;
  }

  .milk-ticket__helps {
   display: block;
   margin-top: 22px;
  }

  .milk-ticket__helpline {
   display: block;
   margin: 0;
   padding-top: 8px;
   border-top: 1px solid var(--site-border);
   font-family: var(--site-font-mono);
   font-size: var(--milk-t-label);
   color: var(--site-muted);
  }

  .milk-ticket__helpline a {
   color: var(--site-heading);
   text-decoration: underline;
  }
 }
</style>
