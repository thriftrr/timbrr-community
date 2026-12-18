<script setup>
 // MILK (LUCI): Events (Doop "Event row"). Optional "Next up" flyer first: a
 // taped paper card with the poster (kit Art, a red face while there's no
 // photo), tags, the day in red type, a huge caps title, words, a typed facts
 // table and two ink buttons: Add to calendar downloads an .ics of the date and
 // times (America/Chicago, as Micah's shows) and Directions follows its link.
 // Then the head (an aside line or link) and the rows: a red typed date, a caps
 // title, a typed where/when and a link label, the whole row a link when it has
 // one. `past` greys the rows.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 // From the Events collection: upcoming (or past) entries as the rows, the
 // featured (or next) one as the flyer; with `current` (the Event page
 // design's {slug}) the flyer is that event and its About follows.
 const site = useTimbrrSite();
 const fromCollection = computed(() => props.data.from === 'collection');
 const { entries, standIn } = await useMilkEntries(() => (fromCollection.value ? props.data.source : null), MILK_EVENT_KEYS);
 useMilkReadOnly(fromCollection);
 const route = useRoute();
 const trimPath = (path) => String(path ?? '').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
 const today = milkToday(site?.value?.details?.timezone || 'America/Chicago');
 const d = computed(() => {
  const data = props.data;
  if (!fromCollection.value || standIn.value) return data;
  const off = { ...data.feature, on: false };
  if (hasWords(data.current)) {
   const one = milkCurrentEntry(entries.value, data.current, { canvas: Boolean(canvas) });
   return { ...data, feature: one ? milkEventFeature(one, data.feature) : off, items: [], about: one ? milkRich(one, 'about') : null };
  }
  // On an event's own page a list leaves that event out ("More coming up").
  const here = trimPath(route.path);
  const list = milkEventsWhen(entries.value, today, data.past).filter((entry) => !entry?.path || trimPath(entry.path) !== here);
  const lead = data.feature?.on && !data.past ? (list.find((entry) => milkSwitch(entry, 'featured')) ?? list[0] ?? null) : null;
  const rest = list.filter((entry) => entry !== lead);
  return { ...data, feature: lead ? milkEventFeature(lead, data.feature) : off, items: (data.max > 0 ? rest.slice(0, data.max) : rest).map((entry) => milkEventRow(entry, { action: data.action_label })) };
 });

 const feature = computed(() => (d.value.feature?.on ? d.value.feature : null));
 const onItsPage = computed(() => hasWords(d.value.current));
 const detailsTo = computed(() => (onItsPage.value ? '' : safeHref(feature.value?.to) || ''));
 // The breadcrumb (as on the item pages) wins over the older back link.
 const hasCrumbs = computed(() => (d.value.crumbs ?? []).length > 0);
 const backTo = computed(() => (onItsPage.value && hasWords(d.value.back_label) ? safeHref(d.value.back_to) || '' : ''));
 const rows = computed(() => (d.value.items ?? []).map((item, index) => ({ item, index, href: safeHref(item.to) })).filter(({ item }) => canvas || hasWords(item.title) || hasWords(item.date)));
 const tags = computed(() => (feature.value?.tags ?? []).map((tag, index) => ({ tag, index })).filter(({ tag, index }) => shows(`feature.tags.${index}.text`, tag.text)));
 const facts = computed(() => (feature.value?.facts ?? []).map((fact, index) => ({ fact, index })).filter(({ fact }) => canvas || hasWords(fact.label) || hasWords(fact.value)));
 // An event's own page (`current`) is the flyer and its About: no head.
 const hasHead = computed(() => !hasWords(d.value.current) && (shows('eyebrow', d.value.eyebrow) || shows('title', d.value.title)));
 const asideLink = computed(() => hasWords(d.value.aside_label) || shows('aside_label', d.value.aside_label));
 const directions = computed(() => safeHref(feature.value?.directions_to));
 const canCalendar = computed(() => Boolean(feature.value?.date && /^\d{4}-\d{2}-\d{2}$/.test(feature.value.date)));
 const NuxtLink = resolveComponent('NuxtLink');
 const rowIs = (href) => (canvas || !href ? 'div' : href.startsWith('/') ? NuxtLink : 'a');
 const rowAttrs = (href, item) => (canvas || !href ? {} : href.startsWith('/') ? { to: href } : { href, ...tabAttrs(href, item.to_new_tab ?? null) });

 // ── Add to calendar: one VEVENT in Chicago time ──
 const esc = (value) => String(value ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
 const stamp = (date, time) => `${date.replace(/-/g, '')}T${(time || '00:00').replace(':', '')}00`;
 function plusHours(date, time, hours) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  const at = new Date(Date.UTC(y, m - 1, d, hh + hours, mm));
  return [at.toISOString().slice(0, 10), at.toISOString().slice(11, 16)];
 }
 // Wrap long lines at 75 octets, as the format asks (roughly: by characters).
 const fold = (line) => line.match(/.{1,73}/g)?.join('\r\n ') ?? line;
 function calendar() {
  const f = feature.value;
  if (!f || !canCalendar.value || canvas) return;
  const where = (f.facts ?? []).find((fact) => /where|venue|place/i.test(fact.label))?.value ?? '';
  const allDay = !f.start;
  const [endDate, endTime] = f.end ? [f.end < f.start ? plusHours(f.date, '00:00', 24)[0] : f.date, f.end] : plusHours(f.date, f.start, 3);
  const lines = [
   'BEGIN:VCALENDAR',
   'VERSION:2.0',
   'PRODID:-//LUCI//Events//EN',
   'CALSCALE:GREGORIAN',
   'BEGIN:VTIMEZONE',
   'TZID:America/Chicago',
   'BEGIN:DAYLIGHT',
   'TZOFFSETFROM:-0600',
   'TZOFFSETTO:-0500',
   'TZNAME:CDT',
   'DTSTART:19700308T020000',
   'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
   'END:DAYLIGHT',
   'BEGIN:STANDARD',
   'TZOFFSETFROM:-0500',
   'TZOFFSETTO:-0600',
   'TZNAME:CST',
   'DTSTART:19701101T020000',
   'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
   'END:STANDARD',
   'END:VTIMEZONE',
   'BEGIN:VEVENT',
   `UID:${f.date}-${(f.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}@${window.location.host}`,
   `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
   allDay ? `DTSTART;VALUE=DATE:${f.date.replace(/-/g, '')}` : `DTSTART;TZID=America/Chicago:${stamp(f.date, f.start)}`,
   allDay ? `DTEND;VALUE=DATE:${plusHours(f.date, '00:00', 24)[0].replace(/-/g, '')}` : `DTEND;TZID=America/Chicago:${stamp(endDate, endTime)}`,
   `SUMMARY:${esc(f.title)}`,
   where ? `LOCATION:${esc(where)}` : '',
   f.text ? `DESCRIPTION:${esc(f.text)}` : '',
   `URL:${window.location.href.split('#')[0]}`,
   'END:VEVENT',
   'END:VCALENDAR',
  ].filter(Boolean);
  const blob = new Blob([`${lines.map(fold).join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(f.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
 }
</script>

<template>
 <MilkKitBlock class="milk-events" :class="{ 'milk-events--feature': feature, 'milk-events--past': d.past, 'milk-events--swipe': d.phone === 'swipe' }">
  <div class="milk-k-wrap">
   <div v-if="onItsPage && hasCrumbs" class="milk-events__back">
    <MilkKitCrumbs :data="d" :current="feature?.title ?? ''" />
   </div>
   <p v-else-if="(backTo && !canvas) || (canvas && onItsPage && shows('back_label', d.back_label))" class="milk-events__back">
    <NuxtLink v-if="!canvas" :to="backTo" class="milk-k-link"><TbText :data="d" field="back_label" /></NuxtLink>
    <TbText v-else :data="d" field="back_label" class="milk-k-link" />
   </p>
   <MilkKitPaper v-if="feature" tag="article" :tilt="-0.6" tape="corners" class="milk-events__flyer">
    <MilkKitArt :image="feature.image" field="feature.image" :kind="feature.art_kind" tone="red" ratio="4x5" :caption="feature.art_caption" :alt="feature.title" sizes="(min-width: 1100px) 420px, 90vw" class="milk-events__poster" />
    <div class="milk-events__about">
     <div v-if="tags.length" class="milk-events__tags">
      <MilkKitTag v-for="{ tag, index } in tags" :key="index" :tone="tag.tone === 'ink' ? 'ink' : 'brand'" :data="d" :field="`feature.tags.${index}.text`" />
     </div>
     <TbText v-if="shows('feature.when', feature.when)" :data="d" field="feature.when" tag="p" class="milk-events__when" />
     <TbText v-if="shows('feature.title', feature.title)" :data="d" field="feature.title" :tag="hasWords(d.current) ? 'h1' : 'h2'" class="milk-k-h milk-events__big" />
     <TbText v-if="shows('feature.text', feature.text)" :data="d" field="feature.text" tag="p" class="milk-events__words" />
     <dl v-if="facts.length" class="milk-events__facts">
      <template v-for="{ index } in facts" :key="index">
       <TbText :data="d" :field="`feature.facts.${index}.label`" tag="dt" />
       <TbText :data="d" :field="`feature.facts.${index}.value`" tag="dd" />
      </template>
     </dl>
     <div class="milk-events__buttons">
      <MilkKitButton v-if="(detailsTo || (canvas && !onItsPage)) && shows('details_label', d.details_label)" :to="detailsTo" :data="d" field="details_label" />
      <MilkKitButton v-if="shows('feature.calendar_label', feature.calendar_label)" tone="ink" type="button" :arrow="false" :disabled="!canvas && !canCalendar" :data="d" field="feature.calendar_label" @click="calendar" />
      <MilkKitButton v-if="shows('feature.directions_label', feature.directions_label) && (directions || canvas)" tone="ink" :to="feature.directions_to" :new-tab="feature.directions_to_new_tab ?? null" :data="d" field="feature.directions_label" />
     </div>
    </div>
   </MilkKitPaper>
   <TbRich v-if="d.about" :data="d" field="about" class="milk-events__story" />

   <MilkKitHead v-if="hasHead" :data="d" eyebrow-field="eyebrow" title-field="title" class="milk-events__head">
    <template v-if="asideLink" #aside>
     <NuxtLink v-if="!canvas && safeHref(d.aside_to)?.startsWith('/')" :to="safeHref(d.aside_to)" class="milk-k-link"><TbText :data="d" field="aside_label" /></NuxtLink>
     <a v-else-if="!canvas && safeHref(d.aside_to)" :href="safeHref(d.aside_to)" class="milk-k-link" v-bind="tabAttrs(safeHref(d.aside_to), d.aside_to_new_tab ?? null)"><TbText :data="d" field="aside_label" /></a>
     <TbText v-else :data="d" field="aside_label" class="milk-k-link" />
    </template>
    <template v-else-if="shows('aside', d.aside)" #aside><TbText :data="d" field="aside" /></template>
   </MilkKitHead>

   <div v-if="rows.length" class="milk-events__rows">
    <component :is="rowIs(href)" v-for="{ item, index, href } in rows" :key="index" v-bind="rowAttrs(href, item)" data-motion-item class="milk-events__row" :class="{ 'milk-events__row--link': href }">
     <TbText :data="d" :field="`items.${index}.date`" class="milk-events__date" />
     <span class="milk-events__main">
      <TbText :data="d" :field="`items.${index}.title`" class="milk-events__title" />
      <TbText v-if="shows(`items.${index}.where`, item.where)" :data="d" :field="`items.${index}.where`" class="milk-events__where" :class="{ 'milk-events__where--wide': hasWords(item.where_phone) }" />
      <TbText v-if="hasWords(item.where_phone)" :data="d" :field="`items.${index}.where_phone`" class="milk-events__where milk-events__where--phone" />
     </span>
     <TbText v-if="shows(`items.${index}.action`, item.action)" :data="d" :field="`items.${index}.action`" class="milk-events__go" />
    </component>
   </div>
   <p v-else-if="canvas && !hasWords(d.current)" class="milk-k-hint milk-events__rows">{{ fromCollection ? 'No events to show here yet.' : 'Add the rows in the panel on the right.' }}</p>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-events__back {
  margin: 0 0 28px;
 }

 .milk-k-block.milk-events {
  padding-top: var(--site-space-above, 0px);
 }

 .milk-k-block.milk-events--feature {
  padding-top: var(--site-space-above, 24px);
  padding-bottom: var(--site-space-below, 80px);
 }

 .milk-events__story {
  max-width: 68ch;
  margin: 56px auto 0;
 }

 .milk-events__flyer {
  display: grid;
  grid-template-columns: 420px minmax(0, 1fr);
  gap: 48px;
  padding: 16px 48px 16px 16px;
  margin-bottom: 120px;
 }

 .milk-events__flyer .milk-k-paper__tape--l {
  left: 160px;
 }

 .milk-events__flyer .milk-k-paper__tape--r {
  right: 72px;
 }

 .milk-events__poster {
  align-self: start;
 }

 .milk-events__about {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  min-width: 0;
  padding: 40px 0 32px;
 }

 .milk-events__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
 }

 .milk-events__when {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-lead);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--milk-paper-red);
 }

 .milk-events__big {
  font-size: calc(clamp(44px, 6.25vw, 80px) * var(--site-heading-scale));
  line-height: 0.86;
  color: var(--milk-paper-ink);
 }

 .milk-events__words {
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.45;
  color: var(--milk-paper-muted);
 }

 .milk-events__facts {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px 24px;
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--milk-paper-ink);
 }

 .milk-events__facts dt {
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--milk-paper-muted);
 }

 .milk-events__facts dd {
  margin: 0;
 }

 .milk-events__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: auto;
 }

 .milk-events__buttons:empty {
  display: none;
 }

 .milk-events__rows {
  margin-top: 36px;
  border-top: 2px solid var(--site-heading);
 }

 .milk-events--past .milk-events__rows {
  border-top-color: var(--site-border);
 }

 .milk-events__row {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) auto;
  gap: 32px;
  align-items: center;
  padding: 26px 0;
  border-bottom: 1px solid var(--site-border);
  color: var(--site-ink);
  text-decoration: none;
 }

 .milk-events__row--link:hover {
  background: var(--site-surface);
 }

 .milk-events__date {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-events__main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
 }

 .milk-events__title {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(30px * var(--site-heading-scale));
  line-height: 0.95;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-events__where {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-events__go {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  white-space: nowrap;
  color: var(--site-heading);
 }

 .milk-events__where--phone {
  display: none;
 }

 .milk-events--past .milk-events__row {
  opacity: 0.5;
 }

 .milk-events--past .milk-events__date {
  color: var(--site-muted);
 }

 @media (max-width: 1000px) {
  .milk-events__flyer {
   grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
   gap: 32px;
   padding-right: 32px;
  }
 }

 @media (max-width: 700px) {
  .milk-events__flyer {
   grid-template-columns: 1fr;
   gap: 8px;
   padding: 12px 12px 4px;
   margin-bottom: 80px;
  }

  .milk-events__flyer .milk-k-paper__tape--l {
   left: 28px;
  }

  .milk-events__flyer .milk-k-paper__tape--r {
   right: 28px;
  }

  .milk-events__about {
   gap: 16px;
   padding: 20px 8px 20px;
  }

  .milk-events__when {
   font-size: var(--milk-t-small);
  }

  .milk-events__words {
   font-size: calc(16 * var(--milk-u));
  }

  .milk-events__rows {
   margin-top: 24px;
  }

  .milk-events__row {
   grid-template-columns: 1fr;
   gap: 6px;
   padding: 20px 0;
  }

  .milk-events__date,
  .milk-events__where {
   font-size: var(--milk-t-label);
  }

  .milk-events__title {
   font-size: calc(26px * var(--site-heading-scale));
  }

  .milk-events__go {
   display: none;
  }

  .milk-events__where--wide {
   display: none;
  }

  .milk-events__where--phone {
   display: block;
  }

  /* One row at a time, side by side, swiped (Home at 390). */
  .milk-events--swipe .milk-events__head .milk-k-head__aside {
   display: none;
  }

  .milk-events--swipe .milk-events__rows {
   display: flex;
   overflow-x: auto;
   overscroll-behavior-x: contain;
   scroll-snap-type: x mandatory;
   scrollbar-width: none;
  }

  .milk-events--swipe .milk-events__rows::-webkit-scrollbar {
   display: none;
  }

  .milk-events--swipe .milk-events__row {
   flex: 0 0 100%;
   scroll-snap-align: start;
  }
 }
</style>
