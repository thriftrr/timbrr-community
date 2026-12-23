<script setup>
 // Bar Pool Tables' kit: the root of every bpt_* block. It sets the .bpt scope
 // (every --bpt-* variable, read from the site's brand where Timbrr has a key)
 // and holds the CSS primitives the blocks share: .bpt-wrap, .bpt-eb, .bpt-h1,
 // .bpt-h2, .bpt-lede, .bpt-meta, .bpt-btn, .bpt-badge, .bpt-card, .bpt-fig,
 // .bpt-felt, .bpt-sr, and the signature pieces: .bpt-sights (the rail's
 // diamonds), .bpt-head (a section's opening), .bpt-em (the italic phrase),
 // .bpt-ball (a numbered ball), .bpt-tag (a table's number), .bpt-well (a
 // framed photo) and .bpt-more (the quiet link that ends a section).
 //
 // Attributes fall through to the root, so the look classes and the anchor id
 // TbBlockScope hands the block land here.
 //
 // tone="felt" paints the block night felt (the brand's Dark colour) and
 // repaints the --site-* variables for what's inside, so a TbButton in a felt
 // block is the brass one. A block on the page's own ground leaves tone alone
 // and lets Timbrr's Background setting paint it.
 const props = defineProps({
  tag: { type: String, default: 'section' },
  tone: { type: String, default: 'page' }, // page | felt
  pad: { type: String, default: 'normal' }, // normal | none | head
 });
 const tone = computed(() => (props.tone === 'felt' ? 'felt' : 'page'));
 const pad = computed(() => (['none', 'head'].includes(props.pad) ? props.pad : 'normal'));
 // The brand loads its heading font upright only. Bar Pool Tables sets one
 // phrase of a headline in the italic (.bpt-em), so the kit asks for that
 // face itself: one request per page, whichever blocks are on it.
 // ── Motion ──
 // What is inside a bpt block arrives when the block scrolls into view: a
 // block marks its pieces with data-bpt-rise (fade and rise), data-bpt-pop (a
 // ball or a stamp landing), data-bpt-draw (an SVG line drawing itself; the
 // path needs pathLength="1") or data-bpt-grow (a bar growing from the left),
 // and orders them with style="--i: n". The CSS for all four is below.
 //
 // A one-line script in the head marks the page (html.bpt-js) before first
 // paint, so marked pieces start hidden only where script runs and the
 // visitor has not asked for less motion; this root then says when it has
 // been seen (.bpt-in). A failsafe shows everything after four seconds should
 // the page never hydrate. On the studio's canvas nothing is ever hidden.
 const canvas = useCanvas();
 const root = ref(null);
 const seen = ref(Boolean(canvas));
 useHead({ script: [{ key: 'bpt-js', tagPosition: 'head', innerHTML: "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('bpt-js')" }] });
 let watcher = null;
 onMounted(() => {
  const el = root.value?.$el ?? root.value;
  if (canvas || !el || typeof IntersectionObserver === 'undefined') {
   seen.value = true;
   return;
  }
  watcher = new IntersectionObserver(
   (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    seen.value = true;
    watcher?.disconnect();
   },
   { threshold: 0, rootMargin: '0px 0px -10% 0px' },
  );
  watcher.observe(el);
 });
 onBeforeUnmount(() => watcher?.disconnect());
 useHead({ link: [{ key: 'bpt-display-italic', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@1,400..700&display=swap' }] });
</script>

<template>
 <component :is="tag" ref="root" class="bpt bpt-k" :class="[`bpt-k--${pad}`, { 'bpt-felt': tone === 'felt', 'bpt-in': seen }]">
  <slot />
 </component>
</template>

<style>
 /* ── The .bpt scope: tokens ──
    Kept on the block's root, before a Dark or Brand band repaints the
    --site-* variables for what's inside it, so felt green stays felt green. */
 .bpt {
  --bpt-ground: var(--site-bg);
  --bpt-sunk: var(--site-surface);
  --bpt-card: #ffffff;
  --bpt-line: var(--site-border);
  --bpt-line-strong: color-mix(in srgb, var(--site-muted) 62%, var(--site-bg));
  --bpt-heading: var(--site-heading);
  --bpt-ink: var(--site-ink);
  --bpt-body: var(--site-body);
  --bpt-muted: var(--site-muted);
  --bpt-accent: var(--site-accent);
  --bpt-accent-ink: var(--site-accent-ink);
  --bpt-accent-soft: color-mix(in srgb, var(--site-accent) 13%, #ffffff);
  --bpt-felt: var(--site-dark);
  --bpt-felt-raised: color-mix(in srgb, var(--site-dark) 88%, #ffffff);
  --bpt-felt-line: color-mix(in srgb, var(--site-dark) 76%, #ffffff);
  --bpt-felt-ink: var(--site-dark-ink);
  --bpt-felt-muted: color-mix(in srgb, var(--site-dark-ink) 72%, var(--site-dark));
  --bpt-brass: #e3b94f;
  --bpt-brass-ink: #1b1608;
  --bpt-hold: #7a5206;
  --bpt-hold-soft: #f6e7c4;
  --bpt-r-card: var(--site-radius);
  --bpt-r-control: var(--site-control-radius);
  --bpt-r-thumb: min(var(--site-radius), 12px);
  /* Type follows the brand: sizes are steps of one design px at Body 17px. */
  --bpt-u: calc(var(--site-text-size) / 17);
  --bpt-t-xs: calc(13 * var(--bpt-u));
  --bpt-t-sm: calc(15 * var(--bpt-u));
  --bpt-t-base: var(--site-text-size);
  --bpt-t-lg: calc(20 * var(--bpt-u));
  --bpt-t-xl: calc(26px * var(--site-heading-scale));
  --bpt-t-2xl: calc(clamp(32px, 3.4vw, 44px) * var(--site-heading-scale));
  --bpt-t-3xl: calc(clamp(42px, 5.4vw, 68px) * var(--site-heading-scale));
  --bpt-space: calc(clamp(56px, 8vw, 112px) * var(--site-space-scale, 1));
  --bpt-gutter: clamp(20px, 4vw, 40px);
  font-family: var(--site-font-body);
  font-size: var(--bpt-t-base);
  line-height: 1.55;
  color: var(--bpt-body);
 }

 .bpt-k {
  padding-block: var(--site-space-above, var(--bpt-space)) var(--site-space-below, var(--bpt-space));
 }

 .bpt-k--none {
  padding-block: 0;
 }

 /* A page head: tight at the top, closer to what follows. */
 .bpt-k--head {
  padding-block: var(--site-space-above, 28px) var(--site-space-below, 36px);
 }

 /* ── Night felt: the one dark surface ── */
 .bpt-felt {
  /* Cloth under a lamp: a soft pool of light from above, and the faintest
     nap in the weave. */
  background:
   radial-gradient(120% 70% at 50% -12%, color-mix(in srgb, var(--bpt-felt-ink) 11%, transparent), transparent 62%),
   repeating-linear-gradient(118deg, color-mix(in srgb, var(--bpt-felt-ink) 2.2%, transparent) 0 1px, transparent 1px 4px),
   var(--bpt-felt);
  color: var(--bpt-felt-muted);
  --site-accent: var(--bpt-brass);
  --site-accent-ink: var(--bpt-brass-ink);
  --site-eyebrow: var(--bpt-brass);
  --site-heading: var(--bpt-felt-ink);
  --site-ink: var(--bpt-felt-ink);
  --site-body: var(--bpt-felt-muted);
  --site-muted: var(--bpt-felt-muted);
  --site-border: var(--bpt-felt-line);
  --site-bg: var(--bpt-felt);
  --site-surface: var(--bpt-felt-raised);
 }

 /* ── Primitives ── */
 .bpt-wrap {
  width: min(100% - 2 * var(--bpt-gutter), var(--site-max));
  margin-inline: auto;
 }

 .bpt-eb {
  margin: 0;
  font-family: var(--site-font-body);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  line-height: 1.3;
  color: var(--bpt-accent);
 }

 .bpt-felt .bpt-eb {
  color: var(--bpt-brass);
 }

 .bpt-h1,
 .bpt-h2,
 .bpt-h3 {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  color: var(--bpt-heading);
  text-wrap: balance;
 }

 .bpt-h1 {
  font-size: var(--bpt-t-3xl);
  line-height: 1.04;
  letter-spacing: -0.025em;
 }

 .bpt-h2 {
  font-size: var(--bpt-t-2xl);
  line-height: 1.1;
  letter-spacing: -0.02em;
 }

 .bpt-h3 {
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
 }

 .bpt-felt .bpt-h1,
 .bpt-felt .bpt-h2,
 .bpt-felt .bpt-h3 {
  color: var(--bpt-felt-ink);
 }

 .bpt-lede {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.55;
  color: var(--bpt-body);
  max-width: 60ch;
 }

 .bpt-felt .bpt-lede {
  color: var(--bpt-felt-muted);
 }

 /* The 13px label: always uppercase with tracking. */
 .bpt-meta {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.4;
  color: var(--bpt-muted);
 }

 .bpt-felt .bpt-meta {
  color: var(--bpt-felt-muted);
 }

 /* Buttons the kit draws itself (a tel: link, a filter): 52px tall. A button
    with a field of its own is a TbButton. */
 .bpt-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 24px;
  border-radius: var(--bpt-r-control);
  border: 1.5px solid var(--bpt-accent);
  background: var(--bpt-accent);
  color: var(--bpt-accent-ink);
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-base);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
 }

 .bpt-btn--outline {
  background: transparent;
  color: var(--bpt-heading);
  border-color: var(--bpt-line-strong);
 }

 .bpt-btn--brass {
  background: var(--bpt-brass);
  color: var(--bpt-brass-ink);
  border-color: var(--bpt-brass);
 }

 .bpt-btn--ghost {
  background: transparent;
  color: var(--bpt-felt-ink);
  border-color: color-mix(in srgb, var(--bpt-felt-ink) 55%, transparent);
 }

 .bpt-btn--link {
  min-height: 44px;
  padding: 0;
  border-color: transparent;
  background: transparent;
  color: var(--bpt-accent);
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .bpt-btn--wide {
  display: flex;
  width: 100%;
 }

 .bpt-btn:focus-visible,
 .bpt a:focus-visible,
 .bpt button:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--bpt-accent) 55%, #ffffff);
  outline-offset: 2px;
 }

 .bpt-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  padding: 0 12px 0 10px;
  border-radius: 999px;
  background: var(--bpt-accent-soft);
  color: var(--bpt-accent);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1;
  white-space: nowrap;
 }

 .bpt-badge::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
 }

 .bpt-badge--hold {
  background: var(--bpt-hold-soft);
  color: var(--bpt-hold);
 }

 .bpt-badge--sold {
  background: var(--bpt-heading);
  color: var(--bpt-ground);
 }

 .bpt-card {
  background: var(--bpt-card);
  border: 1px solid var(--bpt-line);
  border-radius: var(--bpt-r-card);
 }

 /* A photo with its caption: a 4:3 rounded well. */
 .bpt-fig {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .bpt-fig img,
 .bpt-fig .tb-image {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: block;
  border-radius: var(--bpt-r-card);
  background: var(--bpt-sunk);
 }

 .bpt-fig figcaption {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 .bpt-felt .bpt-fig figcaption {
  color: var(--bpt-felt-muted);
 }

 /* ── Signature pieces ── */

 /* Rail sights: the three diamonds inlaid in a table's rail. They open a
    section and close a band. <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span> */
 .bpt-sights {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  color: var(--bpt-accent);
  line-height: 0;
 }

 .bpt-sights i {
  width: 7px;
  height: 7px;
  background: currentColor;
  transform: rotate(45deg);
  border-radius: 1px;
 }

 .bpt-felt .bpt-sights {
  color: var(--bpt-brass);
 }

 /* A section's opening: sights, eyebrow, heading, a line. Always from the
    left edge; the heading keeps a readable measure. */
 .bpt-head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  max-width: 44rem;
  margin-bottom: clamp(24px, 3vw, 40px);
 }

 .bpt-head .bpt-sights {
  margin-bottom: 6px;
 }

 /* The one phrase of a headline set in the italic. */
 .bpt-em {
  font-family: var(--site-font-display);
  font-style: italic;
  font-weight: 500;
  color: var(--bpt-accent);
  letter-spacing: -0.015em;
 }

 .bpt-felt .bpt-em {
  color: var(--bpt-brass);
 }

 /* A numbered ball: the colour, and the number on its white spot. With
    data-ball="1" to "8" it takes that ball's colour, as on a real rack:
    1 yellow, 2 blue, 3 red, 4 purple, 5 orange, 6 green, 7 maroon, 8 black. */
 .bpt-ball {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: radial-gradient(circle at 34% 28%, color-mix(in srgb, var(--bpt-accent) 78%, #ffffff), var(--bpt-accent) 58%);
 }

 .bpt-ball[data-ball] {
  background:
   radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 34%),
   radial-gradient(circle at 50% 50%, var(--bpt-ball) 55%, color-mix(in srgb, var(--bpt-ball) 70%, #000000) 100%);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.22);
 }

 .bpt-ball[data-ball='1'] { --bpt-ball: #f2c12e; }
 .bpt-ball[data-ball='2'] { --bpt-ball: #1f4fb0; }
 .bpt-ball[data-ball='3'] { --bpt-ball: #cc2b2b; }
 .bpt-ball[data-ball='4'] { --bpt-ball: #5a2d8c; }
 .bpt-ball[data-ball='5'] { --bpt-ball: #ec7424; }
 .bpt-ball[data-ball='6'] { --bpt-ball: #1e7a44; }
 .bpt-ball[data-ball='7'] { --bpt-ball: #7b1e26; }
 .bpt-ball[data-ball='8'] { --bpt-ball: #1a1a1a; }

 .bpt-ball > span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: var(--bpt-card);
  color: var(--bpt-heading);
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1;
 }

 .bpt-felt .bpt-ball:not([data-ball]) {
  background: radial-gradient(circle at 34% 28%, color-mix(in srgb, var(--bpt-brass) 70%, #ffffff), var(--bpt-brass) 58%);
 }

 .bpt-felt .bpt-ball > span {
  background: var(--bpt-felt-ink);
  color: var(--bpt-brass-ink);
 }

 /* A real ball keeps its own colour and a white spot, on felt too. */
 .bpt-felt .bpt-ball[data-ball] > span,
 .bpt-ball[data-ball] > span {
  background: #ffffff;
  color: #141414;
 }

 /* A table's number, as stamped on its tag. */
 .bpt-tag {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--bpt-line-strong);
  border-radius: 6px;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1;
  color: var(--bpt-ink);
  white-space: nowrap;
 }

 .bpt-felt .bpt-tag {
  border-color: var(--bpt-felt-line);
  color: var(--bpt-felt-ink);
 }

 /* A framed photo: a thin mat, like a print on the shop wall. */
 .bpt-well {
  padding: 6px;
  background: var(--bpt-card);
  border: 1px solid var(--bpt-line);
  border-radius: calc(var(--bpt-r-card) + 6px);
 }

 .bpt-well img,
 .bpt-well .tb-image {
  display: block;
  width: 100%;
  border-radius: var(--bpt-r-card);
 }

 .bpt-felt .bpt-well {
  background: var(--bpt-felt-raised);
  border-color: var(--bpt-felt-line);
 }

 /* The quiet link that ends a section: words, a rule that grows, an arrow. */
 .bpt-more {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  letter-spacing: 0.02em;
  color: var(--bpt-accent);
  text-decoration: none;
 }

 /* An arrow, not a dash: a thin shaft with a small open head, drawn as a mask
    so it takes the link's colour and the shaft can lengthen on hover. */
 .bpt-more::after {
  content: '';
  flex: none;
  width: 26px;
  height: 11px;
  background: currentColor;
  -webkit-mask:
   linear-gradient(#000, #000) left center / calc(100% - 1.5px) 1.5px no-repeat,
   url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 7 11'%3E%3Cpath d='M1 1l4.75 4.5L1 10' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") right center / 7px 11px no-repeat;
  mask:
   linear-gradient(#000, #000) left center / calc(100% - 1.5px) 1.5px no-repeat,
   url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 7 11'%3E%3Cpath d='M1 1l4.75 4.5L1 10' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") right center / 7px 11px no-repeat;
  transition: width 0.25s ease;
 }

 .bpt-more:hover::after {
  width: 40px;
 }

 .bpt-felt .bpt-more {
  color: var(--bpt-brass);
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-more::after {
   transition: none;
  }
 }

 /* A link to another site (it opens in a new tab, utils/new-tab.js): the
    external-link mark after its words, in the link's colour, and screen
    readers hear that it opens a new tab. A link that draws its own icon
    keeps it; the quiet section-ending link swaps its arrow for the mark. */
 .bpt a[target='_blank']:not(:has(svg, img)):not(.tb-button--text)::after {
  content: '';
  content: '' / ' (opens in a new tab)';
  display: inline-block;
  flex: none;
  width: 0.9em;
  height: 0.9em;
  margin-left: 0.45em;
  vertical-align: -0.08em;
  background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h6v6'/%3E%3Cpath d='M10 14 21 3'/%3E%3Cpath d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h6v6'/%3E%3Cpath d='M10 14 21 3'/%3E%3Cpath d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/%3E%3C/svg%3E") center / contain no-repeat;
 }

 /* A menu link uses its ::after for the hover underline: an external one
    shows the mark there instead. */
 .bpt a.bpt-hd-link[target='_blank']::after {
  position: static;
  inset: auto;
  transform: none;
  transition: none;
 }

 .bpt a.bpt-more[target='_blank']::after,
 .bpt a.bpt-more[target='_blank']:hover::after {
  width: 14px;
  height: 14px;
  margin-left: 0;
  transition: none;
 }

 /* ── Motion (see the script above) ── */
 .bpt-js .bpt-k:not(.bpt-in) [data-bpt-rise] {
  opacity: 0;
  transform: translateY(22px);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k [data-bpt-rise] {
  transition:
   opacity 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms),
   transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 90ms);
 }

 .bpt-js .bpt-k:not(.bpt-in) [data-bpt-pop] {
  opacity: 0;
  transform: scale(0.55) rotate(-14deg);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k [data-bpt-pop] {
  transition:
   opacity 0.35s ease calc(var(--i, 0) * 110ms + 120ms),
   transform 0.7s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--i, 0) * 110ms + 120ms);
 }

 .bpt-js .bpt-k:not(.bpt-in) [data-bpt-draw] {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: bpt-failsafe-draw 0s 4s forwards;
 }

 .bpt-js .bpt-k [data-bpt-draw] {
  stroke-dasharray: 1;
  transition: stroke-dashoffset 1.3s cubic-bezier(0.5, 0, 0.2, 1) calc(var(--i, 0) * 140ms + 100ms);
 }

 .bpt-js .bpt-k:not(.bpt-in) [data-bpt-grow] {
  transform: scaleX(0);
  animation: bpt-failsafe 0s 4s forwards;
 }

 .bpt-js .bpt-k [data-bpt-grow] {
  transform-origin: left center;
  transition: transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 120ms + 150ms);
 }

 /* The rail's sights land one after another, wherever they are. */
 .bpt-js .bpt-k:not(.bpt-in) .bpt-sights i {
  opacity: 0;
  transform: rotate(45deg) scale(0);
  animation: bpt-failsafe-sight 0s 4s forwards;
 }

 .bpt-js .bpt-k .bpt-sights i {
  transition:
   opacity 0.3s ease,
   transform 0.5s cubic-bezier(0.3, 1.6, 0.5, 1);
 }

 .bpt-js .bpt-k .bpt-sights i:nth-child(2) {
  transition-delay: 0.12s;
 }

 .bpt-js .bpt-k .bpt-sights i:nth-child(3) {
  transition-delay: 0.24s;
 }

 @keyframes bpt-failsafe {
  to {
   opacity: 1;
   transform: none;
  }
 }

 @keyframes bpt-failsafe-draw {
  to {
   stroke-dashoffset: 0;
  }
 }

 @keyframes bpt-failsafe-sight {
  to {
   opacity: 1;
   transform: rotate(45deg);
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-k [data-bpt-rise],
  .bpt-k [data-bpt-pop],
  .bpt-k [data-bpt-draw],
  .bpt-k [data-bpt-grow],
  .bpt-k .bpt-sights i {
   transition: none;
  }
 }

 .bpt-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }
</style>
