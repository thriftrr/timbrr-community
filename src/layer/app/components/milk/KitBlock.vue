<script setup>
 // MILK's kit (LUCI): the root of every milk_* block. It sets the .milk scope
 // (every --milk-* variable, read from the site's brand where Timbrr has a
 // key), the block's room above and below (Timbrr's Space above / below still
 // win), and, when asked, the gutter wall: background art in both side
 // gutters at 1100px and wider (the design's Home and Art pages).
 //
 // Attributes fall through to the root, so the look classes and the anchor id
 // TbBlockScope hands the block land here. That's why a block's own anchor
 // goes on a span inside (`anchor`), never on the root.
 //
 // The kit's shared CSS primitives are below too, for every block to use:
 // .milk-k-wrap, .milk-k-h, .milk-k-mono, .milk-k-link, .milk-k-tag,
 // .milk-k-hint, .milk-k-sr. A piece drawn outside a block (a drawer teleported to the
 // body) gets the variables from class="milk" on its own outer element.
 const props = defineProps({
  tag: { type: String, default: 'section' },
  // Whether this block can sit on the gutter wall. The page decides whether
  // there is one (its Background art setting, site.backdrop: utils/backdrop.js),
  // so every block between the header and the footer shows it; the header,
  // the footer and full-bleed blocks pass false and stay off it.
  wall: { type: Boolean, default: true },
  anchor: { type: String, default: '' },
  pad: { type: String, default: 'normal' }, // normal | none | top | bottom
 });

 const pad = computed(() => (['none', 'top', 'bottom'].includes(props.pad) ? props.pad : 'normal'));
 const site = useTimbrrSite();
 const backdrop = computed(() => site?.value?.backdrop ?? { on: false, image: '' });
 const walled = computed(() => props.wall && backdrop.value.on);
 const root = ref(null);
 const el = () => root.value?.$el ?? root.value;
 onMounted(() => watch(walled, (on) => (on ? milkWallTrack(el()) : milkWallUntrack(el())), { immediate: true }));
 onBeforeUnmount(() => milkWallUntrack(el()));
 // The kit's drawn lines are masks the CSS fills with the brand's colors.
 // Over them: the page's own picture when it has one, else milk_header's
 // site-wide Wall art (--milk-wall-art on :root); with neither, the lines show.
 const wallStyle = computed(() => {
  if (!walled.value) return undefined;
  const image = backdrop.value.image;
  return {
   '--milk-k-wall-l': milkWallArt('left', 'accent'),
   '--milk-k-wall-l-ink': milkWallArt('left', 'ink'),
   '--milk-k-wall-r': milkWallArt('right', 'accent'),
   '--milk-k-wall-r-ink': milkWallArt('right', 'ink'),
   ...(image ? { '--milk-wall-art': `url("${image.replace(/["\\\n\r]/g, (c) => encodeURIComponent(c))}")` } : {}),
  };
 });
</script>

<template>
 <component :is="tag" ref="root" class="milk milk-k-block" :class="[`milk-k-block--${pad}`, { 'milk-wall': walled }]" :style="wallStyle">
  <span v-if="anchor" :id="anchor" class="milk-k-anchor"></span>
  <template v-if="walled">
   <span class="milk-k-wall milk-k-wall--l" aria-hidden="true"><span class="milk-k-wall__ink"></span><span class="milk-k-wall__label">Background art</span></span>
   <span class="milk-k-wall milk-k-wall--r" aria-hidden="true"><span class="milk-k-wall__ink"></span><span class="milk-k-wall__label">Background art</span></span>
  </template>
  <slot />
 </component>
</template>

<!-- How MILK blocks arrive and answer a pointer: inside Timbrr's block motion. -->
<style src="../../assets/milk-motion.css"></style>

