import { z } from 'zod';
import { collectionSourceSchema, defineBlock, imageSchema, richText, richTextSchema } from '../schema/define.js';
import { MILK_PRODUCT_ITEM_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';
import { MILK_ART_KINDS, MILK_ART_TONES } from '../app/utils/milk-art.js';

// MILK (LUCI): a product's page. The photos (a big one and every photo as a thumbnail
// in order, a click shows one big; a swipe carousel on a phone), the tags, name and
// price (a size can carry its own),
// a typed spec table, the 1-of-1 hold note, sizes when it comes in sizes,
// Grab one (through the kit's bag; off while it's sold, on hold, or has
// no price yet), how it gets to you, and under a rule
// the story of the piece. On a phone a bar with the price and Grab one
// sticks to the bottom once the main button is out of view.
const ART_KINDS = MILK_ART_KINDS.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }));
const ART_TONES = [
 { label: 'Dark', value: 'wall' },
 { label: 'Paper', value: 'paper' },
 { label: 'Red', value: 'red' },
];
const KINDS = [
 { label: 'One-off clothing', value: 'oneoff' },
 { label: 'Tee', value: 'tee' },
 { label: 'Hoodie', value: 'hoodie' },
 { label: 'Original painting', value: 'original' },
 { label: 'Print', value: 'print' },
 { label: 'Sticker', value: 'sticker' },
 { label: 'Other', value: 'other' },
];
const TAG_TONES = [
 { label: 'Red', value: 'brand' },
 { label: 'Outline', value: 'line' },
 { label: 'Ink', value: 'ink' },
 { label: 'Paper', value: 'paper' },
];
const photo = (art_kind, art_tone, art_caption, art_print = '') => ({ image: { src: '', alt: '' }, art_kind, art_tone, art_caption, art_print });
const bold = (text) => ({ type: 'text', text, marks: [{ type: 'bold' }] });
const plain = (text) => ({ type: 'text', text });

