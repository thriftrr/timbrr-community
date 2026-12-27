<script setup>
 // The Orchard Church's kit: the root of every orchard_* block. It sets the
 // .or scope (The Orchard's tokens, read from the site's brand where Timbrr
 // has a key: accent is leaf, dark is evening leaf, surface is crate pine)
 // and holds the primitives the blocks share, one per atom and molecule on the
 // Doop canvas GyAhSEuT57: .or-wrap, .or-sec, .or-eyebrow, .or-h1/h2/h3,
 // .or-em, .or-lead, .or-chip, .or-head, .or-buttons (TbButton in leaf
 // pills), .or-link, .or-st (a service-time row), .or-photo, .or-verse,
 // .or-term and .or-sr. Attributes fall through to the root, so the look
 // classes and the anchor TbBlockScope hands a block land here.
 //
 // Everything here reads the site's brand (utils/brand.js), so another brand
 // restyles every orchard_* block: colors are brand colors or mixes of them,
 // sizes scale from the brand's body size and heading size, corners from its
 // corners, section room from its spacing, shadows from its shadow, and the
 // label lines use its label font. Nothing is the church's own value.
 //
 // The brand loads its heading font upright; the blocks set one phrase of a
 // heading in the italic (.or-em), so the kit asks for that font's italic.
 defineProps({ tag: { type: String, default: 'section' } });
 const site = useTimbrrSite();
 useHead({ link: () => { const href = brandItalicHref(site?.value?.brand); return href ? [{ key: 'orchard-italic', rel: 'stylesheet', href }] : []; } });
</script>

<template>
 <component :is="tag" class="or"><slot /></component>
</template>

<style>
.or {
 /* The Orchard's tokens (Doop names, so the canvas and the code read alike),
    every one from the brand. Leaf is the brand color, evening leaf the dark
    band, honey the highlight; sage is a whisper of the brand color in the
    page, honey-soft a wash of the highlight. */
 --color-ground: var(--site-bg);
 --color-surface: var(--site-surface);
 --color-line: var(--site-border);
 --color-ink: var(--site-heading);
 --color-body: var(--site-body);
 --color-muted: var(--site-muted);
 --color-eyebrow: var(--site-eyebrow);
 --color-leaf: var(--site-accent);
 --color-on-leaf: var(--site-accent-ink);
 --color-leaf-deep: var(--site-dark);
 --color-on-dark: var(--site-dark-ink);
 --color-honey: var(--site-highlight);
 --color-sage: color-mix(in srgb, var(--site-accent) 11%, var(--site-bg));
 --color-honey-soft: color-mix(in srgb, var(--site-highlight) 30%, var(--site-bg));
 /* See-through layers on a dark band: the band's own text color, thinned. */
 --color-veil: color-mix(in srgb, var(--site-dark-ink) 8%, transparent);
 --color-veil-line: color-mix(in srgb, var(--site-dark-ink) 16%, transparent);

 --font-display: var(--site-font-display);
 --font-body: var(--site-font-body);
 --font-label: var(--site-font-mono);

 /* Type: one unit is a pixel at an 18px body (the design's), so every size
    follows the brand's body size; headings also follow its heading size. */
 --or-u: calc(var(--site-text-size) / 18);
 --or-hu: calc(var(--or-u) * var(--site-heading-scale));
 --or-heading-weight: var(--site-heading-weight);
 --or-heading-strong: min(900, calc(var(--site-heading-weight) + 100));
 --or-heading-tracking: var(--site-heading-tracking);

 --text-xs: calc(13 * var(--or-u));
 --text-sm: calc(15 * var(--or-u));
 --text-base: var(--site-text-size);
 --text-lg: calc(21 * var(--or-u));
 --text-h4: calc(24 * var(--or-hu));
 --text-h3: calc(30 * var(--or-hu));
 --text-h2: clamp(calc(32 * var(--or-hu)), calc(4.2vw * var(--site-heading-scale)), calc(44 * var(--or-hu)));
 --text-h1: clamp(calc(40 * var(--or-hu)), calc(5.4vw * var(--site-heading-scale)), calc(60 * var(--or-hu)));
 --text-display: clamp(calc(44 * var(--or-hu)), calc(6vw * var(--site-heading-scale)), calc(68 * var(--or-hu)));

 /* Corners: md is the brand's corners; the rest are in proportion. Pills
    and other control shapes are the brand's button corners. */
 --radius-sm: calc(var(--site-radius) * 0.43);
 --radius-md: var(--site-radius);
 --radius-lg: clamp(calc(var(--site-radius) * 1.43), 2.4vw, calc(var(--site-radius) * 2));
 --radius-pill: var(--site-control-radius);

 --or-wrap: min(var(--site-max), 100% - 2 * var(--or-gutter));
 --or-gutter: clamp(20px, 3vw, 32px);
 --or-space: var(--site-space-scale);
 --or-section: calc(clamp(64px, 9vw, 96px) * var(--or-space));
 --or-lift: var(--site-shadow);
}

