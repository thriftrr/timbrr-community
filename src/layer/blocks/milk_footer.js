import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): the site's footer, saved once in the Library and placed last on
// every page (the site's own footer switched off). Four columns of links (a
// column's name can be a link too, like the header's Wear, Art, Sound), a
// framed "Pay me direct" box with the Venmo handle, a huge LUCI cut by its
// line height, and a line of small print. It sits on the Dark background.
const text = (max, value) => z.string().max(max).default(value);
const link = (value) => z.string().max(2000).default(value);
const linkRow = z.object({ label: text(60, ''), to: link('') });

export default defineBlock({
 type: 'milk_footer',
 label: 'LUCI footer',
 description: 'Link columns, Pay me direct, the huge LUCI and the small print',
 category: 'layout',
 icon: 'site_footer',
 owner: 'MILK',
 keywords: ['footer', 'links', 'venmo', 'pay', 'luci', 'milk'],
 without: ['divider'],
 schema: z.object({
  columns: z
   .array(z.object({ eyebrow: text(40, 'Column'), to: link(''), links: z.array(linkRow).max(10).default([]) }))
   .max(5)
   .default([]),
  pay_eyebrow: text(40, 'Pay me direct'),
  handle: text(60, ''),
  pay_text: text(300, ''),
  pay_links: z.array(linkRow).max(4).default([]),
  wordmark: text(20, 'LUCI'),
  small_left: text(120, ''),
  small_right: text(120, ''),
 }),
 fields: [
  {
   key: 'columns',
   label: 'Link columns',
   widget: 'items',
   itemLabel: 'eyebrow',
   max: 5,
   subfields: [
    { key: 'eyebrow', label: 'Name', widget: 'text', inline: true },
    { key: 'to', label: 'Name goes to', widget: 'text', link: true, format: 'url', help: 'Makes the name a link, like the header\'s Wear, Art and Sound. Empty: just a name.' },
    {
     key: 'links',
     label: 'Links',
     widget: 'items',
     itemLabel: 'label',
     max: 10,
     subfields: [
      { key: 'label', label: 'Label', widget: 'text', inline: true },
      { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url' },
     ],
    },
   ],
  },
  { key: 'pay_eyebrow', label: 'Box name', widget: 'text', inline: true },
  { key: 'handle', label: 'Venmo line', widget: 'text', inline: true, placeholder: 'Venmo @luci' },
  { key: 'pay_text', label: 'Box words', widget: 'textarea', inline: true },
  {
   key: 'pay_links',
   label: 'Box links',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url', help: 'An address, or mailto: for email.' },
   ],
  },
  { key: 'wordmark', label: 'Big word', widget: 'text', inline: true },
  { key: 'small_left', label: 'Small print, left', widget: 'text', inline: true },
  { key: 'small_right', label: 'Small print, right', widget: 'text', inline: true },
 ],
 defaults: {
  columns: [
   {
    eyebrow: 'Wear',
    to: '/wear',
    links: [
     { label: 'T-shirts & Hoodies', to: '/wear' },
     { label: 'One-off Clothing', to: '/wear/one-offs' },
     { label: 'Stickers', to: '/wear/stickers' },
    ],
   },
   {
    eyebrow: 'Art',
    to: '/art',
    links: [
     { label: 'Originals', to: '/art#originals' },
     { label: 'Prints', to: '/art#prints' },
     { label: 'Commissions', to: '/studio/brief?need=Commissioned%20painting#brief' },
    ],
   },
   {
    eyebrow: 'Sound',
    to: '/beats',
    links: [
     { label: 'Beats & Instrumentals', to: '/beats' },
     { label: 'Recording, Mixing & Mastering', to: '/studio' },
     { label: "Let's make something", to: '/studio/brief' },
    ],
   },
   {
    eyebrow: 'More',
    links: [
     { label: 'MILK', to: '/milk' },
     { label: 'News & Events', to: '/news' },
     { label: 'Purpose', to: '/purpose' },
    ],
   },
  ],
  pay_eyebrow: 'Pay me direct',
  handle: 'Venmo @luci-[handle]',
  pay_text: 'No card forms. No middlemen. You order, you pay me, I make the thing and get it to you.',
  pay_links: [
   { label: 'Instagram', to: 'https://instagram.com/' },
   { label: 'Email', to: 'mailto:' },
  ],
  wordmark: 'LUCI',
  small_left: '© 2026 LUCI. Made by hand.',
  small_right: 'Ships from [city] · Pick up local',
  background: 'dark',
 },
 wys: {
  'columns.*.eyebrow': [],
  'columns.*.links.*.label': [],
  pay_eyebrow: [],
  handle: [],
  pay_text: [],
  'pay_links.*.label': [],
  wordmark: [],
  small_left: [],
  small_right: [],
 },
});
