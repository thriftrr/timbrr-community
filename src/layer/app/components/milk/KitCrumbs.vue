<script setup>
 // MILK's kit: the breadcrumb, as the item pages draw it ("WEAR / TEES &
 // HOODIES / FUCK YOU TEE"): typed caps, muted links, slashes between and the
 // last crumb (this page) bold in the heading colour. On phones the last crumb
 // and its slash hide, so the trail reads as the way back. Crumbs come from
 // `data[field]` ({ label, to }) through TbText so the canvas types into them;
 // a crumb with no words is left out (on the canvas it stays), except an
 // empty last crumb with `current` given (an entry's page in a template: the
 // event's or the release's title), which says `current`.
 const props = defineProps({
  data: { type: Object, required: true },
  field: { type: String, default: 'crumbs' },
  current: { type: String, default: '' },
 });

 const canvas = useCanvas();
 const NuxtLink = resolveComponent('NuxtLink');

 const list = computed(() => valueAt(props.data, props.field) ?? []);
 const filled = (crumb, index) => index === list.value.length - 1 && !hasWords(crumb?.label) && hasWords(props.current);
 const crumbs = computed(() => list.value.flatMap((crumb, index) => (canvas || hasWords(crumb?.label) || filled(crumb, index) ? [{ crumb, index }] : [])));

 function linkTo(to, newTab) {
  const address = safeHref(to);
  if (!address) return { is: 'span', attrs: {} };
  if (address.startsWith('#')) return { is: 'a', attrs: { href: address } };
  if (/^\/(?![/\\])/.test(address)) return { is: NuxtLink, attrs: { to: address } };
  return { is: 'a', attrs: { href: address, ...tabAttrs(address, newTab) } };
 }
</script>

<template>
 <nav v-if="crumbs.length" class="milk-k-crumbs" aria-label="Breadcrumb">
  <template v-for="({ crumb, index }, at) in crumbs" :key="index">
   <span v-if="at > 0" class="milk-k-crumbs__sep" :class="{ 'milk-k-crumbs__last': at === crumbs.length - 1 }" aria-hidden="true"> / </span>
   <b v-if="at === crumbs.length - 1" class="milk-k-crumbs__last" aria-current="page"><template v-if="filled(crumb, index)">{{ current }}</template><TbText v-else :data="data" :field="`${field}.${index}.label`" /></b>
   <component :is="linkTo(crumb.to, crumb.to_new_tab).is" v-else v-bind="linkTo(crumb.to, crumb.to_new_tab).attrs" class="milk-k-crumbs__crumb"><TbText :data="data" :field="`${field}.${index}.label`" /></component>
  </template>
 </nav>
</template>

<style>
 .milk-k-crumbs {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-k-crumbs__crumb {
  color: var(--site-muted);
  text-decoration: none;
 }

 .milk-k-crumbs__crumb:hover {
  color: var(--site-heading);
 }

 .milk-k-crumbs b {
  font-weight: 700;
  color: var(--site-heading);
 }

 @media (max-width: 600px) {
  .milk-k-crumbs {
   font-size: calc(11 * var(--milk-u));
  }

  .milk-k-crumbs__last {
   display: none;
  }
 }
</style>
