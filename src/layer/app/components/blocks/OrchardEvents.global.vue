<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const own = computed(() => props.data.from === 'own');
 const { entries, standIn } = await useEntries(() => (own.value ? { collection: '' } : props.data.source));

 // A date or date-and-time field's value as the date tile and a time.
 // Dates are shown on McHenry's clock.
 const ZONE = 'America/Chicago';
 const parse = (value) => {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : { date, timed: value.length > 10 };
 };
 const words = (field) => (typeof field?.text === 'string' && field.text ? field.text : typeof field?.value === 'string' ? field.value : '');

 // Typed events: today's date on McHenry's clock, so yesterday's drop off.
 const today = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
 const typed = computed(() =>
  props.data.items
   .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date) && (canvas || item.date >= today))
   .sort((a, b) => a.date.localeCompare(b.date))
   .slice(0, props.data.source?.limit || 5)
   .map((item, index) => {
    const parsed = parse(item.date);
    return {
     id: `own-${index}`,
     title: item.title,
     to: safeHref(item.to),
     month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: ZONE }).format(parsed.date),
     day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: ZONE }).format(parsed.date),
     meta: item.meta,
    };
   }),
 );

 const events = computed(() =>
  own.value ? typed.value : (entries.value ?? []).map((entry) => {
   const when = entry.fields?.find((field) => field.kind === 'datetime' || field.kind === 'date');
   const parsed = parse(when?.value);
   const where = entry.fields?.find((field) => ['where', 'location', 'place'].includes(field.key));
   const time = parsed?.timed ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: ZONE }).format(parsed.date).replace(':00', '') : '';
   const weekday = parsed ? new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: ZONE }).format(parsed.date) : '';
   return {
    id: entry.id,
    title: entry.title,
    to: entry.path || '',
    month: parsed ? new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: ZONE }).format(parsed.date) : '',
    day: parsed ? new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: ZONE }).format(parsed.date) : '',
    meta: [weekday, time, words(where)].filter(Boolean).join(' · '),
   };
  }),
 );
</script>

<template>
 <OrchardKitBlock class="or-sec or-events" :data-tone="data.tone">
  <div class="or-wrap or-events__in" :data-layout="data.layout">
   <OrchardHead :data="data">
    <OrchardButtons :data="data" />
   </OrchardHead>
   <div class="or-events__list">
    <ul v-if="events.length" class="or-events__rows">
     <li v-for="event in events" :key="event.id" data-motion-item>
      <component :is="event.to ? 'a' : 'div'" :href="event.to || undefined" class="or-ev">
       <span class="or-ev__date" aria-hidden="true"><span class="or-ev__mon">{{ event.month }}</span><span class="or-ev__day">{{ event.day }}</span></span>
       <span class="or-ev__main">
        <span class="or-ev__title">{{ event.title }}</span>
        <span class="or-ev__meta"><span class="or-sr">{{ event.month }} {{ event.day }}, </span>{{ event.meta }}</span>
       </span>
       <OrchardIcon v-if="event.to" name="arrow" class="or-ev__go" />
      </component>
     </li>
    </ul>
    <p v-else-if="own || !standIn || !canvas" class="or-events__empty"><TbText :data="data" field="empty" /></p>
    <template v-if="data.weekly.length">
     <TbText v-if="shows('weekly_label', data.weekly_label)" :data="data" field="weekly_label" tag="p" class="or-events__wk" />
     <ul class="or-events__weekly">
      <li v-for="(item, index) in data.weekly" :key="index" class="or-term" data-look="row">
       <TbText :data="data" :field="`weekly.${index}.term`" tag="b" class="or-term__t" />
       <TbText :data="data" :field="`weekly.${index}.text`" class="or-term__d" />
      </li>
     </ul>
    </template>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-events__in { display: grid; grid-template-columns: 1fr 1.3fr; gap: clamp(36px, 6vw, 80px); align-items: start; }
 .or-events__in[data-layout='full'] { grid-template-columns: 1fr; gap: 40px; }

 .or-events__rows { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--color-line); }

 .or-ev {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 18px 0;
  border-bottom: 1px solid var(--color-line);
  color: var(--color-ink);
  text-decoration: none;
 }

 .or-ev__date {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 68px;
  border-radius: calc(var(--radius-md) * 0.86);
  background: var(--color-surface);
 }

 .or-events[data-tone='surface'] .or-ev__date { background: var(--color-ground); }

 .or-ev__mon { font-family: var(--font-label); font-size: calc(12 * var(--or-u)); font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-eyebrow); }
 .or-ev__day { font-family: var(--font-display); font-size: calc(28 * var(--or-hu)); font-weight: var(--or-heading-strong); line-height: 1; }
 .or-ev__main { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
 .or-ev__title { font-size: var(--text-base); font-weight: 600; }
 .or-ev__meta { font-size: var(--text-sm); color: var(--color-muted); }
 .or-ev__go { flex: none; width: 20px; height: 20px; color: var(--color-leaf); transition: transform 0.2s; }
 a.or-ev:hover .or-ev__go { transform: translateX(3px); }
 a.or-ev:hover .or-ev__title { text-decoration: underline; text-decoration-color: var(--color-honey); text-underline-offset: 4px; }

 .or-events__empty { margin: 0; padding: 22px 24px; border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-body); }

 .or-events__wk { margin: 36px 0 0; font-family: var(--font-label); font-size: calc(12 * var(--or-u)); font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-muted); }
 .or-events__weekly { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }


 @media (max-width: 900px) {
  .or-events__in { grid-template-columns: 1fr; }
 }

 @media (max-width: 560px) {
  .or-events__weekly { grid-template-columns: 1fr; }
  .or-ev { gap: 16px; }
 }
</style>