export default defineBlock({
 type: 'milk_item',
 label: 'Item',
 description: 'A product page: photos, price, details, sizes and Grab one',
 category: 'common',
 icon: 'gallery',
 owner: 'MILK',
 has_items: true,
 keywords: ['product', 'item', 'shop', 'buy', 'add to bag', 'grab one', 'one of one', 'jacket', 'hoodie', 'sizes', 'gallery'],
 presets: [
  {
   key: 'entry',
   label: 'Product page design (Wear or Art)',
   description: 'Draws the entry the page is for: photos, price, sizes, details, story',
   data: { from: 'entry', entry_slug: '{slug}', source: milkSourceDefault('wear', MILK_PRODUCT_ITEM_KEYS) },
  },
  {
   key: 'entry-art',
   label: 'Art page design (originals and prints)',
   description: 'From an Art entry, with a print’s own delivery rows and story heading',
   data: {
    from: 'entry',
    entry_slug: '{slug}',
    source: milkSourceDefault('art', MILK_PRODUCT_ITEM_KEYS),
    print_delivery: [
     { label: 'Ship', text: 'Printed to order, about 10 days. Packed flat by me, USPS with tracking. Added to your Venmo total.' },
     { label: 'Pick up', text: 'Free in [neighborhood]. I’ll message you a time.' },
     { label: 'Pay', text: 'Send the order, then Venmo the total with your order number in the note.' },
    ],
    print_story_title: 'Why this one’s a print',
   },
  },
  {
   key: 'tee',
   label: 'Tee or hoodie',
   description: 'A printed piece in sizes: Grab one waits for a size',
   data: {
    product_id: 'luci-hoodie',
    crumbs: [
     { label: 'Wear', to: '/wear' },
     { label: 'T-shirts & Hoodies', to: '/wear' },
     { label: 'LUCI Hoodie', to: '' },
    ],
    gallery: [
     photo('hoodie', 'paper', 'PHOTO · hoodie, front', 'LUCI'),
     photo('hoodie', 'paper', 'PHOTO · hoodie, back'),
     photo('painting', 'wall', 'PHOTO · print, close'),
     photo('portrait', 'wall', 'PHOTO · on a person, for fit'),
     photo('studio', 'paper', 'PHOTO · inside label + tag'),
    ],
    tags: [{ text: 'Heavyweight', tone: 'line' }],
    name: 'LUCI Hoodie',
    price: 65,
    price_label: '',
    kind: 'hoodie',
    add_label: 'Grab one',
    one: false,
    sold: false,
    hold: false,
    hold_text: "On hold for someone · back up in 48 hours if they don't pay",
    short_name: 'hoodie',
    fit_short: '',
    color: 'Black',
    specs: [
     { label: 'Fit', value: '[Micah: how it fits, true to size or roomy]' },
     { label: 'Base', value: '[Blank brand], heavyweight, black' },
     { label: 'Print', value: '[How it’s printed] · Wash cold, inside out.' },
    ],
    one_note: richText(''),
    sizes: ['S', 'M', 'L', 'XL', '2XL'].map((label) => ({ label, out: false })),
    story_eyebrow: 'The story',
    story_title: 'Why this one exists',
    story: richText('[Micah: what LUCI on a hoodie means to you, in a line or two.]', '[Where the design came from. What you were listening to when you drew it.]'),
    story_small: '[How many in this run, and whether it comes back.]',
    back_label: 'Back to T-shirts & Hoodies',
    back_to: '/wear',
   },
  },
 ],
 schema: z.object({
  // Typed here, or an entry of the Wear or Art collection: in that
  // collection's page design `entry_slug` is {slug} (the studio fills in each
  // entry's), and the photos, price, sizes, details and story are the
  // entry's. The buttons, delivery rows and hold words stay typed here.
  from: z.enum(['typed', 'entry']).default('typed'),
  entry_slug: z.string().max(200).default(''),
  // From an entry, the button's words follow its Status (Grab it, Grab one);
  // off, the Button words typed here win.
  add_label_from_state: z.boolean().default(true),
  // From an entry: the small print while it’s sold, and a print’s own words
  // (one Art page design draws originals and prints). Empty: the words below.
  sold_small: z.string().max(160).default('Sold. It stays up so you can see what I make.'),
  print_small: z.string().max(160).default(''),
  print_delivery: z
   .array(z.object({ label: z.string().max(20).default(''), text: z.string().max(200).default('') }))
   .max(4)
   .default([]),
  print_story_title: z.string().max(120).default(''),
  source: collectionSourceSchema,
  ship_size: z.enum(['', 'small', 'medium', 'large', 'none']).default(''),
  product_id: z
   .string()
   .max(80)
   .regex(/^$|^[a-z0-9][a-z0-9-]*$/)
   .default(''),
  crumbs: z
   .array(z.object({ label: z.string().max(60).default(''), to: z.string().max(2000).default('') }))
   .max(5)
   .default([]),
  gallery: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     art_kind: z.enum(MILK_ART_KINDS).default('hoodie'),
     art_tone: z.enum(MILK_ART_TONES).default('paper'),
     art_caption: z.string().max(120).default(''),
     art_caption_short: z.string().max(120).default(''),
     art_print: z.string().max(40).default(''),
    }),
   )
   .max(5)
   .default([]),
  tags: z
   .array(z.object({ text: z.string().max(30).default(''), tone: z.enum(['brand', 'line', 'ink', 'paper']).default('line') }))
   .max(4)
   .default([]),
  name: z.string().max(80).default(''),
  price: z.number().min(0).max(100000).default(0),
  price_label: z.string().max(30).default(''),
  kind: z.enum(['oneoff', 'tee', 'hoodie', 'original', 'print', 'sticker', 'other']).default('oneoff'),
  one: z.boolean().default(false),
  sold: z.boolean().default(false),
  hold: z.boolean().default(false),
  hold_text: z.string().max(160).default("On hold for someone · back up in 48 hours if they don't pay"),
  short_name: z.string().max(40).default(''),
  fit_short: z.string().max(30).default(''),
  color: z.string().max(30).default(''),
  specs: z
   .array(z.object({ label: z.string().max(20).default(''), value: z.string().max(160).default(''), label_short: z.string().max(20).default(''), value_short: z.string().max(160).default('') }))
   .max(8)
   .default([]),
  one_note: richTextSchema.default(richText('')),
  sizes: z
   .array(z.object({ label: z.string().max(12).default(''), out: z.boolean().default(false), price: z.number().min(0).max(100000).default(0) }))
   .max(8)
   .default([]),
  add_label: z.string().max(30).default('Grab one'),
  added_label: z.string().max(30).default('Added ✓'),
  small: z.string().max(160).default(''),
  delivery: z
   .array(z.object({ label: z.string().max(20).default(''), text: z.string().max(200).default('') }))
   .max(4)
   .default([]),
  story_eyebrow: z.string().max(60).default(''),
  story_title: z.string().max(120).default(''),
  story: richTextSchema.default(richText('')),
  story_small: z.string().max(300).default(''),
  back_label: z.string().max(60).default(''),
  back_to: z.string().max(2000).default(''),
 }),
 fields: [
  { key: 'from', label: 'The product', widget: 'buttons', options: [{ label: 'Typed here', value: 'typed' }, { label: 'From an entry', value: 'entry' }], help: 'From an entry: in the Wear or Art page design. The product’s own words come from its entry; the fields below are only for a typed product.' },
  { key: 'entry_slug', label: 'Entry', widget: 'text', placeholder: '{slug}', when: { from: 'entry' }, help: 'In a page design keep {slug}. Elsewhere, an entry’s slug, like luci-hoodie.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'entry' }, help: 'Wear or Art.' },
  { key: 'sold_small', label: 'Small print when sold', widget: 'text', when: { from: 'entry' }, help: 'From an entry whose Status is Sold, in place of the small print.' },
  { key: 'print_small', label: 'A print: small print', widget: 'text', when: { from: 'entry' }, help: 'For an entry whose kind is print. Empty: the small print below.' },
  {
   key: 'print_delivery',
   label: 'A print: how it gets to you',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   when: { from: 'entry' },
   help: 'For an entry whose kind is print. Empty: the rows below.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', placeholder: 'Ship' },
    { key: 'text', label: 'Text', widget: 'text' },
   ],
  },
  { key: 'print_story_title', label: 'A print: story heading', widget: 'text', when: { from: 'entry' }, help: 'For an entry whose kind is print. Empty: the story heading below.' },
  { key: 'add_label_from_state', label: 'Button words from the status', widget: 'switch', when: { from: 'entry' }, help: 'On: Grab it for a 1 of 1, Grab one for the rest. Off: the Button words below.' },
  { key: 'name', label: 'Name', widget: 'text', inline: true },
  { key: 'price', label: 'Price', widget: 'number', min: 0, unit: '$', help: 'Whole dollars, for one. It goes in the bag.' },
  { key: 'price_label', label: 'Price as shown', widget: 'text', placeholder: '$140', help: 'Empty: the price above, as $140.' },
  { key: 'product_id', label: 'Product id', widget: 'text', placeholder: 'bleach-drip-work-jacket', help: 'What the bag and the order call it. Lowercase letters, numbers and dashes.' },
  {
   key: 'ship_size',
   label: 'Ship size',
   widget: 'select',
   options: [
    { label: 'By what it is', value: '' },
    { label: 'Small (a sticker, a tee, a print)', value: 'small' },
    { label: 'Medium (a hoodie, a jacket)', value: 'medium' },
    { label: 'Large (a framed painting)', value: 'large' },
    { label: 'Doesn’t ship', value: 'none' },
   ],
   help: 'How much box it takes in the bag’s shipping. By what it is: stickers, tees and prints small, hoodies and one-offs medium, originals large. From a collection, its Ship size.',
  },
  { key: 'kind', label: 'What it is', widget: 'select', options: KINDS },
  { key: 'one', label: 'One of one', widget: 'switch', help: 'Only one: it goes in the bag once, and goes on hold for 48 hours when it’s ordered.' },
  { key: 'sold', label: 'Sold', widget: 'switch', help: 'The button says All gone (Sold for a 1 of 1) and can’t be pressed.' },
  { key: 'hold', label: 'On hold', widget: 'switch', when: { sold: false }, help: 'Someone ordered it and hasn’t paid yet: the button says On hold and can’t be pressed, and the hold words show.' },
  { key: 'hold_text', label: 'Hold words', widget: 'text', inline: true, when: { hold: true, sold: false } },
  { key: 'short_name', label: 'Short name', widget: 'text', placeholder: 'jacket', help: 'What the bag and order words call it: “The jacket goes on hold…”. Empty: the name.' },
  { key: 'fit_short', label: 'Fit, short', widget: 'text', placeholder: 'fits L', when: { one: true }, help: 'In the bag after “1 of 1”.' },
  { key: 'color', label: 'Color', widget: 'text', placeholder: 'Black', when: { one: false }, help: 'In the bag before the size.' },
  {
   key: 'crumbs',
   label: 'Breadcrumb',
   widget: 'items',
   itemLabel: 'label',
   max: 5,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
   ],
  },
  {
   key: 'gallery',
   label: 'Photos',
   widget: 'items',
   max: 5,
   help: 'The first is the big one to start with. Every photo shows as a thumbnail under it, in this order; a click shows that one big.',
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image' },
    { key: 'art_kind', label: 'Stand-in drawing', widget: 'select', options: ART_KINDS, when: { image: { filled: false } } },
    { key: 'art_tone', label: 'Stand-in ground', widget: 'buttons', options: ART_TONES, when: { image: { filled: false } } },
    { key: 'art_caption', label: 'Stand-in caption', widget: 'text', when: { image: { filled: false } } },
    { key: 'art_caption_short', label: 'Stand-in caption on phones', widget: 'text', when: { image: { filled: false } }, help: 'Shorter words for small screens. Empty: the caption above.' },
    { key: 'art_print', label: 'Words on the garment', widget: 'text', when: { image: { filled: false } } },
   ],
  },
  {
   key: 'tags',
   label: 'Tags',
   widget: 'items',
   itemLabel: 'text',
   max: 4,
   subfields: [
    { key: 'text', label: 'Words', widget: 'text', inline: true },
    { key: 'tone', label: 'Look', widget: 'buttons', options: TAG_TONES },
   ],
  },
  {
   key: 'specs',
   label: 'Details',
   widget: 'items',
   itemLabel: 'label',
   max: 8,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'Fit' },
    { key: 'value', label: 'Value', widget: 'text', inline: true },
    { key: 'label_short', label: 'Label on phones', widget: 'text', inline: true, help: 'Empty: the label above.' },
    { key: 'value_short', label: 'Value on phones', widget: 'text', inline: true, help: 'Shorter words for small screens. Empty: the value above.' },
   ],
  },
  { key: 'one_note', label: 'Hold note', widget: 'html', inline: true, when: { one: true, sold: false } },
  {
   key: 'sizes',
   label: 'Sizes',
   widget: 'items',
   itemLabel: 'label',
   max: 8,
   help: 'With sizes, the button waits until one is picked. A size with its own price (a print: 11×14 $35, 18×24 $60) shows and charges that price once picked; 0 uses the price above.',
   subfields: [
    { key: 'label', label: 'Size', widget: 'text', placeholder: 'L' },
    { key: 'out', label: 'Out', widget: 'switch' },
    { key: 'price', label: 'Price for this size', widget: 'number', min: 0, unit: '$', help: '0: the price above.' },
   ],
  },
  { key: 'add_label', label: 'Button', widget: 'text', inline: true, placeholder: 'Grab one', help: 'Grab one for tees and prints, Grab it for a 1 of 1.' },
  { key: 'added_label', label: 'Button once added', widget: 'text', placeholder: 'Added ✓' },
  { key: 'small', label: 'Small print', widget: 'text', inline: true },
  {
   key: 'delivery',
   label: 'How it gets to you',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'Ship' },
    { key: 'text', label: 'Text', widget: 'text', inline: true },
   ],
  },
  { key: 'story_eyebrow', label: 'Story eyebrow', widget: 'text', inline: true },
  { key: 'story_title', label: 'Story heading', widget: 'text', inline: true },
  { key: 'story', label: 'Story', widget: 'html', inline: true },
  { key: 'story_small', label: 'Story small print', widget: 'textarea', inline: true },
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, when: { back_label: { filled: true } } },
 ],
 defaults: {
  product_id: 'bleach-drip-work-jacket',
  crumbs: [
   { label: 'Wear', to: '/wear' },
   { label: 'One-off clothing', to: '/wear/one-offs' },
   { label: 'Bleach-drip work jacket', to: '' },
  ],
  gallery: [
   photo('hoodie', 'red', 'PHOTO · jacket, back panel, straight on'),
   photo('hoodie', 'paper', 'PHOTO · front, buttoned'),
   photo('painting', 'wall', 'PHOTO · detail of the drips, close'),
   photo('portrait', 'wall', 'PHOTO · on a person, for fit'),
   photo('studio', 'paper', 'PHOTO · inside label + tag'),
  ],
  tags: [
   { text: '1 of 1', tone: 'brand' },
   { text: 'Painted by hand', tone: 'line' },
  ],
  name: 'Bleach-drip work jacket',
  price: 140,
  price_label: '',
  kind: 'oneoff',
  one: true,
  sold: false,
  hold: false,
  hold_text: "On hold for someone · back up in 48 hours if they don't pay",
  short_name: 'jacket',
  fit_short: 'fits L',
  color: '',
  specs: [
   { label: 'Fit', value: 'Fits like L · pit to pit 24 in · length 29 in' },
   { label: 'Base', value: '[Brand] canvas work jacket, thrifted' },
   { label: 'Paint', value: 'Bleach + fabric paint, heat set. Wash cold, inside out.' },
   { label: 'Made', value: 'Dec 2026' },
  ],
  one_note: {
   type: 'doc',
   content: [{ type: 'paragraph', content: [bold('Only one.'), plain(" When it's ordered it goes "), bold('ON HOLD for 48 hours'), plain(" while you pay. If the Venmo doesn't come through, it goes back up.")] }],
  },
  sizes: [],
  add_label: 'Grab it',
  added_label: 'Added ✓',
  small: 'No card forms. You pay me on Venmo after you order.',
  delivery: [
   { label: 'Ship', text: 'About 5 days, packed by me, USPS with tracking. Added to your Venmo total.' },
   { label: 'Pick up', text: "Free in [neighborhood]. I'll message you a time." },
   { label: 'Pay', text: 'Send the order, then Venmo the total with your order number in the note.' },
  ],
  story_eyebrow: 'The story',
  story_title: 'Why this one exists',
  story: richText("[Micah: where the jacket came from. Thrift run, a friend's closet, the back of your own?]", '[What you were going for with the drips, in a line or two. What you were listening to while you painted it, if you remember.]'),
  story_small: '[How you make sure a one-off holds up: washed first? heat set? tested?]',
  back_label: 'Back to One-off Clothing',
  back_to: '/wear/one-offs',
 },
 wys: {
  name: [],
  'crumbs.*.label': [],
  'tags.*.text': [],
  'specs.*.label': [],
  'specs.*.value': [],
  'specs.*.label_short': [],
  'specs.*.value_short': [],
  one_note: ['bold', 'italic', 'link', 'clear'],
  hold_text: [],
  add_label: [],
  small: [],
  'delivery.*.label': [],
  'delivery.*.text': [],
  story_eyebrow: [],
  story_title: [],
  story: ['bold', 'italic', 'link', 'clear'],
  story_small: [],
  back_label: [],
 },
});
