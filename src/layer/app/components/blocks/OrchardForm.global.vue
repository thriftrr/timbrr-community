<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const forms = useTimbrrForms();
 const form = computed(() => formNamed(forms.value, props.data.form));
</script>

<template>
 <OrchardKitBlock class="or-sec or-formsec">
  <div class="or-wrap or-formsec__in">
   <div class="or-formsec__side">
    <OrchardHead :data="data" />
    <figure v-if="shows('quote', data.quote)" class="or-verse or-formsec__verse">
     <TbText :data="data" field="quote" tag="blockquote" class="or-verse__q" multiline />
     <TbText v-if="shows('ref', data.ref)" :data="data" field="ref" tag="figcaption" class="or-verse__ref" />
    </figure>
    <div v-if="data.rows.length" class="or-formsec__notes">
     <OrchardTimeRow v-for="(item, index) in data.rows" :key="index" :data="data" :field="`rows.${index}`" />
    </div>
   </div>
   <div class="or-formsec__card">
    <TbForm v-if="form" :form="form" heading="" :intro="''" :locked="Boolean(canvas)" />
    <p v-else class="or-formsec__empty">{{ canvas ? 'Pick a form in the panel, or make one in Forms.' : 'This form is on its way. Please call 815-385-3410 in the meantime.' }}</p>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-formsec__in { display: grid; grid-template-columns: 1fr 1.15fr; gap: clamp(36px, 6vw, 72px); align-items: start; }
 .or-formsec__side { display: flex; flex-direction: column; gap: 28px; }
 .or-formsec__verse { padding-left: 24px; border-left: 2px solid var(--color-honey); color: var(--color-ink); }
 .or-formsec__notes { display: flex; flex-direction: column; gap: 16px; padding: 24px; border-radius: var(--radius-md); background: var(--color-surface); }

 .or-formsec__card {
  padding: clamp(24px, 4vw, 40px);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-ground);
  box-shadow: var(--or-lift);
 }

 .or-formsec__empty { margin: 0; color: var(--color-muted); }

 /* The shared form, in The Orchard's fields and buttons. */
 .or-formsec .tb-form__label { font-size: var(--text-sm); font-weight: 600; color: var(--color-ink); }
 .or-formsec .tb-form__control { min-height: 52px; padding: 13px 16px; border: 1.5px solid var(--color-line); border-radius: calc(var(--radius-md) * 0.86); background: var(--color-ground); font-size: calc(17 * var(--or-u)); }
 .or-formsec .tb-form__control:hover { border-color: var(--color-muted); }
 .or-formsec .tb-form__control:focus { border-color: var(--color-leaf); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-honey) 45%, transparent); outline: none; }
 .or-formsec .tb-form__option { border-radius: var(--radius-pill); }
 .or-formsec .tb-form__option.is-on { border-color: var(--color-leaf); background: var(--color-sage); }
 .or-formsec .tb-form__submit { min-height: 52px; padding: 0 28px; border-radius: var(--radius-pill); background: var(--color-leaf); border-color: var(--color-leaf); color: var(--color-on-leaf); font-size: var(--text-sm); font-weight: 600; }
 .or-formsec .tb-form__submit:hover { background: var(--color-leaf-deep); }

 @media (max-width: 900px) {
  .or-formsec__in { grid-template-columns: 1fr; }
 }
</style>
