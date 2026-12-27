// A site's brand (docs/sites.md, "Branding"): the design tokens its blocks
// read, as data. The studio edits and saves it (sites.brand); the site's code
// turns it into --site-* variables and a font link, the same way on a live
// page as on the canvas. The same file lives in the studio at
// src/app/shared/utils/brand.js: change both together.
//
// Everything is checked on the way in and again on the way out, because the
// values end up inside CSS: colors are #rrggbb, numbers are clamped to their
// range, fonts come from the list below or the site's own checked list,
// images are https or site-relative.
// The brand color itself stays sites.accent; it's in BRAND_COLORS for the
// editor, under `accent`.

import { cleanSiteMotion } from '../../schema/motion.js';

export const BRAND_COLORS = [
 { key: 'accent', variable: '--site-accent', label: 'Brand', note: 'Buttons, links and highlights.', fallback: '#2f6b4f' },
 { key: 'accentInk', variable: '--site-accent-ink', label: 'Text on brand', note: 'Picked for contrast unless set.', fallback: '' },
 { key: 'heading', variable: '--site-heading', label: 'Headings', note: 'Titles and big numbers.', fallback: '#3b2a1b' },
 { key: 'ink', variable: '--site-ink', label: 'Text', note: 'Strong body text and labels.', fallback: '#4a3a2b' },
 { key: 'body', variable: '--site-body', label: 'Body copy', note: 'Paragraphs.', fallback: '#6b5a48' },
 { key: 'muted', variable: '--site-muted', label: 'Quiet text', note: 'Captions and small print.', fallback: '#9a8b66' },
 { key: 'eyebrow', variable: '--site-eyebrow', label: 'Eyebrow', note: 'The small line over a heading.', fallback: '#8a6d2f' },
 { key: 'highlight', variable: '--site-highlight', label: 'Highlight', note: 'Small touches: rules, underlines, focus rings, badges. The eyebrow color unless set.', fallback: '#8a6d2f' },
 { key: 'bg', variable: '--site-bg', label: 'Page', note: 'The page background.', fallback: '#ffffff' },
 { key: 'surface', variable: '--site-surface', label: 'Soft band', note: 'Soft sections and cards.', fallback: '#fbf8f0' },
 { key: 'border', variable: '--site-border', label: 'Lines', note: 'Borders and dividers.', fallback: '#efe9da' },
 { key: 'dark', variable: '--site-dark', label: 'Dark band', note: 'Dark sections and the footer.', fallback: '#3b2a1b' },
 { key: 'darkInk', variable: '--site-dark-ink', label: 'Text on dark', note: 'Text on dark sections.', fallback: '#f7f5ec' },
];

// Google Fonts families a site can pick, with the weights to ask for: a
// variable font as a range, a static one as a list. `stack` is what follows
// the family if it doesn't load.
export const BRAND_FONTS = [
 { name: 'Bitter', axis: 'wght@100..900', kind: 'serif' },
 { name: 'Fraunces', axis: 'wght@100..900', kind: 'serif' },
 { name: 'Playfair Display', axis: 'wght@400..900', kind: 'serif' },
 { name: 'Lora', axis: 'wght@400..700', kind: 'serif' },
 { name: 'Roboto Slab', italic: false, axis: 'wght@100..900', kind: 'serif' },
 { name: 'DM Serif Display', axis: 'wght@400', kind: 'serif' },
 { name: 'Public Sans', axis: 'wght@100..900', kind: 'sans' },
 { name: 'Inter', axis: 'wght@100..900', kind: 'sans' },
 { name: 'DM Sans', axis: 'wght@100..1000', kind: 'sans' },
 { name: 'Work Sans', axis: 'wght@100..900', kind: 'sans' },
 { name: 'Source Sans 3', axis: 'wght@200..900', kind: 'sans' },
 { name: 'Nunito Sans', axis: 'wght@200..1000', kind: 'sans' },
 { name: 'Karla', axis: 'wght@200..800', kind: 'sans' },
 { name: 'Manrope', italic: false, axis: 'wght@200..800', kind: 'sans' },
 { name: 'Outfit', italic: false, axis: 'wght@100..900', kind: 'sans' },
 { name: 'Montserrat', axis: 'wght@100..900', kind: 'sans' },
 { name: 'Archivo', axis: 'wght@100..900', kind: 'sans' },
 { name: 'Space Grotesk', italic: false, axis: 'wght@300..700', kind: 'sans' },
 { name: 'Lato', axis: 'wght@400;700;900', kind: 'sans' },
 { name: 'Poppins', axis: 'wght@400;500;600;700;800', kind: 'sans' },
 { name: 'IBM Plex Mono', axis: 'wght@400;500;600', kind: 'mono' },
 { name: 'JetBrains Mono', axis: 'wght@100..800', kind: 'mono' },
 { name: 'DM Mono', axis: 'wght@300;400;500', kind: 'mono' },
 { name: 'Space Mono', axis: 'wght@400;700', kind: 'mono' },
];
const STACKS = { serif: 'Georgia, serif', sans: 'system-ui, sans-serif', mono: 'ui-monospace, monospace' };

