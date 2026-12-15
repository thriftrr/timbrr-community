<script setup>
 // The header's location bar and the visitor's location picker (TIM-98,
 // docs/locations.md § The header bar; 📚 Library "Location bar", "Location
 // picker", "Location picker row", "Remember prompt"). Drawn by TbSiteHeader
 // above its rows on a site with two or more locations, as its own chunk,
 // handed over by the page (composables/page.js), so a one-location site
 // loads, preloads and prefetches none of this.
 //
 // The bar is 40px in every state, so nothing under it moves (CLS 0):
 //   - as the server sends it: nobody chosen, "Choose your gym", the same
 //     page for everyone. A remembered visitor's <html data-loc> (set by the
 //     head check before the first paint) shows a quiet placeholder instead,
 //     until the runtime fills in their gym.
 //   - nobody chosen: "Choose your gym", and on the right a soft "Nearest:
 //     Evanston · Set" from the edge's guess (never set silently) or how many
 //     there are.
 //   - chosen: "Your gym North Wall Evanston · Open until 10:00 pm · Today …",
 //     the zone named where its clock isn't the site's, and "Change gym".
 // A tap anywhere on it opens the picker: a popover under the bar on wider
 // screens, a bottom sheet on phones (≤ 859px, the header's own phone
 // width). Both are one modal <dialog>: labelled by its title, Esc and a tap
 // outside close it, Tab stays inside, focus goes back to the bar.
 //   - every location live: open now and today on its own clock, its note
 //     ("Members only 6–9am"), its zone where it differs. The owner's order;
 //     the edge's guess only tags "Nearest". "Use my location" asks the
 //     browser, on that tap only, and then sorts by distance.
 //   - arrow keys move between rows; Enter or a tap picks one. Picking asks
 //     "Remember … on this device?" with two equal buttons, Remember and Just
 //     this visit (TIM-92: consent at the pick). Nothing is stored before
 //     Remember.
 //   - Forget, once something is chosen, with a 10-second Undo.
 // Changes are said out loud through a polite live region.
 import { locationDistanceWords, locationList, locationStatus, locationWord, locationZoneWords } from '../../utils/locations.js';
 import { locationPlural, locationShortNames, locationZoneShort } from '../../locations/words.js';

 const props = defineProps({
  site: { type: Object, required: true },
  start: { type: Function, required: true }, // → the page's runtime (app/locations/runtime.js), from composables/page.js
 });

 const uid = useId();
 const loc = useLocation();
 const word = computed(() => loc.word.value);
 const words = computed(() => locationPlural(word.value));
 const list = computed(() => loc.locations.value);
 const chosen = computed(() => loc.chosen.value);
 const late = ref(false); // the runtime didn't come: show nobody chosen rather than a placeholder for ever
 const ready = computed(() => loc.ready.value || late.value);

 // The words every location's name starts with ("North Wall"), left off on
 // phones: "Evanston". Only when each keeps a word of its own.
 const shorts = computed(() => locationShortNames(list.value));
 const short = (one) => (one ? shorts.value.get(one.slug) || one.name : '');

 // "Mountain time" in words, and "MT" for the phone's short line, where a
 // location's clock isn't the site's.
 const zoneShort = (one) => locationZoneShort(one, Boolean(loc.zoneWords(one)), loc.now.value);
 const status = computed(() => (chosen.value ? loc.status(chosen.value) : null));
 const today = computed(() => {
  const line = status.value?.today?.line ?? '';
  const zone = chosen.value ? loc.zoneWords(chosen.value) : '';
  return [line, zone].filter(Boolean).join(' · ');
 });

 // ── The soft nearest guess (never chosen for them) ──
 const hint = ref(null); // { location, km, mi, city }
 async function askHint() {
  hint.value = null;
  if (chosen.value) return;
  const found = await loc.nearestHint();
  if (!chosen.value) hint.value = found;
 }

 // ── Saying it out loud ──
 const said = ref('');
 function say(text) {
  said.value = '';
  nextTick(() => (said.value = text));
 }

 // ── The picker ──
 const dialog = ref(null);
 const opener = ref(null);
 const step = ref(''); // '' shut, 'pick', 'remember'
 const layout = ref('popover'); // or 'sheet', set as it opens
 const place = ref({});
 const device = ref('device');
 const asked = ref(null); // the location the Remember step is about
 const sorted = ref(null); // [{ location, km }] after "Use my location"
 const finding = ref(false);
 const findNote = ref('');

 const rows = computed(() =>
  (sorted.value ?? list.value.map((location) => ({ location, km: null }))).map(({ location, km }, at) => ({
   location,
   distance: km === null || km === undefined ? '' : locationDistanceWords(km, location.country),
   nearest: sorted.value ? at === 0 && km !== null : !chosen.value && hint.value?.location?.slug === location.slug,
  })),
 );

 const title = computed(() => (chosen.value ? `Your ${word.value}` : `Choose your ${word.value}`));
 const lede = computed(() => (chosen.value ? 'Pick another and the site follows it.' : 'We’ll show its hours and what’s on there first.'));
 const foot = computed(() => {
  if (!chosen.value) return `No account needed. You choose whether this ${device.value} remembers it.`;
  return loc.remembered.value ? `${short(chosen.value)} is remembered on this ${device.value}.` : `${short(chosen.value)} is chosen for this visit only.`;
 });

 const PHONE = '(max-width: 859px)';
 let unlock = null;

 function position() {
  if (layout.value !== 'popover' || !opener.value) return;
  const bar = opener.value.closest('.tb-loc-bar');
  const from = opener.value.getBoundingClientRect();
  const below = Math.max(0, (bar ?? opener.value).getBoundingClientRect().bottom);
  const width = Math.min(460, window.innerWidth - 32);
  const left = Math.max(16, Math.min(from.left - 12, window.innerWidth - width - 16));
  place.value = {
   top: `${Math.round(below + 8)}px`,
   left: `${Math.round(left)}px`,
   width: `${Math.round(width)}px`,
   '--tb-loc-caret': `${Math.round(from.left + 8 - left)}px`,
   '--tb-loc-room': `${Math.max(240, Math.round(window.innerHeight - below - 24))}px`,
  };
 }

 async function openDialog(which) {
  if (!dialog.value) return;
  const phone = window.matchMedia(PHONE).matches;
  layout.value = phone ? 'sheet' : 'popover';
  device.value = window.innerWidth < 600 ? 'phone' : 'device';
  step.value = which;
  position();
  if (!dialog.value.open) {
   try {
    dialog.value.showModal();
   } catch {
    dialog.value.setAttribute('open', '');
   }
  }
  // The page holds still while the picker is open, so the popover stays
  // under the bar (it's placed on the screen, not the page). The gutter
  // stays too, so nothing moves sideways.
  if (!unlock) {
   const root = document.documentElement;
   const was = [root.style.overflow, root.style.scrollbarGutter];
   if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
   root.style.overflow = 'hidden';
   unlock = () => {
    [root.style.overflow, root.style.scrollbarGutter] = was;
    unlock = null;
   };
  }
  await nextTick();
  focusStep();
 }

 // Where focus goes in each step: the chosen row (or the first) in the
 // popover, ready for the arrow keys; the title in a phone's sheet, where
 // fingers don't need a ring on a row; and the question itself in the
 // Remember step, so neither answer is the one already under the visitor's
 // finger.
 function focusStep() {
  const box = dialog.value;
  if (!box) return;
  if (step.value === 'remember') return box.querySelector('.tb-loc-remember__title')?.focus();
  if (layout.value === 'sheet') return box.querySelector('.tb-loc-picker__title')?.focus();
  (box.querySelector('.tb-loc-row.is-chosen') ?? box.querySelector('.tb-loc-row'))?.focus();
 }

 function shut() {
  step.value = '';
  asked.value = null;
  findNote.value = '';
  unlock?.();
  if (dialog.value?.open) dialog.value.close();
  opener.value?.focus();
 }

 // Esc, Close, a tap outside or the sheet pulled down. On the Remember step
 // that's no answer, which stores nothing: the same as Just this visit.
 function dismiss() {
  if (step.value === 'remember') return answer(false);
  shut();
 }

 function openPicker() {
  sorted.value = null;
  openDialog('pick');
 }

 // `how`, for Timbrr Analytics: 'nearest' from the Nearest hint's Set or a list sorted by Use my location.
 async function pick(slug, how = sorted.value ? 'nearest' : 'list') {
  const { ask, location } = await loc.choose(slug, how);
  if (!location) return;
  hint.value = null;
  if (ask) {
   asked.value = location;
   if (step.value) {
    step.value = 'remember';
    await nextTick();
    focusStep();
   } else {
    openDialog('remember');
   }
   say(`Your ${word.value} is now ${location.name}.`);
   return;
  }
  shut();
  say(`Your ${word.value} is now ${location.name}. Remembered on this ${device.value}.`);
 }

 async function answer(keep) {
  const location = asked.value;
  if (keep) await loc.remember();
  else await loc.justThisVisit();
  shut();
  if (location) say(keep ? `${location.name} is remembered on this ${device.value}.` : `${location.name} is your ${word.value} for this visit.`);
 }

 async function useMine() {
  finding.value = true;
  findNote.value = '';
  const answer = await loc.useMyLocation();
  finding.value = false;
  if (answer.ok) {
   sorted.value = answer.sorted;
   findNote.value = 'Nearest first, from where you are.';
   return;
  }
  findNote.value =
   answer.reason === 'denied' ? 'Your browser didn’t share where you are. You can still pick from the list.' : answer.reason === 'unsupported' ? 'This browser can’t share where you are. Pick from the list.' : 'We couldn’t find where you are just now. Pick from the list.';
 }

 // ── Forget, and its Undo ──
 const toast = ref(null);
 const undoing = ref(null); // { undo, name }
 let toastTimer = null;
 async function forget() {
  const name = chosen.value?.name ?? '';
  const undo = await loc.forget();
  shut();
  say(`Forgot ${name}. Choose your ${word.value} again any time.`);
  undoing.value = { undo, name };
  showToast(true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => showToast(false), 10_000);
  askHint();
 }
 function showToast(on) {
  const box = toast.value;
  if (!on) undoing.value = null;
  if (!box?.showPopover) return;
  try {
   if (on && !box.matches(':popover-open')) box.showPopover();
   if (!on && box.matches(':popover-open')) box.hidePopover();
  } catch {
   // a browser without popovers shows the toast where it is
  }
 }
 function undoForget() {
  const was = undoing.value;
  clearTimeout(toastTimer);
  showToast(false);
  if (!was) return;
  was.undo();
  hint.value = null;
  say(`${was.name} is back as your ${word.value}.`);
  opener.value?.focus();
 }

 // ── Keys inside the picker ──
 function onKeys(event) {
  const box = dialog.value;
  if (!box) return;
  if (event.key === 'Tab') {
   // Keep Tab inside: the last stop wraps to the first, and back.
   const stops = [...box.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')].filter((one) => one.offsetParent !== null);
   if (!stops.length) return;
   const first = stops[0];
   const last = stops[stops.length - 1];
   if (event.shiftKey && (document.activeElement === first || !box.contains(document.activeElement) || document.activeElement === box.querySelector('[tabindex="-1"]'))) {
    event.preventDefault();
    last.focus();
   } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
   }
   return;
  }
  const row = event.target.closest?.('.tb-loc-row');
  if (!row || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const all = [...box.querySelectorAll('.tb-loc-row')];
  const at = all.indexOf(row);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? all.length - 1 : (at + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length;
  event.preventDefault();
  all[next]?.focus();
 }

 // A tap on the backdrop (outside the dialog's own box) closes it.
 function onPress(event) {
  if (event.target !== dialog.value) return;
  const box = dialog.value.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) dismiss();
 }

 // The sheet's handle: pull it down to close.
 const pull = ref(0);
 let pullFrom = null;
 function pullStart(event) {
  if (layout.value !== 'sheet') return;
  pullFrom = event.clientY;
  event.currentTarget.setPointerCapture?.(event.pointerId);
 }
 function pullMove(event) {
  if (pullFrom === null) return;
  pull.value = Math.max(0, event.clientY - pullFrom);
 }
 function pullEnd() {
  if (pullFrom === null) return;
  pullFrom = null;
  const far = pull.value > 90;
  pull.value = 0;
  if (far) dismiss();
 }

 function onResize() {
  if (!step.value) return;
  if (window.matchMedia(PHONE).matches !== (layout.value === 'sheet')) return openDialog(step.value);
  position();
 }

 watch(chosen, (now, was) => {
  if (!now && was && !step.value) askHint();
 });

 // The location blocks (TIM-99: Visit, the spotlight, Locations, a location's
 // page) never draw a picker or the Remember step: they ask for them with
 // cancelable events on document, and this bar answers by taking them
 // (preventDefault). With the bar switched off nobody answers, and the
 // blocks fall back on their own (the choice then stays in page memory).
 //   timbrr:location-picker   { from }                     open the picker
 //   timbrr:location-remember { slug, location, from }     the block already chose; ask Remember
 function onAskPicker(event) {
  event.preventDefault();
  openPicker();
 }
 function onAskRemember(event) {
  const location = list.value.find((one) => one.slug === event.detail?.slug);
  if (!location) return;
  event.preventDefault();
  hint.value = null;
  asked.value = location;
  openDialog('remember');
 }

 onMounted(() => {
  window.addEventListener('resize', onResize);
  document.addEventListener('timbrr:location-picker', onAskPicker);
  document.addEventListener('timbrr:location-remember', onAskRemember);
  setTimeout(() => (late.value = true), 6000);
  watch(
   () => loc.ready.value,
   (on) => on && askHint(),
   { immediate: true },
  );
 });

 onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  document.removeEventListener('timbrr:location-picker', onAskPicker);
  document.removeEventListener('timbrr:location-remember', onAskRemember);
  clearTimeout(toastTimer);
  unlock?.();
 });

 // The visitor's choice as refs, over the page's runtime: what
 // useTimbrrLocation gives a block, kept here so the bar's chunk shares no
 // module with the page's (composables/page.js says why). Nobody chosen and
 // `ready` false on the server and the first browser render, so the page
 // hydrates as it was sent.
 function useLocation() {
  const locations = computed(() => locationList(props.site?.locations));
  const said = computed(() => locationWord(props.site?.locationWord));
  const ready = shallowRef(false);
  const slug = shallowRef(null);
  const remembered = shallowRef(false);
  const now = shallowRef(new Date());
  let runtime = null;
  let stop = null;
  const sync = (detail) => {
   slug.value = detail.slug;
   remembered.value = detail.remembered;
   now.value = new Date();
  };
  const later = async () => runtime ?? (runtime = await props.start());
  onMounted(async () => {
   await later();
   if (!runtime) return;
   stop = runtime.on(sync);
   sync({ slug: runtime.chosen?.slug ?? null, remembered: runtime.remembered });
   ready.value = true;
  });
  onBeforeUnmount(() => stop?.());
  const siteZone = computed(() => locations.value.find((one) => one.primary)?.timezone ?? locations.value[0]?.timezone);
  return {
   locations,
   word: said,
   ready,
   now,
   remembered,
   chosen: computed(() => locations.value.find((one) => one.slug === slug.value) ?? null),
   status: (one) => locationStatus(one, now.value),
   zoneWords: (one) => locationZoneWords(one, siteZone.value, now.value),
   choose: async (pick, how) => (await later())?.choose(pick, how) ?? { ask: false, location: null },
   remember: async () => (await later())?.remember() ?? false,
   justThisVisit: async () => (await later())?.justThisVisit(),
   forget: async () => (await later())?.forget() ?? (() => {}),
   useMyLocation: async () => (await later())?.useMyLocation() ?? { ok: false, reason: 'unsupported' },
   nearestHint: async () => (await later())?.nearestHint() ?? null,
  };
 }

