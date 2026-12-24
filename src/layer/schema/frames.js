import { z } from 'zod';
import { imageSchema, navEntrySchema, navListSchema, newTabChoice } from './define.js';
import { blockData } from './manifest.js';
import { BRAND_COLORS } from '../app/utils/brand.js';
import { SOCIAL_NETWORKS } from './frame-render.js';

export { SOCIAL_MARKS, SOCIAL_NETWORKS, addressLines, groupHours, megaColumns, paletteVar, socialLinks, telHref } from './frame-render.js';

// What a site's header and footer hold (docs/manifest.md § Header and footer),
// and the small pure sums <TbSiteHeader> and <TbSiteFooter> draw from. It all
// lives apart from the components so the block definitions, the canvas and
// scripts/check-frames.mjs can read it without Vue.

const on = z.boolean().default(false);
const address = z.string().max(2000).default('');

// Every link here keeps its "Open in a new tab" choice beside it (`to_new_tab`,
// app/utils/new-tab.js); left out, another site opens in a new tab.
const buttonShape = z
 .object({
  label: z.string().max(60).default(''),
  to: address,
  to_new_tab: newTabChoice,
 })
 .default({ label: '', to: '' });

// The site's palette, by Branding's own keys (utils/brand.js): a header or
// footer is only ever coloured from it, so nothing can clash with Branding,
// and it follows when Branding changes. '' means not chosen. `font` is one of
// the brand's two text fonts, and '' leaves the page's.
export const FRAME_COLOR_KEYS = BRAND_COLORS.map((color) => color.key);
const colorKey = z.enum(['', ...FRAME_COLOR_KEYS]).default('');
const frameFont = z.enum(['', 'display', 'body']).default('');

const iconShape = z.object({ on, to: address }).default({ on: false, to: '' });

// Menu and footer link words (FB 1:1 swap): their case and size. Caps only
// ever apply to the bar and the footer's links, never the phone menu, which
// keeps the words as typed.
const linkText = z
 .object({
  case: z.enum(['typed', 'upper']).default('typed'),
  size: z.enum(['s', 'm', 'l']).default('m'),
 })
 .default({ case: 'typed', size: 'm' });
// How the link to the page being looked at is marked.
const currentMark = z.enum(['none', 'faded', 'brand', 'underline']).default('none');
// A logo height in px, or unset for the look's small/medium/large.
const logoPx = z.number().int().min(24).max(96).optional();

export const headerSchema = z.object({
 layout: z.enum(['left', 'center', 'button']).default('left'),
 // Never saved: the studio's hover preview of a phone menu style sets it, to
 // draw the menu open (FB-111).
 showMenu: z.boolean().optional(),
 // Where the menu sits on the bar when the logo is on the left: straight
 // after the logo, in the middle, or on the right beside the buttons.
 menuAt: z.enum(['left', 'center', 'right']).default('left'),
 // What stands for the site at the start of the bar: its logo (a picture,
 // or the site's name where there is none), or a wordmark (the site's name,
 // or `wordmark` when it's set, in the heading font).
 mark: z.enum(['logo', 'wordmark']).default('logo'),
 wordmark: z.string().max(60).default(''),
 logo: imageSchema.default({ src: '', alt: '' }),
 announce: z
  .object({
   on,
   text: z.string().max(200).default(''),
   to: address,
   to_new_tab: newTabChoice,
  })
  .default({ on: false, text: '', to: '' }),
 utility: z
  .object({
   on,
   links: z.array(navEntrySchema).max(6).default([]),
  })
  .default({ on: false, links: [] }),
 menu: navListSchema,
 primary: buttonShape,
 secondary: buttonShape,
 icons: z
  .object({
   search: iconShape,
   account: iconShape,
   cart: iconShape,
   phone: z.object({ on }).default({ on: false }),
   language: z
    .object({
     on,
     to: address,
     label: z.string().max(20).default(''),
    })
    .default({ on: false, to: '', label: '' }),
  })
  .default({
   search: { on: false, to: '' },
   account: { on: false, to: '' },
   cart: { on: false, to: '' },
   phone: { on: false },
   language: { on: false, to: '', label: '' },
  }),
 // How the bar looks, all of it from the site's own colors and fonts, so
 // nothing here can clash with Branding. The defaults are how every header
 // looked before there was a choice.
 look: z
  .object({
   background: z.enum(['light', 'brand', 'dark']).default('light'),
   height: z.enum(['compact', 'regular', 'roomy']).default('regular'),
   edge: z.enum(['none', 'line', 'shadow']).default('line'),
   button: z.enum(['filled', 'outline']).default('filled'),
   logo: z.enum(['small', 'medium', 'large']).default('medium'),
   // Palette colours (FB-123): the bar's background, its words and links, the
   // main button (`buttonInk` its words). Any of them left '' keeps what
   // `background` gives.
   colors: z
    .object({ bg: colorKey, ink: colorKey, button: colorKey, buttonInk: colorKey })
    .default({ bg: '', ink: '', button: '', buttonInk: '' }),
   font: frameFont,
   // Page width keeps to Branding's page width, like the blocks; full runs
   // the bar edge to edge (with the gutter).
   width: z.enum(['page', 'full']).default('page'),
   // The logo's height in px, on wide screens and on phones; unset follows
   // `logo`. The bar grows with it.
   logoPx: z.object({ desk: logoPx, phone: logoPx }).default({}),
   menuText: linkText,
   current: currentMark,
  })
  .default({ background: 'light', height: 'regular', edge: 'line', button: 'filled', logo: 'medium', colors: { bg: '', ink: '', button: '', buttonInk: '' }, font: '', width: 'page', logoPx: {}, menuText: { case: 'typed', size: 'm' }, current: 'none' }),
 // Show the site's social icons (Site details, FB-122) in the bar.
 showSocial: z.boolean().default(false),
 // The visitor's location bar above the header (TIM-98, docs/locations.md):
 // on unless switched off, and only ever drawn for a site with two or more
 // locations.
 locationBar: z.boolean().default(true),
 // The starting look the studio last applied, so it can say what's been
 // changed since and put it back. The site never reads it.
 start: z.string().max(40).default(''),
 sticky: z.enum(['never', 'always', 'up']).default('never'),
 phone: z
  .object({
   // drawer: a white panel from the right over the dimmed page.
   style: z.enum(['accordion', 'drill', 'full', 'drawer']).default('accordion'),
   pins: z
    .object({
     button: on,
     phone: on,
     cart: on,
    })
    .default({ button: false, phone: false, cart: false }),
   // The menu button: the icon alone, or the icon and the word Menu.
   toggle: z.enum(['icon', 'label']).default('label'),
   // Where the main button sits in the open menu.
   buttonAt: z.enum(['top', 'bottom']).default('bottom'),
   // Site details shown in the open menu: phone and email, social icons.
   extras: z.object({ contact: on, social: on }).default({ contact: false, social: false }),
  })
  .default({ style: 'accordion', pins: { button: false, phone: false, cart: false }, toggle: 'label', buttonAt: 'bottom', extras: { contact: false, social: false } }),
});

