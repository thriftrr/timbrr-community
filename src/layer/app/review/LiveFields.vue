<script setup>
 // Live edit's panel (Doop: Edit panel): the picked block's other settings,
 // the ones not typed on the page itself. On a phone it's a sheet (Review.vue):
 // first a peek, just the block's name with Details and Done, so the page
 // stays free to type on; Details opens the rest.
 //
 // What it holds follows the builder's inspector (the studio's
 // components/builder/Inspector.vue): content first, the style choices
 // (buttons, selects, switches) folded under Style, labels in the field's own
 // words above each one, never a mono caption. Plain fields only: words, a
 // choice, a switch, a number, a picture's focal point, zoom and description,
 // and a video or file named by its file, never its address. Anything else
 // (lists, forms, collections, links to pick, choosing another file) is for
 // the builder, one tap away. A block from the Library is locked: it changes
 // there.
 //
 // In a studio's phone app (review.app, TIM-129; Doop qSGKHW0JYQ) it's one
 // sheet for what was tapped: its name ("Headline"), where it lives ("Home
 // page · Hero", the nouns the studio uses), the words in a 16px field when
 // they're plain words, the rest folded under "Style and more", then Undo
 // (back to how it was when tapped) and Done.
 import { computed, nextTick, ref, watch } from 'vue';
 import { definitions } from '#timbrr/blocks';
 import { blockData, textLimit } from '#timbrr/manifest';
 import { editLiveField, liveBlock, liveEdit, undoLiveEdit } from '../composables/live-edit.js';
 import { valueAt } from '../utils/timbrr.js';
 import { review } from './registry.js';
 import { WORDS } from './words.js';

 const props = defineProps({
  phone: { type: Boolean, default: false },
  peek: { type: Boolean, default: false }, // a phone's sheet, showing only its head
 });
 const emit = defineEmits(['close', 'expand']);

 const PLAIN = new Set(['text', 'textarea', 'select', 'buttons', 'switch', 'number', 'image']);
 // The builder's Style tab: the same widgets, so a field sits under the same heading in both.
 const STYLE_WIDGETS = new Set(['buttons', 'select', 'switch', 'checks', 'color', 'range']);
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

 const value = (field) => valueAt(data.value, field.key);
 // A file at an address (a video, a download): shown by its file name, and
 // changed in the builder, where the media library picks it.
 const isFile = (field) => field.widget === 'text' && Boolean(field.media);
 // A picture with nothing in it, or a file not set yet, is chosen in the
 // builder; words already on the page are typed there, so the panel holds
 // the ones still empty.
 const shown = (field) => {
  if (!PLAIN.has(field.widget)) return false;
  if (field.widget === 'image') return Boolean(value(field)?.src);
  if (isFile(field)) return Boolean(value(field));
  if (field.inline) return !value(field);
  return true;
 };
 const plain = computed(() => fields.value.filter(shown));
 const content = computed(() => plain.value.filter((field) => !STYLE_WIDGETS.has(field.widget)));
 const style = computed(() => plain.value.filter((field) => STYLE_WIDGETS.has(field.widget)));
 const elsewhere = computed(() => fields.value.filter((field) => !PLAIN.has(field.widget) || (field.widget === 'image' && !value(field)?.src) || (isFile(field) && !value(field))));
 const styleOpen = ref(false);
 // A picture that didn't load (gone, or offline): a placeholder the size of one, not a sliver.
 const broken = ref(new Set());
 const isBroken = (field) => broken.value.has(`${id.value}:${field.key}:${value(field)?.src}`);
 const markBroken = (field) => {
  broken.value = new Set([...broken.value, `${id.value}:${field.key}:${value(field)?.src}`]);
 };

 const set = (field, next) => editLiveField(id.value, field.key, next);
 const options = (field) => (Array.isArray(field.options) ? field.options : []).map((option) => (typeof option === 'object' ? option : { label: String(option), value: option }));
 const max = (field) => field.max ?? field.maxLength ?? (field.widget === 'textarea' ? 2000 : 300);
 // A file's name, from its address: the last part, without a query, decoded.
 function fileName(address) {
  const last = String(address ?? '').split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '';
  try {
   return decodeURIComponent(last) || WORDS.aFile;
  } catch {
   return last || WORDS.aFile;
  }
 }

 // A picture: where its subject is (a tap on it), how close, and its words.
 function focal(field, event) {
  const image = value(field);
  const box = event.currentTarget.getBoundingClientRect();
  const round = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
  set(field, { ...image, focal: { x: round((event.clientX - box.left) / box.width), y: round((event.clientY - box.top) / box.height) } });
 }
 const zoomOf = (field) => Number(value(field)?.zoom) || 1;
 const builderAt = computed(() => (liveEdit.builder && id.value ? `${liveEdit.builder}?block=${encodeURIComponent(String(id.value).split('.')[0])}` : liveEdit.builder));
 const title = computed(() => (id.value ? (def.value?.label ?? WORDS.blockFields) : WORDS.tapToEdit));

 // Done: the block is let go, so the next tap on it opens it again.
 function done() {
  liveEdit.selected = null;
  emit('close');
 }

 // ── In a studio's phone app ──
 const app = computed(() => Boolean(review.app));
 const picked = computed(() => (app.value && id.value && liveEdit.field?.id === id.value ? liveEdit.field : null));
 // A field's definition by its path ('items.0.title'), as labelFor walks it.
 function fieldAt(path) {
  let list = def.value?.fields ?? [];
  let found = null;
  const keys = String(path).split('.');
  for (let i = 0; i < keys.length; i += 1) {
   found = list.find((entry) => entry.key === keys[i]) ?? null;
   if (!found) return null;
   if (found.widget === 'items' && /^\d+$/.test(keys[i + 1] ?? '')) i += 1;
   list = found.subfields ?? [];
  }
  return found;
 }
 const words = computed(() => (picked.value?.kind === 'text' ? picked.value : null));
 const wordsMultiline = computed(() => fieldAt(words.value?.field)?.widget === 'textarea');
 const wordsMax = computed(() => (words.value && def.value?.schema ? textLimit(def.value.schema, words.value.field) : null) ?? (wordsMultiline.value ? 2000 : 300));
 const wordsValue = computed(() => String(words.value ? (valueAt(data.value, words.value.field) ?? '') : ''));
 function typeWords(event) {
  const text = wordsMultiline.value ? event.target.value : event.target.value.replace(/\n/g, ' ');
  editLiveField(id.value, words.value.field, text.slice(0, wordsMax.value));
 }
 // "Home page · Hero": the page as the studio names it, then the block.
 const pagePlace = computed(() => {
  const at = review.app?.page;
  if (!at || at.path === '/') return WORDS.homePage;
  return at.title ? WORDS.aPage(at.title) : at.path;
 });
 const livesIn = computed(() => (locked.value ? WORDS.libraryPlace : `${pagePlace.value} · ${def.value?.label ?? WORDS.blockFields}`));
 const appTitle = computed(() => picked.value?.label || def.value?.label || (locked.value ? WORDS.libraryPlace : WORDS.blockFields));
 // The rest of the block folds away under the words; with nothing typed
 // here (a picture, a button's look) it's the sheet itself.
 const folded = computed(() => Boolean(picked.value));
 const othersOpen = ref(false);
 const others = computed(() => content.value.filter((field) => field.key !== picked.value?.field));
 // The content fields the list draws: in the app, all but the words above it.
 const listed = computed(() => (folded.value ? others.value : content.value));
 const hasOthers = computed(() => Boolean(others.value.length || style.value.length || elsewhere.value.length));
 // Undo: back to how it was when it was tapped, however much was typed since.
 const mark = ref(0);
 const undoable = computed(() => liveEdit.undo.length > mark.value);
 function undoHere() {
  while (liveEdit.undo.length > mark.value) undoLiveEdit();
 }
 const main = ref(null);
 watch(
  () => [id.value, picked.value?.field],
  async ([now]) => {
   mark.value = liveEdit.undo.length;
   othersOpen.value = false;
   if (!app.value || !now) return;
   await nextTick();
   // What was tapped stays in sight above the sheet.
   const escape = (value) => CSS.escape(String(value));
   const block = document.querySelector(`[data-block-id="${escape(now)}"]`);
   const target = (picked.value && block?.querySelector(`[data-field="${escape(picked.value.field)}"]`)) || block;
   const box = target?.getBoundingClientRect();
   if (box && (box.top < 56 || box.top > window.innerHeight * 0.38)) window.scrollBy({ top: box.top - 96, behavior: 'smooth' });
   main.value?.focus({ preventScroll: true });
  },
  { immediate: true },
 );
