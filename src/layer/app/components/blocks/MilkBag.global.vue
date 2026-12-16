<script setup>
 // MILK (LUCI): Send order, the bag page (frame _LwfnDNi-z). The left column
 // asks who it's for, how they want it, their Venmo and anything else; the
 // right is the paper order ticket (sticky on wide screens, after the form on
 // phones): the bag's lines, the subtotal, the shipping for the way picked,
 // the total and Send order.
 //
 // Sending checks the answers here first (name, an email, Venmo, and an
 // address when it's shipped), then posts the picked form as TbForm does
 // (the Human check when the studio asks for one, its errors shown on our
 // fields) with each answer under the form field of the same key (or, as the
 // studio sends fields without keys, the one milkFormKeys matches to it). When it's
 // in, the order is kept in the browser (saveOrder), the bag is emptied and
 // the visitor goes on to the order page with the number (?n=LUCI-XXXX).
 //
 // The bag is the visitor's own, read once the page is in the browser, so the
 // server draws only the heading. On the canvas nothing is sent, and an empty
 // bag shows the design's two lines so the ticket can be looked at.
 import { milkSampleLines } from '../milk/BagLine.vue';

 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const bag = useMilkBag();
 const forms = useTimbrrForms();
 const headingTag = useHeadingTag();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();
 const form = computed(() => formNamed(forms.value, props.data.form));
 // The form's fields by key; the studio sends them without one, so
 // milkFormKeys also matches them by label and type (app/utils/milk-form-post.js).
 const fields = computed(() => milkFormKeys(form.value));

 const ready = ref(Boolean(canvas));
 onMounted(() => (ready.value = true));
 const lines = computed(() => (canvas && !bag.lines.length ? milkSampleLines() : bag.lines));
 const count = computed(() => bagCount(lines.value));
 const subtotal = computed(() => bagSubtotal(lines.value));
 const digitalOnly = computed(() => bagDigitalOnly(lines.value));
 const oneLine = computed(() => lines.value.find((line) => line.one));
 // [n] and the word after it: "1 thing", "2 things" (the word loses its s for one).
 // [n] and [name], or the older {n} and {name} (utils/milk-collections.js milkFill).
 const fill = (value) =>
  milkFill(
   String(value ?? '').replace(/(?:\{n\}|\[n\])(\s+)(\p{L}+?)s\b/gu, (all, space, word) => (count.value === 1 ? `1${space}${word}` : all)),
   { n: count.value, name: milkShortName(oneLine.value) },
  );

 // ── How they want it ──
 const WAYS = { ship: 'Ship it', pickup: 'Pick up', digital: 'Digital' };
 const delivery = ref('ship');
 watch(
  digitalOnly,
  (only) => {
   if (only) delivery.value = 'digital';
   else if (delivery.value === 'digital' && !lines.value.some((line) => line.digital)) delivery.value = 'ship';
  },
  { immediate: true },
 );
 const ways = computed(() => (digitalOnly.value ? ['digital'] : ['ship', 'pickup', 'digital']));
 const shipping = computed(() => (delivery.value === 'ship' ? Math.max(0, Number(props.data.shipping) || 0) : 0));
 const total = computed(() => Math.round((subtotal.value + shipping.value) * 100) / 100);
 const shipLine = computed(() => (delivery.value === 'ship' ? 'ship_line' : delivery.value === 'pickup' ? 'pickup_line' : 'digital_line'));

 // ── The answers ──
 const values = reactive({ name: '', email: '', phone: '', address: '', venmo: '', notes: '' });
 const errors = reactive({});
 const trap = ref('');
 const sending = ref(false);
 const failed = ref('');
 const root = ref(null);
 const check = ref(null);
 let opened = 0;
 let number = '';
 onMounted(() => (opened = Date.now()));

 const ERRORS = {
  name: 'Add your name.',
  email: 'Add an email I can reach you at.',
  venmo: 'Add your Venmo username.',
  address: 'Add where it’s going.',
 };
 function validate() {
  for (const key of Object.keys(errors)) delete errors[key];
  if (!values.name.trim()) errors.name = ERRORS.name;
  if (!isFormEmail(values.email.trim())) errors.email = ERRORS.email;
  if (!values.venmo.trim()) errors.venmo = ERRORS.venmo;
  if (delivery.value === 'ship' && !values.address.trim()) errors.address = ERRORS.address;
  return !Object.keys(errors).length;
 }
 function focusFirstError() {
  nextTick(() => root.value?.querySelector('[aria-invalid="true"]')?.focus());
 }

 // ── Sending (as TbForm) ──
 class CheckError extends Error {}
 function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
   const script = document.createElement('script');
   script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async = true;
   const fail = () => {
    clearTimeout(timer);
    script.remove();
    reject(new CheckError("Couldn't load the check. Try again."));
   };
   const timer = setTimeout(fail, 12000);
   script.onload = () => {
    clearTimeout(timer);
    window.turnstile ? resolve(window.turnstile) : fail();
   };
   script.onerror = fail;
   document.head.append(script);
  });
 }
 async function humanToken(siteKey) {
  const turnstile = await loadTurnstile();
  return new Promise((resolve, reject) => {
   check.value.textContent = '';
   turnstile.render(check.value, { sitekey: siteKey, callback: resolve, 'error-callback': () => reject(new CheckError('The check failed. Try again.')), 'timeout-callback': () => reject(new CheckError('The check ran out of time. Try again.')) });
  });
 }

 const KEYS = { order_number: null, your_name: 'name', email: 'email', phone: 'phone', delivery: null, address: 'address', venmo: 'venmo', notes: 'notes', bag: null, total: null };
 // The way picked, as the form's own option where it has one.
 function deliveryAnswer(field) {
  const label = WAYS[delivery.value];
  const shown = String(props.data.choices?.[`${delivery.value}_title`] ?? '').trim().toLowerCase();
  const option = (field.options ?? []).find((entry) => [label.toLowerCase(), shown].includes(String(entry.l ?? '').trim().toLowerCase()));
  return option?.l ?? label;
 }
 function totalText() {
  if (delivery.value === 'ship') return `${milkMoney(total.value)} (subtotal ${milkMoney(subtotal.value)} + shipping ${milkMoney(shipping.value)})`;
  return `${milkMoney(total.value)} (${WAYS[delivery.value].toLowerCase()}, no shipping)`;
 }
 function answers() {
  const byKey = {
   order_number: number,
   your_name: values.name.trim(),
   email: values.email.trim(),
   phone: values.phone.trim(),
   address: delivery.value === 'ship' ? values.address.trim() : '',
   venmo: values.venmo.trim(),
   notes: values.notes.trim(),
   bag: bagLinesText(lines.value),
   total: totalText(),
  };
  const out = {};
  for (const [key, field] of Object.entries(fields.value)) {
   if (key === 'delivery') out[field.id] = deliveryAnswer(field);
   else if (byKey[key]) out[field.id] = byKey[key];
  }
  return out;
 }
 async function post(token = '') {
  const res = await fetch(`/__timbrr/forms/${encodeURIComponent(form.value.id)}`, {
   method: 'POST',
   headers: { 'content-type': 'application/json' },
   body: JSON.stringify({ answers: answers(), page: window.location.pathname, ticket: form.value.ticket, elapsed: Date.now() - opened, trap: trap.value, token }),
  });
  const answer = await res.json().catch(() => null);
  if (res.status === 428 && answer?.siteKey && !token) return post(await humanToken(answer.siteKey));
  if (res.status === 422 && answer?.errors) {
   const unplaced = [];
   const keyOf = Object.fromEntries(Object.entries(fields.value).map(([key, field]) => [field.id, key]));
   for (const [id, message] of Object.entries(answer.errors)) {
    if (KEYS[keyOf[id]]) errors[KEYS[keyOf[id]]] = String(message);
    else if (message) unplaced.push(String(message));
   }
   if (unplaced.length) failed.value = unplaced.join(' ');
   focusFirstError();
   return false;
  }
  if (!res.ok || !answer?.ok) throw new Error(answer?.message ?? (res.status === 429 ? 'Lots of sends right now. Try again in a minute.' : ''));
  return true;
 }
 function orderPage() {
  const to = safeHref(props.data.order_to);
  const path = to && /^\/(?![/\\])/.test(to) ? to.split('#')[0] : '/order';
  return `${path}${path.includes('?') ? '&' : '?'}n=${encodeURIComponent(number)}`;
 }
 async function submit() {
  if (canvas || sending.value || !form.value || !lines.value.length) return;
  failed.value = '';
  if (!validate()) return focusFirstError();
  sending.value = true;
  try {
   number ||= newOrderNumber(props.data.prefix || 'LUCI');
   if (!(await post())) return;
   const at = new Date().toISOString();
   saveOrder({
    number,
    at,
    lines: lines.value.map((line) => ({ ...line })),
    subtotal: subtotal.value,
    shipping: shipping.value,
    total: total.value,
    delivery: delivery.value,
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    address: delivery.value === 'ship' ? values.address.trim() : '',
    venmo: values.venmo.trim(),
    notes: values.notes.trim(),
    hold: bagHasOne(lines.value) ? holdUntil(at) : null,
   });
   timbrrEvent('form_sent');
   clearBag();
   await navigateTo(orderPage());
  } catch (error) {
   failed.value = error.message || "Couldn't send that. Try again in a minute.";
  } finally {
   sending.value = false;
  }
 }

 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href, ...tabAttrs(href, newTab) };
 }