</script>

<template>
 <div class="tb-loc-bar" :class="{ 'is-ready': ready, 'is-chosen': ready && chosen }" data-tb-location-bar>
  <div class="tb-wrap tb-loc-bar__in">
   <button ref="opener" type="button" class="tb-loc-bar__open" aria-haspopup="dialog" :aria-expanded="step ? 'true' : 'false'" :aria-controls="`${uid}-picker`" @click="openPicker">
    <svg class="tb-loc-bar__pin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
     <path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0" />
     <circle cx="12" cy="10" r="3" />
    </svg>
    <span class="tb-loc-bar__sk" aria-hidden="true"></span>
    <template v-if="ready && chosen">
     <span class="tb-loc-bar__your tb-loc-wide">Your {{ word }}</span>
     <b class="tb-loc-bar__name">
      <span class="tb-loc-wide">{{ chosen.name }}</span>
      <span class="tb-loc-narrow">{{ short(chosen) }}</span>
     </b>
     <span class="tb-loc-wide tb-loc-bar__st"><LocOpenStatus :status="status" /></span>
     <span class="tb-loc-narrow tb-loc-bar__st"><LocOpenStatus :status="status" :zone="zoneShort(chosen)" /></span>
     <span v-if="today" class="tb-loc-bar__today">{{ today }}</span>
    </template>
    <template v-else>
     <b class="tb-loc-bar__choose">Choose your {{ word }}</b>
     <span class="tb-loc-bar__why">to see today’s hours</span>
    </template>
    <svg class="tb-loc-bar__chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
     <path d="m6 9 6 6 6-6" />
    </svg>
    <span v-if="ready && chosen" class="tb-loc-bar__change">Change {{ word }}</span>
   </button>
   <p v-if="ready && !chosen && hint" class="tb-loc-bar__hint">
    <span class="tb-loc-bar__near">Nearest: <b class="tb-loc-wide">{{ hint.location.name }}</b><b class="tb-loc-narrow">{{ short(hint.location) }}</b></span>
    <span aria-hidden="true"> · </span>
    <button type="button" class="tb-loc-bar__set" :aria-label="`Set ${hint.location.name} as my ${word}`" @click="pick(hint.location.slug, 'nearest')">Set</button>
   </p>
   <p v-else-if="!(ready && chosen)" class="tb-loc-bar__meta">{{ list.length }} {{ words }}</p>
  </div>
  <p class="tb-loc-sr" role="status" aria-live="polite">{{ said }}</p>

  <dialog
   :id="`${uid}-picker`"
   ref="dialog"
   class="tb-loc-dialog"
   :class="`is-${layout}`"
   :aria-labelledby="`${uid}-title`"
   :style="layout === 'popover' ? place : { '--tb-loc-pull': `${pull}px` }"
   @cancel.prevent="dismiss"
   @click="onPress"
   @keydown="onKeys"
  >
   <div v-if="step" class="tb-loc-dialog__in" :class="`is-${step}`">
    <span v-if="layout === 'sheet'" class="tb-loc-dialog__handle" aria-hidden="true" @pointerdown="pullStart" @pointermove="pullMove" @pointerup="pullEnd" @pointercancel="pullEnd"></span>

    <template v-if="step === 'pick'">
     <div class="tb-loc-picker__head">
      <div>
       <h2 :id="`${uid}-title`" class="tb-loc-picker__title" tabindex="-1">{{ title }}</h2>
       <p class="tb-loc-picker__lede">{{ lede }}</p>
      </div>
      <button type="button" class="tb-loc-x" aria-label="Close" @click="dismiss">
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
     </div>
     <button type="button" class="tb-loc-use" :aria-busy="finding ? 'true' : undefined" :disabled="finding" @click="useMine">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
       <path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0" />
       <circle cx="12" cy="10" r="3" />
      </svg>
      {{ finding ? 'Finding you…' : 'Use my location to find the nearest' }}
     </button>
     <p class="tb-loc-use-note" role="status">{{ findNote }}</p>
     <ul class="tb-loc-picker__rows" :aria-label="`${words.charAt(0).toUpperCase()}${words.slice(1)}`">
      <li v-for="row in rows" :key="row.location.slug">
       <LocPickerRow
        :location="row.location"
        :short="short(row.location)"
        :status="loc.status(row.location)"
        :zone="loc.zoneWords(row.location)"
        :word="word"
        :chosen="chosen?.slug === row.location.slug"
        :nearest="row.nearest"
        :distance="row.distance"
        @pick="pick"
       />
      </li>
     </ul>
     <div class="tb-loc-picker__foot">
      <span>{{ foot }}</span>
      <button v-if="chosen" type="button" class="tb-loc-forget" @click="forget">Forget</button>
     </div>
    </template>

    <template v-else-if="step === 'remember' && asked">
     <span class="tb-loc-remember__ic" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
     </span>
     <h2 :id="`${uid}-title`" class="tb-loc-remember__title" tabindex="-1">
      Remember <span class="tb-loc-wide">{{ asked.name }}</span><span class="tb-loc-narrow">{{ short(asked) }}</span> on this {{ device }}?
     </h2>
     <p class="tb-loc-remember__text">Next time, the site opens on {{ short(asked) }}, with its hours first.</p>
     <div class="tb-loc-remember__act">
      <button type="button" class="tb-loc-choice" @click="answer(true)">Remember</button>
      <button type="button" class="tb-loc-choice" @click="answer(false)">Just this visit</button>
     </div>
     <p class="tb-loc-remember__small">Remember saves one small cookie on this {{ device }} for 6 months, nothing else. Forget it any time from the bar at the top.</p>
    </template>
   </div>
  </dialog>

  <div ref="toast" class="tb-loc-toast" :class="{ 'is-on': undoing }" popover="manual" role="status">
   <template v-if="undoing">
    <span>Forgot {{ undoing.name }}.</span>
    <button type="button" class="tb-loc-toast__undo" @click="undoForget">Undo</button>
   </template>
  </div>
 </div>