.or {
 font-family: var(--font-body);
 font-size: var(--text-base);
 line-height: 1.6;
 color: var(--color-body);
}

/* ── Layout ── */

.or-wrap {
 width: var(--or-wrap);
 margin-inline: auto;
}

.or-sec {
 padding-block: var(--or-section);
}

.or-sec[data-tone='surface'] { background: var(--color-surface); }
.or-sec[data-tone='sage'] { background: var(--color-sage); }
.or-sec[data-tone='dark'] { background: var(--color-leaf-deep); color: var(--color-on-dark); }
.or-sec[data-tone='honey'] { background: var(--color-honey-soft); }

/* A block that follows another of the same plain ground sits closer. */
.or-sec[data-tone='ground'] + .or-sec[data-tone='ground'],
.or-sec[data-tone='ground'] + * .or-sec[data-tone='ground'] {
 padding-top: 0;
}

/* ── Atoms ── */

.or-eyebrow {
 margin: 0;
 display: inline-flex;
 align-items: center;
 gap: 10px;
 font-family: var(--font-label);
 font-size: var(--text-xs);
 font-weight: 600;
 letter-spacing: 0.14em;
 text-transform: uppercase;
 color: var(--color-eyebrow);
}

.or-eyebrow::before {
 content: '';
 width: 22px;
 height: 2px;
 border-radius: 2px;
 background: var(--color-honey);
}

[data-tone='dark'] .or-eyebrow { color: var(--color-honey); }

.or-h1,
.or-h2,
.or-h3 {
 margin: 0;
 font-family: var(--font-display);
 font-weight: var(--or-heading-weight);
 letter-spacing: var(--or-heading-tracking);
 color: var(--color-ink);
 text-wrap: balance;
}

.or-h1 { font-size: var(--text-h1); line-height: 1.05; }
.or-h2 { font-size: var(--text-h2); line-height: 1.1; }
.or-h3 { font-size: var(--text-h4); line-height: 1.2; font-weight: var(--or-heading-strong); letter-spacing: calc(var(--or-heading-tracking) / 2); }

.or-h1 em,
.or-h2 em,
.or-em {
 font-style: italic;
 color: var(--color-leaf);
}

[data-tone='dark'] .or-h1,
[data-tone='dark'] .or-h2,
[data-tone='dark'] .or-h3 { color: var(--color-on-dark); }

[data-tone='dark'] .or-em { color: var(--color-honey); }

.or-lead {
 margin: 0;
 font-size: var(--text-lg);
 line-height: 1.55;
 color: var(--color-body);
 max-width: 40ch;
 text-wrap: pretty;
}

[data-tone='dark'] .or-lead { color: var(--color-on-dark); opacity: 0.9; }

.or-chip {
 display: inline-flex;
 align-items: center;
 gap: 7px;
 min-height: 30px;
 padding: 4px 12px;
 border-radius: var(--radius-pill);
 background: var(--color-sage);
 color: var(--color-leaf-deep);
 font-size: calc(14 * var(--or-u));
 font-weight: 500;
 line-height: 1.3;
}

