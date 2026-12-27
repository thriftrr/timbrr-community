<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const own = computed(() => props.data.from === 'own');
 const { entries, standIn } = await useEntries(() => (own.value ? { collection: '' } : props.data.source));

 const ZONE = 'America/Chicago';
 const fileOf = (entry) => {
  const field = entry.fields?.find((one) => one.kind === 'file' || one.key === 'file' || one.key === 'pdf');
  const value = field?.value;
  return safeHref(typeof value === 'string' ? value : value?.src ?? value?.url ?? '');
 };
 const dateOf = (entry) => {
  const field = entry.fields?.find((one) => one.kind === 'date');
  const date = typeof field?.value === 'string' && field.value ? new Date(`${field.value.slice(0, 10)}T12:00:00`) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: ZONE }).format(date) : '';
 };
 const list = computed(() => (own.value ? props.data.items.filter((item) => item.label).map((item, index) => ({ id: `b${index}`, title: item.label, date: item.label, href: safeHref(item.to) })) : (entries.value ?? []).map((entry) => ({ id: entry.id, title: entry.title, date: dateOf(entry), href: fileOf(entry) }))));
 const latest = computed(() => list.value[0]);
 const older = computed(() => list.value.slice(1));
</script>

<template>
 <OrchardKitBlock id="bulletins" class="or-sec or-bulletins" :data-tone="data.tone">
  <div class="or-wrap or-bulletins__in">
   <OrchardHead :data="data" />
   <div>
    <template v-if="latest">
     <a :href="latest.href || undefined" class="or-bulletins__now" target="_blank" rel="noopener">
      <span class="or-bulletins__icon" aria-hidden="true"><OrchardIcon name="calendar" /></span>
      <span class="or-bulletins__main"><span class="or-bulletins__date">{{ latest.date || latest.title }}</span><span class="or-link"><TbText :data="data" field="open_label" /><span class="or-sr"> (PDF)</span></span></span>
     </a>
     <ul v-if="older.length" class="or-bulletins__list">
      <li v-for="item in older" :key="item.id"><a :href="item.href || undefined" target="_blank" rel="noopener">{{ item.date || item.title }}<span class="or-sr"> bulletin (PDF)</span></a></li>
     </ul>
    </template>
    <p v-else-if="own || !standIn || !canvas" class="or-events__empty"><TbText :data="data" field="empty" /></p>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-bulletins__in { display: grid; grid-template-columns: 1fr 1.3fr; gap: clamp(32px, 6vw, 80px); align-items: start; }

 .or-bulletins__now {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border-radius: var(--radius-md);
  background: var(--color-ground);
  border: 1px solid var(--color-line);
  color: var(--color-ink);
  text-decoration: none;
 }

 .or-bulletins__icon { flex: none; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--color-sage); color: var(--color-leaf); }
 .or-bulletins__icon svg { width: 26px; height: 26px; }
 .or-bulletins__main { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
 .or-bulletins__date { font-family: var(--font-display); font-size: var(--text-h4); font-weight: var(--or-heading-strong); }

 .or-bulletins__list { margin: 20px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 20px; }
 .or-bulletins__list a { display: block; padding: 12px 0; border-bottom: 1px solid var(--color-line); color: var(--color-leaf); font-weight: 500; text-decoration: none; }
 .or-bulletins__list a:hover { text-decoration: underline; text-decoration-color: var(--color-honey); text-underline-offset: 4px; }

 @media (max-width: 900px) {
  .or-bulletins__in { grid-template-columns: 1fr; }
  .or-bulletins__list { grid-template-columns: repeat(2, 1fr); }
 }
</style>