</template>

<style>
 /* All from the site's --site-* tokens (Branding), like every block: the bar
    is the page's own paper a shade down, the words the headings' color, the
    quiet words the headings' mixed toward the paper (still 4.5:1 on any
    theme whose headings read on their page). */
 .tb-loc-bar,
 .tb-loc-dialog,
 .tb-loc-toast {
  --tb-loc-mute: color-mix(in srgb, var(--site-heading) 74%, var(--site-bg));
  --tb-loc-paper: color-mix(in srgb, var(--site-heading) 5%, var(--site-bg));
  font-family: var(--site-font-body);
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.4;
  letter-spacing: normal;
  text-transform: none;
  color: var(--site-heading);
 }

 /* Wide words and their phone's short form ("North Wall Evanston" and
    "Evanston"): only one is ever in the page's reading order. */
 .tb-loc-narrow {
  display: none;
 }

 .tb-loc-bar {
  position: relative;
  height: 40px;
  overflow: hidden;
  border-bottom: 1px solid var(--site-border);
  background: var(--tb-loc-paper);
 }

 .tb-loc-bar__in {
  display: flex;
  gap: 16px;
  align-items: center;
  height: 100%;
 }

 .tb-loc-bar__open {
  position: relative;
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  color: inherit;
  white-space: nowrap;
  cursor: pointer;
 }

 /* Inside the 40px bar, which clips: a ring drawn inward (WebKit cuts an
    inset outline short). */
 .tb-loc-bar__open:focus-visible,
 .tb-loc-bar__set:focus-visible {
  outline: 2px solid transparent; /* forced colours draw this one */
  outline-offset: -2px;
  border-radius: 4px;
  box-shadow: inset 0 0 0 2px var(--site-accent);
 }

 .tb-loc-bar__pin {
  flex: none;
 }

 .tb-loc-bar__choose,
 .tb-loc-bar__name {
  font-weight: 700;
 }

 .tb-loc-bar__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
 }

 .tb-loc-bar__your,
 .tb-loc-bar__why,
 .tb-loc-bar__today,
 .tb-loc-bar__meta,
 .tb-loc-bar__hint {
  color: var(--tb-loc-mute);
 }

 .tb-loc-bar__st {
  flex: none;
 }

 .tb-loc-bar__today {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
 }

 .tb-loc-bar__chev {
  flex: none;
  color: var(--tb-loc-mute);
 }

 .tb-loc-bar__change {
  flex: none;
  margin-left: auto;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 .tb-loc-bar__meta,
 .tb-loc-bar__hint {
  flex: none;
  max-width: 50%;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
 }

 .tb-loc-bar__hint b {
  color: var(--site-heading);
 }

 .tb-loc-bar__set {
  min-width: 44px;
  min-height: 40px;
  margin: 0;
  padding: 0 2px;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
 }

 /* Before the runtime has read the visitor's choice: a remembered one
    (<html data-loc>, set before the first paint) gets a quiet placeholder,
    not a flash of "Choose your gym". */
 .tb-loc-bar__sk {
  position: absolute;
  top: 50%;
  left: 26px;
  display: none;
  width: min(300px, 60%);
  height: 12px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--site-heading) 10%, transparent);
  transform: translateY(-50%);
 }

 :root[data-loc] .tb-loc-bar:not(.is-ready) .tb-loc-bar__sk {
  display: block;
 }

 :root[data-loc] .tb-loc-bar:not(.is-ready) .tb-loc-bar__choose,
 :root[data-loc] .tb-loc-bar:not(.is-ready) .tb-loc-bar__why,
 :root[data-loc] .tb-loc-bar:not(.is-ready) .tb-loc-bar__chev,
 :root[data-loc] .tb-loc-bar:not(.is-ready) .tb-loc-bar__meta {
  visibility: hidden;
 }

 .tb-loc-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }

 @media (max-width: 1023px) {
  .tb-loc-bar__today {
   display: none;
  }
 }

 /* Phones: the header's own phone width (TbSiteHeader). */
 @media (max-width: 859px) {
  .tb-loc-wide {
   display: none;
  }

  .tb-loc-narrow {
   display: inline;
  }

  .tb-loc-bar {
   font-size: 13.5px;
  }

  .tb-loc-bar__in {
   gap: 8px;
  }

  .tb-loc-bar__why,
  .tb-loc-bar__your,
  .tb-loc-bar__change,
  .tb-loc-bar__meta {
   display: none;
  }

  .tb-loc-bar__open {
   flex: 0 1 auto;
  }

  .tb-loc-bar__hint {
   max-width: 62%;
   margin-left: auto;
  }

  .tb-loc-bar__sk {
   width: min(180px, 55%);
  }
 }

 /* ── The picker: a popover under the bar, a bottom sheet on phones ── */
 .tb-loc-dialog {
  box-sizing: border-box;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: visible;
  border: 0;
  border-radius: 14px;
  background: var(--site-bg);
  box-shadow:
   0 18px 48px color-mix(in srgb, var(--site-heading) 20%, transparent),
   0 2px 6px color-mix(in srgb, var(--site-heading) 10%, transparent);
 }

 .tb-loc-dialog::backdrop {
  background: rgb(20 14 8 / 0.16);
 }

 .tb-loc-dialog.is-popover {
  position: fixed;
  inset: auto;
 }

 .tb-loc-dialog.is-popover[open] {
  animation: tb-loc-pop 160ms ease-out;
 }

 /* The notch pointing up at the bar's pin. */
 .tb-loc-dialog.is-popover::before {
  position: absolute;
  top: -6px;
  left: calc(var(--tb-loc-caret, 24px) - 6px);
  width: 12px;
  height: 12px;
  border-radius: 2px 0 0;
  background: var(--site-bg);
  transform: rotate(45deg);
  content: '';
 }

 .tb-loc-dialog.is-sheet {
  position: fixed;
  inset: auto 0 0;
  width: 100%;
  border-radius: 18px 18px 0 0;
  transform: translateY(var(--tb-loc-pull, 0));
 }

 .tb-loc-dialog.is-sheet::backdrop {
  background: rgb(20 14 8 / 0.4);
 }

 .tb-loc-dialog.is-sheet[open] {
  animation: tb-loc-up 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
 }

 .tb-loc-dialog__in {
  position: relative;
  display: grid;
  gap: 14px;
  max-height: var(--tb-loc-room, 80vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 22px 18px 16px;
 }

 .tb-loc-dialog.is-sheet .tb-loc-dialog__in {
  gap: 12px;
  max-height: min(88vh, 100dvh - 24px);
  padding: 0 10px calc(18px + env(safe-area-inset-bottom, 0px));
 }

 .tb-loc-dialog__in.is-remember {
  gap: 10px;
  padding: 24px 24px 20px;
 }

 .tb-loc-dialog.is-sheet .tb-loc-dialog__in.is-remember {
  padding: 0 20px calc(24px + env(safe-area-inset-bottom, 0px));
 }

 .tb-loc-dialog__handle {
  position: sticky;
  top: 0;
  z-index: 1;
  display: block;
  height: 22px;
  margin: 0 -10px;
  background: var(--site-bg);
  cursor: grab;
  touch-action: none;
 }

 .tb-loc-dialog__handle::after {
  position: absolute;
  top: 10px;
  left: calc(50% - 20px);
  width: 40px;
  height: 4px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--site-heading) 22%, transparent);
  content: '';
 }

 .tb-loc-picker__head {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 0 6px;
 }

 .tb-loc-picker__title,
 .tb-loc-remember__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 24px;
  font-weight: var(--site-heading-weight, 800);
  line-height: 1.15;
  letter-spacing: var(--site-heading-tracking, -0.01em);
  color: var(--site-heading);
 }

 /* A title only takes focus from the script (tabindex -1), to start the
    Remember step on the question; it isn't something to press. */
 .tb-loc-picker__title:focus,
 .tb-loc-remember__title:focus {
  outline: none;
 }

 .tb-loc-picker__lede,
 .tb-loc-remember__text {
  margin: 5px 0 0;
  font-size: 15px;
  line-height: 1.45;
  color: var(--tb-loc-mute);
 }

 .tb-loc-x {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -4px -4px 0 0;
  padding: 0;
  border: 0;
  border-radius: var(--site-control-radius, 9px);
  background: var(--tb-loc-paper);
  color: var(--site-heading);
  cursor: pointer;
 }

 .tb-loc-use,
 .tb-loc-choice {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  margin: 0;
  padding: 8px 14px;
  border: 1.5px solid var(--site-heading);
  border-radius: var(--site-control-radius, 9px);
  background: var(--site-bg);
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  color: var(--site-heading);
  cursor: pointer;
 }

 .tb-loc-use {
  margin: 0 6px;
 }

 .tb-loc-use[disabled] {
  cursor: progress;
  opacity: 0.75;
 }

 .tb-loc-use:hover,
 .tb-loc-choice:hover,
 .tb-loc-x:hover {
  background: color-mix(in srgb, var(--site-heading) 6%, var(--site-bg));
 }

 .tb-loc-x:focus-visible,
 .tb-loc-use:focus-visible,
 .tb-loc-choice:focus-visible,
 .tb-loc-forget:focus-visible,
 .tb-loc-toast__undo:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 .tb-loc-use-note {
  margin: -6px 6px 0;
  font-size: 13px;
  color: var(--tb-loc-mute);
 }

 .tb-loc-use-note:empty {
  display: none;
 }

 .tb-loc-picker__rows {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-loc-picker__foot {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin: 0 6px;
  padding-top: 8px;
  border-top: 1px solid var(--site-border);
  font-size: 13px;
  line-height: 1.45;
  color: var(--tb-loc-mute);
 }

 .tb-loc-forget,
 .tb-loc-toast__undo {
  flex: none;
  min-width: 44px;
  min-height: 44px;
  margin: 0;
  padding: 0 4px;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
 }

 .tb-loc-remember__ic {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--site-accent) 12%, var(--site-bg));
  color: color-mix(in srgb, var(--site-accent) 70%, var(--site-heading));
 }

 .tb-loc-remember__title {
  margin-top: 4px;
  font-size: 22px;
  line-height: 1.2;
 }

 .tb-loc-remember__text {
  margin: 0;
 }

 /* Remember and Just this visit: the same size, the same style, neither
    filled (TIM-94: equal prominence for consent). */
 .tb-loc-remember__act {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 8px;
 }

 .tb-loc-remember__small {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--tb-loc-mute);
 }

 /* Forget's Undo, for 10 seconds, over the page (the top layer). */
 .tb-loc-toast {
  position: fixed;
  inset: auto auto 20px 50%;
  display: none;
  gap: 14px;
  align-items: center;
  margin: 0;
  padding: 4px 8px 4px 18px;
  border: 0;
  width: max-content;
  max-width: calc(100vw - 32px);
  border-radius: 12px;
  background: var(--site-heading);
  box-shadow:
   0 0 0 1px color-mix(in srgb, var(--site-bg) 35%, transparent),
   0 10px 30px color-mix(in srgb, var(--site-heading) 25%, transparent);
  color: var(--site-bg);
  transform: translateX(-50%);
 }

 .tb-loc-toast.is-on {
  display: flex;
 }

 .tb-loc-toast .tb-loc-toast__undo {
  color: var(--site-bg);
 }

 @keyframes tb-loc-pop {
  from {
   opacity: 0;
   transform: translateY(-4px);
  }
 }

 @keyframes tb-loc-up {
  from {
   transform: translateY(100%);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .tb-loc-dialog.is-popover[open],
  .tb-loc-dialog.is-sheet[open] {
   animation: none;
  }
 }
</style>
