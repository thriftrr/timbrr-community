<script setup>
 // Bar Pool Tables' kit: the root of every bpt_* block. It sets the .bpt scope
 // (every --bpt-* variable, read from the site's brand where Timbrr has a key)
 // and holds the CSS primitives the blocks share: .bpt-wrap, .bpt-eb, .bpt-h1,
 // .bpt-h2, .bpt-lede, .bpt-meta, .bpt-btn, .bpt-badge, .bpt-card, .bpt-fig,
 // .bpt-felt, .bpt-sr.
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
</script>

<template>
 <component :is="tag" class="bpt bpt-k" :class="[`bpt-k--${pad}`, { 'bpt-felt': tone === 'felt' }]">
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
  background: var(--bpt-felt);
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

 .bpt-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }
</style>
