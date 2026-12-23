// Bar Pool Tables' motion helpers, for what CSS alone can't do. The kit
// (components/bpt/KitBlock.vue) marks the page html.bpt-js when script runs
// and the visitor hasn't asked for less motion, and each block's root .bpt-in
// once it has been seen; these read both, and do nothing otherwise.

// Motion is on for this visitor: script ran, and no request for less of it.
export function bptMoves() {
 return typeof document !== 'undefined' && document.documentElement.classList.contains('bpt-js') && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Runs `then` once the kit root has been seen (.bpt-in), now if it has been.
// Returns a function that stops waiting.
export function bptWhenSeen(root, then) {
 if (!root) return () => {};
 if (root.classList.contains('bpt-in') || typeof MutationObserver === 'undefined') {
  then();
  return () => {};
 }
 const watcher = new MutationObserver(() => {
  if (!root.classList.contains('bpt-in')) return;
  watcher.disconnect();
  then();
 });
 watcher.observe(root, { attributes: true, attributeFilter: ['class'] });
 return () => watcher.disconnect();
}

// What of a figure's words can count: the number they open with ("644",
// "1,200+", "16 letters"), and what follows it. Null for words that open
// with anything else, for nothing to count (0), and for a year ("2016"
// counted from nothing reads as a slot machine, so a year just arrives).
export function bptCountParts(text) {
 const found = /^(\d{1,3}(?:,\d{3})+|\d+)(?!\.\d)([\s\S]*)$/.exec(String(text ?? '').trim());
 if (!found) return null;
 const [, digits, suffix] = found;
 const to = Number(digits.replaceAll(',', ''));
 if (!Number.isSafeInteger(to) || to < 1) return null;
 if (!digits.includes(',') && digits.length === 4 && to >= 1900 && to <= 2100) return null;
 return { to, suffix, grouped: digits.includes(',') };
}

const easeOut = (t) => 1 - (1 - t) ** 4;

// Counts an element's number up from 0 to what it says, once, easing out,
// and leaves its words exactly as they were. Only the element's text
// changes, so set it in a box that doesn't follow its width. Returns a
// function that stops it and puts the words back.
export function bptCountUp(el, { duration = 1200, delay = 0 } = {}) {
 const words = el?.textContent ?? '';
 const parts = bptCountParts(words);
 if (!el || !parts || typeof requestAnimationFrame !== 'function') return () => {};
 const show = (n) => `${parts.grouped ? n.toLocaleString('en-US') : n}${parts.suffix}`;
 let frame = 0;
 let start = 0;
 let done = false;
 const finish = () => {
  if (done) return;
  done = true;
  cancelAnimationFrame(frame);
  el.textContent = words;
 };
 const step = (now) => {
  start ||= now + delay;
  const t = Math.min(1, Math.max(0, (now - start) / duration));
  // Someone is typing in it (or it was changed under us): hands off.
  if (el.isContentEditable || !el.isConnected) return finish();
  if (t >= 1) return finish();
  el.textContent = show(Math.round(parts.to * easeOut(t)));
  frame = requestAnimationFrame(step);
 };
 el.textContent = show(0);
 frame = requestAnimationFrame(step);
 return finish;
}
