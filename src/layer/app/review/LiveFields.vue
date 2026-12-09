<script setup>
 // Live edit's panel (Doop: Edit panel): the picked block's other settings,
 // the ones not typed on the page itself. A sheet on a phone. Plain fields
 // only: words, a choice, a switch, a number, and a picture's focal point,
 // zoom and description. Anything else (lists, forms, collections, links to
 // pick) is for the builder, one tap away. A block from the Library is
 // locked: it changes there.
 import { computed } from 'vue';
 import { definitions } from '#timbrr/blocks';
 import { blockData } from '#timbrr/manifest';
 import { editLiveField, liveBlock, liveEdit } from '../composables/live-edit.js';
 import { valueAt } from '../utils/timbrr.js';
 import { WORDS } from './words.js';

 defineProps({ phone: { type: Boolean, default: false } });
 defineEmits(['close']);

 const PLAIN = new Set(['text', 'textarea', 'select', 'buttons', 'switch', 'number', 'image']);
 const byType = new Map(definitions.map(({ def }) => [def.type, def]));

 const id = computed(() => liveEdit.selected);
 const locked = computed(() => Boolean(id.value && String(id.value).includes('.')));
 const block = computed(() => (id.value && !locked.value ? liveBlock(id.value) : null));
 const def = computed(() => (block.value ? byType.get(block.value.type) : null));
 // What the block draws with: its data with its defaults filled in, so a
 // choice never left blank shows the one the page uses.
 const data = computed(() => (def.value ? blockData(def.value, block.value?.data) : (block.value?.data ?? {})));

 // A field's `when` ({ key: value } or { key: [values] }) against the block's data.
 const applies = (field) =>
  !field.when ||
  Object.entries(field.when).every(([key, want]) => {
   const have = valueAt(data.value, key);
   return Array.isArray(want) ? want.includes(have) : have === want;
  });
 const fields = computed(() => (def.value?.fields ?? []).filter((field) => applies(field) && !field.hidden));
 // A picture with nothing in it is chosen in the builder; words already on
 // the page are typed there, so the panel holds the ones still empty.
 const shown = (field) => {
  if (!PLAIN.has(field.widget)) return false;
  if (field.widget === 'image') return Boolean(value(field)?.src);
  if (field.inline) return !value(field);
  return true;
 };
 const plain = computed(() => fields.value.filter(shown));
 const elsewhere = computed(() => fields.value.filter((field) => !PLAIN.has(field.widget) || (field.widget === 'image' && !value(field)?.src)));

 const value = (field) => valueAt(data.value, field.key);
 const set = (field, next) => editLiveField(id.value, field.key, next);
 const options = (field) => (Array.isArray(field.options) ? field.options : []).map((option) => (typeof option === 'object' ? option : { label: String(option), value: option }));
 const max = (field) => field.max ?? field.maxLength ?? (field.widget === 'textarea' ? 2000 : 300);

 // A picture: where its subject is (a tap on it), how close, and its words.
 function focal(field, event) {
  const image = value(field);
  const box = event.currentTarget.getBoundingClientRect();
  const round = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
  set(field, { ...image, focal: { x: round((event.clientX - box.left) / box.width), y: round((event.clientY - box.top) / box.height) } });
 }
 const zoomOf = (field) => Number(value(field)?.zoom) || 1;
 const builderAt = computed(() => (liveEdit.builder && id.value ? `${liveEdit.builder}?block=${encodeURIComponent(String(id.value).split('.')[0])}` : liveEdit.builder));
</script>

<template>
 <div class="rv-fields">
  <header class="rv-panel__head">
   <strong>{{ def?.label ?? WORDS.blockFields }}</strong>
   <a v-if="builderAt" class="rv-link" :href="builderAt" target="_blank" rel="noopener">{{ locked ? WORDS.editInLibrary : WORDS.openInBuilder }}</a>
  </header>
  <p v-if="!id" class="rv-panel__hint">{{ WORDS.pickBlock }}</p>
  <p v-else-if="locked" class="rv-panel__hint">{{ WORDS.lockedBlock }}</p>
  <template v-else-if="block">
   <p v-if="!plain.length" class="rv-panel__hint">{{ WORDS.noFields }}</p>
   <label v-for="field in plain" :key="field.key" class="rv-field" :class="`rv-field--${field.widget}`">
    <span class="rv-field__label">{{ field.label }}</span>
    <input v-if="field.widget === 'text'" type="text" :value="value(field) ?? ''" :maxlength="max(field)" @input="set(field, $event.target.value)" />
    <textarea v-else-if="field.widget === 'textarea'" rows="3" :value="value(field) ?? ''" :maxlength="max(field)" @input="set(field, $event.target.value)" />
    <input v-else-if="field.widget === 'number'" type="number" :value="value(field) ?? ''" :min="field.min" :max="field.max" @change="set(field, String($event.target.value))" />
    <input v-else-if="field.widget === 'switch'" type="checkbox" :checked="value(field) === true" @change="set(field, $event.target.checked)" />
    <select v-else-if="field.widget === 'select' || field.widget === 'buttons'" :value="value(field) ?? ''" @change="set(field, $event.target.value)">
     <option v-for="option in options(field)" :key="String(option.value)" :value="option.value">{{ option.label }}</option>
    </select>
    <span v-else-if="field.widget === 'image' && value(field)?.src" class="rv-picture">
     <span class="rv-picture__box" role="button" :aria-label="WORDS.focalHint" @click.prevent="focal(field, $event)">
      <img :src="value(field).src" alt="" />
      <i class="rv-picture__dot" :style="{ left: `${(value(field).focal?.x ?? 0.5) * 100}%`, top: `${(value(field).focal?.y ?? 0.5) * 100}%` }" />
     </span>
     <small>{{ WORDS.focalHint }}</small>
     <span class="rv-field__label">{{ WORDS.zoom }}</span>
     <input type="range" min="1" max="4" step="0.05" :value="zoomOf(field)" @change="set(field, { ...value(field), zoom: Number($event.target.value) })" />
     <span class="rv-field__label">{{ WORDS.describe }}</span>
     <input type="text" maxlength="300" :value="value(field).alt ?? ''" @input="set(field, { ...value(field), alt: $event.target.value })" />
     <a v-if="builderAt" class="rv-link" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.replaceInBuilder }}</a>
    </span>
   </label>
   <p v-if="elsewhere.length" class="rv-panel__hint">
    {{ WORDS.inBuilder }}: {{ elsewhere.map((field) => field.label).join(', ') }}
   </p>
  </template>
 </div>
</template>
