import { computed, reactive, ref } from 'vue';
import { readBar, saveBar } from './api.js';

// Where the preview bar sits, and whether it's folded to the small pill
// (TIM-90; the studio's shared/utils/preview-bar.js keeps the same shape).
// One place per size class, phone and desk, each { edge, offset, collapsed }:
// the side of the window it's snapped to, where along that side its middle
// is (0 to 1), and folded or not. Someone signed in keeps it on their
// account, so it's in the same place on every site and every device of that
// size; a guest (the password or a link) keeps it in this browser. Everyone
// starts folded at the bottom middle, where the old pill sat.
export const EDGES = ['top', 'right', 'bottom', 'left'];
export const DEFAULT_PLACE = Object.freeze({ edge: 'bottom', offset: 0.5, collapsed: true });
const STORE = 'review:bar';
const GAP = 8; // from a side edge
const FOOT = 14; // from the bottom, as the old pill sat
const SAVE_AFTER = 400;
const WAIT_FOR_SAVED = 1500;

export function cleanPlace(raw) {
 const place = raw && typeof raw === 'object' ? raw : {};
 return {
  edge: EDGES.includes(place.edge) ? place.edge : DEFAULT_PLACE.edge,
  offset: Number.isFinite(place.offset) ? Math.min(1, Math.max(0, place.offset)) : DEFAULT_PLACE.offset,
  collapsed: typeof place.collapsed === 'boolean' ? place.collapsed : DEFAULT_PLACE.collapsed,
 };
}

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

// The bar's top-left corner, in window pixels, for a place, its size and the
// window's: snapped to its edge, its middle at `offset` along it, and always
// wholly on screen, however wide it grows when it opens.
export function cornerFor(place, width, height, windowWidth, windowHeight) {
 const across = clamp(place.offset * windowWidth - width / 2, GAP, windowWidth - width - GAP);
 const down = clamp(place.offset * windowHeight - height / 2, GAP, windowHeight - height - FOOT);
 if (place.edge === 'top') return { left: across, top: GAP };
 if (place.edge === 'left') return { left: GAP, top: down };
 if (place.edge === 'right') return { left: windowWidth - width - GAP, top: down };
 return { left: across, top: windowHeight - height - FOOT };
}

// The edge nearest a point, and how far along it the point is.
export function placeAt(x, y, windowWidth, windowHeight) {
 const gaps = { left: x, right: windowWidth - x, top: y, bottom: windowHeight - y };
 const edge = EDGES.reduce((best, each) => (gaps[each] < gaps[best] ? each : best), 'bottom');
 const along = edge === 'top' || edge === 'bottom' ? x / windowWidth : y / windowHeight;
 return { edge, offset: Math.round(Math.min(1, Math.max(0, along)) * 1000) / 1000 };
}

function remembered() {
 try {
  const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null');
  return saved && typeof saved === 'object' ? saved : null;
 } catch {
  return null;
 }
}
function remember(places) {
 try {
  localStorage.setItem(STORE, JSON.stringify(places));
 } catch {
  // A private window can refuse; the account (if any) still has it.
 }
}

// The bar's place for this page: `phone` says which size class is showing.
// `ready` stays false until the saved place is known (this browser's copy at
// once, the account's within a moment), so the bar never jumps after it shows.
export function useBarPlace(phone) {
 const cached = remembered();
 const places = reactive({ desktop: cleanPlace(cached?.desktop), phone: cleanPlace(cached?.phone) });
 const ready = ref(Boolean(cached));
 let account = false;
 let timer = 0;
 let pending = {};

 const size = () => (phone.value ? 'phone' : 'desktop');
 const place = computed(() => places[size()]);

 function flush() {
  const body = pending;
  pending = {};
  if (account && Object.keys(body).length) saveBar(body).catch(() => {});
 }

 // Change part of this size class's place, keep it, and save it (debounced).
 function set(part) {
  const which = size();
  places[which] = cleanPlace({ ...places[which], ...part });
  remember({ desktop: places.desktop, phone: places.phone });
  pending[which] = { ...places[which] };
  clearTimeout(timer);
  timer = setTimeout(flush, SAVE_AFTER);
 }

 async function load() {
  const giveUp = setTimeout(() => (ready.value = true), WAIT_FOR_SAVED);
  try {
   const { bar } = await readBar();
   account = true;
   places.desktop = cleanPlace(bar?.desktop);
   places.phone = cleanPlace(bar?.phone);
   remember({ desktop: places.desktop, phone: places.phone });
  } catch {
   account = false; // a guest, or a studio without it: this browser keeps it
  } finally {
   clearTimeout(giveUp);
   ready.value = true;
  }
 }

 return { place, places, ready, set, load, flush };
}
