<script setup>
 // Lake Julian Trout Farm's kit: the root of every lj_* block. It sets the
 // .lj scope (the farm's tokens, every one read from the site's brand) and
 // holds the primitives the blocks share: .lj-wrap, .lj-sec (with a tone:
 // paper, soft or spring), .lj-eyebrow, .lj-h1/h2/h3, .lj-em (the italic
 // phrase), .lj-lead, .lj-script (a handwritten note), .lj-chip, .lj-tag (a
 // paper catch tag), .lj-buttons (TbButton in trout pills), .lj-link,
 // .lj-photo, .lj-icon-tile, .lj-status (the open-now dot) and .lj-wave.
 // Attributes fall through to the root, so the look classes and the anchor
 // TbBlockScope hands a block land here.
 //
 // The look: spring water and a rainbow trout. The brand color is the trout's
 // stripe, the dark band is deep spring water, the highlight is the brass of
 // an old reel. Paper has a whisper of grain. Headings set one phrase in the
 // display font's italic, so the kit asks for that italic, and the
 // handwritten notes use Caveat.
 defineProps({
  tag: { type: String, default: 'section' },
  tone: { type: String, default: '' },
 });
 const site = useTimbrrSite();
 useHead({
  link: () => {
   const italic = brandItalicHref(site?.value?.brand);
   return [
    ...(italic ? [{ key: 'lj-italic', rel: 'stylesheet', href: italic }] : []),
    { key: 'lj-script', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap' },
   ];
  },
 });
</script>

<template>
 <component :is="tag" class="lj" :data-tone="tone || undefined"><slot /></component>
</template>

<style>
.lj {
 /* Ground and ink, from the brand. */
 --lj-paper: var(--site-bg);
 --lj-soft: var(--site-surface);
 --lj-line: var(--site-border);
 --lj-heading: var(--site-heading);
 --lj-ink: var(--site-ink);
 --lj-body: var(--site-body);
 --lj-muted: var(--site-muted);
 --lj-eyebrow: var(--site-eyebrow);
 --lj-trout: var(--site-accent);
 --lj-on-trout: var(--site-accent-ink);
 --lj-spring: var(--site-dark);
 --lj-on-spring: var(--site-dark-ink);
 --lj-brass: var(--site-highlight);
 /* Mixes: the trout's pink belly, a pale stripe for words on spring water,
    clear shallows, and see-through layers on the dark band. */
 --lj-blush: color-mix(in srgb, var(--site-accent) 12%, var(--site-bg));
 --lj-trout-pale: color-mix(in srgb, var(--site-accent) 45%, var(--site-dark-ink));
 --lj-shallows: color-mix(in srgb, var(--site-dark) 10%, var(--site-bg));
 --lj-spring-2: color-mix(in srgb, var(--site-dark) 86%, var(--site-dark-ink));
 --lj-veil: color-mix(in srgb, var(--site-dark-ink) 9%, transparent);
 --lj-veil-line: color-mix(in srgb, var(--site-dark-ink) 18%, transparent);

 --lj-font-display: var(--site-font-display);
 --lj-font-body: var(--site-font-body);
 --lj-font-label: var(--site-font-body);
 --lj-font-script: 'Caveat', 'Bradley Hand', cursive;

 /* Type: one unit is a pixel at a 17px body; headings follow the heading size. */
 --lj-u: calc(var(--site-text-size) / 17);
 --lj-hu: calc(var(--lj-u) * var(--site-heading-scale));
 --lj-heading-weight: var(--site-heading-weight);
 --lj-heading-tracking: var(--site-heading-tracking);
 --lj-text-xs: calc(12.5 * var(--lj-u));
 --lj-text-sm: calc(15 * var(--lj-u));
 --lj-text-base: var(--site-text-size);
 --lj-text-lg: calc(19 * var(--lj-u));
 --lj-text-h3: calc(23 * var(--lj-hu));
 --lj-text-h2: clamp(calc(30 * var(--lj-hu)), calc(4.2vw * var(--site-heading-scale)), calc(50 * var(--lj-hu)));
 --lj-text-h1: clamp(calc(40 * var(--lj-hu)), calc(6.4vw * var(--site-heading-scale)), calc(76 * var(--lj-hu)));

 /* Corners: md is the brand's; the rest in proportion. Pills are the brand's button corners. */
 --lj-r-sm: max(4px, calc(var(--site-radius) * 0.5));
 --lj-r-md: var(--site-radius);
 --lj-r-lg: calc(var(--site-radius) * 1.5);
 --lj-r-pill: var(--site-control-radius);

 --lj-gutter: clamp(20px, 4vw, 40px);
 --lj-wrap: min(var(--site-max), 100% - 2 * var(--lj-gutter));
 --lj-space: var(--site-space-scale);
 --lj-section: calc(clamp(64px, 9vw, 112px) * var(--lj-space));
 --lj-lift: var(--site-shadow, 0 1px 2px color-mix(in srgb, var(--site-dark) 8%, transparent), 0 14px 34px -14px color-mix(in srgb, var(--site-dark) 30%, transparent));
 --lj-ease: cubic-bezier(0.2, 0.7, 0.2, 1);

 font-family: var(--lj-font-body);
 font-size: var(--lj-text-base);
 line-height: 1.6;
 color: var(--lj-body);
 position: relative;
}

.lj *,
.lj *::before,
.lj *::after { box-sizing: border-box; }

/* ── Grounds ── */
.lj[data-tone='paper'] { background: var(--lj-paper); }
.lj[data-tone='soft'] { background: var(--lj-soft); }
.lj[data-tone='spring'] { background: var(--lj-spring); color: var(--lj-on-spring); }

/* Paper grain: a whisper of texture on the light grounds. */
.lj[data-tone='paper']::before,
.lj[data-tone='soft']::before {
 content: '';
 position: absolute;
 inset: 0;
 pointer-events: none;
 opacity: 0.045;
 background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

/* Ripples on spring water: faint rings drifting in the corner. */
.lj[data-tone='spring']::before {
 content: '';
 position: absolute;
 inset: 0;
 pointer-events: none;
 background:
  radial-gradient(circle at 88% 18%, transparent 0 70px, var(--lj-veil) 71px 72px, transparent 73px 120px, var(--lj-veil) 121px 122px, transparent 123px 180px, var(--lj-veil) 181px 182px, transparent 183px),
  radial-gradient(circle at 8% 92%, transparent 0 50px, var(--lj-veil) 51px 52px, transparent 53px 96px, var(--lj-veil) 97px 98px, transparent 99px);
 opacity: 0.9;
}

.lj > * { position: relative; }

/* ── Layout ── */
.lj-wrap { width: var(--lj-wrap); margin-inline: auto; }
.lj-sec { padding-block: var(--lj-section); }
.lj-sec[data-room='tight'] { padding-block: calc(var(--lj-section) * 0.55); }
.lj-sec[data-room='none'] { padding-block: 0; }

/* ── Type ── */
.lj-eyebrow {
 margin: 0;
 display: inline-flex;
 align-items: center;
 gap: 12px;
 font-family: var(--lj-font-label);
 font-size: var(--lj-text-xs);
 font-weight: 700;
 line-height: 1.2;
 letter-spacing: 0.18em;
 text-transform: uppercase;
 color: var(--lj-eyebrow);
}

.lj-eyebrow::before {
 content: '';
 flex: none;
 width: 28px;
 height: 2px;
 border-radius: 2px;
 background: currentColor;
}

[data-tone='spring'] .lj-eyebrow,
.lj-on-photo .lj-eyebrow { color: var(--lj-trout-pale); }

.lj-h1,
.lj-h2,
.lj-h3 {
 margin: 0;
 font-family: var(--lj-font-display);
 font-weight: var(--lj-heading-weight);
 letter-spacing: var(--lj-heading-tracking);
 color: var(--lj-heading);
 text-wrap: balance;
 font-variation-settings: 'opsz' 144;
}

.lj-h1 { font-size: var(--lj-text-h1); line-height: 1.02; }
.lj-h2 { font-size: var(--lj-text-h2); line-height: 1.06; }
.lj-h3 { font-size: var(--lj-text-h3); line-height: 1.2; }

.lj-em,
.lj-h1 em,
.lj-h2 em {
 font-style: italic;
 font-weight: var(--lj-heading-weight);
 color: var(--lj-trout);
}

[data-tone='spring'] :is(.lj-h1, .lj-h2, .lj-h3),
.lj-on-photo :is(.lj-h1, .lj-h2, .lj-h3) { color: var(--lj-on-spring); }

[data-tone='spring'] .lj-em,
.lj-on-photo .lj-em { color: var(--lj-trout-pale); }

.lj-lead {
 margin: 0;
 font-size: var(--lj-text-lg);
 line-height: 1.6;
 color: var(--lj-body);
 max-width: 46ch;
 text-wrap: pretty;
}

[data-tone='spring'] .lj-lead,
.lj-on-photo .lj-lead { color: color-mix(in srgb, var(--lj-on-spring) 88%, transparent); }

.lj-script {
 font-family: var(--lj-font-script);
 font-weight: 500;
 font-size: calc(26 * var(--lj-u));
 line-height: 1.15;
 color: var(--lj-trout);
}

[data-tone='spring'] .lj-script { color: var(--lj-trout-pale); }

/* Section head. */
.lj-head {
 display: flex;
 flex-direction: column;
 align-items: flex-start;
 gap: 18px;
 max-width: 760px;
}

.lj-head[data-align='center'] { align-items: center; text-align: center; margin-inline: auto; }
.lj-head[data-align='center'] .lj-lead { margin-inline: auto; }

.lj-head-row {
 display: flex;
 justify-content: space-between;
 align-items: flex-end;
 gap: 24px 48px;
 flex-wrap: wrap;
}

/* ── Buttons: TbButton in trout pills. Solid leads; outline is the partner;
   text is a trout link with a brass underline. ── */
.lj-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }

.lj-buttons .tb-button,
.lj-btn {
 min-height: 52px;
 padding: 0 26px;
 justify-content: center;
 border-radius: var(--lj-r-pill);
 font-family: var(--lj-font-body);
 font-size: var(--lj-text-sm);
 font-weight: 600;
 letter-spacing: 0.005em;
 white-space: nowrap;
}

.lj-buttons .tb-button--solid,
.lj-btn--trout {
 background-color: var(--lj-trout);
 border-color: var(--lj-trout);
 color: var(--lj-on-trout);
 box-shadow: 0 10px 24px -12px color-mix(in srgb, var(--lj-trout) 80%, transparent);
}

.lj-buttons .tb-button--solid:hover,
.lj-btn--trout:hover {
 background-color: color-mix(in srgb, var(--lj-trout) 86%, black);
 border-color: color-mix(in srgb, var(--lj-trout) 86%, black);
}

.lj-buttons .tb-button--outline,
.lj-btn--outline {
 border-color: color-mix(in srgb, var(--lj-heading) 40%, transparent);
 color: var(--lj-heading);
 background-color: transparent;
}

.lj-buttons .tb-button--outline:hover,
.lj-btn--outline:hover { border-color: var(--lj-heading); background-color: color-mix(in srgb, var(--lj-heading) 6%, transparent); }

.lj-buttons .tb-button--text,
.lj-link {
 min-height: 0;
 padding: 0 0 3px;
 border: 0;
 border-bottom: 2px solid color-mix(in srgb, var(--lj-trout) 45%, transparent);
 border-radius: 0;
 background: none;
 color: var(--lj-trout);
 font-weight: 600;
 font-size: var(--lj-text-sm);
 text-decoration: none;
 display: inline-flex;
 align-items: center;
 gap: 8px;
 transition: border-color 0.2s, gap 0.2s var(--lj-ease);
}

.lj-link:hover { border-bottom-color: var(--lj-trout); gap: 12px; }

/* On spring water and photos: solid stays trout; outline turns to the light ink. */
:is([data-tone='spring'], .lj-on-photo) .lj-buttons .tb-button--outline,
:is([data-tone='spring'], .lj-on-photo) .lj-btn--outline {
 border-color: color-mix(in srgb, var(--lj-on-spring) 60%, transparent);
 color: var(--lj-on-spring);
}

:is([data-tone='spring'], .lj-on-photo) .lj-buttons .tb-button--outline:hover,
:is([data-tone='spring'], .lj-on-photo) .lj-btn--outline:hover { border-color: var(--lj-on-spring); background-color: var(--lj-veil); }

:is([data-tone='spring'], .lj-on-photo) :is(.lj-buttons .tb-button--text, .lj-link) { color: var(--lj-on-spring); border-bottom-color: var(--lj-trout-pale); }

.lj-btn {
 display: inline-flex;
 align-items: center;
 gap: 10px;
 border: 1.5px solid transparent;
 text-decoration: none;
 cursor: pointer;
 transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

.lj-btn svg { flex: none; }

@media (max-width: 640px) {
 .lj-buttons { flex-direction: column; align-items: stretch; align-self: stretch; }
 .lj-buttons .tb-button--text { align-self: flex-start; }
}

/* Focus: a brass ring everywhere (WCAG 2.4.7). */
.lj :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
 outline: 3px solid var(--lj-brass);
 outline-offset: 3px;
}

/* ── Atoms ── */
.lj-chip {
 display: inline-flex;
 align-items: center;
 gap: 8px;
 min-height: 32px;
 padding: 5px 14px 5px 10px;
 border-radius: var(--lj-r-pill);
 background: var(--lj-blush);
 color: var(--lj-heading);
 font-size: calc(14 * var(--lj-u));
 font-weight: 500;
 line-height: 1.25;
}

.lj-chip .lj-icon { color: var(--lj-trout); }
.lj-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }

:is([data-tone='spring'], .lj-on-photo) .lj-chip { background: var(--lj-veil); color: var(--lj-on-spring); backdrop-filter: blur(6px); }
:is([data-tone='spring'], .lj-on-photo) .lj-chip .lj-icon { color: var(--lj-trout-pale); }

/* A paper catch tag: a small label with a punched hole, as tied to a creel. */
.lj-tag {
 display: inline-flex;
 align-items: center;
 gap: 8px;
 padding: 6px 12px 6px 22px;
 border-radius: var(--lj-r-sm);
 background: var(--lj-paper);
 color: var(--lj-heading);
 font-size: var(--lj-text-xs);
 font-weight: 700;
 letter-spacing: 0.08em;
 text-transform: uppercase;
 line-height: 1.2;
 position: relative;
 box-shadow: 0 1px 0 var(--lj-line), 0 6px 14px -8px color-mix(in srgb, var(--lj-spring) 40%, transparent);
}

.lj-tag::before {
 content: '';
 position: absolute;
 left: 9px;
 top: 50%;
 width: 6px;
 height: 6px;
 margin-top: -3px;
 border-radius: 50%;
 background: var(--lj-soft);
 box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--lj-heading) 30%, transparent);
}

.lj-tag[data-tone='trout'] { background: var(--lj-trout); color: var(--lj-on-trout); }
.lj-tag[data-tone='trout']::before { background: color-mix(in srgb, var(--lj-trout) 70%, black); box-shadow: none; }

