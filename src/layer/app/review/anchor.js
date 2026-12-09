// Where a pin goes, and finding it again (the studio's docs/preview-comments.md,
// "Pins"). A pin is held by its block (data-block-id), a short selector from
// the block down to the element clicked, and where in that element (0..1 each
// way). The page can change under it: when the element is gone the block
// holds it; when the block is gone the thread is "moved or removed".

const MAX_DEPTH = 8;

// A selector from `block` down to `el`: tag:nth-of-type steps, at most MAX_DEPTH.
export function pathWithin(block, el) {
 const steps = [];
 let at = el;
 while (at && at !== block && steps.length < MAX_DEPTH) {
  const parent = at.parentElement;
  if (!parent) return '';
  const tag = at.tagName.toLowerCase();
  const same = [...parent.children].filter((child) => child.tagName === at.tagName);
  steps.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(at) + 1})` : tag);
  at = parent;
 }
 return at === block ? steps.join(' > ') : '';
}

const blockSelector = (id) => `[data-block-id="${CSS.escape(id)}"]`;

// The anchor for a click at (x, y) in the window on `target`, or null off any block.
export function anchorAt(target, clientX, clientY) {
 const block = target?.closest?.('[data-block-id]');
 if (!block) return null;
 const el = target.closest('img, a, button, h1, h2, h3, h4, h5, h6, p, li, figure, picture, video, input, label, span, div') ?? block;
 const within = block.contains(el) ? el : block;
 const box = within.getBoundingClientRect();
 return {
  blockId: block.dataset.blockId,
  path: within === block ? '' : pathWithin(block, within),
  x: box.width ? (clientX - box.left) / box.width : 0.5,
  y: box.height ? (clientY - box.top) / box.height : 0.5,
  width: window.innerWidth,
 };
}

// Where an anchor sits on the page now, in page pixels, or null when its block is gone.
export function placeOf(anchor) {
 if (!anchor?.blockId) return null;
 const block = document.querySelector(blockSelector(anchor.blockId));
 if (!block) return null;
 let el = block;
 if (anchor.path) {
  try {
   el = block.querySelector(`:scope > ${anchor.path}`) ?? block;
  } catch {
   el = block;
  }
 }
 const box = el.getBoundingClientRect();
 if (!box.width && !box.height) return null;
 const x = el === block && anchor.path ? 0.5 : anchor.x;
 const y = el === block && anchor.path ? 0.1 : anchor.y;
 return { left: box.left + window.scrollX + box.width * x, top: box.top + window.scrollY + box.height * y };
}

// The block's box, for the outline drawn while placing.
export function blockBox(target) {
 const block = target?.closest?.('[data-block-id]');
 if (!block) return null;
 const box = block.getBoundingClientRect();
 return { left: box.left, top: box.top, width: box.width, height: box.height, id: block.dataset.blockId };
}
