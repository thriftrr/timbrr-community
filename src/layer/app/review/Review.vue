<script setup>
 // The comment overlay on a dev or staging address (the studio's
 // docs/preview-comments.md; Doop nWOT-3JxVy). Anyone who can see the address
 // comments and sees every thread. A toolbar (folded to a pill wherever the
 // person last put it, bar.js) holds the
 // address's note, View · Comment (and any mode registered after, registry.js),
 // the open count (the sidebar) and the pins switch. In Comment mode (C) a
 // click on the page places a pin instead of doing what it would; the
 // composer is like the studio's Flag panel: ⌘Enter sends, Esc puts it away
 // and keeps the draft, a picture of the screen goes along unless unticked.
 // A guest (the preview password or a link) gives a name once. Everything is
 // plain text, drawn as text. On a phone (TIM-91) the toolbar is one short
 // row (the modes, the open count, More, fold) and everything else is a sheet
 // from the bottom with a handle: the composer, a thread, the list, More (the
 // save, the page's next step, pins) and a panel another mode opened. A
 // panel can open as a peek (live edit's fields: the block's name, Details,
 // Done) so the page stays free to type on; it carries the save and next step
 // in its foot. The toolbar steps aside while a sheet is up. Everything sits
 // in the part of the window that shows (visualViewport), so Safari's own
 // bars and the keyboard never cover it, and the page under an open sheet
 // doesn't scroll.
 //
 // Framed by a studio's phone app (review.app, app.js, TIM-129) it draws only
 // the editing: no bar, no pins, no comments (the studio draws its own
 // controls around the frame), "Tap anything to change it" above what the
 // studio covers, and the block's sheet when something is tapped.
 import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
 import { anchorAt, blockBox, placeOf } from './anchor.js';
 import { deleteComment, editComment, pictureUrl, readComments, resolveThread, screenPicture, sendComment, uploadPicture } from './api.js';
 import { review, setReviewMode, setReviewPanel } from './registry.js';
 import { WORDS } from './words.js';
 import { envName } from './names.js';
 import { cornerFor, DEFAULT_PLACE, placeAt, useBarPlace, EDGES } from './bar.js';

 const props = defineProps({
  host: { type: Object, required: true }, // the shadow host, left out of pictures and clicks
  router: { type: Object, default: null },
  kind: { type: String, default: 'dev' },
 });

 const POLL_MS = 10000;
 const store = (key, fallback) => {
  try {
   const value = localStorage.getItem(`review:${key}`);
   return value === null ? fallback : value === '1';
  } catch {
   return fallback;
  }
 };
 const keep = (key, on) => {
  try {
   localStorage.setItem(`review:${key}`, on ? '1' : '0');
  } catch {
   // Private windows can refuse; it only forgets the choice.
  }
 };

 const path = ref(currentPath());
 const data = ref(null); // { page, me, threads, pages }
 const state = ref('loading'); // loading | ready | none | failed
 const pins = ref(store('pins', true));
 const picture = ref(store('picture', true));
 const side = ref(false);
 const sideTab = ref('open');
 const hover = ref(null); // the block outlined while placing
 const composer = ref(null); // { anchor, x, y }
 const draft = reactive({ text: '', name: '', files: [] });
 const busy = ref(false);
 const problem = ref('');
 const openId = ref('');
 const replyText = ref('');
 const editing = ref({ id: '', text: '' });
 const places = ref({});
 const phone = ref(window.innerWidth <= 600);
 const area = ref(null);
 const bar = ref(null);
 // How much of the bottom the toolbar takes: its height, where it sits and a gap.
 const barSpace = ref(0);
 const barSize = reactive({ width: 0, height: 0 });
 // The part of the window that shows. On a phone the browser's bars and the
 // keyboard take some of it (visualViewport): the bar and the sheets are
 // placed in what's left. `below` is what's hidden under the bottom of it.
 const viewport = reactive({ width: window.innerWidth, height: window.innerHeight, top: 0, left: 0, below: 0 });
 const safe = ref(null); // a probe the height of the bottom safe area
 const safeBottom = ref(0);
 function readViewport() {
  const vv = window.visualViewport;
  viewport.width = Math.round(vv?.width ?? window.innerWidth);
  viewport.height = Math.round(vv?.height ?? window.innerHeight);
  viewport.top = Math.round(vv?.offsetTop ?? 0);
  viewport.left = Math.round(vv?.offsetLeft ?? 0);
  viewport.below = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.top));
  safeBottom.value = Math.round(safe.value?.getBoundingClientRect().height ?? 0);
 }
 function measureBar() {
  const box = bar.value?.getBoundingClientRect();
  barSize.width = box ? Math.ceil(box.width) : 0;
  barSize.height = box ? Math.ceil(box.height) : 0;
  barSpace.value = box ? barSize.height + 14 + 8 : 0;
 }

 // ── Where the bar sits (TIM-90, bar.js) ──
 // Folded to a small pill unless it's opened, a mode is on, or a panel needs
 // it. Dragged anywhere, it snaps to the nearest side; the place is kept per
 // person and size class. While the list or a panel is up it waits at the
 // bottom middle, so it never sits on top of them; on a phone it steps aside
 // for a sheet, as before.
 const barPlace = useBarPlace(phone);
 const docked = computed(() => side.value || Boolean(review.panel));
 const shownPlace = computed(() => (docked.value ? { ...DEFAULT_PLACE, collapsed: false } : barPlace.place.value));
 const folded = computed(() => shownPlace.value.collapsed && review.mode === 'view' && !composer.value);
 const drag = reactive({ on: false, x: 0, y: 0, edge: '', moved: false });
 const barStyle = computed(() => {
  if (drag.on) return { left: `${drag.x}px`, top: `${drag.y}px` };
  const corner = cornerFor(shownPlace.value, barSize.width, barSize.height, viewport.width, viewport.height - safeBottom.value);
  return { left: `${corner.left + viewport.left}px`, top: `${corner.top + viewport.top}px` };
 });
 const unfold = () => barPlace.set({ collapsed: false });
 function fold() {
  if (review.mode !== 'view') setReviewMode('view');
  barPlace.set({ collapsed: true });
 }

 let grab = null; // { dx, dy, x, y } while a press on the bar may become a drag
 let swallowClick = false;
 function onBarDown(event) {
  if (event.button !== 0 || docked.value) return;
  const target = event.composedPath()[0];
  const handle = target instanceof Element && target.closest('[data-bar-handle]');
  if (!handle && !folded.value) return;
  if (!handle && target instanceof Element && target.closest('button:not([data-bar-pill])')) return;
  const box = bar.value.getBoundingClientRect();
  grab = { dx: event.clientX - box.left, dy: event.clientY - box.top, x: event.clientX, y: event.clientY };
  window.addEventListener('pointermove', onBarMove);
  window.addEventListener('pointerup', onBarUp, { once: true });
  window.addEventListener('pointercancel', onBarUp, { once: true });
 }
 function onBarMove(event) {
  if (!grab) return;
  if (!drag.on && Math.hypot(event.clientX - grab.x, event.clientY - grab.y) < 5) return;
  drag.on = true;
  drag.x = Math.min(Math.max(0, event.clientX - grab.dx), viewport.width - barSize.width);
  drag.y = Math.min(Math.max(0, event.clientY - grab.dy), viewport.height - barSize.height);
  drag.edge = placeAt(event.clientX, event.clientY, viewport.width, viewport.height).edge;
 }
 function onBarUp(event) {
  window.removeEventListener('pointermove', onBarMove);
  if (drag.on) {
   const centre = { x: drag.x + barSize.width / 2, y: drag.y + barSize.height / 2 };
   const { edge } = placeAt(event.clientX ?? centre.x, event.clientY ?? centre.y, viewport.width, viewport.height);
   const along = edge === 'top' || edge === 'bottom' ? centre.x / viewport.width : centre.y / viewport.height;
   barPlace.set({ edge, offset: Math.round(Math.min(1, Math.max(0, along)) * 1000) / 1000 });
   swallowClick = true;
   setTimeout(() => (swallowClick = false), 0);
  }
  drag.on = false;
  drag.edge = '';
  grab = null;
 }
 function onPillClick() {
  if (swallowClick) return;
  unfold();
 }
 // Arrow keys on the handle: along its side; with Shift, to that side.
 function onHandleKey(event) {
  const arrows = { ArrowUp: 'top', ArrowRight: 'right', ArrowDown: 'bottom', ArrowLeft: 'left' };
  const toward = arrows[event.key];
  if (!toward || docked.value) return;
  event.preventDefault();
  const now = barPlace.place.value;
  if (event.shiftKey) return void barPlace.set({ edge: toward });
  const flat = now.edge === 'top' || now.edge === 'bottom';
  const step = { ArrowLeft: flat ? -0.05 : 0, ArrowRight: flat ? 0.05 : 0, ArrowUp: flat ? 0 : -0.05, ArrowDown: flat ? 0 : 0.05 }[event.key];
  if (!step) return void barPlace.set({ edge: toward });
  barPlace.set({ offset: Math.min(1, Math.max(0, now.offset + step)) });
 }
 const edgeGuides = EDGES;
 function onWindowResize() {
  readViewport();
 }

 function currentPath() {
  const raw = props.router?.currentRoute?.value?.path ?? window.location.pathname;
  const clean = String(raw || '/').toLowerCase().replace(/\/+$/, '');
  return clean || '/';
 }

 // ── Reading ──
 let timer = 0;
 async function load() {
  try {
   data.value = await readComments(path.value);
   state.value = 'ready';
   if (!data.value.me.guest || draft.name) return;
   draft.name = data.value.me.name;
  } catch (error) {
   if (error.status === 404) {
    data.value = null;
    state.value = 'none';
   } else if (error.status === 401) {
    window.location.reload();
   } else state.value = data.value ? 'ready' : 'failed';
  } finally {
   measure();
  }
 }
 function poll() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
   if (document.visibilityState === 'visible') await load();
   poll();
  }, POLL_MS);
 }

 const threads = computed(() => data.value?.threads ?? []);
 const open = computed(() => threads.value.filter((thread) => !thread.resolvedAt));
 const resolved = computed(() => threads.value.filter((thread) => thread.resolvedAt));
 const placed = computed(() => open.value.filter((thread) => places.value[thread.id]));
 const moved = computed(() => open.value.filter((thread) => !places.value[thread.id]));
 const number = (thread) => open.value.length - open.value.indexOf(thread);
 const current = computed(() => threads.value.find((thread) => thread.id === openId.value) ?? null);
 // A comment sheet is up on a phone: the composer, a thread or the list.
 const moreOpen = ref(false); // a phone's More sheet
 const sheetUp = computed(() => phone.value && Boolean(composer.value || current.value || side.value || moreOpen.value || review.panel));

 // ── A phone's sheets ──
 // A panel that asked to peek opens as its head only; Details (or a drag up)
 // opens the rest, a drag down closes it a step at a time.
 const panelPeek = ref(false);
 watch(
  () => review.panel,
  (panel, before) => {
   if (panel?.component !== before?.component) panelPeek.value = Boolean(panel?.peek);
  },
 );
 function closePanelSheet() {
  if (review.panel?.peek && !panelPeek.value) return void (panelPeek.value = true);
  setReviewPanel(null);
 }
 // The page under an open sheet doesn't scroll (a peek leaves it free). In
 // the studio's app it does: rich text is typed on the page under the sheet.
 const lockScroll = computed(() => !review.app && phone.value && (Boolean(composer.value || current.value || side.value || moreOpen.value) || Boolean(review.panel && !panelPeek.value)));
 function setScrollLock(on) {
  for (const el of [document.documentElement, document.body]) el.style.overflow = on ? 'hidden' : '';
 }
 watch(lockScroll, setScrollLock);
 // A drag on a sheet's handle: down far enough closes it (or folds a panel
 // back to its peek), up opens a peek. The sheet follows the finger meanwhile.
 let sheetDrag = null;
 function onSheetDown(event, close, expand) {
  const sheet = event.currentTarget.closest('[data-sheet]');
  if (!sheet) return;
  sheetDrag = { y: event.clientY, dy: 0, sheet, close, expand };
  event.currentTarget.setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', onSheetMove);
  window.addEventListener('pointerup', onSheetUp, { once: true });
  window.addEventListener('pointercancel', onSheetUp, { once: true });
 }
 function onSheetMove(event) {
  if (!sheetDrag) return;
  sheetDrag.dy = event.clientY - sheetDrag.y;
  sheetDrag.sheet.style.transform = `translateY(${Math.max(0, sheetDrag.dy)}px)`;
 }
 function onSheetUp() {
  window.removeEventListener('pointermove', onSheetMove);
  if (!sheetDrag) return;
  const { dy, sheet, close, expand } = sheetDrag;
  sheet.style.transform = '';
  sheetDrag = null;
  if (dy > 70) close?.();
  else if (dy < -30) expand?.();
  else if (Math.abs(dy) < 6) (expand ?? close)?.(); // a tap: a peek opens, anything else closes
 }
 // The status's steps, for a phone's More sheet and a panel's foot.
 const statusActions = computed(() => review.status?.actions ?? (review.status?.action ? [review.status.action] : []));
 // A mode's name on a phone's short bar: "Edit on Workshop ↗" is "Edit ↗".
 const shortLabel = (label) => (phone.value && label.length > 9 && label.endsWith('↗') ? `${label.split(' ')[0]} ↗` : label);
 const me = computed(() => data.value?.me ?? { guest: false, name: '', canResolve: false });
 const needsName = computed(() => me.value.guest && !me.value.name);
 const commenting = computed(() => review.mode === 'comment');

 // ── Where pins go ──
 let frame = 0;
 function measure() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
   const next = {};
   for (const thread of threads.value) {
    if (!thread.resolvedAt) next[thread.id] = placeOf(thread.anchor);
   }
   places.value = next;
   phone.value = window.innerWidth <= 600;
  });
 }

 // ── Placing ──
 const fromUs = (event) => event.composedPath().includes(props.host);
 function onMove(event) {
  if (!commenting.value || composer.value || fromUs(event)) return void (hover.value = null);
  hover.value = blockBox(event.target);
 }
 // A finger (or pencil) places its pin when it lifts, not on click: iOS Safari
 // sends no click for a tap on plain text or a picture, only on links, buttons
 // and the like. A tap that moved is a scroll; a click that follows a tap is
 // only swallowed, so one tap is one pin.
 const TAP_SLOP = 10;
 let tap = null;
 let tappedAt = 0;
 function swallow(event) {
  if (!commenting.value || fromUs(event)) return;
  if (event.type === 'pointerdown') tap = event.pointerType === 'mouse' ? null : { id: event.pointerId, x: event.clientX, y: event.clientY };
  event.preventDefault();
  event.stopPropagation();
 }
 function onTapUp(event) {
  const down = tap;
  tap = null;
  if (!down || down.id !== event.pointerId || !commenting.value || fromUs(event)) return;
  if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > TAP_SLOP) return;
  event.preventDefault();
  event.stopPropagation();
  tappedAt = Date.now();
  place(event);
 }
 const forgetTap = () => (tap = null);
 function onClick(event) {
  if (!commenting.value || fromUs(event)) return;
  event.preventDefault();
  event.stopPropagation();
  if (Date.now() - tappedAt < 800) return;
  place(event);
 }
 function place(event) {
  if (state.value !== 'ready') return;
  const anchor = anchorAt(event.target, event.clientX, event.clientY);
  if (!anchor) return;
  hover.value = null;
  openId.value = '';
  composer.value = { anchor, x: event.clientX, y: event.clientY, left: event.clientX + window.scrollX, top: event.clientY + window.scrollY };
  focusSoon('[data-focus="composer"]');
 }

 // ── Keys ──
 function typing(event) {
  const el = event.composedPath()[0];
  return el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
 }
 function onKey(event) {
  if (event.key === 'Escape') {
   if (moreOpen.value) return void (moreOpen.value = false);
   if (composer.value) return void (composer.value = null);
   if (openId.value) return void (openId.value = '');
   if (side.value) return void (side.value = false);
   if (review.mode !== 'view') return setReviewMode('view');
   if (!barPlace.place.value.collapsed && !docked.value) fold();
   return;
  }
  if (typing(event) || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.toLowerCase() === WORDS.shortcut.toLowerCase() && state.value === 'ready') {
   event.preventDefault();
   setReviewMode(commenting.value ? 'view' : 'comment');
   return;
  }
  // A mode registered after (live edit's E): its key turns it on and off.
  const mode = review.modes.find((each) => each.shortcut && each.shortcut.toLowerCase() === event.key.toLowerCase());
  if (mode) {
   event.preventDefault();
   setReviewMode(review.mode === mode.key ? 'view' : mode.key);
  }
 }

 async function focusSoon(selector) {
  await nextTick();
  area.value?.querySelector(selector)?.focus();
 }

 // ── Writing ──
 const pictureFlag = computed({
  get: () => picture.value,
  set: (on) => {
   picture.value = on;
   keep('picture', on);
  },
 });
 async function addPictures(list) {
  for (const file of list) {
   if (draft.files.length >= 6 || !file.type.startsWith('image/')) continue;
   try {
    const { key } = await uploadPicture(file);
    draft.files.push({ key, url: URL.createObjectURL(file) });
   } catch (error) {
    problem.value = error.message || WORDS.sendFailed;
   }
  }
 }
 function onPaste(event) {
  const files = [...(event.clipboardData?.files ?? [])];
  if (files.length) {
   event.preventDefault();
   addPictures(files);
  }
 }
 async function send() {
  if (busy.value || (!draft.text.trim() && !draft.files.length) || (needsName.value && !draft.name.trim())) return;
  busy.value = true;
  problem.value = '';
  try {
   const files = draft.files.map((file) => file.key);
   if (picture.value) {
    const shot = await screenPicture(props.host);
    if (shot) files.push((await uploadPicture(shot).catch(() => ({ key: '' }))).key);
   }
   const { comment } = await sendComment({ path: path.value, anchor: composer.value.anchor, body: draft.text, files: files.filter(Boolean), ...(needsName.value ? { name: draft.name } : {}) });
   draft.text = '';
   draft.files = [];
   composer.value = null;
   setReviewMode('view');
   await load();
   openId.value = comment.id;
  } catch (error) {
   problem.value = error.message || WORDS.sendFailed;
  } finally {
   busy.value = false;
  }
 }
 async function sendReply() {
  if (busy.value || !replyText.value.trim() || !current.value) return;
  busy.value = true;
  problem.value = '';
  try {
   await sendComment({ path: path.value, threadId: current.value.id, body: replyText.value, ...(needsName.value ? { name: draft.name } : {}) });
   replyText.value = '';
   await load();
  } catch (error) {
   problem.value = error.message || WORDS.sendFailed;
  } finally {
   busy.value = false;
  }
 }
 async function run(work) {
  if (busy.value) return;
  busy.value = true;
  problem.value = '';
  try {
   await work();
   await load();
  } catch (error) {
   problem.value = error.message || WORDS.sendFailed;
  } finally {
   busy.value = false;
  }
 }
 const saveEdit = () => run(async () => {
  await editComment(editing.value.id, editing.value.text);
  editing.value = { id: '', text: '' };
 });
 const remove = (comment) => run(async () => {
  await deleteComment(comment.id);
  if (!comment.threadId) openId.value = '';
 });
 const toggleResolved = (thread) => run(() => resolveThread(thread.id, !thread.resolvedAt));
 const keyToSend = (event, go) => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
   event.preventDefault();
   go();
  }
 };

 function openThread(thread) {
  composer.value = null;
  openId.value = thread.id;
  replyText.value = '';
  const at = places.value[thread.id];
  if (at && !phone.value) window.scrollTo({ top: Math.max(0, at.top - window.innerHeight / 3), behavior: 'smooth' });
  if (phone.value) side.value = false;
 }
 function togglePins() {
  pins.value = !pins.value;
  keep('pins', pins.value);
 }

 // Where a popover goes on a desk: beside its point, kept on screen.
 function popoverAt(left, top) {
  const width = 340;
  const x = Math.min(Math.max(12, left + 18 - window.scrollX), window.innerWidth - width - 12);
  const y = Math.min(Math.max(12, top - 24 - window.scrollY), window.innerHeight - 380);
  return { left: `${x}px`, top: `${Math.max(12, y)}px` };
 }
 const scrolled = ref(0);
 const composerStyle = computed(() => (composer.value && !phone.value ? (scrolled.value, popoverAt(composer.value.left, composer.value.top)) : {}));
 const threadStyle = computed(() => {
  const at = current.value && places.value[current.value.id];
  return at && !phone.value ? (scrolled.value, popoverAt(at.left, at.top)) : {};
 });

 const when = (at) => {
  const seconds = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
  if (seconds < 60) return WORDS.now;
  if (seconds < 3600) return WORDS.ago(Math.floor(seconds / 60), 'm');
  if (seconds < 86400) return WORDS.ago(Math.floor(seconds / 3600), 'h');
  return WORDS.ago(Math.floor(seconds / 86400), 'd');
 };
 const modes = computed(() => [{ key: 'view', label: WORDS.view }, ...(state.value === 'ready' ? [{ key: 'comment', label: WORDS.comment, shortcut: WORDS.shortcut }] : []), ...review.modes]);

 function onScroll() {
  scrolled.value++;
  measure();
 }
 let watcher;
 let barWatcher;
 onMounted(() => {
  // The studio's app draws no comments: nothing to read on a phone.
  if (!review.app) {
   load();
   poll();
  }
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerdown', swallow, true);
  document.addEventListener('pointerup', onTapUp, true);
  document.addEventListener('pointercancel', forgetTap, true);
  document.addEventListener('mousedown', swallow, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('resize', onWindowResize);
  window.visualViewport?.addEventListener('resize', onWindowResize);
  window.visualViewport?.addEventListener('scroll', onWindowResize);
  readViewport();
  if (!review.app) barPlace.load();
  watcher = new ResizeObserver(measure);
  watcher.observe(document.body);
  barWatcher = new ResizeObserver(measureBar);
  if (bar.value) barWatcher.observe(bar.value);
  measureBar();
 });
 onBeforeUnmount(() => {
  clearTimeout(timer);
  barWatcher?.disconnect();
  document.removeEventListener('pointermove', onMove, true);
  document.removeEventListener('pointerdown', swallow, true);
  document.removeEventListener('pointerup', onTapUp, true);
  document.removeEventListener('pointercancel', forgetTap, true);
  document.removeEventListener('mousedown', swallow, true);
  document.removeEventListener('click', onClick, true);
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', measure);
  window.removeEventListener('resize', onWindowResize);
  window.visualViewport?.removeEventListener('resize', onWindowResize);
  window.visualViewport?.removeEventListener('scroll', onWindowResize);
  window.removeEventListener('pointermove', onBarMove);
  window.removeEventListener('pointermove', onSheetMove);
  setScrollLock(false);
  barPlace.flush();
  watcher?.disconnect();
 });
 // Another page of the site: its own threads.
 if (props.router) {
  watch(
   () => props.router.currentRoute.value.path,
   () => {
    path.value = currentPath();
    composer.value = null;
    openId.value = '';
    data.value = null;
    state.value = 'loading';
    load();
   },
  );
 }
 watch(commenting, (on) => {
  document.documentElement.style.cursor = on ? 'crosshair' : '';
  if (!on) hover.value = null;
 });
</script>

<template>
 <div
  ref="area"
  class="rv"
  :class="{ 'is-phone': phone, 'has-sheet': sheetUp, 'is-app': review.app }"
  :style="{ '--rv-bar-space': barSpace ? `${barSpace}px` : null, '--rv-below': `${viewport.below}px`, '--rv-vh': `${viewport.height}px`, '--rv-app-inset': review.app ? `${review.app.inset}px` : null }"
 >
  <i ref="safe" class="rv-safe" aria-hidden="true" />
  <!-- Pins, in page pixels: they scroll with the page. -->
  <div v-if="pins && state === 'ready'" class="rv-pins">
   <button
    v-for="thread in placed"
    :key="thread.id"
    type="button"
    class="rv-pin"
    :class="{ 'is-open': openId === thread.id, 'is-guest': thread.guest }"
    :style="{ left: `${places[thread.id].left}px`, top: `${places[thread.id].top}px` }"
    :aria-label="`${thread.name}: ${thread.body.slice(0, 80)}`"
    @click.stop="openThread(thread)"
   >
    {{ number(thread) }}
   </button>
  </div>
  <div v-if="hover" class="rv-outline" :style="{ left: `${hover.left}px`, top: `${hover.top}px`, width: `${hover.width}px`, height: `${hover.height}px` }" />
  <div v-if="composer" class="rv-pin rv-pin--new" :style="{ left: `${composer.left}px`, top: `${composer.top}px` }" aria-hidden="true">+</div>

  <!-- The composer -->
  <form v-if="composer" class="rv-card" :class="{ 'rv-sheet': phone }" :style="composerStyle" data-sheet @submit.prevent="send" @paste="onPaste">
   <button v-if="phone" type="button" class="rv-handle" :aria-label="WORDS.cancel" @pointerdown="onSheetDown($event, () => (composer = null))"><i /></button>
   <p class="rv-card__title">{{ WORDS.write }}</p>
   <label v-if="needsName" class="rv-field">
    <span>{{ WORDS.yourName }}</span>
    <input v-model="draft.name" maxlength="60" autocomplete="name" :data-focus="needsName ? 'composer' : null" />
    <small>{{ WORDS.nameHint }}</small>
   </label>
   <textarea v-model="draft.text" rows="3" maxlength="5000" :aria-label="WORDS.write" :placeholder="WORDS.write" :data-focus="needsName ? null : 'composer'" @keydown="keyToSend($event, send)" />
   <div v-if="draft.files.length" class="rv-files">
    <img v-for="file in draft.files" :key="file.key" :src="file.url" alt="" />
   </div>
   <label class="rv-check"><input v-model="pictureFlag" type="checkbox" /> {{ WORDS.picture }}</label>
   <p v-if="problem" class="rv-problem" role="alert">{{ problem }}</p>
   <div class="rv-actions">
    <label class="rv-link rv-link--file">{{ WORDS.addPicture }}<input type="file" accept="image/png,image/jpeg,image/webp" multiple @change="addPictures([...$event.target.files])" /></label>
    <span class="rv-grow" />
    <button type="button" class="rv-button" @click="composer = null">{{ WORDS.cancel }}</button>
    <button type="submit" class="rv-button rv-button--go" :disabled="busy || (!draft.text.trim() && !draft.files.length) || (needsName && !draft.name.trim())">{{ busy ? WORDS.sending : WORDS.send }}</button>
   </div>
  </form>

  <!-- A thread -->
  <section v-if="current && !composer" class="rv-card rv-thread" :class="{ 'rv-sheet': phone }" :style="threadStyle" :aria-label="WORDS.comments" data-sheet>
   <button v-if="phone" type="button" class="rv-handle" :aria-label="WORDS.dragToClose" @pointerdown="onSheetDown($event, () => (openId = ''))"><i /></button>
   <button type="button" class="rv-x" :aria-label="WORDS.close" @click="openId = ''">×</button>
   <div v-for="comment in [current, ...current.replies]" :key="comment.id" class="rv-comment">
    <p class="rv-who">
     <b>{{ comment.name || '—' }}</b>
     <span v-if="comment.guest" class="rv-tag">{{ WORDS.guest }}</span>
     <span class="rv-when">{{ when(comment.createdAt) }}<template v-if="comment.editedAt"> · {{ WORDS.edited }}</template></span>
    </p>
    <template v-if="editing.id === comment.id">
     <textarea v-model="editing.text" rows="3" maxlength="5000" :aria-label="WORDS.edit" @keydown="keyToSend($event, saveEdit)" />
     <div class="rv-actions">
      <span class="rv-grow" />
      <button type="button" class="rv-button" @click="editing = { id: '', text: '' }">{{ WORDS.cancel }}</button>
      <button type="button" class="rv-button rv-button--go" :disabled="busy || !editing.text.trim()" @click="saveEdit">{{ WORDS.save }}</button>
     </div>
    </template>
    <p v-else class="rv-body">{{ comment.body }}</p>
    <div v-if="comment.files.length" class="rv-files">
     <a v-for="name in comment.files" :key="name" :href="pictureUrl(name)" target="_blank" rel="noopener"><img :src="pictureUrl(name)" alt="" loading="lazy" /></a>
    </div>
    <div v-if="editing.id !== comment.id && (comment.canEdit || comment.canDelete)" class="rv-mine">
     <button v-if="comment.canEdit" type="button" class="rv-link" @click="editing = { id: comment.id, text: comment.body }">{{ WORDS.edit }}</button>
     <button v-if="comment.canDelete" type="button" class="rv-link" :disabled="busy" @click="remove(comment)">{{ comment.threadId ? WORDS.delete : WORDS.deleteThread }}</button>
    </div>
   </div>
   <p v-if="current.resolvedAt" class="rv-when">{{ WORDS.resolvedBy(current.resolvedBy) }}</p>
   <label v-if="needsName" class="rv-field">
    <span>{{ WORDS.yourName }}</span>
    <input v-model="draft.name" maxlength="60" autocomplete="name" />
   </label>
   <textarea v-model="replyText" rows="2" maxlength="5000" :aria-label="WORDS.reply" :placeholder="WORDS.reply" @keydown="keyToSend($event, sendReply)" />
   <p v-if="problem" class="rv-problem" role="alert">{{ problem }}</p>
   <div class="rv-actions">
    <button v-if="me.canResolve" type="button" class="rv-button" :disabled="busy" @click="toggleResolved(current)">{{ current.resolvedAt ? WORDS.reopen : WORDS.resolve }}</button>
    <span class="rv-grow" />
    <button type="button" class="rv-button rv-button--go" :disabled="busy || !replyText.trim() || (needsName && !draft.name.trim())" @click="sendReply">{{ WORDS.sendReply }}</button>
   </div>
  </section>

  <!-- The list -->
  <aside v-if="side" class="rv-side" :class="{ 'rv-sheet': phone }" :aria-label="WORDS.comments" data-sheet>
   <button v-if="phone" type="button" class="rv-handle" :aria-label="WORDS.dragToClose" @pointerdown="onSheetDown($event, () => (side = false))"><i /></button>
   <header class="rv-side__head">
    <b>{{ WORDS.comments }} · {{ envName(kind) }}</b>
    <button type="button" class="rv-x" :aria-label="WORDS.close" @click="side = false">×</button>
   </header>
   <div class="rv-tabs" role="tablist">
    <button type="button" role="tab" :aria-selected="sideTab === 'open'" @click="sideTab = 'open'">{{ WORDS.open }} {{ open.length || '' }}</button>
    <button type="button" role="tab" :aria-selected="sideTab === 'resolved'" @click="sideTab = 'resolved'">{{ WORDS.resolved }}</button>
   </div>
   <p v-if="state === 'none'" class="rv-note">{{ WORDS.noComments }}</p>
   <template v-else-if="sideTab === 'open'">
    <p v-if="!open.length" class="rv-note">{{ WORDS.noOpen }}</p>
    <button v-for="thread in placed" :key="thread.id" type="button" class="rv-row" @click="openThread(thread)">
     <span class="rv-row__n">{{ number(thread) }}</span>
     <span class="rv-row__text"><b>{{ thread.name }}</b> {{ thread.body }}</span>
     <span class="rv-when">{{ when(thread.createdAt) }}<template v-if="thread.replies.length"> · {{ thread.replies.length }} ↩</template></span>
    </button>
    <template v-if="moved.length">
     <p class="rv-side__sub">{{ WORDS.moved }}</p>
     <p class="rv-note rv-note--tight">{{ WORDS.movedHint }}</p>
     <button v-for="thread in moved" :key="thread.id" type="button" class="rv-row" @click="openThread(thread)">
      <span class="rv-row__n is-moved">?</span>
      <span class="rv-row__text"><b>{{ thread.name }}</b> {{ thread.body }}</span>
     </button>
    </template>
   </template>
   <template v-else>
    <p v-if="!resolved.length" class="rv-note">{{ WORDS.noResolved }}</p>
    <button v-for="thread in resolved" :key="thread.id" type="button" class="rv-row is-resolved" @click="openThread(thread)">
     <span class="rv-row__n">✓</span>
     <span class="rv-row__text"><b>{{ thread.name }}</b> {{ thread.body }}</span>
    </button>
   </template>
   <template v-if="data?.pages?.length">
    <p class="rv-side__sub">{{ WORDS.otherPages }}</p>
    <a v-for="page in data.pages" :key="page.path" :href="page.path" class="rv-row rv-row--page">
     <span class="rv-row__text">{{ page.title }}</span>
     <span class="rv-count">{{ page.open }}</span>
    </a>
   </template>
  </aside>

  <!-- Snap guides while the bar is dragged: the nearest side glows. -->
  <div v-if="drag.on" class="rv-guides" aria-hidden="true">
   <span v-for="edge in edgeGuides" :key="edge" class="rv-guide" :class="[`is-${edge}`, { 'is-near': drag.edge === edge }]" />
  </div>
  <!-- The toolbar: folded to a pill unless opened (bar.js has where it sits). -->
  <div
   v-if="!review.app"
   ref="bar"
   class="rv-bar"
   :class="[{ 'is-folded': folded, 'is-dragging': drag.on, 'is-ready': barPlace.ready.value || docked }, `at-${shownPlace.edge}`]"
   :style="barStyle"
   role="toolbar"
   :aria-label="WORDS.modes"
   @pointerdown="onBarDown"
  >
   <button v-if="!phone && !docked" type="button" class="rv-bar__grip" data-bar-handle :aria-label="WORDS.moveBar" :title="WORDS.moveBar" @keydown="onHandleKey">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4" /><circle cx="15" cy="6" r="1.4" /><circle cx="9" cy="12" r="1.4" /><circle cx="15" cy="12" r="1.4" /><circle cx="9" cy="18" r="1.4" /><circle cx="15" cy="18" r="1.4" /></svg>
   </button>
   <span v-show="!folded" class="rv-bar__note"><component :is="'slot'" name="note" /></span>
   <button v-if="folded" type="button" class="rv-bar__pill" data-bar-pill :aria-label="WORDS.showTools" :title="WORDS.showTools" aria-expanded="false" @click="onPillClick">
    <span class="rv-bar__dot" :class="`is-${kind}`" />
    <span v-if="state === 'ready'" class="rv-bar__pillcount"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>{{ open.length }}<span class="rv-sr"> {{ WORDS.comments }}</span></span>
    <span v-if="review.status" class="rv-bar__saved" :class="review.status.tone ? `is-${review.status.tone}` : ''" :title="review.status.text"><span class="rv-sr">{{ review.status.text }}</span></span>
    <svg class="rv-bar__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
   </button>
   <template v-else>
    <span class="rv-modes">
     <button v-for="mode in modes" :key="mode.key" type="button" :aria-pressed="review.mode === mode.key" :title="mode.shortcut ? `${mode.label} (${mode.shortcut})` : mode.label" @click="setReviewMode(mode.key)">{{ shortLabel(mode.label) }}</button>
    </span>
    <template v-if="state === 'ready'">
     <button type="button" class="rv-bar__count" :aria-pressed="side" :title="WORDS.comments" @click="side = !side">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>{{ open.length }}<span class="rv-sr"> {{ WORDS.comments }}</span>
     </button>
     <button v-if="!phone" type="button" class="rv-bar__icon" :aria-pressed="pins" :title="pins ? WORDS.hidePins : WORDS.pins" :aria-label="pins ? WORDS.hidePins : WORDS.pins" @click="togglePins">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-7.4 7-12a7 7 0 1 0-14 0c0 4.6 7 12 7 12Z" /><circle cx="12" cy="10" r="2.5" /></svg>
     </button>
    </template>
    <button v-if="phone" type="button" class="rv-bar__icon rv-bar__more" :aria-label="WORDS.more" :title="review.status?.text || WORDS.more" :aria-expanded="moreOpen" @click="moreOpen = true">
     <span class="rv-bar__moreicon">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
      <i v-if="review.status" class="rv-bar__badge" :class="[review.status.tone ? `is-${review.status.tone}` : '', { 'is-step': statusActions.some((action) => !action.quiet && !action.disabled) }]" />
     </span>
    </button>
    <button v-if="!docked" type="button" class="rv-bar__icon rv-bar__fold" :aria-label="WORDS.hideTools" :title="`${WORDS.hideTools} (Esc)`" aria-expanded="true" @click="fold">
     <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    <span v-if="review.status && !phone" class="rv-bar__status" :class="review.status.tone ? `is-${review.status.tone}` : ''" role="status">
     <span>{{ review.status.text }}</span>
     <button
      v-for="action in review.status.actions ?? (review.status.action ? [review.status.action] : [])"
      :key="action.label"
      type="button"
      class="rv-button"
      :class="action.quiet ? '' : 'rv-button--go'"
      :disabled="action.disabled"
      :title="action.why || ''"
      @click="action.run()"
     >
      {{ action.label }}
     </button>
    </span>
   </template>
  </div>
  <!-- A panel another mode opened (registry.js: live edit's fields, Ask someone, Request changes). -->
  <section v-if="review.panel" class="rv-panel" :class="{ 'is-sheet': phone, 'is-peek': phone && panelPeek }" data-sheet>
   <button v-if="phone" type="button" class="rv-handle" :aria-label="panelPeek ? WORDS.details : WORDS.dragToClose" @pointerdown="onSheetDown($event, closePanelSheet, panelPeek ? () => (panelPeek = false) : null)"><i /></button>
   <div class="rv-panel__body">
    <component :is="review.panel.component" v-bind="review.panel.props" :phone="phone" :peek="phone && panelPeek" @close="setReviewPanel(null)" @expand="panelPeek = false" />
   </div>
   <footer v-if="phone && review.panel.peek && review.status" class="rv-panel__foot" :class="review.status.tone ? `is-${review.status.tone}` : ''" role="status">
    <span class="rv-grow">{{ review.status.text }}</span>
    <button v-for="action in statusActions" :key="action.label" type="button" class="rv-button" :class="action.quiet ? '' : 'rv-button--go'" :disabled="action.disabled" :title="action.why || ''" @click="action.run()">{{ action.label }}</button>
   </footer>
  </section>
  <!-- A phone's More: the save, the page's next step, pins. -->
  <section v-if="phone && moreOpen" class="rv-card rv-sheet rv-more" :aria-label="WORDS.pageSteps" data-sheet>
   <button type="button" class="rv-handle" :aria-label="WORDS.dragToClose" @pointerdown="onSheetDown($event, () => (moreOpen = false))"><i /></button>
   <header class="rv-panel__head">
    <strong class="rv-panel__title">{{ WORDS.pageSteps }}</strong>
    <button type="button" class="rv-button" @click="moreOpen = false">{{ WORDS.done }}</button>
   </header>
   <p v-if="review.status?.text" class="rv-more__status" :class="review.status.tone ? `is-${review.status.tone}` : ''" role="status">{{ review.status.text }}</p>
   <p v-else-if="!statusActions.length" class="rv-panel__hint">{{ WORDS.nothingToDo }}</p>
   <div v-if="statusActions.length" class="rv-more__actions">
    <button v-for="action in statusActions" :key="action.label" type="button" class="rv-button" :class="action.quiet ? '' : 'rv-button--go'" :disabled="action.disabled" @click="action.run()">{{ action.label }}</button>
    <small v-for="action in statusActions.filter((each) => each.disabled && each.why)" :key="`why-${action.label}`" class="rv-field__help">{{ action.why }}</small>
   </div>
   <label v-if="state === 'ready'" class="rv-more__row"><span>{{ WORDS.pins }}</span><input type="checkbox" role="switch" :checked="pins" @change="togglePins" /></label>
  </section>
  <!-- In the studio's app: what to do, until something is tapped. -->
  <p v-if="review.app && review.mode === 'edit' && !review.panel" class="rv-tap" role="status">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9.5V4.5a1.5 1.5 0 0 1 3 0V11" /><path d="M12 10.5a1.5 1.5 0 0 1 3 0V12" /><path d="M15 11.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.2a5 5 0 0 1-3.9-1.9L4.5 16a1.5 1.5 0 0 1 2.3-1.9L9 16.5V9.5" /></svg>
   {{ WORDS.tapAnything }}
  </p>
  <p v-if="commenting && !composer" class="rv-hint" role="status">{{ phone ? WORDS.placePhone : WORDS.place }} · {{ WORDS.placeHint }}</p>
  <p v-if="state === 'failed'" class="rv-hint" role="status">{{ WORDS.failed }}</p>
 </div>
</template>
