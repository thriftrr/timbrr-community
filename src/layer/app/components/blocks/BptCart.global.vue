<script setup>
 // Bar Pool Tables: the cart page (blocks/bpt_cart.js). No checkout and no
 // payment: the visitor's order becomes an email to Randy, who calls them,
 // quotes delivery and takes a deposit by phone.
 //
 // "Your order": the lines in the visitor's cart (app/utils/bpt-cart.js), a
 // table as a row with its matted photo, number and price and a quiet Remove
 // (BptCartLine); then the extras the shop offers, each a row to tick or
 // untick with one tap; then the sum of what has a set price, and one honest
 // line about delivery. "Your details", on a sheet of paper: phone first
 // (Randy calls), name, email if they like, the delivery city, where the
 // table is going, anything else, and one button. Picking the basement ticks
 // the extra whose ID is `stairs`; picking the ground floor unticks it (and
 // ticking the extra picks the basement).
 //
 // Sending checks the answers here first, then posts the picked form as
 // MilkBag and TbForm do: the signed ticket, the time it took, the hidden
 // trap, a Human check when the studio asks for one (428), its field errors
 // (422) shown on our own fields, a time limit on the request, and no second
 // send while one is out. Each answer goes to the form field its label names
 // (bptCartFormFields). When it's in, the order is kept in the browser
 // (bptOrderSave), the cart is emptied and the visitor goes on to the order
 // page with the number (?n=BPT-XXXX).
 //
 // The cart is the visitor's own, read once the page is in the browser, so
 // the server draws only the head. On the canvas nothing is sent or kept: it
 // shows one sample table with the included extras and the stairs ticked. On
 // the site, without a live form the button is greyed over a line that says
 // to call.
 //
 // A phone stacks them: head, order, details. From 900px the order keeps the
 // left (and stays in view) and the details sheet stands on the right.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const cart = bptCartUse();
 const forms = useTimbrrForms();
 const headingTag = useHeadingTag();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();
 const form = computed(() => formNamed(forms.value, props.data.form));
 const fields = computed(() => bptCartFormFields(form.value));

 const ready = ref(Boolean(canvas));
 onMounted(() => (ready.value = true));

 // ── The order ──
 const STAIRS = 'stairs';
 const SAMPLE = bptCartSample()[0];
 const word = (value) => String(value ?? '').trim();
 // The extras the block offers. A set price nobody can read as a number is left for Randy to quote.
 const offered = computed(() =>
  (props.data.extras ?? [])
   .map((item, index) => {
    const mode = ['included', 'set', 'ask'].includes(item?.mode) ? item.mode : 'included';
    const price = mode === 'set' ? bptCartPrice(item?.price_text) : null;
    return { item, index, id: word(item?.id), name: word(item?.name), mode: mode === 'set' && price === null ? 'ask' : mode, price: price ?? 0, priceText: word(item?.price_text) };
   })
   .filter((extra) => canvas || (extra.id && extra.name)),
 );
 const tableId = () => (canvas ? SAMPLE.id : (cart.lines.find((line) => line.kind === 'table')?.id ?? ''));
 const extraLine = (extra) => ({ id: extra.id, kind: 'extra', name: extra.name, detail: '', priceMode: extra.mode, price: extra.price, priceText: extra.priceText, thumb: null, to: '', forTable: tableId() });
 const lines = computed(() => {
  if (!canvas) return cart.lines;
  const ticked = offered.value.filter((extra) => extra.mode === 'included' || extra.id === STAIRS);
  return [SAMPLE, ...ticked.map((extra) => bptCartLine(extraLine(extra))).filter(Boolean)];
 });
 const hasOrder = computed(() => lines.value.some((line) => line.kind === 'table'));
 const offeredIds = computed(() => new Set(offered.value.map((extra) => extra.id)));
 // An offered extra is drawn once, as its row to tick.
 const rows = computed(() => lines.value.filter((line) => line.kind === 'table' || !offeredIds.value.has(line.id)));
 const inCart = (id) => Boolean(id) && lines.value.some((line) => line.id === id);
 const subtotal = computed(() => bptCartSubtotal(lines.value));
 const stairs = computed(() => offered.value.find((extra) => extra.id === STAIRS) ?? null);

 // An offered extra put in the cart somewhere else on the site (the Package
 // block) takes this page's words and price, so the email says what the row says.
 watch(
  () => !canvas && cart.ready && offered.value.filter((extra) => cart.lines.some((line) => line.id === extra.id && line.kind === 'extra' && (line.name !== extra.name || line.priceMode !== extra.mode || line.price !== extra.price || (extra.priceText && line.priceText !== extra.priceText)))),
  (stale) => {
   for (const extra of stale || []) bptCartAdd(extraLine(extra), { open: false });
  },
  { immediate: true },
 );

 function remove(line) {
  if (!canvas) bptCartRemove(line.key);
 }
 function toggle(extra, event) {
  if (canvas) return event.preventDefault();
  if (inCart(extra.id)) bptCartRemove(extra.id);
  else if (hasOrder.value) bptCartAdd(extraLine(extra), { open: false });
  event.target.checked = inCart(extra.id);
 }

 // ── Where it's going ──
 const place = ref(canvas ? 'basement' : ''); // '' | ground | basement
 const placeLabel = (way) => word(props.data.labels?.[way]) || { ground: 'Ground floor or garage', basement: 'Basement, down stairs' }[way] || '';
 function pick(way) {
  if (canvas) return;
  place.value = way;
  delete errors.place;
  if (way === 'basement' && stairs.value && hasOrder.value && !inCart(STAIRS)) bptCartAdd(extraLine(stairs.value), { open: false });
  if (way === 'ground' && inCart(STAIRS)) bptCartRemove(STAIRS);
 }
 // The stairs extra ticked (here, or in another tab): the basement. Unticked: the ground floor.
 watch(
  () => !canvas && cart.lines.some((line) => line.id === STAIRS),
  (has, had) => {
   if (has) place.value = 'basement';
   else if (had && place.value === 'basement') place.value = 'ground';
  },
  { immediate: true },
 );

 // ── The answers ──
 const values = reactive({ phone: '', name: '', email: '', city: '', notes: '' });
 const errors = reactive({});
 // A complaint goes once its box is typed in again; sending checks afresh.
 for (const key of ['phone', 'name', 'email', 'city', 'notes']) watch(() => values[key], () => delete errors[key]);
 const trap = ref('');
 const sending = ref(false);
 const sent = ref(false);
 const failed = ref('');
 const root = ref(null);
 const check = ref(null);
 let opened = 0;
 let number = '';
 onMounted(() => (opened = Date.now()));
 const emailNeeded = computed(() => Boolean(fields.value.email?.required));

 function validate() {
  for (const key of Object.keys(errors)) delete errors[key];
  const digits = values.phone.replace(/\D/g, '').length;
  if (digits < 10 || digits > 15) errors.phone = 'Add a phone number Randy can call, with its area code.';
  if (!values.name.trim()) errors.name = 'Add your name.';
  const email = values.email.trim();
  if (email ? !isFormEmail(email) : emailNeeded.value) errors.email = email ? 'That email doesn’t look right.' : 'Add your email.';
  if (!values.city.trim()) errors.city = 'Add the city and state it’s going to.';
  if (!place.value) errors.place = 'Pick where the table is going.';
  return !Object.keys(errors).length;
 }
 function focusFirstError() {
  nextTick(() => root.value?.querySelector('[aria-invalid="true"]')?.focus());
 }
 const invalid = (key) => (errors[key] ? 'true' : undefined);
 const described = (key) => (errors[key] ? `${uid}-${key}-e` : undefined);

 // ── Sending (as MilkBag and TbForm) ──
 const TIMEOUT = 20000;
 const SORRY = 'Couldn’t send your order. Try again in a minute, or call Randy.';
 function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
   const script = document.createElement('script');
   script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async = true;
   const fail = () => {
    clearTimeout(timer);
    script.remove();
    reject(new Error('Couldn’t load the check. Try again.'));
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
   turnstile.render(check.value, { sitekey: siteKey, callback: resolve, 'error-callback': () => reject(new Error('The check failed. Try again.')), 'timeout-callback': () => reject(new Error('The check ran out of time. Try again.')) });
  });
 }

 // The form's key for an answer → the box here that holds it.
 const OWN = { your_name: 'name', phone: 'phone', email: 'email', delivery_city: 'city', where_is_it_going: 'place', notes: 'notes' };
 const answers = () =>
  bptCartAnswers(
   form.value,
   {
    order_number: number,
    your_name: values.name,
    phone: values.phone,
    email: values.email,
    delivery_city: values.city,
    order: bptCartText(lines.value),
    total: bptCartTotalText(lines.value),
    notes: values.notes,
   },
   { place: place.value, placeLabel: placeLabel(place.value) },
  );
 async function post(token = '') {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), TIMEOUT);
  let res;
  let answer;
  try {
   res = await fetch(`/__timbrr/forms/${encodeURIComponent(form.value.id)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ answers: answers(), page: window.location.pathname, ticket: form.value.ticket, elapsed: Date.now() - opened, trap: trap.value, token }),
    signal: control.signal,
   });
   answer = await res.json().catch(() => null);
  } catch {
   throw new Error(control.signal.aborted ? 'That took too long. Check your connection and try again, or call Randy.' : '');
  } finally {
   clearTimeout(timer);
  }
  if (res.status === 428 && answer?.siteKey && !token) return post(await humanToken(answer.siteKey));
  if (res.status === 422 && answer?.errors) {
   const unplaced = [];
   const keyOf = Object.fromEntries(Object.entries(fields.value).map(([key, field]) => [field.id, key]));
   for (const [id, message] of Object.entries(answer.errors)) {
    if (OWN[keyOf[id]]) errors[OWN[keyOf[id]]] = String(message);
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
  if (canvas || sending.value || sent.value || !form.value || !hasOrder.value) return;
  failed.value = '';
  if (!validate()) return focusFirstError();
  sending.value = true;
  try {
   number ||= bptOrderNumber(props.data.prefix || 'BPT');
   if (!(await post())) return;
   bptOrderSave({
    number,
    at: new Date().toISOString(),
    lines: lines.value.map((line) => ({ ...line })),
    subtotal: subtotal.value,
    total: bptCartTotalText(lines.value),
    name: values.name.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    city: values.city.trim(),
    place: place.value,
    placeLabel: placeLabel(place.value),
    notes: values.notes.trim(),
   });
   sent.value = true;
   timbrrEvent('form_sent');
   bptCartClear();
   await navigateTo(orderPage());
  } catch (error) {
   failed.value = error.message || SORRY;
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
 const callHref = computed(() => safeHref(props.data.call_to));
 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
</script>

<template>
 <BptKitBlock class="bpt-ct">
  <div ref="root" class="bpt-wrap">
   <header class="bpt-head bpt-ct-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
    <component :is="headingTag" v-if="hasHeadline" class="bpt-h2 bpt-ct-h" data-bpt-rise :style="{ '--i': 1 }">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </component>
   </header>

   <div v-if="!ready" class="bpt-ct-wait" aria-hidden="true"></div>

   <p v-else-if="sent" class="bpt-ct-empty__line" role="status">Order sent.</p>

   <div v-else-if="!hasOrder" class="bpt-ct-empty">
    <TbText :data="data" field="empty" tag="p" class="bpt-ct-empty__line" />
    <component :is="linkTo(data.empty_to, data.empty_to_new_tab).is" v-if="shows('empty_label', data.empty_label)" v-bind="linkTo(data.empty_to, data.empty_to_new_tab)" class="bpt-more"><TbText :data="data" field="empty_label" /></component>
   </div>

   <form v-else class="bpt-ct-lay" novalidate @submit.prevent="submit">
    <input v-model="trap" type="text" name="website_url" tabindex="-1" autocomplete="off" inert aria-hidden="true" class="bpt-ct-trap" />

    <section class="bpt-ct-order" :aria-labelledby="`${uid}-order`">
     <TbText :id="`${uid}-order`" :data="data" field="lines_title" tag="h3" class="bpt-h3 bpt-ct-t" />
     <div class="bpt-ct-lines">
      <BptCartLine v-for="line in rows" :key="line.key" :line="line" removable @remove="remove" />
     </div>

     <fieldset v-if="offered.length" class="bpt-ct-extras">
      <TbText :data="data" field="extras_title" tag="legend" class="bpt-meta bpt-ct-extras__t" />
      <label v-for="extra in offered" :key="extra.index" class="bpt-ct-x" :class="{ 'is-on': inCart(extra.id) }">
       <input type="checkbox" class="bpt-ct-x__tick" :checked="inCart(extra.id)" @click="canvas && $event.preventDefault()" @change="toggle(extra, $event)" />
       <span class="bpt-ct-x__words">
        <TbText :data="data" :field="`extras.${extra.index}.name`" class="bpt-ct-x__name" />
        <TbText v-if="shows(`extras.${extra.index}.note`, extra.item.note)" :data="data" :field="`extras.${extra.index}.note`" class="bpt-ct-x__note" />
       </span>
       <TbText v-if="shows(`extras.${extra.index}.price_text`, extra.item.price_text)" :data="data" :field="`extras.${extra.index}.price_text`" class="bpt-ct-x__price" :class="{ 'bpt-ct-x__price--set': extra.mode === 'set' }" />
      </label>
     </fieldset>

     <div class="bpt-ct-sum" aria-live="polite">
      <TbText :data="data" field="sum_label" class="bpt-ct-sum__l" />
      <b class="bpt-ct-sum__n">{{ bptCartMoney(subtotal) }}</b>
     </div>
     <TbText v-if="shows('sum_note', data.sum_note)" :data="data" field="sum_note" tag="p" class="bpt-ct-sum__note" multiline />
    </section>

    <section class="bpt-ct-details" :aria-labelledby="`${uid}-details`">
     <TbText :id="`${uid}-details`" :data="data" field="details_title" tag="h3" class="bpt-h3 bpt-ct-t" />

     <div class="bpt-ct-f">
      <label :for="`${uid}-phone`" class="bpt-ct-l"><TbText :data="data" field="labels.phone" /></label>
      <input :id="`${uid}-phone`" v-model="values.phone" class="bpt-ct-i" type="tel" name="tel" autocomplete="tel" inputmode="tel" maxlength="40" required :readonly="Boolean(canvas)" :aria-invalid="invalid('phone')" :aria-describedby="described('phone')" />
      <p v-if="errors.phone" :id="`${uid}-phone-e`" class="bpt-ct-e">{{ errors.phone }}</p>
     </div>

     <div class="bpt-ct-f">
      <label :for="`${uid}-name`" class="bpt-ct-l"><TbText :data="data" field="labels.name" /></label>
      <input :id="`${uid}-name`" v-model="values.name" class="bpt-ct-i" type="text" name="name" autocomplete="name" maxlength="120" required :readonly="Boolean(canvas)" :aria-invalid="invalid('name')" :aria-describedby="described('name')" />
      <p v-if="errors.name" :id="`${uid}-name-e`" class="bpt-ct-e">{{ errors.name }}</p>
     </div>

     <div class="bpt-ct-f">
      <label :for="`${uid}-email`" class="bpt-ct-l"><TbText :data="data" field="labels.email" /> <span v-if="!emailNeeded" class="bpt-ct-opt">optional</span></label>
      <input :id="`${uid}-email`" v-model="values.email" class="bpt-ct-i" type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" :required="emailNeeded" :readonly="Boolean(canvas)" :aria-invalid="invalid('email')" :aria-describedby="described('email')" />
      <p v-if="errors.email" :id="`${uid}-email-e`" class="bpt-ct-e">{{ errors.email }}</p>
     </div>

     <div class="bpt-ct-f">
      <label :for="`${uid}-city`" class="bpt-ct-l"><TbText :data="data" field="labels.city" /></label>
      <input :id="`${uid}-city`" v-model="values.city" class="bpt-ct-i" type="text" name="city" autocomplete="address-level2" maxlength="120" required :readonly="Boolean(canvas)" :aria-invalid="invalid('city')" :aria-describedby="described('city')" />
      <p v-if="errors.city" :id="`${uid}-city-e`" class="bpt-ct-e">{{ errors.city }}</p>
     </div>

     <fieldset class="bpt-ct-f bpt-ct-where">
      <TbText :data="data" field="labels.where" tag="legend" class="bpt-ct-l" />
      <div class="bpt-ct-ways">
       <label v-for="way in ['ground', 'basement']" :key="way" class="bpt-ct-way" :class="{ 'is-on': place === way }">
        <input type="radio" class="bpt-ct-way__tick" :name="`${uid}-where`" :value="way" :checked="place === way" required :aria-invalid="invalid('place')" :aria-describedby="described('place')" @click="canvas && $event.preventDefault()" @change="pick(way)" />
        <TbText :data="data" :field="`labels.${way}`" />
       </label>
      </div>
      <p v-if="errors.place" :id="`${uid}-place-e`" class="bpt-ct-e">{{ errors.place }}</p>
      <p v-else-if="place === 'basement' && stairs && inCart('stairs')" class="bpt-ct-help" role="status">{{ stairs.name }}<template v-if="stairs.priceText">, {{ stairs.priceText }}</template>: added to your order.</p>
     </fieldset>

     <div class="bpt-ct-f">
      <label :for="`${uid}-notes`" class="bpt-ct-l"><TbText :data="data" field="labels.notes" /> <span class="bpt-ct-opt">optional</span></label>
      <textarea :id="`${uid}-notes`" v-model="values.notes" class="bpt-ct-i bpt-ct-i--long" name="notes" rows="3" maxlength="2000" :readonly="Boolean(canvas)" :aria-invalid="invalid('notes')" :aria-describedby="described('notes')"></textarea>
      <p v-if="errors.notes" :id="`${uid}-notes-e`" class="bpt-ct-e">{{ errors.notes }}</p>
     </div>

     <div class="bpt-ct-go">
      <button type="submit" class="bpt-btn bpt-btn--wide bpt-ct-send" :disabled="sending || (!form && !canvas)">
       <template v-if="sending">{{ data.sending_label || 'Sending…' }}</template>
       <TbText v-else :data="data" field="send_label" />
      </button>
      <p v-if="canvas && !form" class="bpt-ct-hint">Pick the order form {{ settingsPlace(canvas) }}. Until it’s live, the site shows the line below under a greyed button.</p>
      <p v-if="!form && shows('off_line', data.off_line)" class="bpt-ct-off">
       <component :is="callHref && !canvas ? 'a' : 'span'" :href="callHref && !canvas ? callHref : undefined"><TbText :data="data" field="off_line" /></component>
      </p>
      <p v-if="failed" class="bpt-ct-failed" role="alert">{{ failed }}</p>
      <div ref="check" class="bpt-ct-check"></div>
      <TbText v-if="form && shows('send_note', data.send_note)" :data="data" field="send_note" tag="p" class="bpt-ct-note" multiline />
     </div>
    </section>
   </form>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-ct .bpt-ct-head {
  margin-bottom: clamp(24px, 3vw, 36px);
 }

 /* The page's opening words: a size up from a section's. */
 .bpt-ct .bpt-ct-h {
  font-size: var(--bpt-t-3xl);
  line-height: 1.04;
  letter-spacing: -0.025em;
 }

 /* Before the browser has read the cart: room held, nothing drawn. */
 .bpt-ct-wait {
  min-height: 40vh;
 }

 /* ── Empty ── */
 .bpt-ct-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 28px 0 8px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-ct-empty__line {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.2;
  letter-spacing: -0.015em;
  color: var(--bpt-heading);
 }

 /* ── The lay ── */
 .bpt-ct-lay {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 40px;
 }

 .bpt-ct-trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
 }

 .bpt-ct-order,
 .bpt-ct-details {
  min-width: 0;
 }

 .bpt-ct .bpt-ct-t {
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
 }

 /* ── Your order ── */
 .bpt-ct-lines {
  margin-top: 8px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-ct-extras {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  margin: 28px 0 0;
  padding: 0;
  border: 0;
 }

 .bpt-ct-extras__t {
  padding: 0;
  margin-bottom: 12px;
 }

 /* An extra: a whole row to press, a tick, its words, its price words. */
 .bpt-ct-x {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 2px 14px;
  min-height: 56px;
  padding: 14px 16px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  cursor: pointer;
  transition:
   border-color 0.15s ease,
   background-color 0.15s ease;
 }

 .bpt-ct-x:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-ct-x.is-on {
  border-color: var(--bpt-accent);
  background: color-mix(in srgb, var(--bpt-accent) 7%, var(--bpt-card));
 }

 .bpt-ct-x:focus-within {
  outline: 2px solid var(--bpt-accent);
  outline-offset: 2px;
 }

 .bpt-ct-x__tick {
  grid-row: span 2;
  width: 22px;
  height: 22px;
  margin: 2px 0 0;
  accent-color: var(--bpt-accent);
  cursor: pointer;
 }

 .bpt-ct-x__tick:focus-visible {
  outline: none;
 }

 .bpt-ct-x__words {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
 }

 .bpt-ct-x__name {
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-heading);
 }

 .bpt-ct-x__note {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 /* "Included" and "Price from Randy" are said, in ordinary type; a set price is a numeral. */
 .bpt-ct-x__price {
  grid-column: 2;
  margin-top: 4px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-body);
 }

 .bpt-ct-x__price--set {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-base);
  font-variant-numeric: lining-nums;
  color: var(--bpt-heading);
 }

 /* The sum: a rule, the words, the numeral. */
 .bpt-ct-sum {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1.5px solid var(--bpt-heading);
 }

 .bpt-ct-sum__l {
  font-weight: 700;
  font-size: var(--bpt-t-base);
  color: var(--bpt-heading);
 }

 .bpt-ct-sum__n {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  font-variant-numeric: lining-nums;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--bpt-heading);
  white-space: nowrap;
 }

 .bpt-ct-sum__note {
  max-width: 44ch;
  margin: 10px 0 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-muted);
  text-wrap: pretty;
 }

 /* ── Your details: a sheet of paper ── */
 .bpt-ct-details {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px 16px 22px;
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  box-shadow: 0 1px 0 var(--bpt-line);
 }

 .bpt-ct-f {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
 }

 /* Labels: 15px, bold. */
 .bpt-ct-l {
  display: block;
  margin-bottom: 8px;
  padding: 0;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.35;
  color: var(--bpt-heading);
 }

 .bpt-ct-opt {
  margin-left: 4px;
  font-weight: 500;
  font-size: var(--bpt-t-xs);
  color: var(--bpt-muted);
 }

 /* Fields: 56px tall, a 1.5px line, never under 16px type (phones zoom in on less). */
 .bpt-ct-i {
  width: 100%;
  min-height: 56px;
  margin: 0;
  padding: 14px 16px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  font-family: var(--site-font-body);
  font-weight: 500;
  font-size: max(16px, var(--bpt-t-base));
  line-height: 1.4;
  color: var(--bpt-heading);
  appearance: none;
 }

 .bpt-ct-i--long {
  min-height: 112px;
  resize: vertical;
 }

 .bpt-ct-i:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-ct-i:focus {
  border-color: var(--bpt-accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--bpt-accent) 22%, transparent);
  outline: 2px solid var(--bpt-accent);
  outline-offset: 1px;
 }

 .bpt-ct-i[aria-invalid='true'] {
  border-color: var(--site-alert, var(--bpt-hold));
  border-width: 2px;
 }

 /* Where it's going: two rows to press, filled when chosen. */
 .bpt-ct-ways {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
 }

 .bpt-ct-way {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 12px 16px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-card);
  font-weight: 600;
  font-size: max(16px, var(--bpt-t-base));
  line-height: 1.3;
  color: var(--bpt-heading);
  text-wrap: balance;
  cursor: pointer;
 }

 .bpt-ct-way:hover {
  border-color: var(--bpt-accent);
 }

 .bpt-ct-way:focus-within {
  outline: 2px solid var(--bpt-accent);
  outline-offset: 2px;
 }

 .bpt-ct-way.is-on {
  border-color: var(--bpt-accent);
  background: var(--bpt-accent);
  color: var(--bpt-accent-ink);
 }

 .bpt-ct-way__tick {
  flex: none;
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--bpt-accent);
 }

 .bpt-ct-way__tick:focus-visible {
  outline: none;
 }

 .bpt-ct-way.is-on .bpt-ct-way__tick {
  accent-color: var(--bpt-accent-ink);
 }

 .bpt-ct-help {
  margin: 8px 0 0;
  font-weight: 500;
  font-size: calc(14 * var(--bpt-u));
  line-height: 1.4;
  color: var(--bpt-muted);
 }

 /* A mistake: bold, with a sight before it. */
 .bpt-ct-e,
 .bpt-ct-failed {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 8px 0 0;
  font-weight: 700;
  font-size: calc(14 * var(--bpt-u));
  line-height: 1.4;
  color: var(--site-alert, var(--bpt-hold));
 }

 .bpt-ct-e::before,
 .bpt-ct-failed::before {
  content: '';
  flex: none;
  width: 6px;
  height: 6px;
  margin-left: 2px;
  border-radius: 1px;
  background: currentColor;
  transform: translateY(-1px) rotate(45deg);
 }

 /* ── Send ── */
 .bpt-ct-go {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
 }

 .bpt-ct-send:disabled {
  opacity: 0.55;
  cursor: not-allowed;
 }

 .bpt-ct-failed {
  margin: 0;
 }

 .bpt-ct-check:empty {
  display: none;
 }

 .bpt-ct-note,
 .bpt-ct-off {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-muted);
  text-wrap: pretty;
 }

 .bpt-ct-off {
  font-weight: 600;
  color: var(--bpt-heading);
 }

 .bpt-ct-off a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--bpt-accent);
  text-underline-offset: 4px;
 }

 .bpt-ct-hint {
  margin: 0;
  padding: 12px 14px;
  border: 1.5px dashed var(--bpt-line-strong);
  border-radius: var(--bpt-r-thumb);
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-ct-x {
   transition: none;
  }
 }

 /* ── With room ── */
 @media (min-width: 640px) {
  .bpt-ct-details {
   padding: 36px 36px 32px;
  }

  .bpt-ct-x {
   grid-template-columns: auto minmax(0, 1fr) auto;
   column-gap: 16px;
  }

  .bpt-ct-x__price {
   grid-column: 3;
   grid-row: 1;
   margin-top: 0;
   line-height: 1.6;
   text-align: right;
   white-space: nowrap;
  }

  .bpt-ct-x__price--set {
   line-height: 1.4;
  }
 }

 /* The order on the left, in view while the details are filled in on the right. */
 @media (min-width: 900px) {
  .bpt-ct-lay {
   grid-template-columns: minmax(0, 1fr) minmax(0, 30rem);
   align-items: start;
   gap: clamp(40px, 6vw, 88px);
  }

  .bpt-ct-order {
   position: sticky;
   top: 96px;
  }

  .bpt-ct-details {
   padding: 40px 40px 36px;
  }
 }
</style>
