// Following a link inside the site doesn't reload the page, so the observer
// script (schema/motion.js) doesn't run again: set up the new page's blocks.
//
// That script marks each moving block and its items with classes (m-ok,
// m-in, m-now on the block, m-i on each item) and takes m-st off a stagger
// with nothing to stagger. Vue owns those elements' class attribute: when a
// block draws again with a different class (a state that only the browser
// knows, right after hydration; the dev address re-reading its draft; a
// card's own state changing), Vue writes the whole attribute and the marks
// are gone. A block that had arrived hid again or played its arrival twice,
// and items lost their start state, so they never arrived, they were just
// there. This puts the marks back as soon as Vue has written (a mutation
// observer runs before the browser draws), and hands blocks drawn anew
// (Edit turned off, a block swapped) to the script. The script itself never
// takes m-ok or m-i off, so their going is always a redraw.
const MARKS = ['m-ok', 'm-in', 'm-now'];

export default defineNuxtPlugin((nuxtApp) => {
 nuxtApp.hook('page:finish', () => window.__tbMotion?.());
 if (typeof MutationObserver !== 'function') return;
 const had = (record, name) => ` ${record.oldValue ?? ''} `.includes(` ${name} `);
 new MutationObserver((records) => {
  if (typeof window.__tbMotion !== 'function') return;
  let fresh = false;
  for (const record of records) {
   if (record.type === 'childList') {
    fresh ||= [...record.addedNodes].some((node) => node.nodeType === 1 && (node.matches('.m') || node.querySelector('.m')));
    continue;
   }
   const el = record.target;
   const now = el.classList;
   if (had(record, 'm-ok') && !now.contains('m-ok') && now.contains('m')) {
    now.add(...MARKS.filter((name) => had(record, name)));
    if (!had(record, 'm-st')) now.remove('m-st');
   } else if (had(record, 'm-i') && !now.contains('m-i') && el.hasAttribute('data-motion-item')) {
    now.add('m-i');
   }
  }
  if (fresh) window.__tbMotion();
 }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
});
