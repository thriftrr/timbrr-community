<script setup>
 // Ask someone to review this page, from the bar (live.js): the people on the
 // site who can approve pages, a note, Send. The same step as the builder's
 // review modal; the studio checks the picks again.
 import { onMounted, ref } from 'vue';
 import { askReview, readReviewers } from './api.js';
 import { WORDS } from './words.js';

 const props = defineProps({
  path: { type: String, required: true },
  version: { type: Number, default: null },
  done: { type: Function, default: null },
  phone: { type: Boolean, default: false },
 });
 const emit = defineEmits(['close']);

 const people = ref(null);
 const picked = ref([]);
 const note = ref('');
 const busy = ref(false);
 const problem = ref('');

 onMounted(async () => {
  try {
   people.value = (await readReviewers()).filter((person) => !person.you);
  } catch (error) {
   people.value = [];
   problem.value = error.message;
  }
 });

 async function send() {
  if (busy.value || !picked.value.length) return;
  busy.value = true;
  problem.value = '';
  try {
   await askReview(props.path, props.version ?? undefined, picked.value, note.value);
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
   <strong>{{ WORDS.askTitle }}</strong>
   <button type="button" class="rv-button" @click="emit('close')">{{ WORDS.close }}</button>
  </header>
  <p v-if="people && !people.length" class="rv-panel__hint">{{ WORDS.nobody }}</p>
  <label v-for="person in people ?? []" :key="person.id" class="rv-check">
   <input v-model="picked" type="checkbox" :value="person.id" />
   <span>{{ person.name || person.email }}</span>
   <small>{{ person.roleName }}</small>
  </label>
  <label class="rv-field">
   <span class="rv-field__label">{{ WORDS.askNote }}</span>
   <textarea v-model="note" rows="2" maxlength="2000" />
  </label>
  <p v-if="problem" class="rv-problem" role="alert">{{ problem }}</p>
  <button type="submit" class="rv-button rv-button--go" :disabled="busy || !picked.length">{{ WORDS.sendAsk }}</button>
 </form>
</template>
