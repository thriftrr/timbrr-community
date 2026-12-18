import { z } from 'zod';
import { defineBlock, imageSchema, richTextSchema } from '../schema/define.js';

// MILK (LUCI): the site's header, its full-screen menu and the bag drawer, in
// one block that's saved once in the Library and placed first on every page
// (the site's own header switched off). The bar is ☰ MENU, the quick links
// (Wear · Art · Sound), the — LUCI — wordmark, Start a project and the bag
// with its count. An optional red strip above it shows on the paths listed.
// The menu is the site's groups in two columns with a Next up / Pay me direct
// column; the drawer lists what's in the visitor's bag (app/utils/milk-bag.js)
// and goes on to Send order.
const text = (max, value) => z.string().max(max).default(value);
const link = (value) => z.string().max(2000).default(value);
// label_short: the words on phones (empty: the label).
const linkRow = z.object({ label: text(60, ''), label_short: text(60, ''), to: link('') });

const doc = (...parts) => ({ type: 'doc', content: [{ type: 'paragraph', content: parts.map(([words, bold]) => ({ type: 'text', text: words, ...(bold ? { marks: [{ type: 'bold' }] } : {}) })) }] });

export default defineBlock({
 type: 'milk_header',
 label: 'LUCI header',
 description: 'The bar, the full-screen menu and the bag drawer',
 category: 'layout',
 icon: 'site_header',
 owner: 'MILK',
 keywords: ['header', 'menu', 'navigation', 'nav', 'bag', 'stash', 'cart', 'drawer', 'announcement', 'luci', 'milk'],
 without: ['divider'],
 schema: z.object({
  wordmark: text(40, 'LUCI'),
  home_to: link('/'),
  announce_on: z.boolean().default(true),
  announce: text(120, 'Booking open · January studio sessions'),
  announce_short: text(120, ''),
  announce_to: link('/studio'),
  announce_paths: z.array(z.string().max(200)).max(30).default(['/', '/studio']),
  quick: z
   .array(z.object({ label: text(30, 'Link'), to: link(''), match: z.array(z.string().max(200)).max(8).default([]) }))
   .max(5)
   .default([]),
  cta_label: text(40, 'Work with me'),
  menu_cta_label: text(40, "Let's make something"),
  cta_to: link('/studio/brief'),
  bag_label: text(30, 'Stash'),
  bag_to: link('/stash'),
  menu_label: text(30, 'Menu'),
  close_label: text(30, 'Close'),
  groups: z
   .array(
    z.object({
     eyebrow: text(40, 'Group'),
     note: text(80, ''),
     column: z.enum(['1', '2']).default('1'),
     inline: z.boolean().default(false),
     links: z.array(linkRow).max(10).default([]),
    }),
   )
   .max(8)
   .default([]),
  next: z
   .object({ eyebrow: text(40, ''), date: text(40, ''), title: text(80, ''), meta: text(80, ''), link_label: text(40, ''), to: link('') })
   .default({ eyebrow: '', date: '', title: '', meta: '', link_label: '', to: '' }),
  pay: z.object({ eyebrow: text(40, ''), handle: text(60, ''), text: text(300, '') }).default({ eyebrow: '', handle: '', text: '' }),
  social: z.array(linkRow).max(4).default([]),
  drawer_title: text(40, 'Your stash'),
  drawer_one_note: text(300, ''),
  drawer_subtotal: text(30, 'Subtotal'),
  drawer_note: richTextSchema.default(''),
  drawer_send: text(40, "I'm ready"),
  drawer_keep: text(40, 'Keep digging'),
  drawer_empty: text(120, 'Nothing in here yet. Go grab something.'),
  drawer_empty_label: text(40, 'See the clothes'),
  drawer_empty_to: link('/wear'),
  wall_art: imageSchema.default({ src: '', alt: '' }),
 }),
 fields: [
  { key: 'wordmark', label: 'Wordmark', widget: 'text', inline: true, placeholder: 'LUCI' },
  { key: 'home_to', label: 'Wordmark goes to', widget: 'text', link: true, format: 'url', placeholder: '/' },
  { key: 'announce_on', label: 'Announcement strip', widget: 'switch', help: 'The red line above the bar.' },
  { key: 'announce', label: 'Announcement', widget: 'text', inline: true, when: { announce_on: true } },
  { key: 'announce_short', label: 'Announcement on phones', widget: 'text', inline: true, when: { announce_on: true }, help: 'Shorter words for small screens. Empty: the words above.' },
  { key: 'announce_to', label: 'Announcement goes to', widget: 'text', link: true, format: 'url', when: { announce_on: true } },
  { key: 'announce_paths', label: 'Show it on', widget: 'tags', placeholder: '/studio', when: { announce_on: true }, help: 'The pages it shows on, by path (/ is the home page). Empty: every page.' },
  {
   key: 'quick',
   label: 'Quick links',
   widget: 'items',
   itemLabel: 'label',
   max: 5,
   help: 'Beside the menu button on wide screens. Underlined red on their pages.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url' },
    { key: 'match', label: 'Current on', widget: 'tags', placeholder: '/wear', help: 'The pages it is underlined on, by exact path (empty: its own page). End one with /* for the pages under it too, as /wear/*.' },
   ],
  },
  { key: 'cta_label', label: 'Header link label', widget: 'text', inline: true, placeholder: 'Work with me' },
  { key: 'menu_cta_label', label: 'Menu button label', widget: 'text', inline: true, placeholder: "Let's make something", help: 'The big button at the foot of the menu. Empty: the header link label.' },
  { key: 'cta_to', label: 'Header link and menu button go to', widget: 'text', link: true, format: 'url' },
  { key: 'bag_label', label: 'Bag button label', widget: 'text', inline: true, placeholder: 'Stash', help: 'Beside the bag icon. Screen readers hear it with the count: "Stash, 2 things".' },
  { key: 'bag_to', label: 'Stash page', widget: 'text', link: true, format: 'url', placeholder: '/stash', help: 'The drawer button goes here, and the bag button without JavaScript.' },
  { key: 'menu_label', label: 'Menu label', widget: 'text', inline: true },
  { key: 'close_label', label: 'Close label', widget: 'text', inline: true },
  {
   key: 'groups',
   label: 'Menu groups',
   widget: 'items',
   itemLabel: 'eyebrow',
   max: 8,
   subfields: [
    { key: 'eyebrow', label: 'Name', widget: 'text', inline: true },
    { key: 'note', label: 'Note', widget: 'text', inline: true, help: 'Small, after the name, on wide screens. Leave it empty for none.' },
    {
     key: 'column',
     label: 'Column',
     widget: 'buttons',
     options: [
      { label: 'First', value: '1' },
      { label: 'Second', value: '2' },
     ],
    },
    { key: 'inline', label: 'Links on one line on phones', widget: 'switch' },
    {
     key: 'links',
     label: 'Links',
     widget: 'items',
     itemLabel: 'label',
     max: 10,
     subfields: [
      { key: 'label', label: 'Label', widget: 'textarea', inline: true, help: 'A line break here (Enter) holds on wide screens, where it says; phones wrap on their own.' },
      { key: 'label_short', label: 'Label on phones', widget: 'text', inline: true, help: 'Shorter words for small screens. Empty: the label above.' },
      { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url' },
     ],
    },
   ],
  },
  {
   key: 'next',
   label: 'Next up',
   widget: 'group',
   help: 'The event in the menu’s side column. Leave the title empty for none.',
   subfields: [
    { key: 'eyebrow', label: 'Name', widget: 'text', inline: true },
    { key: 'date', label: 'Date', widget: 'text', inline: true },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'meta', label: 'Where and when', widget: 'text', inline: true },
    { key: 'link_label', label: 'Link label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url' },
   ],
  },
  {
   key: 'pay',
   label: 'Pay me direct',
   widget: 'group',
   subfields: [
    { key: 'eyebrow', label: 'Name', widget: 'text', inline: true },
    { key: 'handle', label: 'Venmo handle', widget: 'text', inline: true, placeholder: '@luci' },
    { key: 'text', label: 'Words', widget: 'textarea', inline: true },
   ],
  },
  {
   key: 'social',
   label: 'Social links',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'label_short', label: 'Label on phones', widget: 'text', inline: true, help: 'The menu’s bottom line on small screens. Empty: the label above.' },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, format: 'url', help: 'An address, or mailto: for email.' },
   ],
  },
  { key: 'drawer_title', label: 'Bag drawer title', widget: 'text', inline: true },
  { key: 'drawer_one_note', label: '1 of 1 note', widget: 'textarea', inline: true, help: 'Shows when the bag holds a 1 of 1. [name] is its short name (the Item block’s Short name), else its name.' },
  { key: 'drawer_subtotal', label: 'Subtotal label', widget: 'text', inline: true },
  { key: 'drawer_note', label: 'Note under the subtotal', widget: 'html', inline: true },
  { key: 'drawer_send', label: 'Drawer button label (goes to the bag page)', widget: 'text', inline: true },
  { key: 'drawer_keep', label: 'Drawer close label', widget: 'text', inline: true },
  { key: 'drawer_empty', label: 'Empty bag line', widget: 'text', inline: true },
  { key: 'drawer_empty_label', label: 'Empty bag link label', widget: 'text', inline: true },
  { key: 'drawer_empty_to', label: 'Empty bag link goes to', widget: 'text', link: true, format: 'url' },
  { key: 'wall_art', label: 'Wall art', widget: 'image', help: 'The side-gutter art on pages whose Background art is on (Page settings), unless the page picks its own picture. Empty: two drawn lines in the brand colors.' },
 ],
 defaults: {
  wordmark: 'LUCI',
  home_to: '/',
  announce_on: true,
  announce: 'Booking open · January studio sessions',
  announce_short: '',
  announce_to: '/studio',
  announce_paths: ['/', '/studio'],
  quick: [
   { label: 'Wear', to: '/wear', match: ['/wear', '/wear/one-offs', '/wear/stickers'] },
   { label: 'Art', to: '/art', match: ['/art'] },
   { label: 'Sound', to: '/beats', match: ['/beats', '/studio'] },
  ],
  cta_label: 'Work with me',
  menu_cta_label: "Let's make something",
  cta_to: '/studio/brief',
  bag_label: 'Stash',
  bag_to: '/stash',
  menu_label: 'Menu',
  close_label: 'Close',
  groups: [
   {
    eyebrow: 'Wear',
    note: '',
    column: '1',
    inline: false,
    links: [
     { label: 'T-shirts & Hoodies', to: '/wear' },
     { label: 'One-off Clothing', to: '/wear/one-offs' },
     { label: 'Stickers', to: '/wear/stickers' },
    ],
   },
   { eyebrow: 'Art', note: "· added: it's on your home sketch", column: '1', inline: false, links: [{ label: 'Original Artwork & Prints', to: '/art' }] },
   {
    eyebrow: 'Sound',
    note: '',
    column: '2',
    inline: false,
    links: [
     { label: 'Beats & Instrumentals', to: '/beats' },
     { label: 'Recording, Mixing & Mastering', to: '/studio' },
    ],
   },
   {
    eyebrow: 'More',
    note: '',
    column: '2',
    inline: true,
    links: [
     { label: 'MILK', to: '/milk' },
     { label: 'News & Events', to: '/news' },
     { label: 'Purpose', to: '/purpose' },
    ],
   },
  ],
  next: { eyebrow: 'Next up', date: 'Sat · Jan 17', title: 'Live painting + set', meta: '[Venue] · 9pm', link_label: 'Details →', to: '/news' },
  pay: { eyebrow: 'Pay me direct', handle: '@luci-[handle]', text: 'No card forms. No middlemen. Order here, pay me on Venmo, I get it to you.' },
  social: [
   { label: 'Instagram', to: 'https://instagram.com/' },
   { label: 'Email me', to: 'mailto:' },
  ],
  drawer_title: 'Your stash',
  drawer_one_note: "The [name] is a 1 of 1. Send the order and I'll hold it for you for 48 hours while you pay.",
  drawer_subtotal: 'Subtotal',
  drawer_note: doc(["Shipping or pickup next. You'll pay Micah directly by Venmo after you send the order. "], ['No card forms.', true]),
  drawer_send: "I'm ready",
  drawer_keep: 'Keep digging',
  drawer_empty: 'Nothing in here yet. Go grab something.',
  drawer_empty_label: 'See the clothes',
  drawer_empty_to: '/wear',
  wall_art: { src: '', alt: '' },
 },
 wys: {
  wordmark: [],
  announce: [],
  announce_short: [],
  'quick.*.label': [],
  cta_label: [],
  menu_cta_label: [],
  bag_label: [],
  menu_label: [],
  close_label: [],
  'groups.*.eyebrow': [],
  'groups.*.note': [],
  'groups.*.links.*.label': [],
  'groups.*.links.*.label_short': [],
  'next.eyebrow': [],
  'next.date': [],
  'next.title': [],
  'next.meta': [],
  'next.link_label': [],
  'pay.eyebrow': [],
  'pay.handle': [],
  'pay.text': [],
  'social.*.label': [],
  'social.*.label_short': [],
  drawer_title: [],
  drawer_one_note: [],
  drawer_subtotal: [],
  drawer_note: ['bold', 'italic', 'link'],
  drawer_send: [],
  drawer_keep: [],
  drawer_empty: [],
  drawer_empty_label: [],
 },
});
