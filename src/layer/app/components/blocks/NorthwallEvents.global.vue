<script setup>
 // North Wall's calendar from Rock Gym Pro (blocks/northwall_events.js), as a
 // month or a list (a List | Month switch: Month first, unless the visitor
 // last picked List, which a cookie remembers; kept in the address as
 // ?view=list and ?month=2027-01). List: the days the gym is shut in a strip, then one
 // row per class under the month its next session falls in. Month: a calendar
 // with every session named in its day, or on a narrow column a small calendar
 // whose picked day is listed under it. A row or a session opens a sheet (a
 // <dialog>: focus stays in it, Esc closes it) with the class's own words, its
 // dates and Book now, which turns the same dialog into Rock Gym Pro's own
 // booking form in a frame. The feed is read on the server
 // (/__timbrr/rgp-events) and folded by app/utils/northwall-events.js in the
 // gym's time zone.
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

 // ── List or month, and which month: read from the address, so the server
 // draws the one asked for; changed in place (replaceState), so the page
 // neither reloads nor jumps. Month unless the address says otherwise or the
 // visitor last picked List; that pick is a cookie (not localStorage) so the
 // server draws it too and nothing swaps on load. ──
 const route = useRoute();
 const kept = useCookie('nw-ev-view', { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', path: '/' });
 const pickView = (v) => (v === 'list' || v === 'month' ? v : '');
 const view = ref(pickView(route.query.view) || (canvas ? '' : pickView(kept.value)) || 'month');
 const asked = ref(String(route.query.month ?? ''));
 const range = computed(() => nwMonthRange(folded.value));
 const month = computed(() => nwPickMonth(asked.value, range.value));
 const grid = computed(() => nwMonthGrid(folded.value, month.value));
 const hasAny = computed(() => folded.value.months.length > 0 || folded.value.closures.length > 0);
 function remember() {
  if (canvas || typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (view.value === 'list') url.searchParams.set('view', 'list');
  else url.searchParams.delete('view');
  if (view.value === 'month' && month.value !== range.value.opens) url.searchParams.set('month', month.value);
  else url.searchParams.delete('month');
  window.history.replaceState(window.history.state, '', url);
 }
 function setView(v) {
  view.value = v;
  if (!canvas) kept.value = v;
  remember();
 }
 function goMonth(key) {
  asked.value = key;
  picked.value = '';
  remember();
 }
 // On a narrow column, the day whose classes are listed under the small calendar:
 // the one tapped, else today if it's in this month, else the month's first class.
 const picked = ref('');
 const pickedDay = computed(() => {
  const days = grid.value.weeks.flat().filter((c) => c.inMonth);
  if (picked.value && days.some((c) => c.day === picked.value)) return picked.value;
  const today = days.find((c) => c.today);
  if (today && (today.items.length || today.closed)) return today.day;
  return (days.find((c) => !c.past && c.items.length) ?? today ?? days[0])?.day ?? '';
 });
 const pickedCell = computed(() => grid.value.weeks.flat().find((c) => c.day === pickedDay.value));

 // ── The sheet, and the booking form it turns into ──
 const sheet = ref(null);
 const open = ref(null);
 const opener = ref(null);
 const mode = ref('sheet');
 const formReady = ref(false);
 async function show(row, event) {
  opener.value = event?.currentTarget ?? null;
  open.value = row;
  mode.value = 'sheet';
  await nextTick();
  sheet.value?.showModal?.();
 }
 function close() {
  sheet.value?.close?.();
 }
 function onClose() {
  const booking = mode.value === 'book';
  open.value = null;
  mode.value = 'sheet';
  // The booking step added a history entry (so Back leaves the form); take it off again.
  if (booking && window.history.state?.nwEvBook) window.history.back();
  opener.value?.focus?.();
 }
 // Book now: the frame loads only now. Back (the arrow, or the browser's)
 // returns to the class's details.
 async function book() {
  formReady.value = false;
  mode.value = 'book';
  window.history.pushState({ ...window.history.state, nwEvBook: true }, '');
  await nextTick();
  sheet.value?.querySelector('.nw-ev__back')?.focus();
 }
 function unbook() {
  if (window.history.state?.nwEvBook) window.history.back();
  else mode.value = 'sheet';
 }
 function onPop() {
  if (mode.value === 'book') {
   mode.value = 'sheet';
   nextTick(() => sheet.value?.querySelector('.nw-ev__bookbtn')?.focus());
  }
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
  window.addEventListener('popstate', onPop);
 });
 onBeforeUnmount(() => {
  document.removeEventListener('click', shut);
  document.removeEventListener('keydown', shut);
  window.removeEventListener('popstate', onPop);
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
 const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
 const sessionLabel = (item) => (item.n && item.of ? `Class ${item.n} of ${item.of}` : '');
 const chipLabel = (item, cell) => [item.row.name, item.row.time, nwLongDay(cell.day)].filter(Boolean).join(', ');
</script>

<template>
 <section class="tb-section nw-ev">
  <div class="tb-wrap nw-ev__wrap">
   <header v-if="hasHead || (hasAny && !failed)" class="nw-ev__head">
    <div v-if="hasHead" class="nw-ev__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-ev__title" />
    </div>
    <div v-if="hasAny && !failed" class="nw-ev__views" role="group" aria-label="Show the calendar as">
     <button type="button" :aria-pressed="view === 'list'" @click="setView('list')">List</button>
     <button type="button" :aria-pressed="view === 'month'" @click="setView('month')">Month</button>
    </div>
   </header>

   <p v-if="failed" class="nw-ev__failed">
    The calendar didn’t load just now.
    <a :href="calendarPage" v-bind="tabAttrs(calendarPage)">See it on Rock Gym Pro</a>
   </p>

   <template v-else-if="view === 'month' && hasAny">
    <div class="nw-ev__mhead">
     <component :is="monthTag" class="nw-ev__mname" aria-live="polite">{{ grid.name }}</component>
     <div class="nw-ev__mnav">
      <button type="button" :disabled="grid.prev < range.first" :aria-label="`Previous month, ${nwMonthName(grid.prev)}`" @click="goMonth(grid.prev)">‹ {{ nwMonthShort(grid.prev) }}</button>
      <button type="button" :disabled="grid.next > range.last" :aria-label="`Next month, ${nwMonthName(grid.next)}`" @click="goMonth(grid.next)">{{ nwMonthShort(grid.next) }} ›</button>
     </div>
    </div>

    <!-- Wide: every session named in its day. -->
    <div class="nw-ev__grid" role="table" :aria-label="grid.name">
     <div class="nw-ev__gw nw-ev__gw--head" role="row">
      <span v-for="d in DOW" :key="d" class="nw-ev__gh" role="columnheader">{{ d }}</span>
     </div>
     <div v-for="(week, w) in grid.weeks" :key="w" class="nw-ev__gw" role="row">
      <div v-for="cell in week" :key="cell.day" role="cell" class="nw-ev__gc" :class="{ 'is-out': !cell.inMonth, 'is-closed': cell.closed, 'is-today': cell.today, 'is-past': cell.past }">
       <time class="nw-ev__gd" :datetime="cell.day">{{ cell.date }}</time>
       <button v-for="item in cell.items" :key="item.row.id" type="button" class="nw-ev__chip" :aria-label="chipLabel(item, cell)" aria-haspopup="dialog" @click="show(item.row, $event)">
        <span class="nw-ev__chipname">{{ item.row.name }}</span>
        <span v-if="item.row.time" class="nw-ev__chiptime">{{ item.row.time }}</span>
       </button>
       <span v-if="cell.closed" class="nw-ev__gclosed">Gym closed</span>
      </div>
     </div>
    </div>

    <!-- Narrow: a small calendar to pick a day, the day's classes under it. -->
    <div class="nw-ev__mini">
     <div class="nw-ev__mw nw-ev__mw--head" aria-hidden="true">
      <span v-for="d in DOW" :key="d">{{ d[0] }}</span>
     </div>
     <div v-for="(week, w) in grid.weeks" :key="w" class="nw-ev__mw">
      <button
       v-for="cell in week"
       :key="cell.day"
       type="button"
       class="nw-ev__mc"
       :class="{ 'is-out': !cell.inMonth, 'is-closed': cell.closed, 'is-today': cell.today }"
       :disabled="!cell.inMonth"
       :aria-pressed="cell.day === pickedDay"
       :aria-label="`${nwLongDay(cell.day)}${cell.closed ? ', gym closed' : cell.items.length ? `, ${cell.items.length} ${cell.items.length === 1 ? 'class' : 'classes'}` : ''}`"
       @click="picked = cell.day"
      >
       <span>{{ cell.date }}</span>
       <span class="nw-ev__marks" aria-hidden="true"><i v-for="item in cell.items" :key="item.row.id" /></span>
      </button>
     </div>
     <p class="nw-ev__key"><span><i class="nw-ev__keyclass" />A class</span><span><i class="nw-ev__keyclosed" />Gym closed</span></p>
     <div v-if="pickedCell" class="nw-ev__pick" aria-live="polite">
      <p class="nw-ev__pickday">{{ nwLongDay(pickedCell.day) }}</p>
      <p v-if="pickedCell.closed" class="nw-ev__pickempty">Gym closed.</p>
      <p v-else-if="!pickedCell.items.length" class="nw-ev__pickempty">No classes on {{ nwDayLabel(pickedCell.day) }}.</p>
      <ul v-else class="nw-ev__list" role="list">
       <li v-for="item in pickedCell.items" :key="item.row.id">
        <button type="button" class="nw-ev__row nw-ev__row--day" aria-haspopup="dialog" @click="show(item.row, $event)">
         <span class="nw-ev__main">
          <span class="nw-ev__name">{{ item.row.name }}</span>
          <span class="nw-ev__meta">
           <span v-if="item.row.ages" class="nw-ev__ages">{{ item.row.ages }}</span>
           <span><template v-for="(part, i) in [item.row.time, sessionLabel(item)].filter(Boolean)" :key="i"><template v-if="i"> · </template><span class="nw-ev__nobr">{{ part }}</span></template></span>
          </span>
         </span>
         <svg class="nw-ev__arrow" viewBox="0 0 24 24" aria-hidden="true"><path :d="ARROW" /></svg>
        </button>
       </li>
      </ul>
     </div>
    </div>
   </template>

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
   </template>

   <template v-if="!failed">
    <details v-if="subscribe" ref="menu" class="nw-ev__add">
     <summary class="tb-button tb-button--solid">
      <span class="tb-spread" :data-spread="data.subscribe_label || 'Add to my calendar'"><span class="tb-button__label">{{ data.subscribe_label || 'Add to my calendar' }}</span></span>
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

  <dialog ref="sheet" class="nw-ev__sheet" :class="{ 'nw-ev__sheet--book': mode === 'book' }" :aria-labelledby="open ? `nw-ev-${open.id}` : undefined" @close="onClose" @click="onBackdrop">
   <div v-if="open && mode === 'book'" class="nw-ev__bookin">
    <div class="nw-ev__bookbar">
     <button type="button" class="nw-ev__back" @click="unbook">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      Details
     </button>
     <h2 :id="`nw-ev-${open.id}`" class="nw-ev__booktitle">Book · {{ open.name }}</h2>
     <button type="button" class="nw-ev__x nw-ev__x--bar" aria-label="Close" @click="close">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
     </button>
    </div>
    <div class="nw-ev__frame">
     <p v-if="!formReady" class="nw-ev__loading" role="status"><span class="nw-ev__spin" aria-hidden="true" />Loading the booking form…</p>
     <iframe
      :src="open.url"
      :title="`Book ${open.name}`"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      allow="payment"
      referrerpolicy="strict-origin-when-cross-origin"
      @load="formReady = true"
     />
    </div>
    <p class="nw-ev__bookfoot">
     Trouble with the form?
     <a :href="open.url" v-bind="tabAttrs(open.url)">Open it in a new tab</a>
    </p>
   </div>
   <div v-else-if="open" class="nw-ev__sheetin">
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
    <button v-if="open.url" type="button" class="tb-button tb-button--solid nw-ev__book nw-ev__bookbtn" :disabled="!!canvas" @click="book">
     <span class="tb-spread" :data-spread="data.book_label || 'Book now'"><span class="tb-button__label">{{ data.book_label || 'Book now' }}</span></span>
    </button>
   </div>
  </dialog>
 </section>
</template>

<style>
 .nw-ev__wrap {
  container-type: inline-size;
 }

 .nw-ev__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 32px;
 }

 .nw-ev__head .tb-heading,
 .nw-ev__head .tb-eyebrow {
  margin: 0;
 }

 /* List | Month */
 .nw-ev__views {
  display: inline-flex;
  margin-left: auto;
  border: 2px solid var(--site-heading);
 }

 .nw-ev__views button {
  padding: 7px 18px;
  border: 0;
  background: none;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__views button[aria-pressed='true'] {
  background: var(--site-heading);
  color: var(--site-bg, #fff);
 }

 .nw-ev__views button:focus-visible,
 .nw-ev__mnav button:focus-visible,
 .nw-ev__chip:focus-visible,
 .nw-ev__mc:focus-visible,
 .nw-ev__back:focus-visible {
  outline: 3px solid var(--site-accent);
  outline-offset: 2px;
 }

 /* ── Month ── */
 .nw-ev__mhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--site-heading);
 }

 .nw-ev__mname {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight, 700);
  font-size: 1.6rem;
  color: var(--site-heading);
 }

 .nw-ev__mnav {
  display: flex;
  gap: 8px;
 }

 .nw-ev__mnav button {
  padding: 6px 12px;
  border: 1px solid var(--site-border, #d9d6d7);
  background: var(--site-bg, #fff);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__mnav button:disabled {
  opacity: 0.35;
  cursor: default;
 }

 .nw-ev__gw {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
 }

 .nw-ev__gh {
  padding: 10px 8px;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__gc {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 104px;
  padding: 6px 7px 8px;
  border-top: 1px solid var(--site-border, #d9d6d7);
  border-left: 1px solid var(--site-border, #d9d6d7);
 }

 .nw-ev__gc:last-child {
  border-right: 1px solid var(--site-border, #d9d6d7);
 }

 .nw-ev__gw:last-child .nw-ev__gc {
  border-bottom: 1px solid var(--site-border, #d9d6d7);
 }

 .nw-ev__gd {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--site-heading);
 }

 .nw-ev__gc.is-today .nw-ev__gd {
  align-self: flex-start;
  padding: 0 6px;
  background: var(--site-accent);
  color: var(--site-accent-ink, #fff);
 }

 .nw-ev__gc.is-closed {
  background: var(--site-heading);
 }

 .nw-ev__gc.is-closed .nw-ev__gd {
  color: var(--site-bg, #fff);
 }

 .nw-ev__gclosed {
  margin-top: auto;
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 0.66rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-bg, #fff);
 }

 .nw-ev__gc.is-out {
  opacity: 0.45;
 }

 .nw-ev__chip {
  display: grid;
  gap: 1px;
  padding: 3px 6px;
  border: 0;
  border-left: 3px solid var(--site-heading);
  background: var(--site-surface, #f1f1f1);
  font: inherit;
  text-align: left;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__chip:hover {
  background: color-mix(in srgb, var(--site-accent) 14%, var(--site-bg, #fff));
 }

 .nw-ev__chipname {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.74rem;
  line-height: 1.25;
 }

 .nw-ev__chiptime {
  font-size: 0.74rem;
  line-height: 1.25;
 }

 .nw-ev__gc.is-past .nw-ev__chip {
  opacity: 0.55;
 }

 /* The small calendar: only on a narrow column. */
 .nw-ev__mini {
  display: none;
 }

 @container (max-width: 720px) {
  .nw-ev__grid {
   display: none;
  }

  .nw-ev__mini {
   display: block;
  }

  .nw-ev__mname {
   font-size: 1.2rem;
  }
 }

 .nw-ev__mw {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
  margin-top: 3px;
 }

 .nw-ev__mw--head {
  margin-top: 8px;
 }

 .nw-ev__mw--head span {
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.66rem;
  letter-spacing: 0.1em;
  text-align: center;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__mc {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.9rem;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__mc.is-out {
  opacity: 0.35;
  cursor: default;
 }

 .nw-ev__mc.is-today span:first-child {
  padding: 0 5px;
  background: var(--site-accent);
  color: var(--site-accent-ink, #fff);
 }

 .nw-ev__mc.is-closed {
  background: var(--site-heading);
  color: var(--site-bg, #fff);
 }

 .nw-ev__mc[aria-pressed='true'] {
  outline: 2px solid var(--site-heading);
  outline-offset: -2px;
 }

 .nw-ev__mc.is-closed[aria-pressed='true'] {
  outline-color: var(--site-accent);
 }

 .nw-ev__marks {
  display: flex;
  gap: 2px;
  height: 3px;
 }

 .nw-ev__marks i {
  width: 12px;
  height: 3px;
  background: var(--site-heading);
 }

 .nw-ev__key {
  display: flex;
  gap: 18px;
  margin: 12px 0 0;
  font-size: 0.82rem;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__key span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
 }

 .nw-ev__keyclass {
  width: 12px;
  height: 3px;
  background: var(--site-heading);
 }

 .nw-ev__keyclosed {
  width: 11px;
  height: 11px;
  background: var(--site-heading);
 }

 .nw-ev__pick {
  margin-top: 18px;
 }

 .nw-ev__pickday {
  margin: 0;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__pickempty {
  margin: 0;
  padding: 16px 0;
  border-bottom: 1px solid var(--site-border, #d9d6d7);
 }

 .nw-ev__row.nw-ev__row--day {
  grid-template-columns: minmax(0, 1fr) 18px;
  gap: 14px;
  padding: 16px 0;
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
  font-weight: var(--site-heading-weight);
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
  background: color-mix(in srgb, var(--site-dark) 65%, transparent);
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
  border: 0;
  cursor: pointer;
 }

 /* ── Booking: the same dialog, wider, holding Rock Gym Pro's form ── */
 .nw-ev__sheet--book {
  width: min(960px, calc(100vw - 32px));
  height: min(90dvh, 1000px);
  max-height: none;
  overflow: hidden;
 }

 .nw-ev__bookin {
  display: flex;
  flex-direction: column;
  height: 100%;
 }

 .nw-ev__bookbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--site-border, #d9d6d7);
 }

 .nw-ev__back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 10px;
  border: 0;
  background: none;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.9rem;
  color: var(--site-heading);
  cursor: pointer;
 }

 .nw-ev__back svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
 }

 .nw-ev__booktitle {
  margin: 0;
  overflow: hidden;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 1rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--site-heading);
 }

 .nw-ev__x--bar {
  position: static;
 }

 .nw-ev__frame {
  position: relative;
  flex: 1;
  min-height: 0;
 }

 .nw-ev__frame iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--site-bg, #fff);
 }

 .nw-ev__loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 0;
  background: var(--site-bg, #fff);
  color: var(--site-muted, #766c70);
 }

 .nw-ev__spin {
  width: 22px;
  height: 22px;
  border: 3px solid var(--site-border, #d9d6d7);
  border-top-color: var(--site-heading);
  border-radius: 50%;
  animation: nw-ev-spin 0.8s linear infinite;
 }

 @keyframes nw-ev-spin {
  to {
   transform: rotate(360deg);
  }
 }

 .nw-ev__bookfoot {
  margin: 0;
  padding: 9px 16px;
  border-top: 1px solid var(--site-border, #d9d6d7);
  font-size: 0.82rem;
  text-align: center;
  color: var(--site-muted, #766c70);
 }

 .nw-ev__bookfoot a {
  font-weight: 700;
  color: var(--site-heading);
  text-underline-offset: 3px;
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

  .nw-ev__sheet--book {
   width: 100vw;
   height: 100dvh;
   max-height: none;
   margin: 0;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-ev__arrow,
  .nw-ev__chev {
   transition: none;
  }

  .nw-ev__spin {
   animation-duration: 3s;
  }
 }
</style>
