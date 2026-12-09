// Comment badges on the studio's canvas (docs/manifest.md, `timbrr:comments`;
// the studio's docs/preview-comments.md). The studio sends how many open
// comment threads each block has on the page's dev or staging address; this
// draws a small count in the block's top-right corner. Quiet on purpose: no
// veil, nothing that takes a click, so selecting and typing work as ever. A
// click on the block selects it as always, and the studio's Comments panel
// lists that block's threads first.

const STYLE = `
#tb-comments{position:absolute;top:0;left:0;width:100%;height:0;z-index:39;pointer-events:none;font:600 11px/1 system-ui,sans-serif}
#tb-comments .tc-badge{position:absolute;display:flex;align-items:center;gap:4px;height:20px;padding:0 7px 0 6px;border-radius:10px 10px 10px 2px;background:#846929;color:#f7f5ec;box-shadow:0 0 0 2px #fff,0 1px 4px rgb(0 0 0 / .2);transform-origin:100% 0}
#tb-comments .tc-badge.is-on{background:#254832}
#tb-comments svg{width:11px;height:11px}
`;
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';

export function createCommentBadges() {
 let root = null;
 let counts = {};
 let on = false;
 let frame = 0;
 let watcher = null;

 function draw() {
  frame = 0;
  if (!root) return;
  root.replaceChildren();
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  for (const [id, n] of Object.entries(counts)) {
   if (!(n > 0)) continue;
   const block = document.querySelector(`[data-block-id="${CSS.escape(id)}"]`);
   if (!block) continue;
   const box = block.getBoundingClientRect();
   if (!box.width || !box.height) continue;
   const badge = document.createElement('span');
   badge.className = `tc-badge${on ? ' is-on' : ''}`;
   badge.innerHTML = ICON;
   badge.append(String(n > 99 ? '99+' : n));
   badge.title = `${n} open ${n === 1 ? 'comment' : 'comments'}`;
   badge.style.top = `${box.top + scrollY + 8}px`;
   badge.style.left = `${box.right + scrollX - 8}px`;
   badge.style.transform = 'translateX(-100%)';
   root.appendChild(badge);
  }
 }
 const later = () => {
  if (!frame) frame = requestAnimationFrame(draw);
 };

 function start() {
  if (root) return;
  const style = document.createElement('style');
  style.id = 'tb-comments-style';
  style.textContent = STYLE;
  document.head.appendChild(style);
  root = document.createElement('div');
  root.id = 'tb-comments';
  root.setAttribute('aria-hidden', 'true');
  document.body.appendChild(root);
  watcher = new ResizeObserver(later);
  watcher.observe(document.body);
  window.addEventListener('resize', later);
 }

 function stop() {
  watcher?.disconnect();
  watcher = null;
  window.removeEventListener('resize', later);
  root?.remove();
  document.getElementById('tb-comments-style')?.remove();
  root = null;
 }

 // { counts: { [blockId]: n }, on }: an empty `counts` takes them away.
 function apply(message) {
  counts = message?.counts && typeof message.counts === 'object' ? message.counts : {};
  on = Boolean(message?.on);
  if (!Object.values(counts).some((n) => n > 0)) return stop();
  start();
  later();
 }

 return { apply, redraw: later, stop };
}
