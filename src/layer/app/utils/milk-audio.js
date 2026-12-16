// MILK (LUCI): the one shared player behind every milk_player, milk_tape and
// milk_tracks block on a page (SPEC §2.5). One HTMLAudioElement, made the
// first time something plays, in the browser only. Every bar and row reads
// the same state and lights up when `current.id` is its own track's.
//
//   Track = { id, src, title, meta, length, kind? }   id unique on the page: '<blockId>:<index>';
//   kind 'row' is a track list's row (a tape's bar shows a playing row's track)
//
//   const audio = useMilkAudio()   readonly reactive { current, playing, time, duration },
//                                  with audio.toggle / audio.seek / audio.stop (below)
//   milkToggle(track)              play it; or pause / resume it when it's the current one
//   milkSeek(fraction)             0..1 of the current track (only when it has sound)
//   milkStop()                     pause and forget the current track
//
// A track with no address (the case at handover: the site has no MP3s yet)
// still toggles: it lights up as playing, with no sound, the progress line
// stays where its field values put it and the times show those values.
// Starting one track pauses any other. Every change is also sent as the
// window event `milk:audio:state` (detail: { current, playing, time, duration }).
//
// The state lives in this module, so every block shares it. It only ever
// changes in the browser (each method is a no-op on the server), so the
// server's copy stays empty and nothing leaks between requests.
import { onBeforeUnmount, onMounted, reactive, readonly } from 'vue';
import { safeSrc } from './timbrr.js';

const state = reactive({ current: null, playing: false, time: 0, duration: 0 });
// What useMilkAudio() hands out: the state, read-only, with the three methods
// on it (audio.toggle(track), audio.seek(0.5), audio.stop()).
const shared = readonly(Object.assign(state, { toggle: milkToggle, seek: milkSeek, stop: milkStop }));
let element = null;

// '3:08' → 188; '1:02:03' → 3723; anything else → 0.
export function milkSeconds(text) {
 const parts = String(text ?? '')
  .trim()
  .split(':');
 if (!parts.length || parts.length > 3 || parts.some((part) => !/^\d{1,2}$/.test(part))) return 0;
 return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

// 188 → '3:08'.
export function milkClock(seconds) {
 const whole = Math.max(0, Math.floor(Number(seconds) || 0));
 const hours = Math.floor(whole / 3600);
 const minutes = Math.floor((whole % 3600) / 60);
 const rest = String(whole % 60).padStart(2, '0');
 return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

// Where a track's progress line sits while it isn't actually playing sound:
// its typed elapsed time over its typed length (0 when either is missing).
export function milkFieldFraction(elapsed, length) {
 const total = milkSeconds(length);
 return total ? Math.min(1, milkSeconds(elapsed) / total) : 0;
}

// A track's id on the page: '<blockId>:<index>'.
export function milkTrackId(scope, index) {
 return `${scope?.id ?? 'milk'}:${index}`;
}

function announce() {
 if (typeof window === 'undefined') return;
 window.dispatchEvent(new CustomEvent('milk:audio:state', { detail: { current: state.current, playing: state.playing, time: state.time, duration: state.duration } }));
}

function audio() {
 if (element || typeof Audio === 'undefined') return element;
 element = new Audio();
 element.preload = 'none';
 element.addEventListener('timeupdate', () => {
  state.time = element.currentTime || 0;
 });
 element.addEventListener('durationchange', () => {
  state.duration = Number.isFinite(element.duration) ? element.duration : 0;
 });
 element.addEventListener('play', () => {
  state.playing = true;
  announce();
 });
 element.addEventListener('pause', () => {
  state.playing = false;
  announce();
 });
 element.addEventListener('ended', () => {
  state.playing = false;
  state.time = 0;
  announce();
 });
 // A file that won't load: drop back to the paused look rather than pretend.
 element.addEventListener('error', () => {
  if (!element.getAttribute('src')) return;
  state.playing = false;
  announce();
 });
 return element;
}

function hasSound(track) {
 return Boolean(safeSrc(track?.src));
}

function start(player) {
 const played = player.play();
 if (played?.catch) {
  played.catch(() => {
   state.playing = false;
   announce();
  });
 }
}

export function milkToggle(track) {
 if (typeof window === 'undefined' || !track?.id) return;
 const player = hasSound(track) ? audio() : null;
 if (state.current?.id === track.id) {
  if (hasSound(state.current) && player) {
   if (player.paused) start(player);
   else player.pause();
  } else {
   state.playing = !state.playing;
   announce();
  }
  return;
 }
 // Another track: the one before stops, whatever it was.
 if (element && !element.paused) element.pause();
 state.current = { id: track.id, src: track.src || '', title: track.title || '', meta: track.meta || '', length: track.length || '', kind: track.kind || '' };
 state.time = 0;
 state.duration = milkSeconds(track.length);
 if (player) {
  player.src = safeSrc(track.src);
  start(player);
  state.playing = true;
 } else {
  if (element) element.removeAttribute('src');
  state.playing = true;
 }
 announce();
}

export function milkSeek(fraction) {
 if (!element || !hasSound(state.current) || !state.duration) return;
 const at = Math.min(1, Math.max(0, Number(fraction) || 0)) * state.duration;
 element.currentTime = at;
 state.time = at;
 announce();
}

export function milkStop() {
 if (typeof window === 'undefined') return;
 if (element && !element.paused) element.pause();
 state.current = null;
 state.playing = false;
 state.time = 0;
 state.duration = 0;
 announce();
}

// Each block that plays claims its tracks while it's on the page (by the id
// before the ':'). When the block holding the current track goes (the
// visitor went to another page), the sound stops with it rather than playing
// on with nothing on the page to pause it. A block drawn again in the same
// tick (the canvas re-rendering it) keeps it going.
const claims = new Map();
export function milkClaim(owner) {
 if (typeof window === 'undefined' || !owner) return () => {};
 claims.set(owner, (claims.get(owner) ?? 0) + 1);
 return () => {
  claims.set(owner, (claims.get(owner) ?? 1) - 1);
  setTimeout(() => {
   if ((claims.get(owner) ?? 0) > 0) return;
   claims.delete(owner);
   if (String(state.current?.id ?? '').split(':')[0] === owner) milkStop();
  }, 0);
 };
}

// For a block: claim its tracks while it's mounted (see milkClaim).
export function useMilkClaim(scope) {
 let release = null;
 onMounted(() => {
  release = milkClaim(scope?.id ?? 'milk');
 });
 onBeforeUnmount(() => release?.());
}

export function useMilkAudio() {
 return shared;
}