// A site's own fonts, beside the list above (brand.customFonts): any Google
// Fonts family the studio checked exists (`source: 'google'`, with the axis
// Google answered for), or a file the site uploaded and holds the license
// for (`source: 'file'`, served by the studio at /media/fonts/…). A name is
// letters, digits and spaces, so it can sit in a CSS string and a URL.
export const BRAND_FONT_LIMITS = { custom: 12, name: 60, bytes: 2 * 1024 * 1024 };
export const BRAND_FONT_FORMATS = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };
const FONT_NAME = /^[A-Za-z0-9][A-Za-z0-9 ]{0,59}$/;
const FONT_AXIS = /^wght@(?:\d{3,4}\.\.\d{3,4}|\d{3}(?:;\d{3}){0,8})$/;
// shortcut: http only for a studio on localhost (development), https anywhere else.
const FONT_SRC = /^(?:https:\/\/[a-z0-9.-]{1,253}(?::\d{1,5})?|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?)\/media\/fonts\/[A-Za-z0-9_-]{16}\.(woff2|woff|ttf|otf)$/;

export function brandFontName(value) {
 const name = String(value ?? '').replace(/\s+/g, ' ').trim();
 return FONT_NAME.test(name) ? name : '';
}

function customFonts(value) {
 const out = [];
 for (const entry of Array.isArray(value) ? value : []) {
  const name = brandFontName(entry?.name);
  if (!name || out.some((font) => font.name === name) || BRAND_FONTS.some((font) => font.name === name)) continue;
  const kind = STACKS[entry.kind] ? entry.kind : 'sans';
  if (entry.source === 'google') {
   const axis = FONT_AXIS.test(String(entry.axis ?? '')) ? entry.axis : '';
   out.push({ name, kind, source: 'google', ...(axis ? { axis } : {}) });
  } else if (entry.source === 'file' && FONT_SRC.test(String(entry.src ?? ''))) {
   out.push({ name, kind, source: 'file', src: entry.src });
  }
  if (out.length >= BRAND_FONT_LIMITS.custom) break;
 }
 return out;
}

// Every font a brand can use: the list, then its own.
export function brandFontList(input) {
 return [...BRAND_FONTS.map((font) => ({ ...font, source: 'google' })), ...customFonts(input?.customFonts)];
}

export const BRAND_FONT_ROLES = [
 { key: 'display', variable: '--site-font-display', label: 'Headings', fallback: 'Bitter' },
 { key: 'body', variable: '--site-font-body', label: 'Body', fallback: 'Public Sans' },
 { key: 'mono', variable: '--site-font-mono', label: 'Labels', fallback: 'IBM Plex Mono' },
];