.lj-icon-tile {
 flex: none;
 display: grid;
 place-items: center;
 width: 48px;
 height: 48px;
 border-radius: var(--lj-r-md);
 background: var(--lj-blush);
 color: var(--lj-trout);
}

[data-tone='spring'] .lj-icon-tile { background: var(--lj-veil); color: var(--lj-trout-pale); }

.lj-photo {
 border-radius: var(--lj-r-lg);
 overflow: hidden;
 background: var(--lj-soft);
 isolation: isolate;
}

.lj-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }

/* The open-now dot: green and breathing while open, brass while waiting. */
.lj-status { display: inline-flex; align-items: center; gap: 10px; }

.lj-status__dot {
 flex: none;
 position: relative;
 width: 9px;
 height: 9px;
 border-radius: 50%;
 background: var(--lj-brass);
}

.lj-status[data-tone='go'] .lj-status__dot { background: #3fb87a; }
.lj-status[data-tone='go'] .lj-status__dot::after {
 content: '';
 position: absolute;
 inset: -4px;
 border-radius: 50%;
 border: 2px solid #3fb87a;
 opacity: 0;
 animation: lj-breathe 2.4s var(--lj-ease) infinite;
}

@keyframes lj-breathe {
 0% { transform: scale(0.5); opacity: 0.8; }
 100% { transform: scale(1.6); opacity: 0; }
}

/* The water line at a section's foot. */
.lj-wave {
 position: absolute;
 left: 0;
 right: 0;
 bottom: -1px;
 height: clamp(28px, 4vw, 56px);
 pointer-events: none;
 z-index: 2;
}

.lj-wave svg { display: block; width: 100%; height: 100%; }
.lj-wave--flip { transform: scaleX(-1); }
.lj-wave[data-to='paper'] { --lj-wave: var(--lj-paper); }
.lj-wave[data-to='soft'] { --lj-wave: var(--lj-soft); }
.lj-wave[data-to='spring'] { --lj-wave: var(--lj-spring); }
.lj-wave__back { fill: var(--lj-wave); opacity: 0.45; }
.lj-wave__front { fill: var(--lj-wave); }

.lj-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* Scrollbars, in the brand: a trout thumb on a soft track. */
.lj-scroll {
 scrollbar-width: thin;
 scrollbar-color: var(--lj-trout) color-mix(in srgb, var(--lj-heading) 10%, transparent);
}

.lj-scroll::-webkit-scrollbar { height: 8px; width: 8px; }
.lj-scroll::-webkit-scrollbar-track { background: color-mix(in srgb, var(--lj-heading) 10%, transparent); border-radius: 99px; margin-inline: var(--lj-gutter); }
.lj-scroll::-webkit-scrollbar-thumb { background: var(--lj-trout); border-radius: 99px; }
.lj-scroll::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--lj-trout) 85%, black); }

@media (prefers-reduced-motion: reduce) {
 .lj *,
 .lj *::before,
 .lj *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; }
}
</style>
