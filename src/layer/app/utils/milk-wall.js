// MILK's gutter wall, drawn against the page instead of the window.
//
// Each wall block's side strips show their own slice of one drawing as tall as
// the page, so a run of wall blocks joins up into one line down each side.
// The kit used `background-attachment: fixed` for this, but browsers drop
// fixed backgrounds in plenty of cases (compositing, Safari, phones) and each
// strip then starts the drawing over at its own top: a hard seam at every
// section (Jon, 18 Dec). Here every tracked block gets `--milk-k-top` (its
// top on the page, ignoring transforms, so motion can't skew it) and the root
// gets `--milk-doc-h`; KitBlock's CSS uses them once `milk-wall-paged` is on
// <html>. Until then (server render, no JS) the fixed fallback stays.
const blocks = new Set();
let observer = null;
let frame = 0;

function pageTop(el) {
 let top = 0;
 for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
 return top;
}

function measure() {
 frame = 0;
 const root = document.documentElement;
 root.style.setProperty('--milk-doc-h', `${Math.max(root.scrollHeight, window.innerHeight)}px`);
 for (const el of blocks) el.style.setProperty('--milk-k-top', `${Math.round(pageTop(el))}px`);
 root.classList.add('milk-wall-paged');
}

export function milkWallRemeasure() {
 if (typeof window === 'undefined' || frame) return;
 frame = window.requestAnimationFrame(measure);
}

export function milkWallTrack(el) {
 if (typeof window === 'undefined' || !el) return;
 blocks.add(el);
 if (!observer && typeof ResizeObserver !== 'undefined') {
  // The body's size moves every block below a change (a tab panel, an image).
  observer = new ResizeObserver(milkWallRemeasure);
  observer.observe(document.body);
  window.addEventListener('resize', milkWallRemeasure);
  window.addEventListener('load', milkWallRemeasure);
 }
 milkWallRemeasure();
}

export function milkWallUntrack(el) {
 blocks.delete(el);
 milkWallRemeasure();
}