.or-chips {
 display: flex;
 flex-wrap: wrap;
 gap: 8px;
 margin: 0;
 padding: 0;
 list-style: none;
}

/* Section head (molecule): eyebrow, title with its italic phrase, lead. */
.or-head {
 display: flex;
 flex-direction: column;
 align-items: flex-start;
 gap: 16px;
 max-width: 680px;
}

.or-head[data-align='center'] {
 align-items: center;
 text-align: center;
 margin-inline: auto;
}

.or-head-row {
 display: flex;
 justify-content: space-between;
 align-items: flex-end;
 gap: 32px 48px;
 flex-wrap: wrap;
}

/* Buttons: the shared TbButton, in The Orchard's shapes. Solid is the one
   leaf pill a view leads with; outline is the quiet partner; text is a
   leaf link underlined in honey. */
.or-buttons {
 display: flex;
 flex-wrap: wrap;
 align-items: center;
 gap: 14px;
}

.or-buttons .tb-button,
.or-btn {
 min-height: 50px;
 padding: 0 26px;
 justify-content: center;
 border-radius: var(--radius-pill);
 font-family: var(--font-body);
 font-size: var(--text-sm);
 font-weight: 600;
 letter-spacing: 0.01em;
 white-space: nowrap;
}

.or-buttons .tb-button--solid,
.or-btn--solid {
 background-color: var(--color-leaf);
 border-color: var(--color-leaf);
 color: var(--color-on-leaf);
}

.or-buttons .tb-button--solid:hover,
.or-btn--solid:hover {
 background-color: var(--color-leaf-deep);
 border-color: var(--color-leaf-deep);
}

.or-buttons .tb-button--outline,
.or-btn--outline {
 border-color: var(--color-leaf);
 color: var(--color-leaf);
 background-color: transparent;
}

.or-buttons .tb-button--outline:hover,
.or-btn--outline:hover {
 background-color: var(--color-sage);
}

.or-buttons .tb-button--text,
.or-link {
 min-height: 0;
 padding: 0 0 3px;
 border: 0;
 border-bottom: 2px solid var(--color-honey);
 border-radius: 0;
 color: var(--color-leaf);
 background: none;
 font-weight: 600;
 font-size: var(--text-sm);
 text-decoration: none;
 display: inline-flex;
 align-items: center;
 gap: 8px;
}

.or-buttons .tb-button svg,
.or-link svg {
 width: calc(18 * var(--or-u));
 height: calc(18 * var(--or-u));
}

/* On dark: the solid button turns linen, the outline turns linen. */
[data-tone='dark'] .or-buttons .tb-button--solid {
 background-color: var(--color-ground);
 border-color: var(--color-ground);
 color: var(--color-leaf-deep);
}

[data-tone='dark'] .or-buttons .tb-button--outline {
 border-color: color-mix(in srgb, var(--color-on-dark) 55%, transparent);
 color: var(--color-on-dark);
}

[data-tone='dark'] .or-buttons .tb-button--outline:hover { background-color: var(--color-veil); }
[data-tone='dark'] .or-buttons .tb-button--text,
[data-tone='dark'] .or-link { color: var(--color-on-dark); }

@media (max-width: 640px) {
 .or-buttons { flex-direction: column; align-items: stretch; align-self: stretch; }
 .or-buttons .tb-button--text { align-self: flex-start; }
}

/* Focus: a honey ring everywhere (WCAG 2.4.7, 2.4.11). */
.or :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
 outline: 3px solid var(--color-honey);
 outline-offset: 3px;
}

/* Service-time row (molecule): a round icon, a small label, a value, a note. */
.or-st {
 display: flex;
 gap: 14px;
 align-items: flex-start;
}

.or-st__icon {
 flex: none;
 display: grid;
 place-items: center;
 width: 42px;
 height: 42px;
 border-radius: 50%;
 background: var(--color-sage);
 color: var(--color-leaf);
}

.or-st__icon svg { width: 20px; height: 20px; }

.or-st__text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }

.or-st__label {
 font-family: var(--font-label);
 font-size: calc(12 * var(--or-u));
 font-weight: 600;
 letter-spacing: 0.14em;
 text-transform: uppercase;
 color: var(--color-muted);
}

