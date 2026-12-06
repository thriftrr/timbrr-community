<script setup>
 // North Wall's calendar from Rock Gym Pro (blocks/northwall_events.js): the
 // days the gym is shut in a strip, then one row per class under the month
 // its next session falls in. A row opens a sheet (a <dialog>: focus stays in
 // it, Esc closes it) with the class's own words, its dates and one Book
 // button. The feed is read on the server (/__timbrr/rgp-events) and folded
 // by app/utils/northwall-events.js in the gym's time zone.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const site = useTimbrrSite();
 const timeZone = computed(() => site.value?.details?.timezone || 'America/Chicago');

 const cal = computed(() => nwRgpCalendar(props.data.calendar));
 // The server's clock, kept for the browser, so both fold the feed the same way.
 const now = useState('nw-ev-now', () => Date.now());
 const { data: feed, error } = await useFetch('/__timbrr/rgp-events', {
  query: computed(() => ({ cal: cal.value })),
  key: computed(() => `nw-rgp-${cal.value}`),
  immediate: !!cal.value,
  retry: false,
  default: () => null,
 });

 // Before a calendar is pasted in, the builder shows what the block will look like.
 const STAND_IN = (() => {
  const week = 7 * 86400000;
  const at = (days, h) => {
   const d = new Date(now.value + days * 86400000);
   return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h);
  };
  const series = (name, first, ages, n) =>
   Array.from({ length: n }, (_, i) => ({ summary: `${name} ${i + 1}/${n}`, start: at(first, 22) + i * week, end: at(first, 24) + i * week, description: `A weekly class with a coach. For Ages ${ages}` }));
  return [{ summary: 'GYM CLOSED!', start: at(9, 18), end: at(9, 23) }, ...series('Teen Club', 12, '13-17', 8), ...series('Youth Climbing Club', 13, '7-12', 8)];
 })();
 const standIn = computed(() => !cal.value);
 const failed = computed(() => !!cal.value && (!!error.value || !Array.isArray(feed.value?.events)));
 const days = computed(() => ({ 1: 31, 3: 92, 6: 183 })[props.data.ahead] ?? 92);
 const folded = computed(() => nwFold(standIn.value ? STAND_IN : (feed.value?.events ?? []), { timeZone: timeZone.value, now: now.value, days: days.value, closures: props.data.closures !== false }));

 const calendarPage = computed(() => (cal.value ? `https://app.rockgympro.com/b/widget/?a=calendar&widget_guid=${cal.value}` : ''));
 const webcal = computed(() => nwWebcal(cal.value));
 const google = computed(() => nwGoogleAdd(cal.value));
 const subscribe = computed(() => props.data.subscribe !== false && !failed.value && (standIn.value || !!webcal.value));

 // ── The sheet ──
 const sheet = ref(null);
 const open = ref(null);
 const opener = ref(null);
 async function show(row, event) {
  opener.value = event?.currentTarget ?? null;
  open.value = row;
  await nextTick();
  sheet.value?.showModal?.();
 }
 function close() {
  sheet.value?.close?.();
 }
 function onClose() {
  open.value = null;
  opener.value?.focus?.();
 }
 // A click on the dim around the sheet closes it.
 function onBackdrop(event) {
  if (event.target === sheet.value) close();
 }

 // ── Add to my calendar: a <details>, so it opens with scripts off too; Esc
 // or a click anywhere else closes it. ──
 const menu = ref(null);
 function shut(event) {
  if (!menu.value?.open) return;
  if (event.type === 'keydown' ? event.key === 'Escape' : !menu.value.contains(event.target)) {
   menu.value.open = false;
   if (event.type === 'keydown') menu.value.querySelector('summary')?.focus();
  }
 }
 onMounted(() => {
  document.addEventListener('click', shut);
  document.addEventListener('keydown', shut);
 });
 onBeforeUnmount(() => {
  document.removeEventListener('click', shut);
  document.removeEventListener('keydown', shut);
 });
 const copied = ref(false);
 async function copyLink() {
  try {
   await navigator.clipboard.writeText(nwIcalAddress(cal.value));
   copied.value = true;
   setTimeout(() => (copied.value = false), 2000);
  } catch {
   copied.value = false;
  }
 }

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const metaOf = (row) => nwRowMetaParts(row, { ages: false });
 // Month names sit under the block's headline, or stand in for it.
 const monthTag = computed(() => (shows('headline', props.data.headline) ? 'h3' : 'h2'));
 const ARROW = 'M5 12h14M13 6l6 6-6 6';
