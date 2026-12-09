<script setup>
 // Request changes from the bar (live.js), for someone asked to review the
 // page: what needs to change, with this page's open comments to pick, as the
 // builder's Request changes does. The picked threads go into the note as
 // lines, so the person who asked reads them with it.
 import { onMounted, ref } from 'vue';
 import { readComments } from './api.js';
 import { WORDS } from './words.js';

 const props = defineProps({
  path: { type: String, required: true },
  version: { type: Number, default: null },
  send: { type: Function, required: true },
  done: { type: Function, default: null },
  phone: { type: Boolean, default: false },
 });
 const emit = defineEmits(['close']);

 const threads = ref([]);
 const picked = ref([]);
 const note = ref('');
 const busy = ref(false);
 const problem = ref('');

 onMounted(async () => {
  try {
   const data = await readComments(props.path);
   threads.value = (data.threads ?? []).filter((thread) => !thread.resolvedAt);
   picked.value = threads.value.map((thread) => thread.id);
  } catch {
   threads.value = [];
  }
 });

 const firstWords = (thread) => String(thread.body ?? '').slice(0, 140);

 async function send() {
  if (busy.value) return;
  const lines = threads.value.filter((thread) => picked.value.includes(thread.id)).map((thread) => `• ${firstWords(thread)}`);
  const text = [note.value.trim(), ...lines].filter(Boolean).join('\n');
  if (!text) return;
  busy.value = true;
  problem.value = '';
  try {
   await props.send(props.path, props.version ?? undefined, text.slice(0, 1000));
   await props.done?.();
   emit('close');
  } catch (error) {
   problem.value = error.message || WORDS.stepFailed;
  } finally {
   busy.value = false;
  }
 }
</script>

<template>
 <form class="rv-ask" @submit.prevent="send">
  <header class="rv-panel__head">
   <strong>{{ WORDS.changesTitle }}</strong>
   <button type="button" class="rv-button" @click="emit('close')">{{ WORDS.close }}</button>
  </header>
  <label class="rv-field">
   <span class="rv-field__label">{{ WORDS.changesNote }}</span>
   <textarea v-model="note" rows="3" maxlength="1000" />
  </label>
  <template v-if="threads.length">
   <span class="rv-field__label">{{ WORDS.changesThreads }}</span>
   <label v-for="thread in threads" :key="thread.id" class="rv-check">
    <input v-model="picked" type="checkbox" :value="thread.id" />
    <span>{{ firstWords(thread) }}</span>
   </label>
  </template>
  <p v-if="problem" class="rv-problem" role="alert">{{ problem }}</p>
  <button type="submit" class="rv-button rv-button--go" :disabled="busy">{{ WORDS.requestChanges }}</button>
 </form>
</template>