.or-st__value { font-size: calc(17 * var(--or-u)); font-weight: 600; line-height: 1.35; color: var(--color-ink); }
.or-st__note { font-size: var(--text-sm); color: var(--color-muted); }

[data-tone='dark'] .or-st__icon { background: var(--color-veil); color: var(--color-honey); }
[data-tone='dark'] .or-st__value { color: var(--color-on-dark); }
[data-tone='dark'] .or-st__label,
[data-tone='dark'] .or-st__note { color: var(--color-on-dark); opacity: 0.8; }

/* Rounded photo (atom). */
.or-photo {
 border-radius: var(--radius-lg);
 overflow: hidden;
 background: var(--color-surface);
}

.or-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }

/* Verse (molecule). */
.or-verse { margin: 0; display: flex; flex-direction: column; gap: 14px; }

.or-verse__q {
 margin: 0;
 font-family: var(--font-display);
 font-style: italic;
 font-weight: 400;
 font-size: var(--text-h4);
 line-height: 1.35;
 color: inherit;
 text-wrap: pretty;
}

.or-verse[data-size='lg'] .or-verse__q { font-size: clamp(calc(24 * var(--or-hu)), calc(3vw * var(--site-heading-scale)), calc(32 * var(--or-hu))); line-height: 1.3; }

.or-verse__ref {
 font-family: var(--font-label);
 font-size: var(--text-sm);
 font-weight: 600;
 letter-spacing: 0.08em;
 text-transform: uppercase;
 color: var(--color-leaf);
}

[data-tone='dark'] .or-verse__ref { color: var(--color-honey); }


@media (prefers-reduced-motion: reduce) {
 .or *,
 .or *::before,
 .or *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Term (molecule): a short term and what it means. tile, row or dark. */
.or-term[data-look='tile'],
.or-term[data-look='dark'] {
 display: flex;
 flex-direction: column;
 gap: 10px;
 height: 100%;
 padding: 28px;
 border: 1px solid var(--color-line);
 border-radius: var(--radius-md);
 background: var(--color-ground);
}

.or-term__seed { display: block; width: 36px; height: 36px; margin-bottom: 6px; border-radius: 50% 50% 50% var(--radius-sm); background: var(--color-sage); }
.or-term[data-look='tile'] .or-term__t,
.or-term[data-look='dark'] .or-term__t { margin: 0; font-family: var(--font-display); font-size: var(--text-h4); font-weight: var(--or-heading-strong); line-height: 1.2; color: var(--color-ink); }
.or-term[data-look='tile'] .or-term__d { margin: 0; font-size: calc(16 * var(--or-u)); line-height: 1.6; color: var(--color-body); }

.or-term[data-look='dark'] { border-color: transparent; background: var(--color-leaf-deep); }
.or-term[data-look='dark'] .or-term__seed { background: var(--color-honey); }
.or-term[data-look='dark'] .or-term__t { color: var(--color-on-dark); }
.or-term[data-look='dark'] .or-term__d { margin: 0; font-family: var(--font-display); font-style: italic; font-size: calc(21 * var(--or-hu)); line-height: 1.35; color: var(--color-on-dark); }

.or-term[data-look='row'] { display: flex; flex-direction: column; gap: 2px; padding: 16px 0; border-bottom: 1px solid var(--color-line); }
.or-term[data-look='row'] .or-term__t { font-size: calc(17 * var(--or-u)); font-weight: 600; color: var(--color-ink); }
.or-term[data-look='row'] .or-term__d { font-size: var(--text-sm); color: var(--color-muted); }

.or-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* A button drawn by the site's own chrome (header, panels), not TbButton. */
.or-btn {
 display: inline-flex;
 align-items: center;
 gap: 10px;
 border: 1.5px solid transparent;
 text-decoration: none;
 transition: background-color 0.2s, border-color 0.2s;
}

/* Sections that follow a panel start closer: the panel's bottom room is enough. */
.or-panelsec + .or-sec { padding-top: 0; }
</style>
