<script setup>
 // A block's button: a link styled solid, outline, as text, or as a round
 // icon (schema/define.js, buttonSchema). It can carry an icon beside its
 // label (app/utils/button-icons.js); the icon style shows the icon alone,
 // an arrow when none is picked. Its label edits in place. The arrow is the
 // one icon the brand moves: before or after the words, and how far it
 // travels on hover (site.css, § Buttons).
 const props = defineProps({
  data: { type: Object, required: true },
  field: { type: String, required: true }, // path to the button: 'buttons.0'
  // No longer needed: every button to another site opens in a new tab
  // unless its "Open in a new tab" box says otherwise (app/utils/new-tab.js).
  // Kept so blocks that still pass it don't warn.
  offsiteNewTab: { type: Boolean, default: false },
 });
 const href = computed(() => safeHref(valueAt(props.data, `${props.field}.to`)));
 const newTab = computed(() => opensNewTab(href.value, valueAt(props.data, `${props.field}.to_new_tab`)));
 const style = computed(() => valueAt(props.data, `${props.field}.style`) || 'solid');
 // A key of BUTTON_ICONS, or an icon that brings its own paths.
 const picked = computed(() => valueAt(props.data, `${props.field}.icon`));
 const icon = computed(() => {
  const paths = Array.isArray(picked.value?.paths) ? picked.value.paths : BUTTON_ICONS[picked.value];
  return paths ?? (style.value === 'icon' ? BUTTON_ICONS.arrow : null);
 });
 const arrow = computed(() => icon.value === BUTTON_ICONS.arrow);
 // The words again, for the room Spread holds for them (site.css, .tb-spread).
 const label = computed(() => String(valueAt(props.data, `${props.field}.label`) ?? ''));
</script>

<template>
 <a :href="href" :target="newTab ? '_blank' : undefined" :rel="newTab ? 'noopener' : undefined" class="tb-button" :class="`tb-button--${style}`">
  <svg v-if="icon" class="tb-button__icon" :class="{ 'tb-button__icon--arrow': arrow }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
   <path v-for="d in icon" :key="d" :d="d" />
  </svg>
  <span class="tb-spread" :data-spread="label"><span class="tb-button__label"><TbText :data="data" :field="`${field}.label`" /></span></span>
 </a>
</template>