</script>

<template>
 <section class="tb-section nw-ev">
  <div class="tb-wrap nw-ev__wrap">
   <header v-if="hasHead" class="nw-ev__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-ev__title" />
   </header>

   <p v-if="failed" class="nw-ev__failed">
    The calendar didn’t load just now.
    <a :href="calendarPage" v-bind="tabAttrs(calendarPage)">See it on Rock Gym Pro</a>
   </p>

   <template v-else>
    <div v-if="folded.closures.length" class="nw-ev__closed">
     <p class="nw-ev__closedk">Gym closed</p>
     <p class="nw-ev__closeddays">
      <template v-for="(one, i) in folded.closures" :key="one.day"><template v-if="i"> · </template><time :datetime="one.day" class="nw-ev__nobr">{{ one.label }}</time></template>
     </p>
    </div>

    <div v-for="month in folded.months" :key="month.key" class="nw-ev__month">
     <component :is="monthTag" class="nw-ev__monthname">{{ month.name }}</component>
     <ul class="nw-ev__list" role="list">
      <li v-for="row in month.rows" :key="row.id">
       <button type="button" class="nw-ev__row" :aria-haspopup="'dialog'" @click="show(row, $event)">
        <time class="nw-ev__date" :datetime="row.next.day">
         <span class="nw-ev__dow">{{ row.next.dow }}</span>
         <span class="nw-ev__dd">{{ row.next.date }}</span>
         <span class="nw-ev__mon">{{ row.next.month }}</span>
        </time>
        <span class="nw-ev__main">
         <span class="nw-ev__name">{{ row.name }}</span>
         <span class="nw-ev__meta">
          <span v-if="row.ages" class="nw-ev__ages">{{ row.ages }}</span>
          <span><template v-for="(part, i) in metaOf(row)" :key="i"><template v-if="i"> · </template><span class="nw-ev__nobr">{{ part }}</span></template></span>
         </span>
        </span>
        <svg class="nw-ev__arrow" viewBox="0 0 24 24" aria-hidden="true"><path :d="ARROW" /></svg>
       </button>
      </li>
     </ul>
    </div>

    <p v-if="!folded.months.length" class="nw-ev__empty">{{ data.empty || 'Nothing on the calendar right now.' }}</p>

    <details v-if="subscribe" ref="menu" class="nw-ev__add">
     <summary class="tb-button tb-button--solid">
      <span class="tb-button__label">{{ data.subscribe_label || 'Add to my calendar' }}</span>
      <svg class="nw-ev__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
     </summary>
     <ul class="nw-ev__addmenu" role="list">
      <li><a :href="webcal || undefined">Apple Calendar or Outlook</a></li>
      <li><a :href="google || undefined" v-bind="tabAttrs(google)">Google Calendar</a></li>
      <li><button type="button" @click="copyLink">{{ copied ? 'Link copied' : 'Copy the link' }}</button></li>
     </ul>
     <p class="nw-ev__live" aria-live="polite">{{ copied ? 'Calendar link copied.' : '' }}</p>
    </details>
   </template>
  </div>

  <dialog ref="sheet" class="nw-ev__sheet" :aria-labelledby="open ? `nw-ev-${open.id}` : undefined" @close="onClose" @click="onBackdrop">
   <div v-if="open" class="nw-ev__sheetin">
    <button type="button" class="nw-ev__x" aria-label="Close" @click="close">
     <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
    <p v-if="open.ages" class="tb-eyebrow nw-ev__sheetages">{{ open.ages }}</p>
    <h2 :id="`nw-ev-${open.id}`" class="nw-ev__sheetname">{{ open.name }}</h2>
    <p v-if="open.story" class="nw-ev__story">{{ open.story }}</p>
    <dl class="nw-ev__facts">
     <div v-if="open.weekday || open.time">
      <dt>When</dt>
      <dd>{{ [open.weekday && `${open.weekday}s`, open.time].filter(Boolean).join(', ') }}</dd>
     </div>
     <div>
      <dt>{{ open.count === 1 ? 'Date' : open.started ? 'Dates left' : 'Dates' }}</dt>
      <dd>
       <ul class="nw-ev__dates" role="list">
        <li v-for="d in open.dates" :key="d">{{ d }}</li>
       </ul>
      </dd>
     </div>
    </dl>
    <a v-if="open.url && !canvas" :href="open.url" v-bind="tabAttrs(open.url)" class="tb-button tb-button--solid nw-ev__book">
     <svg class="tb-button__icon tb-button__icon--arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
     <span class="tb-button__label">{{ data.book_label || 'Book on Rock Gym Pro' }}</span>
    </a>
   </div>
  </dialog>
 </section>
