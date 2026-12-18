<script setup>
 // MILK's kit: an option button (Doop "Option button"): a boxed size, color or
 // print size. state off, on (picked: paper fill) or disabled (sold out:
 // struck through, can't be picked). tone paper is for use on paper (on:
 // ink fill). A <button aria-pressed>; clicking an available one emits
 // `pick`. Words from `text` or the default slot. Lay a row out with
 // .milk-k-options (wraps, 8px apart).
 const props = defineProps({
  state: { type: String, default: 'off' }, // off | on | disabled
  text: { type: String, default: '' },
  tone: { type: String, default: 'dark' }, // dark | paper
 });
 const emit = defineEmits(['pick']);

 const on = computed(() => props.state === 'on');
 const disabled = computed(() => props.state === 'disabled');
 const pick = () => !disabled.value && emit('pick');
</script>

<template>
 <button
  type="button"
  class="milk-k-option"
  :class="{ 'milk-k-option--on': on, 'milk-k-option--paper': tone === 'paper' }"
  :aria-pressed="on ? 'true' : 'false'"
  :disabled="disabled || undefined"
  @click="pick"
 >
  <span><slot>{{ text }}</slot></span>
 </button>
</template>

<style>
 .milk-k-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .milk-k-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 52px;
  height: 48px;
  margin: 0;
  padding: 0 16px;
  border: 2px solid var(--site-border);
  border-radius: var(--site-control-radius);
  background: transparent;
  color: var(--site-heading);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 0.12s ease, background 0.12s ease;
 }

 .milk-k-option:hover {
  border-color: var(--site-heading);
 }

 .milk-k-option--on {
  background: var(--milk-paper);
  border-color: var(--milk-paper);
  color: var(--milk-paper-ink);
 }

 .milk-k-option:disabled {
  border-color: var(--site-border);
  color: var(--site-muted);
  text-decoration: line-through;
  cursor: not-allowed;
  opacity: 0.7;
 }

 .milk-k-option--paper {
  border-color: color-mix(in srgb, var(--milk-paper-ink) 30%, transparent);
  color: var(--milk-paper-ink);
 }

 .milk-k-option--paper:hover {
  border-color: var(--milk-paper-ink);
 }

 .milk-k-option--paper.milk-k-option--on {
  background: var(--milk-paper-ink);
  border-color: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-k-option--paper:disabled {
  border-color: color-mix(in srgb, var(--milk-paper-ink) 20%, transparent);
  color: var(--milk-paper-muted);
 }
</style>