// Numbers: the range the editor offers, the step, the default (today's look),
// and how the value becomes CSS.
export const BRAND_NUMBERS = [
 { key: 'textSize', group: 'type', label: 'Body size', min: 14, max: 20, step: 0.5, fallback: 16, unit: 'px', variable: '--site-text-size', css: (v) => `${v}px` },
 { key: 'headingScale', group: 'type', label: 'Heading size', min: 0.8, max: 1.4, step: 0.05, fallback: 1, unit: '×', variable: '--site-heading-scale', css: (v) => String(v) },
 { key: 'headingWeight', group: 'type', label: 'Heading weight', min: 400, max: 900, step: 100, fallback: 800, unit: '', variable: '--site-heading-weight', css: (v) => String(v) },
 { key: 'headingTracking', group: 'type', label: 'Heading letter spacing', min: -0.04, max: 0.04, step: 0.005, fallback: -0.01, unit: 'em', variable: '--site-heading-tracking', css: (v) => `${v}em` },
 { key: 'radius', group: 'shape', label: 'Corners', min: 0, max: 32, step: 1, fallback: 12, unit: 'px', variable: '--site-radius', css: (v) => `${v}px` },
 { key: 'controlRadius', group: 'shape', label: 'Button corners', min: 0, max: 30, step: 1, fallback: 9, unit: 'px', variable: '--site-control-radius', css: (v) => (v >= 30 ? '999px' : `${v}px`) },
 { key: 'max', group: 'layout', label: 'Page width', min: 880, max: 1400, step: 20, fallback: 1080, unit: 'px', variable: '--site-max', css: (v) => `${v}px` },
 { key: 'space', group: 'layout', label: 'Section spacing', min: 0.6, max: 1.5, step: 0.05, fallback: 1, unit: '×', variable: '--site-space-scale', css: (v) => String(v) },
];

export const BRAND_SHADOWS = [
 { key: 'none', label: 'None', css: 'none' },
 { key: 'soft', label: 'Soft', css: '0 6px 16px color-mix(in srgb, var(--site-heading) 10%, transparent)' },
 { key: 'strong', label: 'Strong', css: '0 14px 32px color-mix(in srgb, var(--site-heading) 18%, transparent)' },
];

// Buttons: where an arrow sits beside a button's words, and how buttons and
// text links answer a hover, so each site's buttons have a feel of their
// own. Each choice is a set of --site-button-* variables that site.css reads
// (§ Buttons); a variable left out keeps today's look, so Before and Darken
// set none. Only the arrow icon moves sides: a phone or a calendar stays
// before the words. Values are plain lengths and times, never other
// variables, so a Brand or Dark band still repaints what they color.
export const BRAND_BUTTON_ARROWS = [
 { key: 'before', label: 'Before the words', vars: {} },
 { key: 'after', label: 'After the words', vars: { '--site-button-icon-order': '2' } },
];
export const BRAND_BUTTON_HOVERS = [
 { key: 'darken', label: 'Darken', note: 'Dims a touch; the arrow stays put.', vars: {} },
 { key: 'slide', label: 'Slide', note: 'The arrow nudges forward. Nothing else moves.', vars: { '--site-button-filter': 'none', '--site-button-shift': '0.35em' } },
 {
  key: 'spread',
  label: 'Spread',
  note: 'The letters open up and the arrow travels.',
  vars: { '--site-button-filter': 'none', '--site-button-time': '300ms', '--site-button-ease': 'ease-in-out', '--site-button-shift': '0.5em', '--site-button-tracking': '0.035em' },
 },
 {
  key: 'offset',
  label: 'Offset',
  note: 'The button lifts and a hard shadow in the eyebrow color shows under it.',
  vars: { '--site-button-filter': 'none', '--site-button-time': '160ms', '--site-button-lift': '-3px', '--site-button-drop': '5px', '--site-button-shift': '0.25em' },
 },
 {
  key: 'fill',
  label: 'Fill',
  note: 'Color sweeps in from the left; outlines fill solid.',
  vars: { '--site-button-filter': 'none', '--site-button-time': '320ms', '--site-button-ease': 'cubic-bezier(0.65, 0, 0.35, 1)', '--site-button-fill': '100%', '--site-button-shift': '0.3em' },
 },
];

