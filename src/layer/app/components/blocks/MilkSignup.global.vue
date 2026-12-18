<script setup>
 // MILK (LUCI): the drops list. A framed surface box: the words on the left,
 // an email box and a red button on the right (stacked at 390). Sending
 // (SPEC §2.6) posts { email } to the picked form by key, with the human check
 // when the form asks for one; on success the right side becomes `done_text`.
 // On the canvas nothing is sent, and with no form picked the button is off.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const form = computed(() => formNamed(useTimbrrForms().value, props.data.form));
 const email = ref('');
 const error = ref('');
 const failed = ref('');
 const sending = ref(false);
 const done = ref(false);
 const trap = ref('');
 const check = ref(null);
 let opened = 0;
 onMounted(() => {
  opened = Date.now();
 });

 async function send() {
  if (canvas || !form.value || sending.value) return;
  error.value = '';
  failed.value = '';
  if (!isFormEmail(email.value.trim())) {
   error.value = email.value.trim() ? "That email doesn't look right." : 'Add your email.';
   return;
  }
  sending.value = true;
  try {
   const result = await milkPostForm({ form: form.value, values: { email: email.value.trim() }, opened, trap: trap.value, checkEl: check.value });
   if (result.errors) {
    error.value = result.errors.email ?? '';
    failed.value = result.errors.email ? '' : (Object.values(result.errors)[0] ?? '');
    return;
   }
   timbrrEvent('form_sent');
   done.value = true;
  } catch (problem) {
   failed.value = problem.message || "Couldn't send that. Try again in a minute.";
  } finally {
   sending.value = false;
  }
 }
</script>

<template>
 <MilkKitBlock class="milk-signup">
  <div class="milk-k-wrap">
   <div class="milk-signup__box">
    <div class="milk-signup__words">
     <MilkKitEyebrow :data="data" field="eyebrow" />
     <TbText v-if="shows('title', data.title)" :data="data" field="title" tag="h2" class="milk-k-h milk-signup__title" />
     <TbText v-if="shows('text', data.text)" :data="data" field="text" tag="p" class="milk-signup__text" />
    </div>
    <p v-if="done" class="milk-signup__done" role="status">{{ data.done_text }}</p>
    <form v-else class="milk-signup__form" novalidate @submit.prevent="send">
     <MilkKitField v-model="email" :label="data.label" type="email" :placeholder="data.placeholder" name="email" autocomplete="email" required :error="error" />
     <MilkKitButton type="submit" :arrow="false" :disabled="!form || sending" :data="data" field="button" class="milk-signup__button" />
     <input v-model="trap" type="text" name="website_url" tabindex="-1" autocomplete="off" inert class="milk-signup__trap" aria-hidden="true" />
     <div ref="check" class="milk-signup__check"></div>
     <p v-if="failed" class="milk-signup__failed" role="alert">{{ failed }}</p>
     <p v-if="canvas && !form" class="milk-k-hint milk-signup__hint">Pick the Drops list form in the panel on the right.</p>
    </form>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-signup {
  padding-top: var(--site-space-above, 0px);
  padding-bottom: var(--site-space-below, 96px);
 }

 .milk-signup__box {
  border-radius: var(--site-radius);
  box-shadow: var(--site-shadow);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.29fr);
  gap: 76px;
  align-items: center;
  padding: 36px 40px;
  border: 2px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-signup__words {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
 }

 .milk-signup__title {
  font-size: calc(36px * var(--site-heading-scale));
  line-height: 0.9;
 }

 .milk-signup__text {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-signup__form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: start;
  margin: 0;
 }

 /* The design: a 57px box, the button 49px and level with its bottom. */
 .milk-signup__form .milk-k-field__control {
  min-height: 57px;
 }

 .milk-signup__button {
  height: 49px;
  margin-top: 34px;
 }

 .milk-signup__failed,
 .milk-signup__hint,
 .milk-signup__check {
  grid-column: 1 / -1;
 }

 .milk-signup__check:empty {
  display: none;
 }

 .milk-signup__failed {
  margin: 0;
  font-size: var(--milk-t-small);
  color: var(--milk-red-text);
 }

 .milk-signup__done {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.6;
  color: var(--site-ink);
 }

 .milk-signup__trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
 }

 @media (max-width: 800px) {
  .milk-signup__box {
   grid-template-columns: 1fr;
   gap: 24px;
   padding: 28px 24px;
  }
 }

 @media (max-width: 600px) {
  .milk-k-block.milk-signup {
   padding-bottom: var(--site-space-below, 64px);
  }

  .milk-signup__title {
   font-size: calc(30px * var(--site-heading-scale));
  }

  .milk-signup__form {
   grid-template-columns: 1fr;
  }

  .milk-signup__button {
   margin-top: 0;
   width: 100%;
  }
 }
</style>