<style>
 /* ── The .milk scope: tokens (SPEC §2.2) ──
    Brand colors are kept here, on the block's root, before a Dark or Brand
    band repaints the --site-* variables for what's inside it (site.css § The
    look of a block): LUCI's red stays red in the footer. */
 .milk {
  --milk-red: var(--site-accent);
  --milk-red-ink: var(--site-accent-ink);
  --milk-red-text: var(--site-eyebrow);
  --milk-red-hover: color-mix(in srgb, var(--site-accent) 84%, #000);
  --milk-paper: #ece6da;
  --milk-paper-ink: #141412;
  --milk-paper-muted: #5e5a52;
  --milk-paper-red: var(--milk-red-hover);
  --milk-paper-deep: #dcd4c4;
  --milk-paper-field: #f6f2ea;
  --milk-tape: #cbbf96;
  --milk-paper-shadow: 0 14px 28px -10px rgba(0, 0, 0, 0.7);
  /* Type follows the brand. Text sizes are steps of --milk-u, one design px
     at the brand Body size (LUCI: 17px, so 1px), so the whole text scale
     moves with Body size. Headings scale with Heading size. */
  --milk-u: calc(var(--site-text-size) / 17);
  --milk-t-label: calc(12 * var(--milk-u));
  --milk-t-small: calc(14 * var(--milk-u));
  --milk-t-body: var(--site-text-size);
  --milk-t-lead: calc(21 * var(--milk-u));
  --milk-t-h3: calc(24px * var(--site-heading-scale));
  --milk-t-h2: calc(clamp(34px, 3.75vw, 48px) * var(--site-heading-scale));
  --milk-t-h1: calc(clamp(44px, 5.625vw, 72px) * var(--site-heading-scale));
  --milk-t-display: calc(clamp(96px, 15.6vw, 200px) * var(--site-heading-scale));
  /* Section spacing follows the brand Section spacing (×). */
  --milk-space: calc(clamp(64px, 8.75vw, 112px) * var(--site-space-scale, 1));
  --milk-gutter: clamp(20px, 6.875vw, 88px);
  --milk-wall-w: clamp(64px, calc((100vw - var(--site-max)) / 2 - 24px), calc((100vw - 1152px) / 2));
 }

 /* ── The page behind the blocks ──
    A MILK page is the wall colour all the way down: between sections (wall
    blocks are see-through), past the end of a short page and under the
    footer. The brand's --site-* variables reach the blocks from .tb-page's
    own style; the head's :root copy can lose to site.css's defaults (#fff),
    so html and body get the design's wall colour here. The platform's
    "Report this site" line under the footer carries on the footer's dark. */
 html:has(.milk-k-block),
 html:has(.milk-k-block) body {
  background: #0d0d0c;
 }

 .tb-page:has(.milk-k-block) {
  background: var(--site-bg);
 }

 .tb-page:has(.milk-footer) > .tb-site-report {
  background: var(--site-dark);
  color: var(--site-muted);
 }

 /* Zero specificity, so a band's own text color (tb-look) wins. */
 :where(.milk) {
  font-family: var(--site-font-body);
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-body);
 }

 @media (max-width: 600px) {
  .milk {
   --milk-gutter: 20px;
  }
 }

 .milk-k-block {
  position: relative;
  margin: 0;
  padding-block: var(--site-space-above, var(--milk-space)) var(--site-space-below, var(--milk-space));
 }

 .milk-k-block--none {
  padding-block: 0;
 }

 .milk-k-block--top {
  padding-bottom: 0;
 }

 .milk-k-block--bottom {
  padding-top: 0;
 }

 .milk-k-anchor {
  position: absolute;
  top: 0;
  left: 0;
  scroll-margin-top: 6rem;
 }

 /* Keyboard focus (SPEC §2.7). */
 .milk :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--milk-red-text);
  outline-offset: 2px;
 }

 /* ── Shared primitives ── */

 /* The page's measure: 1104 wide at 1280, as the frames. */
 .milk-k-wrap {
  width: min(100% - 2 * var(--milk-gutter), var(--site-max));
  margin-inline: auto;
 }

 /* A display heading: Archivo 900 caps, tight. Size it with --milk-t-*. */
 .milk-k-h {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--milk-t-h2);
  line-height: 0.92;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
  overflow-wrap: break-word;
 }

 /* A typed label: Space Mono 700 caps. */
 .milk-k-mono {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.12em;
  text-transform: uppercase;
 }

 /* A typed link with a thick underline ("All art →"). --red underlines red. */
 .milk-k-link {
  display: inline-block;
  padding-bottom: 4px;
  border-bottom: 2px solid var(--site-heading);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.08em;
  line-height: 1.3;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--site-heading);
 }

 .milk-k-link--red {
  border-bottom-color: var(--milk-red);
 }

 .milk-k-link:hover {
  color: var(--milk-red-text);
 }

 /* A stamped tag (KitTag.vue): 1 OF 1, NEW, SOLD, a mood, a filter chip.
    Here, not in KitTag, so pieces that use the classes on their own element
    get them whichever components the page loads. */
 .milk-k-tag {
  display: inline-block;
  padding: 6px 8px 5px;
  border: 1.5px solid transparent;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: calc(11 * var(--milk-u));
  line-height: 1;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
 }

 .milk-k-tag--brand {
  background: var(--milk-red);
  color: var(--milk-red-ink);
 }

 .milk-k-tag--ink {
  background: var(--milk-paper-ink);
  color: var(--milk-paper);
 }

 .milk-k-tag--paper {
  background: var(--milk-paper);
  color: var(--milk-paper-ink);
 }

 .milk-k-tag--line {
  background: transparent;
  border-color: var(--site-border);
  color: var(--site-ink);
 }

 /* What a block says on the canvas when it's missing something. */
 .milk-k-hint {
  margin: 0;
  padding: 14px 16px;
  border: 1px dashed var(--site-border);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.08em;
  color: var(--site-muted);
 }

 .milk-k-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
 }

 /* ── The gutter wall ──
    Two strips in the side gutters, 64px at 1280 and wider on a wider window,
    over the block's content (a scroller runs under the right one, as on Home),
    on every wall block of a page whose Background art is on. The art is one
    drawing as tall as the page (utils/milk-wall.js), so the blocks join up
    into one strip down each side; fixed to the window until measured.
    The drawing is two lines, each a mask filled with a brand color (the thick
    one the brand color, the thin one the text color). A picture
    (--milk-wall-art: the page's own, else milk_header's Wall art) covers them. */
 .milk-k-wall {
  display: none;
 }

 @media (min-width: 1100px) {
  .milk-k-wall {
   display: block;
   position: absolute;
   top: 0;
   bottom: 0;
   z-index: 3;
   width: var(--milk-wall-w);
   overflow: hidden;
   background: var(--site-surface);
   pointer-events: none;
  }

  .milk-k-wall--l {
   left: 0;
   border-right: 1px solid var(--site-border);
  }

  .milk-k-wall--r {
   right: 0;
   border-left: 1px solid var(--site-border);
  }

  .milk-k-wall::before,
  .milk-k-wall__ink,
  .milk-k-wall::after {
   position: absolute;
   inset: 0;
  }

  .milk-k-wall::before,
  .milk-k-wall__ink {
   content: '';
   -webkit-mask-repeat: no-repeat;
   mask-repeat: no-repeat;
   -webkit-mask-size: var(--milk-wall-w) 220vh;
   mask-size: var(--milk-wall-w) 220vh;
   -webkit-mask-position: 0 0;
   mask-position: 0 0;
  }

  .milk-k-wall::before {
   background: var(--milk-red);
   opacity: 0.55;
  }

  .milk-k-wall__ink {
   background: var(--site-ink);
   opacity: 0.25;
  }

  .milk-k-wall--l::before { -webkit-mask-image: var(--milk-k-wall-l); mask-image: var(--milk-k-wall-l); }
  .milk-k-wall--l .milk-k-wall__ink { -webkit-mask-image: var(--milk-k-wall-l-ink); mask-image: var(--milk-k-wall-l-ink); }
  .milk-k-wall--r::before { -webkit-mask-image: var(--milk-k-wall-r); mask-image: var(--milk-k-wall-r); }
  .milk-k-wall--r .milk-k-wall__ink { -webkit-mask-image: var(--milk-k-wall-r-ink); mask-image: var(--milk-k-wall-r-ink); }

  .milk-k-wall::after {
   content: '';
   background-image: var(--milk-wall-art, none);
   background-repeat: no-repeat;
   background-attachment: fixed;
   background-position: center;
   background-size: cover;
  }

  /* Measured (utils/milk-wall.js): the drawing and the picture are as tall as
     the page and each strip shows its own slice, so they run on unbroken from
     section to section. */
  .milk-wall-paged .milk-k-wall::before,
  .milk-wall-paged .milk-k-wall__ink {
   -webkit-mask-size: var(--milk-wall-w) var(--milk-doc-h, 220vh);
   mask-size: var(--milk-wall-w) var(--milk-doc-h, 220vh);
   -webkit-mask-position: 0 calc(-1 * var(--milk-k-top, 0px));
   mask-position: 0 calc(-1 * var(--milk-k-top, 0px));
  }

  .milk-wall-paged .milk-k-wall::after {
   background-attachment: scroll;
   background-size: auto var(--milk-doc-h, 100vh);
   background-position: center calc(-1 * var(--milk-k-top, 0px));
  }

  .milk-k-wall__label {
   position: absolute;
   top: 60px;
   left: 50%;
   z-index: 1;
   padding: 10px 0;
   writing-mode: vertical-rl;
   transform: translateX(-50%);
   background: var(--site-surface);
   font-family: var(--site-font-mono);
   font-weight: 700;
   font-size: calc(11 * var(--milk-u));
   letter-spacing: 0.4em;
   text-transform: uppercase;
   white-space: nowrap;
   color: var(--site-muted);
  }

  /* The label only on the first of a run of wall blocks. */
  .milk-wall + .milk-wall .milk-k-wall__label,
  [data-block-id]:has(> .milk-wall) + [data-block-id]:has(> .milk-wall) .milk-k-wall__label {
   display: none;
  }
 }
</style>