const HEX = /^#[0-9a-f]{6}$/;
const SRC = /^(?:https:\/\/[^\s"'()<>\\]{1,1990}|\/[^\s"'()<>\\]{0,1990})$/;
const ALT_MAX = 300;

function number(value, spec) {
 const n = Number(value);
 if (!Number.isFinite(n)) return undefined;
 const clamped = Math.min(spec.max, Math.max(spec.min, n));
 return Number((Math.round(clamped / spec.step) * spec.step).toFixed(4));
}

function image(value) {
 if (!value || typeof value !== 'object' || !SRC.test(String(value.src ?? ''))) return undefined;
 const out = { src: String(value.src) };
 if (value.alt) out.alt = String(value.alt).slice(0, ALT_MAX);
 if (typeof value.id === 'string' && /^[A-Za-z0-9_-]{16}$/.test(value.id)) out.id = value.id;
 for (const side of ['width', 'height']) {
  const n = Number(value[side]);
  if (Number.isInteger(n) && n >= 1 && n <= 12000) out[side] = n;
 }
 return out;
}

// Only what's valid, nothing else; unknown keys and bad values are dropped,
// so an empty object is the default look. `accent` is never kept here.
export function normalizeBrand(input) {
 const raw = input && typeof input === 'object' ? input : {};
 const out = {};
 const colors = {};
 for (const { key } of BRAND_COLORS) {
  if (key === 'accent') continue;
  const value = String(raw.colors?.[key] ?? '').toLowerCase();
  if (HEX.test(value)) colors[key] = value;
 }
 if (Object.keys(colors).length) out.colors = colors;
 const custom = customFonts(raw.customFonts);
 if (custom.length) out.customFonts = custom;
 const fonts = {};
 for (const { key } of BRAND_FONT_ROLES) {
  const name = raw.fonts?.[key];
  if (BRAND_FONTS.some((font) => font.name === name) || custom.some((font) => font.name === name)) fonts[key] = name;
 }
 if (Object.keys(fonts).length) out.fonts = fonts;
 for (const spec of BRAND_NUMBERS) {
  const value = raw[spec.key] === undefined || raw[spec.key] === '' ? undefined : number(raw[spec.key], spec);
  if (value !== undefined) out[spec.key] = value;
 }
 if (BRAND_SHADOWS.some((shadow) => shadow.key === raw.shadow)) out.shadow = raw.shadow;
 if (BRAND_BUTTON_ARROWS.some((arrow) => arrow.key === raw.buttonArrow)) out.buttonArrow = raw.buttonArrow;
 if (BRAND_BUTTON_HOVERS.some((hover) => hover.key === raw.buttonHover)) out.buttonHover = raw.buttonHover;
 const logo = image(raw.logo);
 if (logo) out.logo = logo;
 const favicon = image(raw.favicon);
 if (favicon) out.favicon = favicon;
 // Motion (docs/motion.md): Intensity and what new sections do. None is Off.
 const motion = cleanSiteMotion(raw.motion);
 if (motion) out.motion = motion;
 return out;
}

function stackOf(name, fallback, list = BRAND_FONTS) {
 const font = list.find((entry) => entry.name === name) ?? BRAND_FONTS.find((entry) => entry.name === fallback);
 return `'${font.name}', ${STACKS[font.kind]}`;
}

// The brand as CSS variables, for a style attribute or a :root rule. Only
// what the brand sets: everything else keeps the stylesheet's default.
export function brandVars(input) {
 const brand = normalizeBrand(input);
 const vars = {};
 for (const { key, variable } of BRAND_COLORS) {
  if (brand.colors?.[key]) vars[variable] = brand.colors[key];
 }
 for (const { key, variable, fallback } of BRAND_FONT_ROLES) {
  if (brand.fonts?.[key]) vars[variable] = stackOf(brand.fonts[key], fallback, brandFontList(brand));
 }
 for (const spec of BRAND_NUMBERS) {
  if (brand[spec.key] !== undefined) vars[spec.variable] = spec.css(brand[spec.key]);
 }
 if (brand.shadow) vars['--site-shadow'] = BRAND_SHADOWS.find((shadow) => shadow.key === brand.shadow).css;
 if (brand.buttonArrow) Object.assign(vars, BRAND_BUTTON_ARROWS.find((arrow) => arrow.key === brand.buttonArrow).vars);
 if (brand.buttonHover) Object.assign(vars, BRAND_BUTTON_HOVERS.find((hover) => hover.key === brand.buttonHover).vars);
 return vars;
}

// The same, as one CSS declaration list.
export function brandCss(input) {
 return Object.entries(brandVars(input))
  .map(([name, value]) => `${name}:${value}`)
  .join(';');
}

// The italic of one of the brand's fonts (the heading font unless asked), for
// a block that sets a phrase in italic: brandFontsHref loads fonts upright
// only. '' for a font with no italic, an uploaded font, or no font at all.
// The weights follow the font's own axis, so the request is one Google
// serves.
export function brandItalicHref(input, role = 'display') {
 const brand = normalizeBrand(input);
 const spec = BRAND_FONT_ROLES.find((entry) => entry.key === role);
 if (!spec) return '';
 const name = brand.fonts?.[role] || spec.fallback;
 const font = brandFontList(brand).find((entry) => entry.name === name);
 if (!font || font.source !== 'google' || font.italic === false) return '';
 const weights = String(font.axis || 'wght@400').replace(/^wght@/, '').split(';').map((w) => `1,${w}`).join(';');
 return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font.name).replace(/%20/g, '+')}:ital,wght@${weights}&display=swap`;
}

// The Google Fonts stylesheet for the brand's own fonts, or '' when it uses
// the defaults (which the site's code already loads) or only uploaded files.
export function brandFontsHref(input) {
 const brand = normalizeBrand(input);
 const list = brandFontList(brand);
 const names = [...new Set(BRAND_FONT_ROLES.map(({ key, fallback }) => (brand.fonts?.[key] !== fallback ? brand.fonts?.[key] : '')).filter(Boolean))];
 const families = names
  .map((name) => list.find((font) => font.name === name))
  .filter((font) => font?.source === 'google')
  .map((font) => `family=${encodeURIComponent(font.name).replace(/%20/g, '+')}${font.axis ? `:${font.axis}` : ''}`);
 return families.length ? `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap` : '';
}

// @font-face rules for the uploaded fonts the brand uses, or ''. One file
// serves every weight, so the browser never fakes a bold over it.
export function brandFontFaces(input) {
 const brand = normalizeBrand(input);
 const used = new Set(Object.values(brand.fonts ?? {}));
 return (brand.customFonts ?? [])
  .filter((font) => font.source === 'file' && used.has(font.name))
  .map((font) => `@font-face{font-family:'${font.name}';src:url('${font.src}') format('${BRAND_FONT_FORMATS[font.src.split('.').pop()]}');font-weight:100 900;font-display:swap}`)
  .join('');
}

// Relative luminance contrast of two #rrggbb colors, 1 to 21.
export function contrastRatio(a, b) {
 const lum = (hex) => {
  const [r, g, bl] = [1, 3, 5].map((i) => {
   const c = parseInt(hex.slice(i, i + 2), 16) / 255;
   return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
 };
 if (!HEX.test(a) || !HEX.test(b)) return 0;
 const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
 return (hi + 0.05) / (lo + 0.05);
}

// ── One color in, the whole palette out (docs/sites.md, "Branding") ───
// The owner picks the brand color; everything else in BRAND_COLORS is a tone
// of its hue, worked out in OKLCH so lightness means the same thing for every
// hue, then checked with contrastRatio() and darkened until it passes WCAG
// 2.2 AA: 4.5:1 for text (7:1 for headings and strong text), 3:1 for a
// button against the page.

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexToOklch(hex) {
 const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
 const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
 const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
 const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
 const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
 const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
 return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, bb), h: Math.atan2(bb, a) };
}

function oklchToRgb(L, C, h) {
 const a = C * Math.cos(h);
 const b = C * Math.sin(h);
 const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
 const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
 const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
 return [
  4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
  -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
  -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
 ];
}

// Chroma is pulled in until the color fits sRGB, so the hue never shifts.
function oklchToHex(L, C, h) {
 let rgb = oklchToRgb(L, C, h);
 while (C > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
  C = Math.max(0, C - 0.004);
  rgb = oklchToRgb(L, C, h);
 }
 return `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const cleanAccent = (value) => {
 const hex = String(value || '').trim().toLowerCase();
 return HEX.test(hex) ? hex : BRAND_COLORS[0].fallback;
};

// A brand color too pale for a button to show against the page comes back as
// the nearest darker one that does (3:1, or `min`). Anything else comes back
// unchanged.
export function nudgeAccent(value, page = '#ffffff', min = 3) {
 const accent = cleanAccent(value);
 let { l, c, h } = hexToOklch(accent);
 let hex = accent;
 while (l > 0.1 && contrastRatio(hex, page) < min) {
  l -= 0.01;
  hex = oklchToHex(l, c, h);
 }
 return hex;
}

// Every BRAND_COLORS key, from the brand color and one other choice: a white
// page or a softly tinted one.
export function deriveBrandColors(value, page = 'white') {
 const accent = cleanAccent(value);
 const { l, c, h } = hexToOklch(accent);
 const tone = (L, C) => oklchToHex(L, Math.min(C, c), h);
 // A text color, darkened until it reads on everything it sits on.
 const readable = (L, C, on, min = 4.5) => {
  let hex = tone(L, C);
  while (L > 0.1 && on.some((bg) => contrastRatio(hex, bg) < min)) {
   L -= 0.02;
   hex = tone(L, C);
  }
  return hex;
 };

 const bg = page === 'tinted' ? tone(0.985, 0.008) : '#ffffff';
 const surface = tone(0.965, 0.014);
 const light = [bg, surface];
 const heading = readable(0.25, 0.045, light, 7);

 return {
  accent,
  accentInk: ['#ffffff', heading, '#000000'].find((ink) => contrastRatio(ink, accent) >= 4.5) || '#000000',
  heading,
  ink: readable(0.33, 0.04, light, 7),
  body: readable(0.45, 0.035, light),
  muted: readable(0.56, 0.03, light),
  eyebrow: readable(Math.min(l, 0.52), 0.12, light),
  highlight: readable(Math.min(l, 0.52), 0.12, light),
  bg,
  surface,
  border: tone(0.915, 0.018),
  dark: heading,
  darkInk: tone(0.96, 0.012),
 };
}

// The colors in a list that could be a brand color, best first as given:
// grays and near-blacks dropped, each made dark enough for a button
// (nudgeAccent), look-alikes collapsed. Takes hexes or { hex } entries: a
// logo's measured palette, or the colors a web page's CSS uses most.
export function accentChoices(list, max = 4) {
 const out = [];
 for (const item of Array.isArray(list) ? list : []) {
  const hex = String(item?.hex ?? item ?? '').trim().toLowerCase();
  if (!HEX.test(hex)) continue;
  const { l, c } = hexToOklch(hex);
  if (c < 0.04 || l < 0.18) continue;
  const choice = nudgeAccent(hex);
  const o = hexToOklch(choice);
  const point = [o.l, o.c * Math.cos(o.h), o.c * Math.sin(o.h)];
  if (out.some((other) => Math.hypot(...other.point.map((v, i) => v - point[i])) < 0.07)) continue;
  out.push({ hex: choice, point });
  if (out.length === max) break;
 }
 return out.map((entry) => entry.hex);
}