// Site details' networks (shared/utils/site-details.js in the studio), in the
// order their icons are drawn.

export const footerSchema = z.object({
 // row: every link in one centered row, then the icons and the small print.
 layout: z.enum(['columns', 'centered', 'slim', 'row']).default('columns'),
 // What stands for the site: its name, its logo, or nothing.
 brand: z.enum(['name', 'logo', 'none']).default('name'),
 columns: navListSchema,
 newsletter: z
  .object({
   on,
   headline: z.string().max(160).default(''),
   label: z.string().max(60).default(''),
   to: address,
   to_new_tab: newTabChoice,
   // A form to show here, from the studio's Forms, in place of the button.
   form: z.string().max(64).default(''),
  })
  .default({ on: false, headline: '', label: '', to: '', form: '' }),
 contact: z
  .object({
   hours: on,
   address: on,
   phone: on,
  })
  .default({ hours: false, address: false, phone: false }),
 // Show the site's social icons, from Site details (FB-122). Missing means
 // the footer hasn't been converted yet: it follows `social`, which is its own
 // old list, drawn until convert-blocks folds it into Site details.
 showSocial: z.boolean().optional(),
 look: z
  .object({
   colors: z.object({ bg: colorKey, ink: colorKey }).default({ bg: '', ink: '' }),
   font: frameFont,
   // What sits between the page and the footer.
   edge: z.enum(['none', 'line', 'shadow']).default('none'),
   links: linkText,
   current: currentMark,
   // The social icons' size and color ( is the footer's own).
   social: z.object({ size: z.enum(['small', 'large']).default('small'), color: colorKey }).default({ size: 'small', color: '' }),
   legal: z.enum(['quiet', 'bold']).default('quiet'),
  })
  .default({ colors: { bg: '', ink: '' }, font: '', edge: 'none', links: { case: 'typed', size: 'm' }, current: 'none', social: { size: 'small', color: '' }, legal: 'quiet' }),
 // The footer's own social list, from before Site details had one. Read, never
 // written by the studio any more.
 social: z
  .array(
   z.object({
    network: z.enum(SOCIAL_NETWORKS).default('instagram'),
    to: address,
   }),
  )
  .max(6)
  .default([]),
 legal: z.string().max(300).default(''),
 legal_links: z.array(navEntrySchema).max(4).default([]),
 // One button that stays in the corner of every page as it scrolls: gift
 // cards, book now. It lives with the footer because it's the site's, not a
 // page's, and a site with no footer has none.
 floating: z
  .object({
   on,
   label: z.string().max(40).default(''),
   to: address,
   to_new_tab: newTabChoice,
   // plain: the brand color with a soft shadow; offset: a white edge and a
   // solid block of `color` set behind it ('' is the eyebrow color).
   style: z.enum(['plain', 'offset']).default('plain'),
   color: colorKey,
  })
  .default({ on: false, label: '', to: '', style: 'plain', color: '' }),
});

