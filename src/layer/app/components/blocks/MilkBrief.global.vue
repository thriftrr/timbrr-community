<script setup>
 // MILK (LUCI): the Studio brief. Left: eyebrow, heading, words, the framed
 // "What happens next" lines and a red typed line. Right: YOU PICKED (red
 // tags of what's ticked in "Pick what you need", kept in step through
 // sessionStorage and the milk:brief:needs event, or from ?need=), then the
 // questions in pairs and Send.
 //
 // Sending (SPEC §2.6): answers go to the picked form by each field's key
 // (app/utils/milk-form-post.js), with a human check when the form asks for
 // one. Errors come back onto our own fields. On success what was sent is kept
 // in the tab (milk:brief:sent) for the Brief sent page, and the visitor goes
 // to `sent_to`. On the canvas nothing is sent, and with no form picked Send
 // stays off (the canvas says which form to pick).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const route = useRoute();
 const scope = useBlockScope();

 const form = computed(() => formNamed(useTimbrrForms().value, props.data.form));
 const keys = computed(() => milkFormKeys(form.value));
 // The form's own options for what they need, when it has them.
 const needOptions = computed(() => {
  const options = keys.value.needs?.options;
  return Array.isArray(options) && options.length ? options.map((option) => String(option?.l ?? option?.label ?? option ?? '')).filter(Boolean) : null;
 });
 const fit = (list) => (needOptions.value ? list.filter((need) => needOptions.value.includes(need)) : list);

 const needs = ref([]);
 const haveOptions = computed(() => (props.data.have_options ?? []).filter((option) => hasWords(option)));
 const values = reactive({ have: '', songs: '', details: '', references: '', deadline: '', files: '', your_name: '', email: '', phone: '' });
 const errors = reactive({});
 const failed = ref('');
 const sending = ref(false);
 const trap = ref('');
 const check = ref(null);
 let opened = 0;

 const lines = computed(() => (props.data.next_lines ?? []).map((line, index) => ({ line, index })).filter(({ line, index }) => shows(`next_lines.${index}.text`, line.text)));
 const hasBox = computed(() => shows('next_title', props.data.next_title) || lines.value.length > 0);
 const changeTo = computed(() => safeHref(props.data.change_to) || '');

 const me = () => scope?.id ?? 'milk_brief';
 function heard(event) {
  if (event.detail?.from === me()) return;
  needs.value = fit(Array.isArray(event.detail?.needs) ? event.detail.needs : []);
 }

 onMounted(() => {
  opened = Date.now();
  if (!props.data.have_placeholder && haveOptions.value.length) values.have = haveOptions.value[0];
  if (props.data.songs_placeholder && /^\d+$/.test(props.data.songs_placeholder.trim())) values.songs = props.data.songs_placeholder.trim();
  if (canvas) return;
  needs.value = fit([...new Set([...readNeeds(), ...needsFromQuery(route.query.need)])]);
  window.addEventListener(MILK_NEEDS_EVENT, heard);
 });
 onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener(MILK_NEEDS_EVENT, heard);
 });

 // What we can tell before sending; the form checks it all again.
 function checkAnswers() {
  for (const key of Object.keys(errors)) delete errors[key];
  if (!values.details.trim() && keys.value.details?.required !== false) errors.details = 'Tell me a little about it.';
  if (!values.your_name.trim() && keys.value.your_name?.required) errors.your_name = 'Add your name.';
  if (!isFormEmail(values.email.trim())) errors.email = values.email.trim() ? "That email doesn't look right." : 'Add your email so I can reply.';
  return !Object.keys(errors).length;
 }

 async function send() {
  if (canvas || !form.value || sending.value) return;
  failed.value = '';
  if (!checkAnswers()) return;
  sending.value = true;
  const picked = needs.value.length ? needs.value : [props.data.fallback_need || 'Something else'];
  try {
   const result = await milkPostForm({ form: form.value, values: { needs: picked, ...values }, opened, trap: trap.value, checkEl: check.value });
   if (result.errors) {
    Object.assign(errors, result.errors);
    if (result.errors._ || result.errors.needs) failed.value = result.errors._ || result.errors.needs;
    return;
   }
   saveBriefSent({ at: new Date().toISOString(), needs: picked, have: values.have, songs: values.songs, deadline: values.deadline, references: values.references, details: values.details, email: values.email.trim() });
   timbrrEvent('form_sent');
   const to = safeHref(props.data.sent_to);
   if (to) await navigateTo(to, { external: !to.startsWith('/') });
  } catch (error) {
   failed.value = error.message || "Couldn't send that. Try again in a minute.";
  } finally {
   sending.value = false;
  }
 }
</script>

