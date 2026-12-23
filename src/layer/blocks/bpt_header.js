import { z } from 'zod';
import { defineBlock, imageSchema, navItemSchema } from '../schema/define.js';

// Bar Pool Tables: the site's header. Saved once in the Library and placed
// first on every page (the site's own header switched off). On phones it's a
// night-felt bar with the logo, a Call pill and the menu button, which opens
// a full-screen menu: the pages as big rows, two small links, then Ask Randy
// and Call Randy pinned at the bottom. From 900px the pages sit in the bar
// with the phone number and one Ask Randy button.
const text = (max, value) => z.string().max(max).default(value);
const link = (value) => z.string().max(2000).default(value);
const page = (label, to) => ({ label, kind: 'page', to });

export default defineBlock({
 type: 'bpt_header',
 label: 'Bar Pool Tables header',
 description: 'The felt bar, the phone menu, Call Randy and Ask Randy',
 category: 'layout',
 icon: 'site_header',
 owner: 'Bar Pool Tables',
 keywords: ['header', 'menu', 'navigation', 'nav', 'logo', 'phone', 'call', 'ask randy', 'bar pool tables'],
 without: ['divider'],
 schema: z.object({
  logo: imageSchema.default({ src: '', alt: '' }),
  logo_to: link('/'),
  nav: z.array(navItemSchema).max(8).default([]),
  phone_label: text(30, 'Call Randy'),
  phone_number: text(30, '(847) 372-8477'),
  phone_to: link('tel:+18473728477'),
  ask_label: text(30, 'Ask Randy'),
  ask_to: link('/contact'),
  extra: z.array(navItemSchema).max(4).default([]),
  sticky: z.boolean().default(true),
 }),
 fields: [
  { key: 'logo', label: 'Logo', widget: 'image', help: 'Drawn 46px tall on phones and 58px on wide screens. Empty: the site’s name in words.' },
  { key: 'logo_to', label: 'Logo goes to', widget: 'text', link: true, format: 'url', placeholder: '/' },
  { key: 'nav', label: 'Pages', widget: 'nav', max: 8, help: 'In the bar on wide screens and as the big rows of the phone menu. One level: links under a link are not drawn. A link’s description, when it has one, shows as a small tag in the phone menu ("12 available").' },
  { key: 'phone_label', label: 'Call button label', widget: 'text', inline: true, placeholder: 'Call Randy', help: 'The pill in the bar on phones and the second button of the menu.' },
  { key: 'phone_number', label: 'Phone number shown', widget: 'text', inline: true, placeholder: '(847) 372-8477', help: 'In the bar on wide screens.' },
  { key: 'phone_to', label: 'Phone link', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18473728477', help: 'tel: and the number with its country code, no spaces.' },
  { key: 'ask_label', label: 'Ask button label', widget: 'text', inline: true, placeholder: 'Ask Randy' },
  { key: 'ask_to', label: 'Ask button goes to', widget: 'text', link: true, format: 'url', placeholder: '/contact' },
  { key: 'extra', label: 'Small menu links', widget: 'nav', max: 4, help: 'Under the pages in the phone menu.' },
  { key: 'sticky', label: 'Stick to the top', widget: 'switch', help: 'The bar stays at the top of the screen as the page scrolls.' },
 ],
 defaults: {
  logo: { src: '', alt: '' },
  logo_to: '/',
  nav: [
   page('Tables for sale', '/tables'),
   page('Sold tables', '/sold'),
   page('How we restore', '/restoration'),
   page('Delivery & fit', '/delivery'),
   page('Reviews', '/reviews'),
   page('About', '/about'),
  ],
  phone_label: 'Call Randy',
  phone_number: '(847) 372-8477',
  phone_to: 'tel:+18473728477',
  ask_label: 'Ask Randy',
  ask_to: '/contact',
  extra: [page('Service your table', '/contact?reason=service'), page('Sell your table', '/contact?reason=sell')],
  sticky: true,
 },
 wys: { 'nav.*.label': [], phone_label: [], phone_number: [], ask_label: [], 'extra.*.label': [] },
});