export const HEADER_DEFAULTS = headerSchema.parse({});
export const FOOTER_DEFAULTS = footerSchema.parse({});

function isObject(value) {
 return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

// ── Menus ──
// Only strings and items of the shape a menu holds, cut to what the schema
// takes: one row past a limit would otherwise lose the whole list to its
// default. The canvas keeps the site's menu through these too. A `layout` of
// 'link' stays, and so do the children under it, so switching a dropdown to a
// link and back loses nothing.
// A link's "Open in a new tab" choice, or left out (undefined) when none was made.
const tabChoice = (value) => (typeof value === 'boolean' ? value : undefined);

// A big menu's feature card and button, or undefined when there's nothing
// in them to draw.
function navFeature(value) {
 if (!isObject(value)) return undefined;
 const image = isObject(value.image) && typeof value.image.src === 'string' ? { src: text(value.image.src, 2000), alt: text(value.image.alt, 300), width: value.image.width, height: value.image.height } : { src: '', alt: '' };
 const feature = { image, heading: text(value.heading, 80), text: text(value.text, 200), to: text(value.to, 2000), to_new_tab: tabChoice(value.to_new_tab) };
 return feature.heading.trim() || feature.image.src ? feature : undefined;
}

function navButton(value) {
 if (!isObject(value)) return undefined;
 const button = { label: text(value.label, 60), to: text(value.to, 2000), to_new_tab: tabChoice(value.to_new_tab) };
 return button.label.trim() ? button : undefined;
}

export function navItem(item, depth) {
 return {
  label: text(item.label, 120),
  kind: ['page', 'external', 'none'].includes(item.kind) ? item.kind : undefined,
  to: text(item.to, 2000),
  to_new_tab: tabChoice(item.to_new_tab),
  layout: ['link', 'dropdown', 'mega'].includes(item.layout) ? item.layout : undefined,
  desc: text(item.desc, 200),
  group: text(item.group, 60),
  children: depth > 0 ? navList(item.children, depth - 1) : [],
  ...(depth > 0 ? { feature: navFeature(item.feature), button: navButton(item.button) } : {}),
 };
}

export function navList(list, depth) {
 return Array.isArray(list)
  ? list
     .filter(isObject)
     .slice(0, 40)
     .map((item) => navItem(item, depth))
  : [];
}

// ── The old shapes ──
// A frame saved before this one has `style` where this has `layout`, and the
// layer reads both until the studio's conversion has run, so a site that
// updates first still draws its header. `layout` is the mark of the new shape,
// and data with it comes back untouched, whatever else it holds.

export function upgradeHeader(data) {
 if (!isObject(data)) return headerSchema.parse({});
 if (typeof data.layout === 'string' || !['style', 'cta', 'bar'].some((key) => key in data)) return data;
 return {
  ...headerSchema.parse({}),
  menu: Array.isArray(data.menu) ? data.menu : [],
  // The words stay even where they weren't showing: the announcement only
  // comes on for the Bar style, and an owner can switch it on later.
  announce: { on: data.style === 'bar', text: text(data.bar, 200), to: '' },
  primary: { label: text(data.cta?.label, 60), to: text(data.cta?.to, 2000) },
 };
}

export function upgradeFooter(data) {
 if (!isObject(data)) return footerSchema.parse({});
 if (typeof data.layout === 'string' || !('style' in data)) return data;
 return {
  ...footerSchema.parse({}),
  layout: data.style === 'slim' ? 'slim' : 'columns',
  columns: Array.isArray(data.columns) ? data.columns : [],
  legal: text(data.legal, 300),
 };
}

// A site with no frame, as header or footer data, so there's one way of
// drawing them.
export function headerFromSite(site) {
 const cta = isObject(site?.cta) ? site.cta : null;
 return {
  ...headerSchema.parse({}),
  menu: navList(site?.nav, 1),
  primary: { label: text(cta?.label, 60), to: cta?.kind === 'none' ? '' : text(cta?.to, 2000) },
 };
}

export function footerFromSite(site) {
 return { ...footerSchema.parse({}), columns: navList(site?.nav, 1) };
}

// What a component draws from stored data of either shape: upgraded, then
// checked field by field as a block's data is, so anything that doesn't fit
// shows its default and the rest stays.
export function headerData(data) {
 return blockData({ schema: headerSchema }, upgradeHeader(data));
}

export function footerData(data) {
 return blockData({ schema: footerSchema }, upgradeFooter(data));
}