<template>
 <MilkKitBlock class="milk-brief" anchor="brief">
  <div class="milk-k-wrap milk-brief__grid">
   <div class="milk-brief__side">
    <MilkKitEyebrow :data="data" field="eyebrow" />
    <TbText v-if="shows('title', data.title)" :data="data" field="title" tag="h2" class="milk-k-h milk-brief__title" />
    <TbText v-if="shows('text', data.text)" :data="data" field="text" tag="p" class="milk-brief__text" />
    <div v-if="hasBox" class="milk-brief__box">
     <TbText v-if="shows('next_title', data.next_title)" :data="data" field="next_title" class="milk-brief__label" />
     <ul v-if="lines.length" class="milk-brief__lines">
      <li v-for="{ index } in lines" :key="index"><span aria-hidden="true">→ </span><TbText :data="data" :field="`next_lines.${index}.text`" /></li>
     </ul>
    </div>
    <TbText v-if="shows('small', data.small)" :data="data" field="small" tag="p" class="milk-brief__small" />
   </div>

   <form class="milk-brief__form" novalidate @submit.prevent="send">
    <div class="milk-brief__picked">
     <TbText v-if="shows('picked_label', data.picked_label)" :data="data" field="picked_label" class="milk-brief__label" />
     <div class="milk-brief__tags">
      <template v-if="needs.length">
       <MilkKitTag v-for="need in needs" :key="need" :text="need" />
      </template>
      <TbText v-else :data="data" field="none_text" class="milk-brief__none" />
      <a v-if="shows('change_label', data.change_label)" class="milk-brief__change" :href="changeTo || undefined"><TbText :data="data" field="change_label" /></a>
     </div>
    </div>

    <div class="milk-brief__pair">
     <MilkKitField v-model="values.have" kind="select" :label="data.have_label" :placeholder="data.have_placeholder" :options="haveOptions" name="have" :error="errors.have" />
     <MilkKitField v-model="values.songs" :label="data.songs_label" type="number" inputmode="numeric" :placeholder="data.songs_placeholder" name="songs" :error="errors.songs" />
    </div>
    <MilkKitField v-model="values.details" kind="area" :label="data.details_label" :placeholder="data.details_placeholder" name="details" required :maxlength="5000" :error="errors.details" />
    <div class="milk-brief__pair">
     <MilkKitField v-model="values.references" :label="data.references_label" :placeholder="data.references_placeholder" name="references" :error="errors.references" />
     <MilkKitField v-model="values.deadline" :label="data.deadline_label" :placeholder="data.deadline_placeholder" name="deadline" :error="errors.deadline" />
    </div>
    <MilkKitField v-model="values.files" :label="data.files_label" :placeholder="data.files_placeholder" name="files" :error="errors.files" />
    <div class="milk-brief__you">
     <MilkKitField v-model="values.your_name" :label="data.name_label" :placeholder="data.name_placeholder" name="name" autocomplete="name" :error="errors.your_name" />
     <MilkKitField v-model="values.email" :label="data.email_label" type="email" :placeholder="data.email_placeholder" name="email" autocomplete="email" required :error="errors.email" />
     <MilkKitField v-model="values.phone" :label="data.phone_label" type="tel" :placeholder="data.phone_placeholder" name="phone" autocomplete="tel" :error="errors.phone" />
    </div>

    <input v-model="trap" type="text" name="website_url" tabindex="-1" autocomplete="off" inert class="milk-brief__trap" aria-hidden="true" />
    <div ref="check" class="milk-brief__check"></div>

    <div class="milk-brief__send">
     <MilkKitButton type="submit" :disabled="!form || sending" :data="data" field="send_label" />
     <TbText v-if="shows('send_note', data.send_note)" :data="data" field="send_note" class="milk-brief__note" />
    </div>
    <p v-if="failed" class="milk-brief__failed" role="alert">{{ failed }}</p>
    <p v-if="canvas && !form" class="milk-k-hint">Pick the Hire me form in the panel on the right. Until then Send does nothing.</p>
   </form>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-brief {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-brief__grid {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  gap: 64px;
  align-items: start;
  padding-top: 64px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-brief__side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
 }

 .milk-brief__title {
  line-height: 0.9;
 }

 .milk-brief__text {
  margin: 0;
  line-height: 1.55;
  color: var(--site-body);
 }

 .milk-brief__box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-self: stretch;
  padding: 18px;
  border: 1px solid var(--site-border);
 }

 .milk-brief__label {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-brief__lines {
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.7;
  color: var(--site-ink);
 }

 .milk-brief__small {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-brief__form {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  margin: 0;
 }

 .milk-brief__picked {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .milk-brief__tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
 }

 .milk-brief__none {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-ink);
 }

 .milk-brief__change {
  margin-left: 8px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--site-muted);
  text-decoration: underline;
 }

 .milk-brief__change:hover {
  color: var(--site-heading);
 }

 .milk-brief__pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
 }

 .milk-brief__you {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  padding-top: 22px;
  border-top: 1px solid var(--site-border);
 }

 .milk-brief__send {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
 }

 .milk-brief__note {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-brief__failed {
  margin: 0;
  font-size: var(--milk-t-small);
  color: var(--milk-red-text);
 }

 .milk-brief__check:empty {
  display: none;
 }

 .milk-brief__trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
 }

 @media (max-width: 900px) {
  .milk-brief__grid {
   grid-template-columns: 1fr;
   gap: 40px;
  }
 }

 @media (max-width: 600px) {
  .milk-brief__grid {
   padding-top: 48px;
  }

  .milk-brief__title {
   font-size: 36px;
  }

  .milk-brief__pair,
  .milk-brief__you {
   grid-template-columns: 1fr;
  }

  .milk-brief__send .milk-k-button {
   width: 100%;
  }
 }
</style>