</script>

<template>
 <MilkKitBlock pad="none" class="milk-bag">
  <div ref="root" class="milk-k-wrap">
   <div class="milk-bag__head">
    <component :is="linkTo(data.back_to, data.back_to_new_tab).is" v-if="shows('back_label', data.back_label)" v-bind="linkTo(data.back_to, data.back_to_new_tab)" class="milk-bag__back">← <TbText :data="data" field="back_label" /></component>
    <MilkKitEyebrow v-if="canvas" :data="data" field="eyebrow" />
    <MilkKitEyebrow v-else-if="ready && count" :text="fill(data.eyebrow)" />
    <component :is="headingTag" class="milk-k-h milk-bag__title"><TbText :data="data" field="title" /></component>
    <TbText v-if="shows('lead', data.lead)" class="milk-bag__lead" tag="p" :data="data" field="lead" />
   </div>

   <template v-if="ready">
    <div v-if="!lines.length" class="milk-bag__empty">
     <TbText tag="p" :data="data" field="empty" />
     <MilkKitButton v-if="shows('empty_label', data.empty_label)" tone="outline" :to="data.empty_to" :new-tab="data.empty_to_new_tab ?? null" :data="data" field="empty_label" />
    </div>

    <form v-else class="milk-bag__grid" novalidate @submit.prevent="submit">
     <input v-model="trap" type="text" name="website_url" tabindex="-1" autocomplete="off" inert aria-hidden="true" class="milk-bag__trap" />
     <div class="milk-bag__form">
      <div class="milk-bag__grp">
       <div class="milk-bag__gh"><span>01</span><TbText :id="`${uid}-s1`" tag="h3" :data="data" field="s1" /></div>
       <div class="milk-bag__two">
        <MilkKitField v-model="values.name" :label="data.name_label" :placeholder="data.name_placeholder" name="name" autocomplete="name" required :error="errors.name" />
        <MilkKitField v-model="values.email" :label="data.email_label" :placeholder="data.email_placeholder" type="email" name="email" autocomplete="email" inputmode="email" required :error="errors.email" />
       </div>
       <div class="milk-bag__two">
        <MilkKitField v-model="values.phone" :label="data.phone_label" :placeholder="data.phone_placeholder" type="tel" name="phone" autocomplete="tel" :error="errors.phone" />
       </div>
      </div>

      <div class="milk-bag__grp">
       <div class="milk-bag__gh"><span>02</span><TbText :id="`${uid}-s2`" tag="h3" :data="data" field="s2" /></div>
       <div class="milk-bag__ways" role="radiogroup" :aria-labelledby="`${uid}-s2`" :class="{ 'milk-bag__ways--one': ways.length === 1 }">
        <MilkChoice v-for="way in ways" :key="way" name="delivery" :value="way" :checked="delivery === way" :title="data.choices?.[`${way}_title`] || WAYS[way]" :note="data.choices?.[`${way}_note`]" @pick="delivery = way" />
       </div>
       <MilkKitField v-if="delivery === 'ship'" v-model="values.address" kind="area" :rows="3" :label="data.address_label" :placeholder="data.address_placeholder" name="address" autocomplete="street-address" required :error="errors.address" />
      </div>

      <div class="milk-bag__grp">
       <div class="milk-bag__gh"><span>03</span><TbText :id="`${uid}-s3`" tag="h3" :data="data" field="s3" /></div>
       <div class="milk-bag__two milk-bag__two--hint">
        <MilkKitField v-model="values.venmo" :label="data.venmo_label" :placeholder="data.venmo_placeholder" name="venmo" autocomplete="off" required :error="errors.venmo" />
        <TbText v-if="shows('venmo_hint', data.venmo_hint)" class="milk-bag__hint" tag="p" :data="data" field="venmo_hint" />
       </div>
      </div>

      <div class="milk-bag__grp">
       <div class="milk-bag__gh"><span>04</span><TbText :id="`${uid}-s4`" tag="h3" :data="data" field="s4" /></div>
       <MilkKitField v-model="values.notes" kind="area" :rows="3" :label="data.notes_label" :placeholder="data.notes_placeholder" name="notes" :maxlength="2000" />
      </div>
     </div>

     <aside class="milk-bag__side">
      <MilkKitPaper :tilt="0.6" tape="top" class="milk-bag__ticket">
       <div class="milk-bag__thead">
        <MilkKitEyebrow tone="paper" :data="data" field="ticket_eyebrow" />
        <TbText class="milk-bag__state" :data="data" field="ticket_state" />
       </div>
       <MilkBagLine v-for="line in lines" :key="line.key" :line="line" tone="paper" />
       <div class="milk-bag__rows">
        <div><TbText :data="data" field="subtotal_label" /><span>{{ milkMoney(subtotal) }}</span></div>
        <div><TbText :data="data" :field="shipLine" /><span>{{ milkMoney(shipping) }}</span></div>
       </div>
       <div class="milk-bag__total">
        <TbText :data="data" field="total_label" />
        <b>{{ milkMoney(total) }}</b>
       </div>
       <div class="milk-bag__go">
        <MilkKitButton type="submit" block :disabled="sending || !form" :label="sending ? data.sending_label : ''" :data="sending ? null : data" :field="sending ? '' : 'send_label'" />
        <p v-if="canvas && !form" class="milk-k-hint">Pick the Order request form {{ settingsPlace(canvas) }}.</p>
        <p v-if="failed" class="milk-bag__failed" role="alert">{{ failed }}</p>
        <div ref="check" class="milk-bag__check"></div>
        <TbText v-if="shows('send_note', data.send_note)" class="milk-bag__note" tag="p" :data="data" field="send_note" />
       </div>
       <div v-if="oneLine && shows('one_note', data.one_note)" class="milk-bag__one">
        <MilkKitTag :data="data" field="one_tag" />
        <TbText v-if="canvas" tag="p" :data="data" field="one_note" />
        <p v-else>{{ fill(data.one_note) }}</p>
       </div>
      </MilkKitPaper>
     </aside>
    </form>
   </template>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-bag {
  padding-block: var(--site-space-above, 72px) var(--site-space-below, 96px);
 }

 .milk-bag__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  padding-bottom: 40px;
 }

 .milk-bag .milk-bag__back {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
  text-decoration: none;
 }

 .milk-bag .milk-bag__back:hover {
  color: var(--site-heading);
 }

 .milk-bag__head .milk-k-eyebrow {
  margin: 0;
 }

 .milk-bag__title.milk-k-h {
  font-size: var(--milk-t-h1);
  line-height: 0.9;
 }

 .milk-bag__lead {
  max-width: 44ch;
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-bag__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  padding-top: 32px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-bag__empty p {
  margin: 0;
  font-size: var(--milk-t-lead);
  color: var(--site-body);
 }

 .milk-bag__grid {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: 64px;
  align-items: start;
 }

 .milk-bag__trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
 }

 .milk-bag__form {
  display: flex;
  flex-direction: column;
  min-width: 0;
 }

 .milk-bag__grp {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  padding: 32px 0;
  border-top: 1px solid var(--site-border);
 }

 .milk-bag__grp:first-child {
  border-top: 2px solid var(--site-heading);
 }

 .milk-bag__gh {
  display: flex;
  align-items: baseline;
  gap: 14px;
  margin: 0;
 }

 .milk-bag__gh span {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  color: var(--milk-red-text);
 }

 .milk-bag__gh h3 {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--milk-t-h3);
  line-height: 1;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }


 .milk-bag__two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
 }

 .milk-bag__hint {
  align-self: end;
  margin: 0;
  padding-bottom: 14px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
  color: var(--site-muted);
 }

 .milk-bag__ways {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
 }

 .milk-bag__ways--one {
  grid-template-columns: minmax(0, 1fr);
  max-width: calc((100% - 24px) / 3);
 }

 .milk-bag__side {
  position: sticky;
  top: 108px;
  margin-top: 12px;
 }

 .milk-bag__ticket {
  padding: 30px 28px 28px;
 }

 .milk-bag__thead {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 2px dashed var(--milk-paper-ink);
 }

 .milk-bag__thead .milk-k-eyebrow {
  margin: 0;
 }

 .milk-bag__state {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--milk-paper-muted);
 }

 .milk-bag__rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--milk-paper-muted);
 }

 .milk-bag__rows div,
 .milk-bag__total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
 }

 .milk-bag__total {
  padding: 16px 0 20px;
  border-top: 2px solid var(--milk-paper-ink);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--milk-paper-ink);
 }

 .milk-bag__total b {
  font-size: 40px;
  line-height: 1;
  letter-spacing: 0;
 }

 .milk-bag__go {
  display: flex;
  flex-direction: column;
  gap: 12px;
 }

 .milk-bag__note {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
  color: var(--milk-paper-muted);
 }

 .milk-bag__failed {
  margin: 0;
  font-size: var(--milk-t-small);
  color: var(--milk-paper-red);
 }

 .milk-bag__check:empty {
  display: none;
 }

 .milk-bag__one {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 18px;
  padding: 12px 14px;
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-bag__one .milk-k-tag {
  flex: none;
 }

 .milk-bag__one p {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
 }

 @media (max-width: 900px) {
  .milk-bag__grid {
   grid-template-columns: minmax(0, 1fr);
   gap: 24px;
  }

  .milk-bag__side {
   position: static;
   margin-top: 0;
  }
 }

 @media (max-width: 600px) {
  .milk-k-block.milk-bag {
   padding-block: var(--site-space-above, 36px) var(--site-space-below, 48px);
  }

  .milk-bag__two,
  .milk-bag__ways {
   grid-template-columns: minmax(0, 1fr);
  }

  .milk-bag__ways--one {
   max-width: none;
  }

  .milk-bag__ticket {
   padding: 26px 20px 22px;
  }
 }
</style>
