<script setup>
 // Bar Pool Tables: "Order a table" (blocks/bpt_builder.js). Five steps, each
 // a question with its answers as big rows to press (a radio group under a
 // fieldset and legend): size, maker, finish (photos of tables that sold in
 // it), cloth (round swatches) and the coin box. Then the Ready-to-Play
 // Package as a card to tick, and "Send it to Randy": the picks summed up as
 // a spec sheet with the price the last tables of that size sold for, the
 // phone, name, city and anything else, and one button.
 //
 // Sending posts the picked form with each answer under the question that
 // has the same words (app/utils/bpt-builder.js) and the shared sender
 // (formSendAnswers): ticket, trap, Human check, field errors on our own
 // fields. Then the visitor goes on to `sent_to`.
 //
 // A link's query picks for them (?size=7′&finish=Light Oak). On the canvas
 // nothing is sent and the sample picks show what a chosen row looks like.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const forms = useTimbrrForms();
 const headingTag = useHeadingTag();
 const route = useRoute();
 const uid = useId();
 const form = computed(() => formNamed(forms.value, props.data.form));
 const word = (value) => String(value ?? '').trim();

 const STEPS = [
  { key: 'size', list: 'sizes', name: 'label', kind: 'rows' },
  { key: 'maker', list: 'makers', name: 'label', kind: 'pairs' },
  { key: 'finish', list: 'finishes', name: 'name', kind: 'tiles' },
  { key: 'cloth', list: 'cloths', name: 'name', kind: 'swatches' },
  { key: 'coin', list: 'coins', name: 'label', kind: 'rows' },
 ];
 // Each step's answers that have words (all of them on the canvas, to type into).
 const items = (step) => (props.data[step.list] ?? []).map((item, index) => ({ item, index })).filter(({ item }) => canvas || word(item?.[step.name]));
 const steps = computed(() => STEPS.map((step, n) => ({ ...step, n, items: items(step) })).filter((step) => step.items.length));

 // The picks, by index into each list; -1 is none.
 const picks = reactive({ size: -1, maker: -1, finish: -1, cloth: -1, coin: -1 });
 const withPackage = ref(false);
 if (canvas) Object.assign(picks, { size: 1, maker: 0, finish: 0, cloth: 0, coin: 0 });
 onMounted(() => {
  if (canvas) return;
  const query = route?.query ?? {};
  for (const step of STEPS) {
   const at = bptBuilderPick(props.data[step.list], query[step.key], step.name);
   if (at >= 0) picks[step.key] = at;
  }
  if (/^(1|yes|true|on)$/i.test(word(query.package))) withPackage.value = true;
 });
 const picked = (step) => (picks[step.key] >= 0 ? word(props.data[step.list]?.[picks[step.key]]?.[step.name]) : '');
 function pick(step, index) {
  if (canvas) return;
  picks[step.key] = index;
  if (step.key === 'size') delete errors.size;
 }
 const clothColor = (item) => (/^#[0-9a-f]{6}$/i.test(word(item?.color)) ? item.color : '#1f7fd0');
 const swatchStyle = (item) => ({ '--bpt-bd-cloth': clothColor(item) });

 // ── The summary ──
 const label = (key) => word(props.data.labels?.[key]) || BPT_BUILDER_LABELS[key];
 const none = computed(() => word(props.data.summary_none) || 'No preference');
 const summary = computed(() => steps.value.map((step) => ({ key: step.key, label: label(step.key), value: picked(step) })));
 const priceLine = computed(() => {
  const size = picks.size >= 0 ? word(props.data.sizes?.[picks.size]?.label) : '';
  if (!size) return '';
  const row = (props.data.prices ?? []).find((entry) => bptBuilderNorm(entry?.size) === bptBuilderNorm(size));
  return row ? bptBuilderPriceLine(props.data.price_line, size, row.text) : '';
 });
 const packageWords = computed(() => (withPackage.value ? word(props.data.package_added) || 'Yes' : ''));

 // ── The details ──
 const values = reactive({ phone: '', name: '', city: '', notes: '' });
 const errors = reactive({});
 for (const key of Object.keys(values)) watch(() => values[key], () => delete errors[key]);
 const trap = ref('');
 const sending = ref(false);
 const sent = ref(false);
 const failed = ref('');
 const root = ref(null);
 const check = ref(null);
 let opened = 0;
 onMounted(() => (opened = Date.now()));

 function validate() {
  for (const key of Object.keys(errors)) delete errors[key];
  if (steps.value.some((step) => step.key === 'size') && picks.size < 0) errors.size = 'Pick a size, or Not sure yet.';
  const digits = values.phone.replace(/\D/g, '').length;
  if (digits < 10 || digits > 15) errors.phone = 'Add a phone number Randy can call, with its area code.';
  if (!values.name.trim()) errors.name = 'Add your name.';
  if (!values.city.trim()) errors.city = 'Add the city and state it’s going to.';
  return !Object.keys(errors).length;
 }
 function focusFirstError() {
  nextTick(() => root.value?.querySelector('[aria-invalid="true"]')?.focus());
 }
 const invalid = (key) => (errors[key] ? 'true' : undefined);
 const described = (key) => (errors[key] ? `${uid}-${key}-e` : undefined);

 function answers() {
  const said = { phone: values.phone, name: values.name, city: values.city, notes: values.notes, package: packageWords.value };
  for (const step of STEPS) said[step.key] = picked(step);
  return bptBuilderAnswers(form.value, said, props.data.labels);
 }
 function sentPage() {
  const to = safeHref(props.data.sent_to);
  return to && /^\/(?![/\\])/.test(to) ? to : '/contact/sent';
 }
 async function submit() {
  if (canvas || sending.value || sent.value || !form.value) return;
  failed.value = '';
  if (!validate()) return focusFirstError();
  sending.value = true;
  try {
   const result = await formSendAnswers({ form: form.value, answers: answers(), opened, trap: trap.value, checkEl: check.value });
   if (result.errors) {
    const fields = bptBuilderFields(form.value, props.data.labels);
    const keyOf = Object.fromEntries(Object.entries(fields).map(([key, field]) => [field.id, key]));
    const unplaced = [];
    for (const [id, message] of Object.entries(result.errors)) {
     const key = keyOf[id];
     if (key && key in values) errors[key] = message;
     else if (key === 'size') errors.size = message;
     else if (message) unplaced.push(message);
    }
    if (unplaced.length) failed.value = unplaced.join(' ');
    return focusFirstError();
   }
   sent.value = true;
   timbrrEvent('form_sent');
   await navigateTo(sentPage());
  } catch (error) {
   failed.value = error.message || 'Couldn’t send your order. Try again in a minute, or call Randy.';
  } finally {
   sending.value = false;
  }
 }

 const callHref = computed(() => safeHref(props.data.call_to));
 const hasHeadline = computed(() => shows('headline', props.data.headline) || shows('headline_em', props.data.headline_em));
 const hasHead = computed(() => hasHeadline.value || shows('tagline', props.data.tagline) || shows('lede', props.data.lede));
 const stepTitle = (key) => `${key}_title`;
</script>

<template>
 <BptKitBlock class="bpt-bd">
  <div ref="root" class="bpt-wrap">
   <header v-if="hasHead" class="bpt-head bpt-bd-head">
    <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" data-bpt-rise />
    <component :is="headingTag" v-if="hasHeadline" class="bpt-h2" data-bpt-rise :style="{ '--i': 1 }">
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
    </component>
    <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" data-bpt-rise :style="{ '--i': 2 }" />
   </header>

   <form class="bpt-bd-lay" novalidate @submit.prevent="submit">
    <input v-model="trap" type="text" name="website_url" tabindex="-1" autocomplete="off" inert aria-hidden="true" class="bpt-bd-trap" />

    <div class="bpt-bd-steps">
     <fieldset v-for="step in steps" :key="step.key" class="bpt-bd-step" :class="`bpt-bd-step--${step.kind}`" :aria-describedby="step.key === 'size' ? described('size') : undefined">
      <legend class="bpt-bd-legend">
       <span class="bpt-bd-num" aria-hidden="true" data-bpt-pop>{{ step.n + 1 }}</span>
       <span class="bpt-bd-legend__words">
        <TbText v-if="shows(`${step.key}_tagline`, data[`${step.key}_tagline`])" :data="data" :field="`${step.key}_tagline`" class="bpt-eb" />
        <TbText :data="data" :field="stepTitle(step.key)" class="bpt-h3 bpt-bd-q" />
       </span>
      </legend>
      <TbText v-if="shows(`${step.key}_lede`, data[`${step.key}_lede`])" :data="data" :field="`${step.key}_lede`" tag="p" class="bpt-bd-lede" />

      <div class="bpt-bd-opts" role="presentation">
       <label v-for="{ item, index } in step.items" :key="index" class="bpt-bd-opt" :class="[`bpt-bd-opt--${step.kind}`, { 'is-on': picks[step.key] === index }]" data-bpt-rise :style="{ '--i': Math.min(index, 8) }">
        <input type="radio" class="bpt-bd-opt__tick" :name="`${uid}-${step.key}`" :value="index" :checked="picks[step.key] === index" :aria-invalid="step.key === 'size' ? invalid('size') : undefined" @click="canvas && $event.preventDefault()" @change="pick(step, index)" />
        <template v-if="step.kind === 'tiles'">
         <span class="bpt-bd-tile__ph">
          <TbImage :image="item.image" :field="`finishes.${index}.image`" ratio="4 / 3" sizes="(min-width: 900px) 20vw, 45vw" />
          <span class="bpt-bd-tile__check" aria-hidden="true"><svg viewBox="0 0 14 14" width="14" height="14" fill="none"><path d="m3 7.5 2.5 2.5L11 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
         </span>
         <TbText :data="data" :field="`finishes.${index}.name`" class="bpt-bd-tile__name" />
         <TbText v-if="shows(`finishes.${index}.note`, item.note)" :data="data" :field="`finishes.${index}.note`" class="bpt-bd-tile__note" />
        </template>
        <template v-else-if="step.kind === 'swatches'">
         <span class="bpt-bd-swatch" :style="swatchStyle(item)" aria-hidden="true"></span>
         <TbText :data="data" :field="`cloths.${index}.name`" class="bpt-bd-swatch__name" />
        </template>
        <template v-else>
         <span class="bpt-bd-dot" aria-hidden="true"></span>
         <TbText :data="data" :field="`${step.list}.${index}.${step.name}`" class="bpt-bd-opt__label" />
         <TbText v-if="step.kind === 'rows' && shows(`${step.list}.${index}.note`, item.note)" :data="data" :field="`${step.list}.${index}.note`" class="bpt-bd-opt__note" />
        </template>
       </label>
      </div>
      <p v-if="step.key === 'size' && errors.size" :id="`${uid}-size-e`" class="bpt-bd-e">{{ errors.size }}</p>
      <TbText v-if="step.key === 'size' && shows('size_line', data.size_line)" :data="data" field="size_line" tag="p" class="bpt-bd-foot" />
     </fieldset>

     <section v-if="data.package_show !== false" class="bpt-bd-pk-wrap" :aria-labelledby="`${uid}-pk`">
      <TbText v-if="shows('package_tagline', data.package_tagline)" :data="data" field="package_tagline" tag="p" class="bpt-eb" />
      <TbText :id="`${uid}-pk`" :data="data" field="package_title" tag="h3" class="bpt-h3 bpt-bd-q" />
      <label class="bpt-felt bpt-bd-pk" :class="{ 'is-on': withPackage }">
       <span class="bpt-bd-pk__top">
        <svg class="bpt-bd-pk__mark" width="54" height="48" viewBox="0 0 72 64" aria-hidden="true"><g fill="currentColor"><circle cx="36" cy="8" r="6" /><circle cx="29" cy="20" r="6" /><circle cx="43" cy="20" r="6" /><circle cx="22" cy="32" r="6" /><circle cx="36" cy="32" r="6" /><circle cx="50" cy="32" r="6" /><circle cx="15" cy="44" r="6" /><circle cx="29" cy="44" r="6" /><circle cx="43" cy="44" r="6" /><circle cx="57" cy="44" r="6" /><circle cx="8" cy="56" r="6" /><circle cx="22" cy="56" r="6" /><circle cx="36" cy="56" r="6" /><circle cx="50" cy="56" r="6" /><circle cx="64" cy="56" r="6" /></g></svg>
        <span class="bpt-bd-pk__price">
         <TbText v-if="shows('package_was', data.package_was)" :data="data" field="package_was" tag="s" class="bpt-bd-pk__was" />
         <TbText v-if="shows('package_price', data.package_price)" :data="data" field="package_price" class="bpt-bd-pk__p" />
        </span>
       </span>
       <TbText :data="data" field="package_name" class="bpt-bd-pk__name" />
       <TbText v-if="shows('package_body', data.package_body)" :data="data" field="package_body" class="bpt-bd-pk__body" />
       <span v-if="(data.package_items ?? []).length" class="bpt-bd-pk__items">
        <span v-for="(entry, index) in data.package_items" :key="index" class="bpt-bd-pk__item">
         <TbText v-if="shows(`package_items.${index}.qty`, entry.qty)" :data="data" :field="`package_items.${index}.qty`" class="bpt-bd-pk__qty" />
         <span v-else class="bpt-bd-pk__dia" aria-hidden="true"></span>
         <TbText :data="data" :field="`package_items.${index}.text`" class="bpt-bd-pk__what" />
        </span>
       </span>
       <TbText v-if="shows('package_offer', data.package_offer)" :data="data" field="package_offer" class="bpt-bd-pk__offer" />
       <span class="bpt-bd-pk__tick">
        <input v-model="withPackage" type="checkbox" class="bpt-bd-pk__box" @click="canvas && $event.preventDefault()" />
        <span class="bpt-bd-pk__sq" aria-hidden="true"><svg viewBox="0 0 14 14" width="14" height="14" fill="none"><path d="m3 7.5 2.5 2.5L11 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
        <TbText v-if="withPackage" :data="data" field="package_added" />
        <TbText v-else :data="data" field="package_add" />
       </span>
      </label>
     </section>
    </div>

    <section class="bpt-bd-send" :aria-labelledby="`${uid}-send`">
     <div class="bpt-bd-sheet">
      <TbText v-if="shows('send_tagline', data.send_tagline)" :data="data" field="send_tagline" tag="p" class="bpt-eb" />
      <TbText :id="`${uid}-send`" :data="data" field="send_title" tag="h3" class="bpt-h3 bpt-bd-q" />

      <div class="bpt-bd-sum">
       <TbText :data="data" field="summary_title" tag="p" class="bpt-meta bpt-bd-sum__t" />
       <dl class="bpt-bd-sum__rows" aria-live="polite">
        <div v-for="row in summary" :key="row.key" class="bpt-bd-sum__row">
         <dt>{{ row.label }}</dt>
         <dd :class="{ 'is-none': !row.value }">{{ row.value || none }}</dd>
        </div>
        <div v-if="withPackage" class="bpt-bd-sum__row">
         <dt>{{ label('package') }}</dt>
         <dd>{{ packageWords }}</dd>
        </div>
       </dl>
       <p v-if="priceLine" class="bpt-bd-sum__price">{{ priceLine }}</p>
      </div>

      <div v-for="key in ['phone', 'name', 'city']" :key="key" class="bpt-bd-f">
       <label :for="`${uid}-${key}`" class="bpt-bd-l"><TbText :data="data" :field="`labels.${key}`" /></label>
       <input
        :id="`${uid}-${key}`"
        v-model="values[key]"
        class="bpt-bd-i"
        :type="key === 'phone' ? 'tel' : 'text'"
        :name="{ phone: 'tel', name: 'name', city: 'city' }[key]"
        :autocomplete="{ phone: 'tel', name: 'name', city: 'address-level2' }[key]"
        :inputmode="key === 'phone' ? 'tel' : undefined"
        maxlength="120"
        required
        :readonly="Boolean(canvas)"
        :aria-invalid="invalid(key)"
        :aria-describedby="described(key)"
       />
       <p v-if="errors[key]" :id="`${uid}-${key}-e`" class="bpt-bd-e">{{ errors[key] }}</p>
      </div>
      <div class="bpt-bd-f">
       <label :for="`${uid}-notes`" class="bpt-bd-l"><TbText :data="data" field="labels.notes" /> <span class="bpt-bd-opt-word">optional</span></label>
       <textarea :id="`${uid}-notes`" v-model="values.notes" class="bpt-bd-i bpt-bd-i--long" name="notes" rows="3" maxlength="2000" :readonly="Boolean(canvas)" :aria-invalid="invalid('notes')" :aria-describedby="described('notes')"></textarea>
       <p v-if="errors.notes" :id="`${uid}-notes-e`" class="bpt-bd-e">{{ errors.notes }}</p>
      </div>

      <div class="bpt-bd-go">
       <button type="submit" class="bpt-btn bpt-btn--wide" :disabled="sending || (!form && !canvas)">
        <template v-if="sending">{{ data.sending_label || 'Sending…' }}</template>
        <TbText v-else :data="data" field="send_label" />
       </button>
       <p v-if="canvas && !form" class="bpt-bd-hint">Pick the order form {{ settingsPlace(canvas) }}. Until it’s live, the site shows the line below under a greyed button.</p>
       <p v-if="!form && shows('off_line', data.off_line)" class="bpt-bd-off">
        <component :is="callHref && !canvas ? 'a' : 'span'" :href="callHref && !canvas ? callHref : undefined"><TbText :data="data" field="off_line" /></component>
       </p>
       <p v-if="failed" class="bpt-bd-failed" role="alert">{{ failed }}</p>
       <div ref="check" class="bpt-bd-check"></div>
       <TbText v-if="shows('send_note', data.send_note)" :data="data" field="send_note" tag="p" class="bpt-bd-note" multiline />
      </div>
     </div>
    </section>
   </form>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-bd .bpt-bd-head {
  margin-bottom: clamp(28px, 3vw, 40px);
 }

 .bpt-bd-trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
 }

 .bpt-bd-lay {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 48px;
 }

 .bpt-bd-steps {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
 }

 /* ── A step: a numbered ball, the question, its answers ── */
 .bpt-bd-step {
  min-width: 0;
  margin: 0;
  padding: 0 0 40px;
  border: 0;
 }

 .bpt-bd-step + .bpt-bd-step,
 .bpt-bd-steps > .bpt-bd-pk-wrap {
  padding-top: 36px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-bd-legend {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  float: left;
  width: 100%;
  padding: 0;
  margin-bottom: 8px;
 }

 .bpt-bd-legend + * {
  clear: both;
 }

 .bpt-bd-num {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  margin-top: 2px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--bpt-accent) 70%, #fff), var(--bpt-accent) 60%);
  color: var(--bpt-accent-ink);
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 17px;
  line-height: 1;
 }

 .bpt-bd-legend__words {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
 }

 .bpt .bpt-bd-q {
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
 }

 .bpt-bd-lede {
  margin: 0 0 20px;
  max-width: 52ch;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-body);
 }

 .bpt-bd-foot {
  margin: 14px 0 0;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 /* ── The answers ── */
 .bpt-bd-opts {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
 }

 .bpt-bd-step--pairs .bpt-bd-opts,
 .bpt-bd-step--tiles .bpt-bd-opts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
 }

 .bpt-bd-step--tiles .bpt-bd-opts {
  gap: 12px;
 }

 .bpt-bd-step--swatches .bpt-bd-opts {
  grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
  gap: 14px 6px;
 }

 .bpt-bd-opt {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 10px 16px;
  border: 1.5px solid var(--bpt-line-strong);
  border-radius: var(--bpt-r-control);
  background: var(--bpt-card);
  color: var(--bpt-heading);
  cursor: pointer;
  transition:
   border-color 0.15s ease,
   background-color 0.15s ease;
 }

 .bpt-bd-opt:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-bd-opt.is-on {
  border-color: var(--bpt-accent);
  background: var(--bpt-accent-soft);
 }

 .bpt-bd-opt:focus-within {
  outline: 2px solid var(--bpt-accent);
  outline-offset: 2px;
 }

 .bpt-bd-step--pairs .bpt-bd-opt:last-child:nth-child(odd) {
  grid-column: 1 / -1;
 }

 /* The real radio stays for the keyboard and screen readers, drawn by the row. */
 .bpt-bd-opt__tick {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
 }

 .bpt-bd-dot {
  flex: 0 0 22px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--bpt-line-strong);
  background: var(--bpt-card);
  transition: border-width 0.15s ease;
 }

 .bpt-bd-opt.is-on .bpt-bd-dot {
  border: 7px solid var(--bpt-accent);
 }

 .bpt-bd-opt__label {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  font-size: max(16px, var(--bpt-t-base));
  line-height: 1.3;
 }

 .bpt-bd-opt__note {
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
  text-align: right;
 }

 .bpt-bd-opt.is-on .bpt-bd-opt__note {
  color: var(--bpt-accent);
 }

 /* Finish: a photo of a table that sold in it. */
 .bpt-bd-opt--tiles {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 8px 8px 12px;
  border-color: var(--bpt-line);
  border-radius: var(--bpt-r-card);
 }

 .bpt-bd-opt--tiles.is-on {
  box-shadow: 0 0 0 1.5px var(--bpt-accent);
 }

 .bpt-bd-tile__ph {
  position: relative;
  display: block;
  margin-bottom: 6px;
  border-radius: var(--bpt-r-thumb);
  overflow: hidden;
  background: var(--bpt-sunk);
 }

 .bpt-bd-tile__ph .tb-image,
 .bpt-bd-tile__ph img {
  display: block;
  width: 100%;
 }

 .bpt-bd-tile__check {
  position: absolute;
  top: 8px;
  right: 8px;
  display: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--bpt-accent);
  color: var(--bpt-accent-ink);
  box-shadow: 0 0 0 2px var(--bpt-card);
 }

 .bpt-bd-opt--tiles.is-on .bpt-bd-tile__check {
  display: grid;
 }

 .bpt-bd-tile__name {
  padding: 0 4px;
  font-weight: 800;
  font-size: var(--bpt-t-base);
  line-height: 1.25;
 }

 .bpt-bd-tile__note {
  padding: 0 4px;
  font-weight: 600;
  font-size: var(--bpt-t-xs);
  line-height: 1.35;
  color: var(--bpt-muted);
 }

 /* Cloth: a round swatch of felt and its name. */
 .bpt-bd-opt--swatches {
  flex-direction: column;
  gap: 8px;
  min-width: 56px;
  min-height: 0;
  padding: 4px 2px;
  border: 0;
  background: none;
 }

 .bpt-bd-opt--swatches.is-on {
  background: none;
 }

 .bpt-bd-swatch {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background:
   radial-gradient(circle at 40% 30%, color-mix(in srgb, #fff 18%, transparent), transparent 60%),
   var(--bpt-bd-cloth);
  box-shadow:
   inset 0 -6px 12px rgb(0 0 0 / 0.25),
   0 0 0 2px var(--bpt-ground),
   0 0 0 3.5px var(--bpt-line);
 }

 .bpt-bd-opt--swatches.is-on .bpt-bd-swatch {
  box-shadow:
   inset 0 -6px 12px rgb(0 0 0 / 0.25),
   0 0 0 3px var(--bpt-ground),
   0 0 0 6px var(--bpt-accent);
 }

 .bpt-bd-swatch__name {
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-body);
 }

 .bpt-bd-opt--swatches.is-on .bpt-bd-swatch__name {
  color: var(--bpt-accent);
  font-weight: 800;
 }

 /* ── The package: a felt card to tick ── */
 .bpt-bd-pk-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
 }

 .bpt-bd-pk {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 14px;
  padding: 22px 22px 20px;
  border-radius: var(--bpt-r-card);
  border: 1.5px solid transparent;
  cursor: pointer;
 }

 .bpt-bd-pk.is-on {
  border-color: var(--bpt-brass);
 }

 .bpt-bd-pk__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
 }

 .bpt-bd-pk__mark {
  flex: 0 0 auto;
  color: var(--bpt-brass);
 }

 .bpt-bd-pk__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-align: right;
 }

 .bpt-bd-pk__was {
  font-weight: 700;
  color: var(--bpt-felt-muted);
 }

 .bpt-bd-pk__p {
  max-width: 18ch;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.35;
  color: var(--bpt-felt-ink);
 }

 .bpt-bd-pk__name {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  color: var(--bpt-felt-ink);
 }

 .bpt-bd-pk__body {
  color: var(--bpt-felt-muted);
 }

 .bpt-bd-pk__items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  padding-top: 14px;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-bd-pk__item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  color: var(--bpt-felt-ink);
  font-weight: 700;
  line-height: 1.3;
 }

 .bpt-bd-pk__qty {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1;
  color: var(--bpt-brass);
 }

 .bpt-bd-pk__dia {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  transform: rotate(45deg) translateY(-2px);
  background: var(--bpt-brass);
 }

 .bpt-bd-pk__offer {
  font-size: var(--bpt-t-sm);
  color: var(--bpt-felt-muted);
 }

 .bpt-bd-pk__tick {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  margin-top: 4px;
  padding: 0 18px;
  border-radius: var(--bpt-r-control);
  border: 1.5px solid var(--bpt-brass);
  color: var(--bpt-brass);
  font-weight: 800;
 }

 .bpt-bd-pk.is-on .bpt-bd-pk__tick {
  background: var(--bpt-brass);
  color: var(--bpt-brass-ink);
 }

 /* The real checkbox covers the card for the keyboard and the tap; the square draws it. */
 .bpt-bd-pk__box {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
 }

 .bpt-bd-pk__sq {
  flex: 0 0 22px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 2px solid currentColor;
  border-radius: 6px;
 }

 .bpt-bd-pk__sq svg {
  opacity: 0;
 }

 .bpt-bd-pk.is-on .bpt-bd-pk__sq {
  background: var(--bpt-brass-ink);
  border-color: var(--bpt-brass-ink);
  color: var(--bpt-brass);
 }

 .bpt-bd-pk.is-on .bpt-bd-pk__sq svg {
  opacity: 1;
 }

 .bpt-bd-pk:focus-within {
  outline: 2px solid var(--bpt-brass);
  outline-offset: 3px;
 }

 /* ── Send: the summary and the details on a sheet of paper ── */
 .bpt-bd-send {
  min-width: 0;
 }

 .bpt-bd-sheet {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px 18px 22px;
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-card);
  background: var(--bpt-card);
  box-shadow: 0 1px 0 var(--bpt-line);
 }

 .bpt-bd-sheet > .bpt-eb {
  margin-bottom: -12px;
 }

 .bpt-bd-sum {
  padding: 14px 16px 16px;
  border-radius: var(--bpt-r-thumb);
  background: var(--bpt-sunk);
 }

 .bpt-bd-sum__t {
  margin: 0 0 4px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: var(--bpt-t-xs);
  font-weight: 800;
 }

 .bpt-bd-sum__rows {
  margin: 0;
 }

 .bpt-bd-sum__row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 9px 0;
  border-bottom: 1px solid var(--bpt-line);
  font-size: var(--bpt-t-sm);
 }

 .bpt-bd-sum__row dt {
  color: var(--bpt-muted);
  font-weight: 600;
 }

 .bpt-bd-sum__row dd {
  margin: 0;
  font-weight: 800;
  color: var(--bpt-heading);
  text-align: right;
 }

 .bpt-bd-sum__row dd.is-none {
  font-weight: 500;
  color: var(--bpt-muted);
 }

 .bpt-bd-sum__price {
  margin: 12px 0 0;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-body);
 }

 .bpt-bd-f {
  display: flex;
  flex-direction: column;
  min-width: 0;
 }

 .bpt-bd-l {
  margin-bottom: 8px;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.35;
  color: var(--bpt-heading);
 }

 .bpt-bd-opt-word {
  margin-left: 4px;
  font-weight: 500;
  font-size: var(--bpt-t-xs);
  color: var(--bpt-muted);
 }

 .bpt-bd-i {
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

 .bpt-bd-i--long {
  min-height: 112px;
  resize: vertical;
 }

 .bpt-bd-i:hover {
  border-color: var(--bpt-heading);
 }

 .bpt-bd-i:focus {
  border-color: var(--bpt-accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--bpt-accent) 22%, transparent);
  outline: 2px solid var(--bpt-accent);
  outline-offset: 1px;
 }

 .bpt-bd-i[aria-invalid='true'] {
  border-color: var(--site-alert, var(--bpt-hold));
  border-width: 2px;
 }

 .bpt-bd-e,
 .bpt-bd-failed {
  margin: 8px 0 0;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.4;
  color: var(--site-alert, var(--bpt-hold));
 }

 .bpt-bd-go {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 4px;
 }

 .bpt-bd-note {
  margin: 0;
  text-align: center;
  font-weight: 700;
  line-height: 1.4;
  color: var(--bpt-heading);
 }

 .bpt-bd-hint,
 .bpt-bd-off {
  margin: 0;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 .bpt-bd-off a {
  color: inherit;
 }

 .bpt-bd-check:empty {
  display: none;
 }

 /* From 900px: the steps keep the left, the sheet stands on the right in view. */
 @media (min-width: 900px) {
  .bpt-bd-lay {
   grid-template-columns: minmax(0, 1.45fr) minmax(320px, 1fr);
   gap: clamp(40px, 5vw, 72px);
   align-items: start;
  }

  .bpt-bd-send {
   position: sticky;
   top: calc(var(--site-header-height, 88px) + 24px);
  }

  .bpt-bd-sheet {
   padding: 28px 26px 26px;
  }

  .bpt-bd-step--tiles .bpt-bd-opts {
   grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .bpt-bd-step--rows .bpt-bd-opts {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bpt-bd-step--pairs .bpt-bd-opts {
   grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .bpt-bd-step--pairs .bpt-bd-opt:last-child:nth-child(odd) {
   grid-column: auto;
  }
 }
</style>
