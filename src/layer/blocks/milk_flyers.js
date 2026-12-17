import { z } from 'zod';
import { collectionSourceSchema, defineBlock, imageSchema, richText, richTextSchema } from '../schema/define.js';
import { MILK_FROM_OPTIONS, MILK_PRODUCT_CARD_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';
import { MILK_ART_KINDS, MILK_ART_TONES } from '../app/utils/milk-art.js';

// MILK (LUCI): product cards as photocopied flyers taped to the wall (Doop
// "Flyer card"). A row that scrolls sideways (Home), a grid of four or three
// (Wear, Art), each card with its photo or the stand-in scribble, a stamp (new,
// 1 of 1, on hold, sold), name, a typed note and the price. A print card has
// size buttons under it that put that size in the bag. Cards can carry filter
// tags that the Page opener's chips (milk_intro) pick between.
const STATES = [
 { label: 'Available', value: 'available' },
 { label: 'New', value: 'new' },
 { label: '1 of 1', value: 'oneofone' },
 { label: 'On hold', value: 'hold' },
 { label: 'Sold', value: 'sold' },
];
const ART_KINDS = MILK_ART_KINDS.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }));
const ART_TONES = [
 { label: 'Dark', value: 'wall' },
 { label: 'Paper', value: 'paper' },
 { label: 'Red', value: 'red' },
];

const size = (label, price, out = false) => ({ label, price, out });
const card = (fields) => ({
 image: { src: '', alt: '' },
 art_kind: 'tee',
 art_tone: 'paper',
 art_caption: '',
 art_caption_short: '',
 art_print: '',
 state: 'available',
 name: '',
 note: '',
 price: '',
 to: '',
 tilt: 'auto',
 filter: [],
 sizes: [],
 sizes_note: '',
 after_label: '',
 after_to: '',
 ship_size: '',
 product_id: '',
 ...fields,
});

const WEAR = [
 card({ art_kind: 'tee', art_caption: 'PHOTO · tee, front', art_print: 'FUCK YOU', state: 'new', name: 'Fuck You tee', note: 'Black · S–2XL', price: '$30', filter: ['tees'] }),
 card({ art_kind: 'hoodie', art_caption: 'PHOTO · hoodie, front', art_print: 'LUCI', name: 'LUCI hoodie', note: 'Heavyweight black · S–2XL', price: '$65', to: '/wear/luci-hoodie', filter: ['hoodies'] }),
 card({ art_kind: 'tee', art_caption: 'PHOTO · tee, front', art_print: 'X X', state: 'new', name: 'X-eyes tee', note: 'Bone · S–2XL', price: '$30', filter: ['tees'] }),
 card({ art_kind: 'hoodie', art_tone: 'red', art_caption: 'PHOTO · hoodie, back print', name: 'Basement hymn hoodie', note: 'Red ink on black · M–XL · S sold out', price: '$70', filter: ['hoodies'] }),
 card({ art_kind: 'tee', art_caption: 'PHOTO · tee, back print', art_print: 'SAINT', name: 'Static saint tee', note: 'Black · S–2XL', price: '$32', filter: ['tees'] }),
 card({ art_kind: 'tee', art_caption: 'PHOTO · tee, front', art_print: 'MAKE THE THING', name: 'Make the thing tee', note: 'White · S–XL', price: '$28', filter: ['tees'] }),
 card({ art_kind: 'hoodie', art_caption: 'PHOTO · zip hoodie, front', art_print: 'LUCI', name: 'LUCI zip hoodie', note: 'Charcoal · S–2XL', price: '$75', filter: ['hoodies'] }),
 card({ art_kind: 'hoodie', art_caption: 'PHOTO · hoodie, front', art_print: 'FUCK YOU', state: 'sold', name: 'Fuck You hoodie', note: 'First run · sold out', price: '$65', filter: ['hoodies'] }),
];

const PRINT_SIZES = [size('11×14', 35), size('18×24', 60)];