</script>

<template>
 <div class="rv-fields" :class="{ 'is-peek': peek && !app, 'is-app': app }">
  <header class="rv-panel__head">
   <strong class="rv-panel__title">{{ app ? (id ? appTitle : WORDS.tapToEdit) : title }}</strong>
   <template v-if="!app">
    <button v-if="phone && peek && id" type="button" class="rv-button" @click="emit('expand')">{{ WORDS.details }}</button>
    <button v-if="phone" type="button" class="rv-button rv-button--go" @click="done">{{ WORDS.done }}</button>
    <a v-else-if="builderAt" class="rv-link" :href="builderAt" target="_blank" rel="noopener">{{ locked ? WORDS.editInLibrary : WORDS.openInBuilder }}</a>
   </template>
  </header>
  <!-- In a studio's phone app: where it lives, the words, the rest folded. -->
  <template v-if="app && id">
   <p class="rv-lives">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5Z" /><path d="m3 13 9 5 9-5" /></svg>
    <span><b>{{ WORDS.livesIn }}</b> {{ livesIn }}</span>
   </p>
   <template v-if="locked">
    <p class="rv-panel__hint">{{ WORDS.lockedBlock }} {{ WORDS.libraryEverywhere }}</p>
    <a v-if="builderAt" class="rv-link rv-panel__builder" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.editInLibrary }}</a>
   </template>
   <template v-else-if="block">
    <label v-if="words" class="rv-field rv-field--main">
     <span class="rv-sr">{{ words.label }}</span>
     <textarea ref="main" :rows="wordsMultiline ? 4 : 3" :value="wordsValue" :maxlength="wordsMax" enterkeyhint="done" @input="typeWords" @keydown.enter.exact="wordsMultiline || ($event.preventDefault(), done())" />
    </label>
    <p v-else-if="picked" class="rv-panel__hint">{{ WORDS.typeOnPage }}</p>
    <button v-if="folded && hasOthers" type="button" class="rv-group__head rv-more-head" :aria-expanded="othersOpen" @click="othersOpen = !othersOpen">
     <span>{{ WORDS.moreFields }} · {{ othersOpen ? WORDS.hideDetails : WORDS.showDetails }}</span>
     <small />
     <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
   </template>
  </template>
  <template v-if="app ? Boolean(block) && (!folded || othersOpen) : !peek">
   <p v-if="!id" class="rv-panel__hint">{{ WORDS.pickBlock }}</p>
   <template v-else-if="locked">
    <p class="rv-panel__hint">{{ WORDS.lockedBlock }}</p>
    <a v-if="phone && builderAt" class="rv-link rv-panel__builder" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.editInLibrary }}</a>
   </template>
   <template v-else-if="block">
    <p v-if="!listed.length && !style.length" class="rv-panel__hint">{{ app ? WORDS.nothingElse : WORDS.noFields }}</p>
    <template v-for="field in listed" :key="field.key">
     <!-- A file: its name, changed in the builder. -->
     <div v-if="isFile(field)" class="rv-field">
      <span class="rv-field__label">{{ field.label }}</span>
      <span class="rv-file">
       <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3Z" /></svg>
       <span class="rv-file__name">{{ fileName(value(field)) }}</span>
       <a v-if="builderAt" class="rv-link" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.changeInBuilder }}</a>
      </span>
     </div>
     <!-- A picture: tap its subject, zoom, describe it. -->
     <div v-else-if="field.widget === 'image'" class="rv-field rv-picture">
      <span class="rv-field__label">{{ field.label }}</span>
      <span v-if="isBroken(field)" class="rv-picture__none">
       <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></svg>
       <span>{{ WORDS.pictureMissing }}</span>
      </span>
      <span v-else class="rv-picture__box" role="button" :aria-label="WORDS.focalHint" @click.prevent="focal(field, $event)">
       <img :src="value(field).src" alt="" @error="markBroken(field)" />
       <i class="rv-picture__dot" :style="{ left: `${(value(field).focal?.x ?? 0.5) * 100}%`, top: `${(value(field).focal?.y ?? 0.5) * 100}%` }" />
      </span>
      <small v-if="!isBroken(field)" class="rv-field__help">{{ WORDS.focalHint }}</small>
      <label class="rv-field">
       <span class="rv-field__label">{{ WORDS.zoom }}</span>
       <input type="range" min="1" max="4" step="0.05" :value="zoomOf(field)" @change="set(field, { ...value(field), zoom: Number($event.target.value) })" />
      </label>
      <label class="rv-field">
       <span class="rv-field__label">{{ WORDS.describe }}</span>
       <input type="text" maxlength="300" :value="value(field).alt ?? ''" @input="set(field, { ...value(field), alt: $event.target.value })" />
      </label>
      <a v-if="builderAt" class="rv-link" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.replaceInBuilder }}</a>
     </div>
     <label v-else class="rv-field">
      <span class="rv-field__label">{{ field.label }}</span>
      <input v-if="field.widget === 'text'" type="text" :value="value(field) ?? ''" :maxlength="max(field)" :placeholder="field.placeholder || ''" @input="set(field, $event.target.value)" />
      <textarea v-else-if="field.widget === 'textarea'" rows="3" :value="value(field) ?? ''" :maxlength="max(field)" @input="set(field, $event.target.value)" />
      <input v-else-if="field.widget === 'number'" type="number" inputmode="numeric" :value="value(field) ?? ''" :min="field.min" :max="field.max" @change="set(field, String($event.target.value))" />
     </label>
    </template>
    <!-- Style: folded, as the builder keeps it on its own tab. -->
    <section v-if="style.length" class="rv-group" :class="{ 'is-open': styleOpen }">
     <button type="button" class="rv-group__head" :aria-expanded="styleOpen" @click="styleOpen = !styleOpen">
      <span>{{ WORDS.styleGroup }}</span>
      <small>{{ style.map((field) => field.label).join(', ') }}</small>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
     </button>
     <div v-if="styleOpen" class="rv-group__body">
      <template v-for="field in style" :key="field.key">
       <div v-if="field.widget === 'buttons' || field.widget === 'select'" class="rv-field" role="group" :aria-label="field.label">
        <span class="rv-field__label">{{ field.label }}</span>
        <span class="rv-choices">
         <button v-for="option in options(field)" :key="String(option.value)" type="button" :aria-pressed="value(field) === option.value" @click="set(field, option.value)">{{ option.label }}</button>
        </span>
        <small v-if="field.help" class="rv-field__help">{{ field.help }}</small>
       </div>
       <label v-else-if="field.widget === 'switch'" class="rv-field rv-field--switch">
        <span class="rv-field__label">{{ field.label }}</span>
        <input type="checkbox" role="switch" :checked="value(field) === true" @change="set(field, $event.target.checked)" />
       </label>
      </template>
     </div>
    </section>
    <p v-if="elsewhere.length" class="rv-panel__hint">
     {{ WORDS.inBuilder }}: {{ elsewhere.map((field) => field.label).join(', ') }}
    </p>
    <a v-if="phone && builderAt" class="rv-link rv-panel__builder" :href="builderAt" target="_blank" rel="noopener">{{ WORDS.openInBuilder }}</a>
   </template>
  </template>
  <!-- In a studio's phone app: Undo (to how it was when tapped) and Done. -->
  <footer v-if="app" class="rv-app-foot">
   <button type="button" class="rv-button rv-app-foot__undo" :disabled="!undoable" @click="undoHere">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></svg>
    {{ WORDS.undo }}
   </button>
   <button type="button" class="rv-button rv-button--go rv-app-foot__done" @click="done">{{ WORDS.done }}</button>
  </footer>
 </div>
</template>