</template>

<style>
 .nw-ev__wrap {
  max-width: min(var(--site-max, 1400px), 1120px);
 }

 .nw-ev__head .tb-heading {
  margin: 0;
 }

 .nw-ev__head + * {
  margin-top: 28px;
 }

 .nw-ev__closed {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 18px;
  padding: 16px 22px;
  background: var(--site-surface, #f1f1f1);
  border-left: 4px solid var(--site-heading);
 }

 .nw-ev__closed p {
  margin: 0;
 }

 .nw-ev__closedk {
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-ev__closeddays {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--site-heading);
 }

 .nw-ev__nobr {
  white-space: nowrap;
 }

 .nw-ev__month {
  margin-top: 36px;
 }

 .nw-ev__monthname {
  margin: 0;
  padding-bottom: 10px;
  border-bottom: 2px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.78rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__list {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-ev__row {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) 24px;
  gap: 28px;
  align-items: center;
  width: 100%;
  padding: 22px 0;
  border: 0;
  border-bottom: 1px solid var(--site-border, #d9d6d7);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
 }

 .nw-ev__date {
  display: grid;
  justify-items: start;
  font-family: var(--site-font-display);
  color: var(--site-heading);
  line-height: 1;
 }

 .nw-ev__dow,
 .nw-ev__mon {
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
 }

 .nw-ev__dow {
  color: var(--site-muted, #766c70);
 }

 .nw-ev__dd {
  margin: 4px 0 3px;
  font-size: 2.6rem;
  font-weight: 700;
 }

 .nw-ev__main {
  display: grid;
  gap: 6px;
 }

 .nw-ev__name {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.25;
  color: var(--site-heading);
 }

 .nw-ev__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  font-size: 0.95rem;
 }

 .nw-ev__ages {
  padding: 1px 8px;
  border: 1px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-ev__arrow {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: var(--site-heading);
  stroke-width: 2.2;
  transition: transform 0.18s ease;
 }

 .nw-ev__row:hover .nw-ev__arrow,
 .nw-ev__row:focus-visible .nw-ev__arrow {
  transform: translateX(4px);
 }

 .nw-ev__row:hover .nw-ev__name {
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-thickness: 2px;
 }

 .nw-ev__row:focus-visible {
  outline: 3px solid var(--site-accent);
  outline-offset: 2px;
 }

 .nw-ev__empty,
 .nw-ev__failed {
  margin: 28px 0 0;
  padding: 18px 22px;
  background: var(--site-surface, #f1f1f1);
 }

 .nw-ev__failed a {
  color: var(--site-accent);
  font-weight: 700;
 }

 /* ── Add to my calendar: one button, its three ways in a small menu ── */
 .nw-ev__add {
  position: relative;
  display: inline-block;
  margin-top: 40px;
 }

 .nw-ev__add > summary {
  list-style: none;
  cursor: pointer;
 }

 .nw-ev__add > summary::-webkit-details-marker {
  display: none;
 }

 .nw-ev__addmenu {
  position: absolute;
  z-index: 5;
  left: 0;
  top: calc(100% + 8px);
  min-width: 100%;
  margin: 0;
  padding: 6px 0;
  list-style: none;
  background: var(--site-bg, #fff);
  border: 1px solid var(--site-heading);
 }

 .nw-ev__chev {
  width: 18px;
  height: 18px;
  transition: transform 0.18s ease;
 }

 .nw-ev__add[open] .nw-ev__chev {
  transform: rotate(180deg);
 }

 .nw-ev__live {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }

 .nw-ev__addmenu a,
 .nw-ev__addmenu button {
  display: block;
  width: 100%;
  padding: 10px 18px;
  border: 0;
  background: none;
  font: inherit;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--site-heading);
  text-align: left;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
 }

 .nw-ev__addmenu a:hover,
 .nw-ev__addmenu button:hover,
 .nw-ev__addmenu a:focus-visible,
 .nw-ev__addmenu button:focus-visible {
  background: var(--site-surface, #f1f1f1);
 }

 /* ── The sheet: a panel in the middle on a wide screen, from the bottom on a phone ── */
 .nw-ev__sheet {
  width: min(560px, calc(100vw - 32px));
  max-height: min(86dvh, 760px);
  padding: 0;
  border: 0;
  background: var(--site-bg, #fff);
  color: var(--site-body, inherit);
  overflow: auto;
 }

 .nw-ev__sheet::backdrop {
  background: rgb(30 24 26 / 0.55);
 }

 .nw-ev__sheetin {
  position: relative;
  padding: 30px 32px 32px;
 }

 .nw-ev__x {
  position: absolute;
  top: 14px;
  right: 14px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  background: none;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__x svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
 }

 .nw-ev__sheetages {
  margin: 0 0 6px;
  color: var(--site-heading);
 }

 .nw-ev__sheetname {
  margin: 0 44px 12px 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight, 700);
  font-size: 1.6rem;
  line-height: 1.15;
  color: var(--site-heading);
 }

 .nw-ev__story {
  margin: 0 0 18px;
 }

 .nw-ev__facts {
  display: grid;
  gap: 14px;
  margin: 0 0 24px;
 }

 .nw-ev__facts dt {
  margin-bottom: 4px;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__facts dd {
  margin: 0;
 }

 .nw-ev__dates {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-ev__dates li {
  padding: 3px 9px;
  border: 1px solid var(--site-border, #d9d6d7);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.82rem;
  color: var(--site-heading);
 }

 .nw-ev__book {
  width: 100%;
  justify-content: center;
 }

 @media (max-width: 640px) {
  .nw-ev__row {
   grid-template-columns: 52px minmax(0, 1fr) 18px;
   gap: 14px;
   padding: 16px 0;
  }

  .nw-ev__date {
   justify-items: center;
  }

  .nw-ev__mon {
   display: none;
  }

  .nw-ev__dd {
   margin: 2px 0 0;
   font-size: 1.8rem;
  }

  .nw-ev__name {
   font-size: 1.05rem;
  }

  .nw-ev__meta {
   font-size: 0.88rem;
  }

  .nw-ev__add,
  .nw-ev__add > summary {
   display: flex;
   width: 100%;
   justify-content: center;
  }

  .nw-ev__add {
   display: block;
  }

  .nw-ev__sheet {
   width: 100vw;
   max-width: none;
   margin: auto 0 0;
   max-height: 88dvh;
  }

  .nw-ev__sheetin {
   padding: 26px 20px 28px;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-ev__arrow,
  .nw-ev__chev {
   transition: none;
  }
 }
</style>