export default defineBlock({
 type: 'milk_flyers',
 label: 'Flyer wall',
 description: 'Products as taped paper flyers, in a row or a grid',
 category: 'common',
 icon: 'cards',
 owner: 'MILK',
 has_items: true,
 keywords: ['products', 'shop', 'merch', 'flyers', 'cards', 'prints', 'originals', 'tees', 'hoodies', 'grid', 'row'],
 presets: [
  {
   key: 'wear-collection',
   label: 'From the Wear collection',
   description: 'Every piece in the Wear collection, in its order, filtered by the opener’s chips',
   data: { layout: 'grid4', filterable: true, from: 'collection', source: milkSourceDefault('wear', MILK_PRODUCT_CARD_KEYS), cards: [] },
  },
  {
   key: 'more-collection',
   label: 'More like this (product page)',
   description: 'On a Wear or Art page design: the others in the same category',
   data: { eyebrow: 'More to wear', title: 'You might also like', layout: 'grid4', from: 'collection', source: milkSourceDefault('wear', MILK_PRODUCT_CARD_KEYS), current: '{slug}', match: 'category', max: 4, cards: [] },
  },
  {
   key: 'home-merch',
   label: 'Merch row',
   description: 'Four clothes flyers in a row, with a link to all of them',
   data: {
    eyebrow: 'Wear it',
    title: 'Physical merchandise',
    aside_label: 'All clothes & stickers',
    aside_to: '/wear',
    layout: 'row',
    wall: true,
    filterable: false,
    foot: richText(''),
    cards: [
     card({ art_kind: 'tee', art_caption: 'PHOTO · tee, front', art_print: 'FUCK YOU', state: 'new', name: 'Fuck You tee', note: 'Black · S–2XL', price: '$30' }),
     card({ art_kind: 'hoodie', art_caption: 'PHOTO · hoodie, front', art_print: 'LUCI', name: 'LUCI hoodie', note: 'Heavyweight · S–2XL', price: '$65', to: '/wear/luci-hoodie' }),
     card({ art_kind: 'hoodie', art_tone: 'red', art_caption: 'PHOTO · jacket, back panel', state: 'oneofone', name: 'Bleach-drip work jacket', note: 'Painted by hand · fits L', price: '$140', to: '/wear/bleach-drip-work-jacket' }),
     card({ art_kind: 'face', art_caption: 'PHOTO · stickers fanned out', name: 'Sticker pack 01', note: '5 vinyl stickers', price: '$8', tilt: 'left' }),
    ],
   },
  },
  {
   key: 'home-art',
   label: 'Art row',
   description: 'Paintings and prints in a row, with a link to all art',
   data: {
    eyebrow: 'Hang it',
    title: 'Original artwork & prints',
    aside_label: 'All art',
    aside_to: '/art',
    layout: 'row',
    wall: true,
    filterable: false,
    foot: richText(''),
    cards: [
     card({ art_kind: 'face', art_tone: 'wall', art_caption: 'PHOTO · framed painting, straight on', state: 'oneofone', name: 'Fuck You (framed)', note: 'Acrylic · 16×20 in', price: '$450', to: '/art', tilt: 'right' }),
     card({ art_kind: 'painting', art_tone: 'wall', art_caption: 'PHOTO · painting', state: 'sold', name: 'Basement hymn', note: 'Acrylic + spray · 24×30 in', price: '$600', to: '/art', tilt: 'left' }),
     card({ art_kind: 'portrait', art_caption: 'PHOTO · print, clipped up', name: 'Static saint', note: 'Print · 11×14 or 18×24', price: 'from $35', to: '/art', tilt: 'none' }),
     card({ art_kind: 'painting', art_tone: 'red', art_caption: 'PHOTO · print', name: 'Red room', note: 'Print · 11×14', price: '$35', to: '/art', tilt: 'right' }),
    ],
   },
  },
  {
   key: 'wear',
   label: 'Clothes grid',
   description: 'Tees and hoodies four across; the page opener’s chips filter them',
   data: { layout: 'grid4', filterable: true, cards: WEAR },
  },
  {
   key: 'originals',
   label: 'Originals',
   description: 'Paintings three across, with framing, shipping and hold notes under them',
   data: {
    eyebrow: '1 of 1 · straight off the wall',
    title: 'Originals',
    aside: 'Sold pieces stay up so you can see what I make.',
    layout: 'grid3',
    wall: true,
    anchor: 'originals',
    filterable: false,
    foot: richText(''),
    cards: [
     card({ art_kind: 'face', art_tone: 'wall', art_caption: 'PHOTO · framed painting, straight on', state: 'oneofone', name: 'Fuck You (framed)', note: 'Acrylic on canvas · 16×20 in · 2026', price: '$450', tilt: 'left' }),
     card({ art_kind: 'painting', art_tone: 'wall', art_caption: 'PHOTO · painting', state: 'sold', name: 'Basement hymn', note: 'Acrylic + spray · 24×30 in · 2025', price: '$600', tilt: 'right' }),
     card({ art_kind: 'portrait', art_caption: 'PHOTO · painting, straight on', state: 'oneofone', name: 'Static saint', note: 'Oil on panel · 18×24 in · 2026', price: '$520', tilt: 'none' }),
     card({ art_kind: 'painting', art_tone: 'red', art_caption: 'PHOTO · painting, hung', state: 'hold', name: 'Red room', note: 'Acrylic on canvas · 30×40 in · 2026', price: '$850', tilt: 'right' }),
     card({ art_kind: 'studio', art_caption: 'PHOTO · work on paper', state: 'oneofone', name: 'Cold water', note: 'Ink + bleach on paper · 11×14 in · 2026', price: '$180', tilt: 'none' }),
     card({ art_kind: 'face', art_caption: 'PHOTO · painting', state: 'sold', name: 'X-eyes study', note: 'Acrylic on found board · 12×12 in · 2025', price: '$220', tilt: 'left' }),
    ],
    facts: [
     { title: 'Framing', text: 'Comes as you see it. Unframed pieces ship with hanging wire.' },
     { title: 'Shipping', text: 'Crated or boxed by me. Big pieces: pick up or local drop-off.' },
     { title: 'On hold', text: "Order an original and it's held 48 hours while you Venmo." },
    ],
   },
  },
  {
   key: 'prints',
   label: 'Prints',
   description: 'Prints four across, each with its sizes to add to the bag',
   data: {
    eyebrow: 'Made to order',
    title: 'Prints',
    aside: 'Giclée on heavy matte paper, signed. Ships in about 10 days.',
    layout: 'grid4',
    wall: true,
    anchor: 'prints',
    filterable: false,
    background: 'soft',
    foot: richText(''),
    cards: [
     card({ art_kind: 'portrait', art_caption: 'PHOTO · print, clipped up', name: 'Static saint', note: 'Signed print', price: 'from $35', tilt: 'left', sizes: PRINT_SIZES, sizes_note: '11×14 $35 · 18×24 $60', product_id: 'static-saint-print' }),
     card({ art_kind: 'painting', art_tone: 'red', art_caption: 'PHOTO · print', name: 'Red room', note: 'Signed print', price: 'from $35', tilt: 'right', sizes: PRINT_SIZES, sizes_note: '11×14 $35 · 18×24 $60', product_id: 'red-room-print' }),
     card({ art_kind: 'face', art_caption: 'PHOTO · print', state: 'new', name: 'Fuck You', note: 'Signed print', price: 'from $35', tilt: 'none', sizes: PRINT_SIZES, sizes_note: '11×14 $35 · 18×24 $60', product_id: 'fuck-you-print' }),
     card({ art_kind: 'painting', art_caption: 'PHOTO · print', name: 'Basement hymn', note: 'Signed print', price: 'from $35', tilt: 'right', sizes: [size('11×14', 35), size('18×24', 60, true)], sizes_note: '18×24 out until the next batch', product_id: 'basement-hymn-print' }),
    ],
   },
  },
  {
   key: 'more',
   label: 'More one-offs',
   description: 'Four more one-of-a-kind pieces under an item',
   data: {
    eyebrow: 'Also 1 of 1',
    title: 'More one-offs',
    aside_label: 'All one-offs',
    aside_to: '/wear/one-offs',
    layout: 'grid4',
    filterable: false,
    foot: richText(''),
    cards: [
     card({ art_kind: 'painting', art_caption: 'PHOTO · jeans, back', state: 'oneofone', name: 'Hand-painted denim', note: 'Fits like 32×30', price: '$120', tilt: 'right' }),
     card({ art_kind: 'face', art_caption: 'PHOTO · flannel, back', state: 'oneofone', name: 'X-eyes flannel', note: 'Fits like M', price: '$85', tilt: 'left' }),
     card({ art_kind: 'hoodie', art_tone: 'red', art_caption: 'PHOTO · hoodie, back', state: 'hold', name: 'Red room hoodie', note: 'Fits like XL', price: '$110', tilt: 'none' }),
     card({ art_kind: 'portrait', art_caption: 'PHOTO · vest, back', state: 'sold', name: 'Static saint vest', note: 'Fits like L', price: '$95', tilt: 'right', after_label: 'Commission one like it', after_to: '/studio/brief?need=One-off%20clothing#brief' }),
    ],
   },
  },
 ],
 schema: z.object({
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(120).default(''),
  aside: z.string().max(160).default(''),
  aside_label: z.string().max(60).default(''),
  aside_label_short: z.string().max(60).default(''),
  aside_to: z.string().max(2000).default(''),
  layout: z.enum(['row', 'grid4', 'grid3']).default('grid4'),
  wall: z.boolean().default(false),
  anchor: z
   .string()
   .max(40)
   .regex(/^$|^[a-z][a-z0-9-]*$/)
   .default(''),
  filterable: z.boolean().default(false),
  // Cards typed here, or a collection's entries (wear, art: docs in
  // app/utils/milk-collections.js). On a product's page `current` is {slug}:
  // that product is left out, and with `match` category only its category's
  // others show, up to `max` (0: all).
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  current: z.string().max(200).default(''),
  match: z.enum(['none', 'category']).default('none'),
  max: z.int().min(0).max(24).default(0),
  cards: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     art_kind: z.enum(MILK_ART_KINDS).default('tee'),
     art_tone: z.enum(MILK_ART_TONES).default('paper'),
     art_caption: z.string().max(120).default(''),
     art_caption_short: z.string().max(120).default(''),
     art_print: z.string().max(40).default(''),
     state: z.enum(['available', 'new', 'oneofone', 'hold', 'sold']).default('available'),
     name: z.string().max(80).default(''),
     note: z.string().max(120).default(''),
     price: z.string().max(30).default(''),
     to: z.string().max(2000).default(''),
     tilt: z.enum(['auto', 'left', 'none', 'right']).default('auto'),
     filter: z.array(z.string().max(30)).max(8).default([]),
     sizes: z
      .array(z.object({ label: z.string().max(20).default(''), price: z.number().min(0).max(100000).default(0), out: z.boolean().default(false) }))
      .max(4)
      .default([]),
     sizes_note: z.string().max(120).default(''),
     after_label: z.string().max(60).default(''),
     after_to: z.string().max(2000).default(''),
     ship_size: z.enum(['', 'small', 'medium', 'large', 'none']).default(''),
     product_id: z
      .string()
      .max(80)
      .regex(/^$|^[a-z0-9][a-z0-9-]*$/)
      .default(''),
    }),
   )
   .max(24)
   .default([]),
  facts: z
   .array(z.object({ title: z.string().max(40).default(''), text: z.string().max(200).default('') }))
   .max(3)
   .default([]),
  foot: richTextSchema.default(richText('')),
  foot_sold_only: z.boolean().default(false),
 }),
 fields: [
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'Wear it' },
  { key: 'title', label: 'Title', widget: 'text', inline: true, placeholder: 'Physical merchandise' },
  { key: 'aside', label: 'Line beside the title', widget: 'text', inline: true, help: 'A short typed line on the right. A link below takes its place.', when: { aside_label: { filled: false } } },
  { key: 'aside_label', label: 'Link beside the title', widget: 'text', inline: true, placeholder: 'All art' },
  { key: 'aside_label_short', label: 'Link on phones', widget: 'text', inline: true, placeholder: 'All clothes', when: { aside_label: { filled: true } }, help: 'Shorter words for small screens. Empty: the link above.' },
  { key: 'aside_to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/art', when: { aside_label: { filled: true } } },
  { key: 'from', label: 'Cards from', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Wear or Art. Micah edits the products there, and every wall that lists them follows.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Which collection, in what order, narrowed how (a Category, say). Up to 50.' },
  { key: 'current', label: 'Leave out', widget: 'text', placeholder: '{slug}', when: { from: 'collection' }, help: 'On a product page design keep {slug}: that product is left out. Empty elsewhere.' },
  { key: 'match', label: 'Only its category', widget: 'buttons', options: [{ label: 'All', value: 'none' }, { label: 'Same category', value: 'category' }], when: { from: 'collection', current: { filled: true } } },
  { key: 'max', label: 'How many', widget: 'number', min: 0, max: 24, when: { from: 'collection' }, help: '0: all of them.' },
  {
   key: 'cards',
   label: 'Cards',
   when: { from: { not: 'collection' } },
   widget: 'items',
   itemLabel: 'name',
   max: 24,
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image', help: 'Empty: the drawn stand-in below.' },
    { key: 'art_kind', label: 'Stand-in drawing', widget: 'select', options: ART_KINDS, when: { image: { filled: false } } },
    { key: 'art_tone', label: 'Stand-in ground', widget: 'buttons', options: ART_TONES, when: { image: { filled: false } } },
    { key: 'art_caption', label: 'Stand-in caption', widget: 'text', placeholder: 'PHOTO · tee, front', when: { image: { filled: false } } },
    { key: 'art_caption_short', label: 'Stand-in caption on phones', widget: 'text', placeholder: 'PHOTO · tee', when: { image: { filled: false } }, help: 'Shorter words for small screens. Empty: the caption above.' },
    { key: 'art_print', label: 'Words on the garment', widget: 'text', placeholder: 'LUCI', when: { image: { filled: false } } },
    { key: 'state', label: 'Stamp', widget: 'select', options: STATES, help: 'Sold greys the photo and strikes the price through.' },
    { key: 'name', label: 'Name', widget: 'text', inline: true },
    { key: 'note', label: 'Note', widget: 'text', inline: true, placeholder: 'Black · S–2XL' },
    { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$30 or from $35' },
    { key: 'to', label: 'Card goes to', widget: 'text', link: true, placeholder: '/wear/luci-hoodie' },
    {
     key: 'tilt',
     label: 'Tilt',
     widget: 'buttons',
     options: [
      { label: 'Auto', value: 'auto' },
      { label: 'Left', value: 'left' },
      { label: 'Straight', value: 'none' },
      { label: 'Right', value: 'right' },
     ],
     help: 'Auto hangs them left, right, straight in turn.',
    },
    { key: 'filter', label: 'Filter tags', widget: 'tags', max: 8, placeholder: 'tees', help: 'The chip values in the page opener this card shows under (when the wall is filterable).' },
    {
     key: 'sizes',
     label: 'Print sizes',
     widget: 'items',
     itemLabel: 'label',
     max: 4,
     help: 'Each size is a button under the card that puts that size in the bag. With "Card goes to" set, the buttons step aside and the card opens its page (where the sizes are picked).',
     subfields: [
      { key: 'label', label: 'Size', widget: 'text', placeholder: '11×14' },
      { key: 'price', label: 'Price', widget: 'number', min: 0, unit: '$' },
      { key: 'out', label: 'Out of stock', widget: 'switch' },
     ],
    },
    { key: 'sizes_note', label: 'Line under the sizes', widget: 'text', inline: true, placeholder: '11×14 $35 · 18×24 $60', when: { sizes: { filled: true } } },
    { key: 'product_id', label: 'Product id', widget: 'text', placeholder: 'red-room-print', help: 'What the order calls it. Empty: made from the name.', when: { sizes: { filled: true } } },
    {
     key: 'ship_size',
     label: 'Ship size',
     widget: 'select',
     when: { sizes: { filled: true } },
     options: [
      { label: 'By what it is', value: '' },
      { label: 'Small (a sticker, a tee, a print)', value: 'small' },
      { label: 'Medium (a hoodie, a jacket)', value: 'medium' },
      { label: 'Large (a framed painting)', value: 'large' },
      { label: 'Doesn’t ship', value: 'none' },
     ],
     help: 'How much box it takes in the bag’s shipping. By what it is: a print is small.',
    },
    { key: 'after_label', label: 'Link under the card', widget: 'text', inline: true, placeholder: 'Commission one like it' },
    { key: 'after_to', label: 'That link goes to', widget: 'text', link: true, when: { after_label: { filled: true } } },
   ],
  },
  {
   key: 'facts',
   label: 'Facts under the cards',
   widget: 'items',
   itemLabel: 'title',
   max: 3,
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true, placeholder: 'Framing' },
    { key: 'text', label: 'Text', widget: 'text', inline: true },
   ],
  },
  { key: 'foot', label: 'Line under the cards', widget: 'html', inline: true },
  { key: 'foot_sold_only', label: 'Only when something’s sold out', widget: 'switch', help: 'Shows the line under the cards only while a card is sold out (or one of its sizes is).' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Row', value: 'row' },
    { label: 'Grid of 4', value: 'grid4' },
    { label: 'Grid of 3', value: 'grid3' },
   ],
   help: 'A row shows four and scrolls sideways when there are more.',
  },
  { key: 'wall', label: 'Background art in the gutters', widget: 'switch', help: 'The painted side strips, on wide screens.' },
  { key: 'anchor', label: 'Anchor', widget: 'text', placeholder: 'prints', help: 'A name for links to jump to (/art#prints). Lowercase letters, numbers and dashes.' },
  { key: 'filterable', label: 'Filtered by the opener’s chips', widget: 'switch' },
 ],
 defaults: {
  source: milkSourceDefault('', MILK_PRODUCT_CARD_KEYS),
  eyebrow: '',
  title: '',
  aside: '',
  aside_label: '',
  aside_label_short: '',
  aside_to: '',
  layout: 'grid4',
  wall: false,
  anchor: '',
  filterable: true,
  cards: WEAR,
  facts: [],
  foot: {
   type: 'doc',
   content: [
    {
     type: 'paragraph',
     content: [
      { type: 'text', text: 'Sold out? ' },
      { type: 'text', text: 'Tell me you want it', marks: [{ type: 'link', attrs: { href: '/studio/brief' } }] },
      { type: 'text', text: " and I'll count you in for the next run." },
     ],
    },
   ],
  },
 },
 wys: {
  eyebrow: [],
  title: [],
  aside: [],
  aside_label: [],
  aside_label_short: [],
  foot: ['bold', 'italic', 'link', 'clear'],
  'cards.*.name': [],
  'cards.*.note': [],
  'cards.*.price': [],
  'cards.*.sizes_note': [],
  'cards.*.after_label': [],
  'facts.*.title': [],
  'facts.*.text': [],
 },
});
