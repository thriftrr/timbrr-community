<script setup>
 // MILK's kit: a form field (Doop "Field"): a typed label over a square box,
 // and under it a hint or, once there's one, the error. kind input (any
 // `type`), select (a chevron; `options` are strings or { label, value }) or
 // area (several lines). tone dark is for the wall, paper for paper cards.
 // v-model; `name` and `autocomplete` go to the control as given.
 const props = defineProps({
  kind: { type: String, default: 'input' }, // input | select | area
  tone: { type: String, default: 'dark' }, // dark | paper
  label: { type: String, default: '' },
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  name: { type: String, default: undefined },
  autocomplete: { type: String, default: undefined },
  inputmode: { type: String, default: undefined },
  maxlength: { type: Number, default: undefined },
  rows: { type: Number, default: 4 },
 });
 const emit = defineEmits(['update:modelValue']);

 const id = useId();
 const choices = computed(() => props.options.map((option) => (option && typeof option === 'object' ? { label: String(option.label ?? option.value ?? ''), value: String(option.value ?? option.label ?? '') } : { label: String(option), value: String(option) })));
 const note = computed(() => props.error || props.hint);
 const shared = computed(() => ({
  id,
  name: props.name,
  required: props.required || undefined,
  disabled: props.disabled || undefined,
  autocomplete: props.autocomplete,
  'aria-invalid': props.error ? 'true' : undefined,
  'aria-describedby': note.value ? `${id}-note` : undefined,
 }));
 const update = (event) => emit('update:modelValue', event.target.value);
</script>

<template>
 <div class="milk-k-field" :class="[`milk-k-field--${kind}`, { 'milk-k-field--paper': tone === 'paper', 'milk-k-field--error': error }]">
  <label v-if="label" class="milk-k-field__label" :for="id">{{ label }}</label>
  <span class="milk-k-field__box">
   <select v-if="kind === 'select'" v-bind="shared" class="milk-k-field__control" :value="modelValue" @change="update">
    <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
    <option v-for="option in choices" :key="option.value" :value="option.value">{{ option.label }}</option>
   </select>
   <textarea v-else-if="kind === 'area'" v-bind="shared" class="milk-k-field__control" :value="modelValue" :placeholder="placeholder" :rows="rows" :maxlength="maxlength" @input="update"></textarea>
   <input v-else v-bind="shared" class="milk-k-field__control" :type="type" :value="modelValue" :placeholder="placeholder" :inputmode="inputmode" :maxlength="maxlength" @input="update" />
   <svg v-if="kind === 'select'" class="milk-k-field__chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
  </span>
  <p v-if="note" :id="`${id}-note`" class="milk-k-field__note" :role="error ? 'alert' : undefined">{{ note }}</p>
 </div>
</template>

<style>
 .milk-k-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
 }

 .milk-k-field__label {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-k-field__box {
  position: relative;
  display: block;
 }

 .milk-k-field__control {
  display: block;
  width: 100%;
  min-height: 52px;
  margin: 0;
  padding: 14px 16px;
  border: 2px solid var(--site-border);
  border-radius: var(--site-control-radius);
  background: var(--site-surface);
  color: var(--site-ink);
  font-family: var(--site-font-body);
  font-size: var(--milk-t-body);
  line-height: 1.4;
  appearance: none;
 }

 .milk-k-field__control::placeholder {
  color: var(--site-muted);
  opacity: 1;
 }

 .milk-k-field__control:focus-visible {
  border-color: var(--site-heading);
 }

 .milk-k-field--select .milk-k-field__control {
  padding-right: 44px;
  cursor: pointer;
 }

 .milk-k-field--area .milk-k-field__control {
  min-height: 120px;
  resize: vertical;
 }

 .milk-k-field__chev {
  position: absolute;
  top: 50%;
  right: 16px;
  transform: translateY(-50%);
  color: var(--site-muted);
  pointer-events: none;
 }

 .milk-k-field__note {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.4;
  color: var(--site-muted);
 }

 .milk-k-field--error .milk-k-field__control {
  border-color: var(--milk-red);
 }

 .milk-k-field--error .milk-k-field__note {
  color: var(--milk-red-text);
 }

 .milk-k-field--paper .milk-k-field__label,
 .milk-k-field--paper .milk-k-field__note,
 .milk-k-field--paper .milk-k-field__chev {
  color: var(--milk-paper-muted);
 }

 .milk-k-field--paper .milk-k-field__control {
  border-color: var(--milk-paper-ink);
  background: var(--milk-paper-field);
  color: var(--milk-paper-ink);
 }

 .milk-k-field--paper .milk-k-field__control::placeholder {
  color: var(--milk-paper-muted);
 }

 .milk-k-field--paper.milk-k-field--error .milk-k-field__note {
  color: var(--milk-paper-red);
 }
</style>
