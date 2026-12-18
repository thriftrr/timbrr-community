<script setup>
 // MILK (LUCI): "Three ways in" (Doop SJyv3W5xBu, v_g93i9G4J). A row of big
 // offer panels (Doop "Offer panel"), starting at the page's left edge and
 // running off the right one, so the next panel peeks in. It scrolls
 // sideways with scroll-snap: swiped, or stepped a panel at a time by the
 // square arrows beside the heading (wide screens) or the dots under the row
 // (phones, where the active one is a red dash). No autoplay.
 //
 // So it reads as a row you can move (Jon, Dec 17): the arrows are larger,
 // the next one is red while there's more to see; under the row on every
 // width a bar of segments, "01 / 03" and a "Swipe" / "Drag" hint; the right
 // edge fades while more panels wait; a mouse can drag the row; and on a phone
 // the hint nudges once and fades after the first swipe (once a session).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const offers = computed(() => (props.data.offers ?? []).flatMap((offer, index) => (canvas || hasWords(offer.title) ? [{ offer, index }] : [])));
 const total = computed(() => offers.value.length);
 const pad = (n) => String(n).padStart(2, '0');

 const track = ref(null);
 const active = ref(0);
 const atStart = ref(true);
 const atEnd = ref(false);

 const step = () => {
  const el = track.value;
  const first = el?.children?.[0];
  const second = el?.children?.[1];
  if (!first) return 0;
  return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
 };
 const measure = () => {
  const el = track.value;
  if (!el) return;
  const size = step() || 1;
  atStart.value = el.scrollLeft <= 2;
  atEnd.value = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
  // Scrolled as far as it goes counts as the last card: on a wide row the last card can't reach the
  // left edge, so rounding alone would stop the counter short of it (02 / 03 at the end).
  active.value = atEnd.value && !atStart.value
   ? total.value - 1
   : Math.min(total.value - 1, Math.max(0, Math.round(el.scrollLeft / size)));
 };
 const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const go = (index) => {
  const el = track.value;
  if (!el) return;
  const to = Math.max(0, Math.min(total.value - 1, index));
  el.scrollTo({ left: to * step(), behavior: reduced() ? 'auto' : 'smooth' });
 };
 const by = (delta) => {
  markMoved();
  go(active.value + delta);
 };

 // The hint: shown until the row is first moved, then gone for the session.
 const HINT_KEY = 'milk:offers:moved';
 const moved = ref(false);
 const markMoved = () => {
  if (moved.value) return;
  moved.value = true;
  try { sessionStorage.setItem(HINT_KEY, '1'); } catch {}
 };
 const onScroll = () => {
  measure();
  if (track.value && track.value.scrollLeft > 8) markMoved();
 };

 // A mouse drags the row (touch already swipes it). A drag past a few pixels
 // swallows the click that follows, so a panel's button isn't pressed by it.
 let drag = null;
 const dragging = ref(false);
 const onDown = (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || !track.value) return;
  drag = { x: event.clientX, left: track.value.scrollLeft, moved: false };
 };
 const onMove = (event) => {
  if (!drag || !track.value) return;
  const dx = event.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
   drag.moved = true;
   dragging.value = true;
   track.value.setPointerCapture?.(event.pointerId);
  }
  track.value.scrollLeft = drag.left - dx;
 };
 const onUp = (event) => {
  if (!drag) return;
  const was = drag.moved;
  drag = null;
  dragging.value = false;
  if (!was || !track.value) return;
  track.value.releasePointerCapture?.(event.pointerId);
  // Settle on the nearest panel.
  go(Math.round(track.value.scrollLeft / (step() || 1)));
  const swallow = (click) => {
   click.stopPropagation();
   click.preventDefault();
  };
  track.value.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => track.value?.removeEventListener('click', swallow, { capture: true }), 0);
 };

 let observer = null;
 onMounted(() => {
  try { moved.value = sessionStorage.getItem(HINT_KEY) === '1'; } catch {}
  measure();
  if ('ResizeObserver' in window && track.value) {
   observer = new ResizeObserver(measure);
   observer.observe(track.value);
  }
 });
 onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
 <MilkKitBlock class="milk-offers">
  <div class="milk-k-wrap">
   <MilkKitHead :data="data" eyebrow-field="eyebrow" title-field="title">
    <template v-if="total > 1" #aside>
     <div class="milk-offers__arrows">
      <button type="button" class="milk-offers__arrow" aria-label="Previous" :disabled="atStart || undefined" @click="by(-1)">
       <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M12 2 L3 8 L12 14 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
      </button>
      <button type="button" class="milk-offers__arrow milk-offers__arrow--next" :class="{ 'milk-offers__arrow--more': !atEnd }" aria-label="Next" :disabled="atEnd || undefined" @click="by(1)">
       <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2 L13 8 L4 14 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
      </button>
     </div>
    </template>
   </MilkKitHead>
  </div>

  <p v-if="!total && canvas" class="milk-k-wrap milk-k-hint milk-offers__hint">Add a panel: an offer and where its button goes.</p>
  <div v-else-if="total" class="milk-offers__frame" :class="{ 'milk-offers__frame--more': total > 1 && !atEnd }">
  <div
   ref="track"
   class="milk-offers__track"
   :class="{ 'milk-offers__track--drag': total > 1 && !canvas, 'milk-offers__track--dragging': dragging }"
   :tabindex="total > 1 ? 0 : undefined"
   :role="total > 1 ? 'region' : undefined"
   :aria-label="total > 1 ? `${data.title || 'Offers'}: ${total} panels, scroll sideways` : undefined"
   @scroll.passive="onScroll"
   @pointerdown="onDown"
   @pointermove="onMove"
   @pointerup="onUp"
   @pointercancel="onUp"
   @keydown.right.prevent="by(1)"
   @keydown.left.prevent="by(-1)"
  >
   <article v-for="({ offer, index }, at) in offers" :key="index" data-motion-item class="milk-offers__panel" :aria-label="`${pad(at + 1)} of ${pad(total)}`">
    <div class="milk-offers__art">
     <MilkKitArt
      :image="offer.image"
      :kind="offer.art_kind"
      :tone="offer.art_tone"
      ratio="fill"
      :caption="offer.art_caption"
      :caption-short="offer.art_caption_short"
      :print="offer.art_print"
      :field="`offers.${index}.image`"
      sizes="(min-width: 800px) 720px, 86vw"
     />
    </div>
    <div class="milk-offers__over">
     <span class="milk-offers__count">{{ pad(at + 1) }} / {{ pad(total) }}</span>
     <TbText :data="data" :field="`offers.${index}.title`" tag="h3" class="milk-offers__title" />
     <TbText v-if="shows(`offers.${index}.text`, offer.text)" :data="data" :field="`offers.${index}.text`" tag="p" class="milk-offers__text" :class="{ 'milk-offers__wideonly': hasWords(offer.text_phone) }" />
     <TbText v-if="hasWords(offer.text_phone)" :data="data" :field="`offers.${index}.text_phone`" tag="p" class="milk-offers__text milk-offers__phoneonly" />
     <MilkKitButton v-if="shows(`offers.${index}.button_label`, offer.button_label)" tone="paper" :to="offer.to" :new-tab="offer.to_new_tab ?? null" :data="data" :field="`offers.${index}.button_label`" />
    </div>
   </article>
  </div>
  </div>

  <div v-if="total > 1" class="milk-k-wrap milk-offers__bar">
   <div class="milk-offers__dots">
    <button
     v-for="(item, at) in offers"
     :key="at"
     type="button"
     class="milk-offers__dot"
     :class="{ 'milk-offers__dot--on': at === active }"
     :aria-label="`Panel ${at + 1} of ${total}`"
     :aria-current="at === active ? 'true' : undefined"
     @click="markMoved(); go(at)"
    ></button>
   </div>
   <span class="milk-offers__where" aria-live="polite">{{ pad(active + 1) }} / {{ pad(total) }}</span>
   <span class="milk-offers__nudge" :class="{ 'milk-offers__nudge--gone': moved }" aria-hidden="true">
    <span class="milk-offers__nudge-phone">Swipe</span><span class="milk-offers__nudge-wide">Drag or use the arrows</span>
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" /></svg>
   </span>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-offers {
  padding-top: var(--site-space-above, clamp(56px, 8.75vw, 112px));
  padding-bottom: var(--site-space-below, clamp(48px, 7.5vw, 96px));
 }

 .milk-offers__arrows {
  display: flex;
  gap: 8px;
 }

 .milk-offers__arrow {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin: 0;
  padding: 0;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  background: transparent;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-offers__arrow:hover:not(:disabled) {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .milk-offers__arrow--more {
  border-color: var(--milk-red);
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-offers__arrow--more:hover:not(:disabled) {
  border-color: var(--site-heading);
 }

 .milk-offers__arrow:disabled {
  opacity: 0.35;
  cursor: default;
 }

 .milk-offers__hint {
  margin-top: 44px;
 }

 /* The right edge fades while there's more to the right. */
 .milk-offers__frame {
  position: relative;
 }

 .milk-offers__frame::after {
  content: '';
  position: absolute;
  top: 44px;
  right: 0;
  bottom: 0;
  z-index: 2;
  width: clamp(48px, 9vw, 140px);
  background: linear-gradient(to right, transparent, var(--site-bg));
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease;
 }

 .milk-offers__frame--more::after {
  opacity: 0.85;
 }

 .milk-offers__track:focus-visible {
  outline: 2px solid var(--milk-red);
  outline-offset: 4px;
 }

 .milk-offers__track--drag {
  cursor: grab;
 }

 .milk-offers__track--dragging {
  cursor: grabbing;
  scroll-snap-type: none;
  user-select: none;
 }

 .milk-offers__track--dragging * {
  pointer-events: none;
 }

 /* Under the row, every width: segments, where you are, and the hint. */
 .milk-offers__bar {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 22px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-offers__where {
  color: var(--site-heading);
  font-variant-numeric: tabular-nums;
 }

 .milk-offers__nudge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  transition: opacity 0.4s ease;
 }

 .milk-offers__nudge--gone {
  opacity: 0;
 }

 .milk-offers__nudge-phone {
  display: none;
 }

 /* Starts at the page's measure, runs to the window's right edge. */
 .milk-offers__track {
  --milk-offers-in: max(var(--milk-gutter), (100% - var(--site-max)) / 2);
  display: flex;
  gap: 24px;
  margin-top: 44px;
  padding-inline: var(--milk-offers-in);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: var(--milk-offers-in);
  scrollbar-width: none;
 }

 .milk-offers__track::-webkit-scrollbar {
  display: none;
 }

 .milk-offers__panel {
  border-radius: var(--site-radius);
  box-shadow: var(--site-shadow);
  position: relative;
  flex: none;
  width: min(720px, 100vw - 2 * var(--milk-gutter) - 40px);
  height: 520px;
  overflow: hidden;
  background: var(--site-surface);
  color: var(--site-heading);
  scroll-snap-align: start;
 }

 .milk-offers__art {
  position: absolute;
  inset: 0;
 }

 .milk-offers__over {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 40px;
  background: linear-gradient(to top, var(--site-bg) 20%, transparent);
 }

 .milk-offers__count {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.14em;
  color: var(--milk-red-text);
 }

 .milk-offers__title {
  max-width: 12ch;
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(64px * var(--site-heading-scale));
  line-height: 0.88;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-offers .milk-offers__phoneonly {
  display: none;
 }

 .milk-offers__text {
  max-width: 450px;
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.4;
  color: var(--site-body);
 }

 .milk-offers__dots {
  display: flex;
  gap: 6px;
 }

 .milk-offers__dot {
  position: relative;
  width: 28px;
  height: 4px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: var(--site-border);
  cursor: pointer;
  transition: background-color 0.2s ease, width 0.2s ease;
 }

 /* A finger-sized target around each segment. */
 .milk-offers__dot::before {
  content: '';
  position: absolute;
  inset: -18px -3px;
 }

 .milk-offers__dot--on {
  width: 48px;
  background: var(--milk-red);
 }

 @media (max-width: 600px) {
  .milk-offers .milk-offers__wideonly {
   display: none;
  }

  .milk-offers .milk-offers__phoneonly {
   display: block;
  }

  .milk-offers__arrows {
   display: none;
  }

  .milk-offers__track {
   gap: 16px;
   margin-top: 28px;
  }

  .milk-offers__panel {
   width: min(318px, 100vw - 72px);
   height: 440px;
  }

  .milk-offers__over {
   padding: 22px;
  }

  .milk-offers__title {
   font-size: calc(40px * var(--site-heading-scale));
  }

  .milk-offers__text {
   font-size: var(--milk-t-body);
  }

  .milk-offers__bar {
   gap: 14px;
   margin-top: 18px;
  }

  .milk-offers__dot {
   width: 8px;
   height: 8px;
  }

  .milk-offers__dot--on {
   width: 24px;
  }

  .milk-offers__frame::after {
   top: 28px;
   width: 40px;
  }

  .milk-offers__nudge-wide {
   display: none;
  }

  .milk-offers__nudge-phone {
   display: inline;
  }

  .milk-offers__nudge:not(.milk-offers__nudge--gone) svg {
   animation: milk-offers-nudge 1.4s ease-in-out 0.6s 3;
  }
 }

 @keyframes milk-offers-nudge {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(6px); }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-offers__nudge svg {
   animation: none !important;
  }

  .milk-offers__dot,
  .milk-offers__frame::after,
  .milk-offers__nudge {
   transition: none;
  }
 }
</style>
