<script setup>
 // MILK (LUCI): a pick-one box in a form (Doop "Choice"): a round mark, a short
 // caps title and a typed note under it. It's a real radio (or checkbox, with
 // mark="check") inside a label, so arrows move between a group's boxes and
 // Space picks one; the input itself is hidden and the box draws its state.
 const props = defineProps({
  title: { type: String, default: '' },
  note: { type: String, default: '' },
  name: { type: String, default: undefined },
  value: { type: String, default: '' },
  checked: { type: Boolean, default: false },
  mark: { type: String, default: 'radio' }, // radio | check
  disabled: { type: Boolean, default: false },
 });
 const emit = defineEmits(['pick']);
 const check = computed(() => props.mark === 'check');
</script>

<template>
 <label class="milk-choice" :class="{ 'milk-choice--on': checked, 'milk-choice--check': check, 'milk-choice--disabled': disabled }">
  <input class="milk-k-sr" :type="check ? 'checkbox' : 'radio'" :name="name" :value="value" :checked="checked" :disabled="disabled" @change="emit('pick', value)" />
  <b class="milk-choice__title"><i class="milk-choice__mark" aria-hidden="true"></i><span>{{ title }}</span></b>
  <span v-if="note" class="milk-choice__note">{{ note }}</span>
 </label>
</template>

<style>
 .milk-choice {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 44px;
  padding: 18px;
  border: 2px solid var(--site-border);
  background: var(--site-surface);
  cursor: pointer;
 }

 .milk-choice:hover {
  border-color: var(--site-heading);
 }

 .milk-choice:has(input:focus-visible) {
  outline: 2px solid var(--milk-red-text);
  outline-offset: 2px;
 }

 .milk-choice__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(20px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-choice__mark {
  flex: none;
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid var(--site-heading);
  border-radius: 999px;
 }

 .milk-choice--check .milk-choice__mark {
  border-radius: 0;
 }

 .milk-choice__note {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-choice--on {
  border-color: var(--milk-red);
  background: var(--site-bg);
  box-shadow: inset 0 0 0 1px var(--milk-red);
 }

 .milk-choice--on .milk-choice__mark {
  border-color: var(--milk-red);
  background: radial-gradient(var(--milk-red) 45%, transparent 50%);
 }

 .milk-choice--on.milk-choice--check .milk-choice__mark {
  background: var(--milk-red);
 }

 .milk-choice--disabled {
  opacity: 0.45;
  cursor: not-allowed;
 }
</style>
