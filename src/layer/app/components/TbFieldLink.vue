<script setup>
 // A link a field holds: a Link field's { url, label, newTab } (or its
 // address alone), or a Page link's { title, path }. A path on this site
 // goes through the router; one opening in a new tab says so to screen
 // readers. Another site opens in a new tab unless the field's box was
 // unticked (newTab: false; app/utils/new-tab.js). Anything that isn't a
 // safe address isn't drawn.
 const props = defineProps({
  value: { type: [Object, String], required: true },
  label: { type: String, default: '' },
 });
 const url = computed(() => safeHref(typeof props.value === 'string' ? props.value : (props.value.url ?? props.value.path)));
 const words = computed(() => props.label || (typeof props.value === 'object' ? props.value.label || props.value.title : '') || String(url.value ?? '').replace(/^(https?:\/\/|mailto:|tel:)/i, ''));
 const newTab = computed(() => opensNewTab(url.value, typeof props.value === 'object' ? props.value.newTab : undefined));
 const inside = computed(() => url.value?.startsWith('/') && !newTab.value);
</script>

<template>
 <NuxtLink v-if="url && inside" :to="url" class="tb-field-value__link">{{ words }}</NuxtLink>
 <a v-else-if="url" :href="url" class="tb-field-value__link" :target="newTab ? '_blank' : undefined" :rel="newTab ? 'noopener' : undefined">
  {{ words }}<span v-if="newTab" class="tb-field-link__note"> (opens in a new tab)</span>
 </a>
</template>

<style>
 .tb-field-link__note {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }
</style>
