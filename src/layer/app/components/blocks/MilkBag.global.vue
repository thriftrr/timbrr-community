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
 // Across the top, "How this works" (MilkPaySteps): send, pay on Venmo, Micah
 // checks the amount, it ships. A bag of only beats and tapes has no way to
 // pick and no shipping (the files are emailed); a mixed bag ships or is picked
 // up for its goods. Shipping is by boxes (bagBoxes: each line's ship size
 // counts points, the points pick the box) unless the block says flat. The
 // address is the usual fieldset, shown for Ship it; the form gets it whole
 // (`address`) and, when it has them, in parts (ship_to … zip).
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
 const hasGoods = computed(() => bagHasGoods(lines.value));
 const mixed = computed(() => hasGoods.value && lines.value.some((line) => line.digital));
 const oneLine = computed(() => lines.value.find((line) => line.one));
 // [n] and the word after it: "1 thing", "2 things" (the word loses its s for one).
 // [n] and [name], or the older {n} and {name} (utils/milk-collections.js milkFill).
 const fill = (value) =>
  milkFill(
   String(value ?? '').replace(/(?:\{n\}|\[n\])(\s+)(\p{L}+?)s\b/gu, (all, space, word) => (count.value === 1 ? `1${space}${word}` : all)),
   { n: count.value, name: milkShortName(oneLine.value), box: boxWords.value, price: milkMoney(boxed.value?.price ?? 0) },
  );

 // ── How they want it ──
 const WAYS = { ship: 'Ship it', pickup: 'Pick up', digital: 'Digital' };
 // Only files: emailed, nothing to pick. Anything to ship: Ship it or Pick up
 // (the files in it are emailed either way).
 const delivery = ref('ship');
 watch(
  digitalOnly,
  (only) => {
   if (only) delivery.value = 'digital';
   else if (delivery.value === 'digital') delivery.value = 'ship';
  },
  { immediate: true },
 );
 const ways = computed(() => (digitalOnly.value ? [] : ['ship', 'pickup']));
 const byBox = computed(() => props.data.shipping_mode !== 'flat');
 const boxed = computed(() => (byBox.value ? bagBoxes(lines.value, props.data.boxes) : null));
 const boxNames = computed(() => ({ small: props.data.boxes?.small_name || 'small', medium: props.data.boxes?.medium_name || 'medium', large: props.data.boxes?.large_name || 'large' }));
 const boxWords = computed(() => (boxed.value ? milkBoxWords(boxed.value.boxes, boxNames.value) : ''));
 const shipping = computed(() => (delivery.value !== 'ship' ? 0 : byBox.value ? (boxed.value?.price ?? 0) : Math.max(0, Number(props.data.shipping) || 0)));
 const total = computed(() => Math.round((subtotal.value + shipping.value) * 100) / 100);
 const shipLine = computed(() => (delivery.value === 'ship' ? 'ship_line' : delivery.value === 'pickup' ? 'pickup_line' : 'digital_line'));
 // The shipping row's words: by box it names the box ("Shipping · medium box").
 const boxLine = computed(() => (delivery.value === 'ship' && byBox.value && boxWords.value ? fill(props.data.box_line || 'Shipping · [box]') : ''));
 // Under Ship it: by box, this bag's price and box; flat, the block's own note.
 function wayNote(way) {
  if (way === 'ship' && byBox.value && boxWords.value && !canvas) return fill(props.data.box_note || '[price] · [box]');
  return props.data.choices?.[`${way}_note`];
 }

 // ── The answers ──
 const values = reactive({ name: '', email: '', phone: '', ship_to: '', line1: '', line2: '', city: '', state: '', zip: '', venmo: '', notes: '' });
 const US_STATES = [['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'], ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['PR', 'Puerto Rico'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming']].map(([value, label]) => ({ value, label }));
 const ZIP = /^\d{5}(?:-?\d{4})?$/;
 const shipTo = () => values.ship_to.trim() || values.name.trim();
 // The street part, one line each: "2418 N Halsted St", "Apt 3", "Chicago, IL 60614".
 const streetLines = () => [values.line1.trim(), values.line2.trim(), `${values.city.trim()}, ${values.state} ${values.zip.trim()}`.trim()].filter(Boolean);
 const addressText = () => [shipTo(), ...streetLines()].join('\n');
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
  line1: 'Add the street address.',
  city: 'Add the city.',
  state: 'Pick the state.',
  zip: 'Add a 5-digit ZIP (or ZIP+4).',
 };
 function validate() {
  for (const key of Object.keys(errors)) delete errors[key];
  if (!values.name.trim()) errors.name = ERRORS.name;
  if (!isFormEmail(values.email.trim())) errors.email = ERRORS.email;
  if (!values.venmo.trim()) errors.venmo = ERRORS.venmo;
  if (delivery.value === 'ship') {
   if (!values.line1.trim()) errors.line1 = ERRORS.line1;
   if (!values.city.trim()) errors.city = ERRORS.city;
   if (!values.state) errors.state = ERRORS.state;
   if (!ZIP.test(values.zip.trim())) errors.zip = ERRORS.zip;
  }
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

 const KEYS = { order_number: null, your_name: 'name', email: 'email', phone: 'phone', delivery: null, address: 'line1', ship_to: 'ship_to', address_line_1: 'line1', address_line_2: 'line2', city: 'city', state: 'state', zip: 'zip', venmo: 'venmo', notes: 'notes', bag: null, total: null };
 // The way picked, as the form's own option where it has one.
 function deliveryAnswer(field) {
  const label = WAYS[delivery.value];
  const shown = String(props.data.choices?.[`${delivery.value}_title`] ?? '').trim().toLowerCase();
  const option = (field.options ?? []).find((entry) => [label.toLowerCase(), shown].includes(String(entry.l ?? '').trim().toLowerCase()));
  return option?.l ?? label;
 }
 // A State field with its own options gets its own words for the one picked.
 function stateAnswer(field, code) {
  const name = US_STATES.find((one) => one.value === code)?.label ?? code;
  const option = (field.options ?? []).find((entry) => [code, name].map((word) => word.toLowerCase()).includes(String(entry.l ?? entry.label ?? entry ?? '').trim().toLowerCase()));
  return option ? (option.l ?? option.label ?? option) : code;
 }
 function totalText() {
  const files = mixed.value ? '; files emailed' : '';
  if (delivery.value === 'ship') return `${milkMoney(total.value)} (subtotal ${milkMoney(subtotal.value)} + shipping ${milkMoney(shipping.value)}${boxWords.value && byBox.value ? `, ${boxWords.value}` : ''}${files})`;
  return `${milkMoney(total.value)} (${WAYS[delivery.value].toLowerCase()}, no shipping${files})`;
 }
 function answers() {
  const byKey = {
   order_number: number,
   your_name: values.name.trim(),
   email: values.email.trim(),
   phone: values.phone.trim(),
   ...(delivery.value === 'ship'
    ? { address: addressText(), ship_to: shipTo(), address_line_1: values.line1.trim(), address_line_2: values.line2.trim(), city: values.city.trim(), state: values.state, zip: values.zip.trim() }
    : {}),
   venmo: values.venmo.trim(),
   notes: values.notes.trim(),
   bag: bagLinesText(lines.value),
   total: totalText(),
  };
  const out = {};
  for (const [key, field] of Object.entries(fields.value)) {
   if (key === 'delivery') out[field.id] = deliveryAnswer(field);
   else if (key === 'state' && byKey.state && field.options?.length) out[field.id] = stateAnswer(field, byKey.state);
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
    address: delivery.value === 'ship' ? streetLines().join('\n') : '',
    ship_to: delivery.value === 'ship' ? shipTo() : '',
    box: delivery.value === 'ship' && byBox.value ? boxWords.value : '',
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

   <MilkPaySteps v-if="data.flow_on !== false && (canvas || (ready && lines.length))" :data="data" :current="1" :delivery="delivery" class="milk-bag__flow" />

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
       <TbText v-if="digitalOnly && shows('digital_only_note', data.digital_only_note)" class="milk-bag__only" tag="p" :data="data" field="digital_only_note" />
       <template v-else-if="!digitalOnly">
        <div class="milk-bag__ways" role="radiogroup" :aria-labelledby="`${uid}-s2`">
         <MilkChoice v-for="way in ways" :key="way" name="delivery" :value="way" :checked="delivery === way" :title="data.choices?.[`${way}_title`] || WAYS[way]" :note="wayNote(way)" @pick="delivery = way" />
        </div>
        <TbText v-if="(mixed || canvas) && shows('mixed_note', data.mixed_note)" class="milk-bag__mixed" tag="p" :data="data" field="mixed_note" />
       </template>
       <fieldset v-if="delivery === 'ship' && !digitalOnly" class="milk-bag__addr">
        <TbText tag="legend" class="milk-bag__legend" :data="data" field="address_label" />
        <MilkKitField v-model="values.ship_to" :label="data.ship_to_label" :placeholder="values.name || data.ship_to_placeholder || data.name_placeholder" name="ship-to" autocomplete="shipping name" :error="errors.ship_to" />
        <MilkKitField v-model="values.line1" :label="data.line1_label" :placeholder="data.line1_placeholder" name="address-line1" autocomplete="shipping address-line1" required :error="errors.line1" />
        <MilkKitField v-model="values.line2" :label="data.line2_label" :placeholder="data.line2_placeholder" name="address-line2" autocomplete="shipping address-line2" :error="errors.line2" />
        <div class="milk-bag__csz">
         <MilkKitField v-model="values.city" class="milk-bag__city" :label="data.city_label" :placeholder="data.city_placeholder" name="city" autocomplete="shipping address-level2" required :error="errors.city" />
         <MilkKitField v-model="values.state" kind="select" :options="US_STATES" :label="data.state_label" placeholder="—" name="state" autocomplete="shipping address-level1" required :error="errors.state" />
         <MilkKitField v-model="values.zip" :label="data.zip_label" :placeholder="data.zip_placeholder" name="postal-code" autocomplete="shipping postal-code" inputmode="numeric" :maxlength="10" required :error="errors.zip" />
        </div>
       </fieldset>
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
        <div v-if="boxLine"><span>{{ boxLine }}</span><span>{{ milkMoney(shipping) }}</span></div>
        <div v-else><TbText :data="data" :field="shipLine" /><span>{{ milkMoney(shipping) }}</span></div>
       </div>
       <div class="milk-bag__total">
        <TbText :data="data" field="total_label" />
        <b>{{ milkMoney(total) }}</b>
       </div>
       <div class="milk-bag__go">
        <TbText v-if="shows('pay_first', data.pay_first)" class="milk-bag__payfirst" tag="p" :data="data" field="pay_first" />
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

 .milk-bag__flow {
  margin-bottom: 40px;
 }

 .milk-bag__ways {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .milk-bag__only,
 .milk-bag__mixed {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.6;
  color: var(--site-body);
 }

 .milk-bag__only {
  padding: 16px 18px;
  border: 2px solid var(--site-heading);
  color: var(--site-heading);
 }

 .milk-bag__addr {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  margin: 4px 0 0;
  padding: 0;
  border: 0;
 }

 .milk-bag__legend {
  padding: 0;
  margin-bottom: 4px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-bag__csz {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 16px;
 }

 .milk-bag__payfirst {
  margin: 0;
  padding: 10px 12px;
  border-left: 4px solid var(--milk-paper-red);
  background: color-mix(in srgb, var(--milk-paper-red) 8%, transparent);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.55;
  color: var(--milk-paper-ink);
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
  font-size: calc(40px * var(--site-heading-scale));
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

  .milk-bag__csz {
   grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .milk-bag__city {
   grid-column: 1 / -1;
  }

  .milk-bag__flow {
   margin-bottom: 24px;
  }

  .milk-bag__ticket {
   padding: 26px 20px 22px;
  }
 }
</style>
