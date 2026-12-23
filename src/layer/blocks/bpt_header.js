import { z } from 'zod';
import { defineBlock, imageSchema, navItemSchema } from '../schema/define.js';

// Bar Pool Tables: the site's header. Saved once in the Library and placed
// first on every page (the site's own header switched off). On phones it's a
// night-felt bar with the logo, a Call pill and the menu button, which opens
// a full-screen menu: the pages as big rows, two small links, then Ask Randy
// and Call Randy pinned at the bottom. From 900px the pages sit in the bar
// with the phone number and one Ask Randy button.
//
// The cart: a button in the bar with a brass count once something is in it
// (utils/bpt-cart.js). It's a link to the cart page; where script runs it
// opens a drawer from the right instead, with the lines, what the set prices
// come to, a note, and a button on to the cart page, where the order is sent
// to Randy. Nothing is paid on the site.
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
 keywords: ['header', 'menu', 'navigation', 'nav', 'logo', 'phone', 'call', 'ask randy', 'cart', 'order', 'bar pool tables'],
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
  cart_label: text(30, 'Cart'),
  cart_to: link('/cart'),
  drawer_title: text(60, 'Your order'),
  drawer_empty: text(160, 'Your cart is empty.'),
  drawer_empty_link: text(40, 'See the tables'),
  drawer_empty_to: link('/tables'),
  drawer_total: text(60, 'Tables and extras'),
  drawer_note: text(240, 'Delivery is quoted by Randy when he calls. Nothing to pay now.'),
  drawer_button: text(40, 'Review and send'),
  drawer_continue: text(40, 'Keep looking'),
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
  { key: 'cart_label', label: 'Cart button name', widget: 'text', section: 'Cart', placeholder: 'Cart', help: 'Not shown: the button is a drawn cart with a count. Screen readers say it. Leave it empty for no cart button.' },
  { key: 'cart_to', label: 'Cart page', widget: 'text', link: true, format: 'url', section: 'Cart', placeholder: '/cart', help: 'Where the order is reviewed and sent. The cart button goes there when the drawer can’t open.' },
  { key: 'drawer_title', label: 'Drawer title', widget: 'text', section: 'Cart', placeholder: 'Your order' },
  { key: 'drawer_empty', label: 'When the cart is empty', widget: 'text', section: 'Cart', placeholder: 'Your cart is empty.' },
  { key: 'drawer_empty_link', label: 'Empty cart link', widget: 'text', section: 'Cart', placeholder: 'See the tables' },
  { key: 'drawer_empty_to', label: 'Empty cart link goes to', widget: 'text', link: true, format: 'url', section: 'Cart', placeholder: '/tables' },
  { key: 'drawer_total', label: 'Sum label', widget: 'text', section: 'Cart', placeholder: 'Tables and extras', help: 'Beside what the set prices come to.' },
  { key: 'drawer_note', label: 'Note under the sum', widget: 'textarea', section: 'Cart', help: 'Leave it empty for none.' },
  { key: 'drawer_button', label: 'Drawer button', widget: 'text', section: 'Cart', placeholder: 'Review and send', help: 'Goes to the cart page.' },
  { key: 'drawer_continue', label: 'Close link', widget: 'text', section: 'Cart', placeholder: 'Keep looking' },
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
  cart_label: 'Cart',
  cart_to: '/cart',
  drawer_title: 'Your order',
  drawer_empty: 'Your cart is empty.',
  drawer_empty_link: 'See the tables',
  drawer_empty_to: '/tables',
  drawer_total: 'Tables and extras',
  drawer_note: 'Delivery is quoted by Randy when he calls. Nothing to pay now.',
  drawer_button: 'Review and send',
  drawer_continue: 'Keep looking',
 },
 wys: { 'nav.*.label': [], phone_label: [], phone_number: [], ask_label: [], 'extra.*.label': [] },
});
