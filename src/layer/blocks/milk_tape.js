import { z } from 'zod';
import { collectionSourceSchema, defineBlock, imageSchema } from '../schema/define.js';
import { MILK_BEATS_SOURCE, MILK_FROM_OPTIONS, MILK_RELEASE_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): a beat tape. Two layouts:
//  feature  Beats' "Latest tape" box: a framed surface box, the cover on the
//           left with a row of tags under it; on the right the eyebrow, the
//           title, a mono by-line, the player bar, GRAB THE TAPE with the
//           price beside it, small print and "Open the tape page →"
//  page     the top of the tape's own page: "← All beats", the cover with
//           its date line and SHARE ↗, and beside it the eyebrow, the page's
//           h1, the by-line, the player bar and the taped paper "Digital
//           tape" panel: a price the visitor picks (whole dollars, at least
//           the minimum) and GRAB THE TAPE
// The bar plays the block's `now` track through the page's one shared
// player (utils/milk-audio.js); when another track on the same page is
// playing (a row of the tape's track list) it shows that one instead.
const ART_KINDS = ['cover', 'record', 'painting', 'waves', 'bars', 'face', 'studio', 'portrait'];

export default defineBlock({
 type: 'milk_tape',
 label: 'Beat tape',
 description: 'A beat tape: cover, player and a way to buy it',
 category: 'common',
 icon: 'media',
 owner: 'MILK',
 keywords: ['tape', 'beat tape', 'album', 'ep', 'mixtape', 'cover', 'buy', 'pay what you want', 'name your price', 'luci'],
 presets: [
  {
   key: 'collection-page',
   label: 'Releases page design',
   description: 'The top of a release’s page, from its entry',
   data: { layout: 'page', from: 'collection', source: milkSourceDefault('releases', MILK_RELEASE_KEYS, { sort: 'released', dir: 'desc' }), current: '{slug}', beats_source: MILK_BEATS_SOURCE, panel_text: 'All [n] beats as MP3 + WAV, for listening. Emailed once your Venmo lands.' },
  },
  {
   key: 'page',
   label: 'Tape page top',
   description: 'The tape’s own page: cover, player and the pick-your-price panel',
   data: {
    layout: 'page',
    eyebrow: 'Beat tape',
    tags: [],
    date_line: 'Out Jan 30, 2026 · [sample]',
   },
  },
 ],
 schema: z.object({
  // Typed here, or a release from the Releases collection: `current` (its
  // page design’s {slug}), else the first in the list’s order.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  current: z.string().max(200).default(''),
  // Its beats: the Beats collection (empty: Beats, in its order).
  beats_source: collectionSourceSchema,
  layout: z.enum(['feature', 'page']).default('feature'),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(120).default(''),
  artist: z.string().max(60).default(''),
  byline: z.string().max(160).default(''),
  cover: imageSchema.default({ src: '', alt: '' }),
  art_kind: z.enum(ART_KINDS).default('cover'),
  art_caption: z.string().max(80).default(''),
  tags: z
   .array(z.object({ text: z.string().max(40).default('New tag'), tone: z.enum(['brand', 'line']).default('line') }))
   .max(6)
   .default([]),
  date_line: z.string().max(80).default(''),
  share_label: z.string().max(30).default('Share ↗'),
  now: z
   .object({
    title: z.string().max(120).default(''),
    meta: z.string().max(160).default(''),
    src: z.string().max(2000).default(''),
    elapsed: z.string().max(12).default('0:00'),
    length: z.string().max(12).default(''),
   })
   .default({ title: '', meta: '', src: '', elapsed: '0:00', length: '' }),
  price_min: z.int().min(0).max(10000).default(8),
  price_default: z.int().min(0).max(10000).default(12),
  price_label: z.string().max(20).default('$8'),
  price_note: z.string().max(60).default(''),
  buy_label: z.string().max(40).default('Grab the tape'),
  tape_to: z.string().max(2000).default(''),
  small: z.string().max(300).default(''),
  link_label: z.string().max(60).default(''),
  link_to: z.string().max(2000).default(''),
  panel_title: z.string().max(60).default('Digital tape'),
  panel_note: z.string().max(40).default('or more'),
  panel_text: z.string().max(400).default(''),
  add_label: z.string().max(40).default('Grab the tape'),
  panel_small: z.string().max(200).default(''),
  crumbs: z
   .array(z.object({ label: z.string().max(60).default(''), to: z.string().max(2000).default('') }))
   .max(5)
   .default([]),
  back_label: z.string().max(40).default('← All beats'),
  back_to: z.string().max(2000).default('/beats'),
  product_id: z.string().max(80).default(''),
 }),
 fields: [
  { key: 'from', label: 'The tape', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Releases. The title, cover, byline and prices come from the release; the words below stay typed.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Releases. Without a slug below: the first, so sort newest first.' },
  { key: 'beats_source', label: 'Its beats from', widget: 'collection', when: { from: 'collection' }, help: 'Beats, in their order: the bar plays the release’s first, and [n] in the panel’s words counts them. Empty: Beats.' },
  { key: 'current', label: 'Release', widget: 'text', placeholder: '{slug}', when: { from: 'collection' }, help: 'In the Releases page design keep {slug}. Empty: the first in the list.' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Feature box', value: 'feature' },
    { label: 'Tape page', value: 'page' },
   ],
   help: 'Feature box: the tape boxed on another page, with a Buy button that goes to its page. Tape page: the top of its own page, with the pick-your-price panel.',
  },
  {
   key: 'crumbs',
   label: 'Breadcrumb',
   widget: 'items',
   itemLabel: 'label',
   max: 5,
   when: { layout: 'page' },
   help: 'As on the item pages: "Sound / Beats / Basement Hymns". Leave the last label empty in the Releases page design and it says the release’s title. Shown instead of the back link.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
   ],
  },
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true, when: { layout: 'page', crumbs: { filled: false } } },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, when: { layout: 'page', crumbs: { filled: false } } },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Title', widget: 'text', inline: true },
  { key: 'artist', label: 'By', widget: 'text', inline: true, placeholder: 'LUCI', help: 'Drawn as “by LUCI” before the line below.' },
  { key: 'byline', label: 'By-line', widget: 'text', inline: true, placeholder: '8 instrumentals · 24 min' },
  { key: 'cover', label: 'Cover', widget: 'image', help: 'Square. Until there’s one, the drawn stand-in shows.' },
  { key: 'art_kind', label: 'Stand-in drawing', widget: 'select', options: ART_KINDS.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })) },
  { key: 'art_caption', label: 'Stand-in caption', widget: 'text', placeholder: 'COVER · Basement Hymns, Micah’s art' },
  {
   key: 'tags',
   label: 'Tags under the cover',
   widget: 'items',
   itemLabel: 'text',
   max: 6,
   when: { layout: 'feature' },
   subfields: [
    { key: 'text', label: 'Words', widget: 'text', inline: true },
    {
     key: 'tone',
     label: 'Look',
     widget: 'buttons',
     options: [
      { label: 'Red', value: 'brand' },
      { label: 'Outline', value: 'line' },
     ],
    },
   ],
  },
  { key: 'date_line', label: 'Line under the cover', widget: 'text', inline: true, when: { layout: 'page' }, placeholder: 'Out Jan 30, 2026' },
  { key: 'share_label', label: 'Share link', widget: 'text', inline: true, when: { layout: 'page' }, help: 'Opens the phone’s share sheet, or copies the page’s address. Leave it empty for none.' },
  {
   key: 'now',
   label: 'Track in the player',
   widget: 'group',
   subfields: [
    { key: 'title', label: 'Song title', widget: 'text', inline: true },
    { key: 'meta', label: 'Line under it', widget: 'text', inline: true, placeholder: 'Track 3 of 8 · Basement Hymns' },
    { key: 'src', label: 'Audio file (MP3 address)', widget: 'text', placeholder: 'https://…/let-go.mp3', help: 'Upload the MP3 to the media library (or anywhere public over https) and paste its address. Left empty, the player still lights up when pressed, with no sound.' },
    { key: 'elapsed', label: 'Time shown before it plays', widget: 'text', placeholder: '0:48' },
    { key: 'length', label: 'Length', widget: 'text', placeholder: '3:08' },
   ],
  },
  { key: 'price_label', label: 'Price', widget: 'text', inline: true, placeholder: '$8' },
  { key: 'price_note', label: 'Beside the price', widget: 'text', inline: true, when: { layout: 'feature' }, placeholder: 'or more · you pick' },
  { key: 'buy_label', label: 'Buy button', widget: 'text', inline: true, when: { layout: 'feature' } },
  { key: 'tape_to', label: 'Buy button goes to', widget: 'text', link: true, when: { layout: 'feature' }, placeholder: '/beats/basement-hymns', help: 'The tape’s own page, where it goes in the bag.' },
  { key: 'small', label: 'Small print', widget: 'textarea', inline: true, when: { layout: 'feature' } },
  { key: 'link_label', label: 'Link under it', widget: 'text', inline: true, when: { layout: 'feature' }, placeholder: 'Open the tape page →' },
  { key: 'link_to', label: 'That link goes to', widget: 'text', link: true, when: { layout: 'feature', link_label: { filled: true } } },
  { key: 'panel_title', label: 'Panel title', widget: 'text', inline: true, when: { layout: 'page' } },
  { key: 'panel_note', label: 'Beside the panel price', widget: 'text', inline: true, when: { layout: 'page' } },
  { key: 'panel_text', label: 'Panel text', widget: 'textarea', inline: true, when: { layout: 'page' } },
  { key: 'price_min', label: 'Lowest price ($)', widget: 'number', min: 0, max: 10000, step: 1, when: { layout: 'page' }, help: 'Whole dollars. Less than this, and the panel asks for more.' },
  { key: 'price_default', label: 'Price filled in ($)', widget: 'number', min: 0, max: 10000, step: 1, when: { layout: 'page' } },
  { key: 'add_label', label: 'Add button', widget: 'text', inline: true, when: { layout: 'page' } },
  { key: 'panel_small', label: 'Panel small print', widget: 'text', inline: true, when: { layout: 'page' } },
  { key: 'product_id', label: 'Product id', widget: 'text', when: { layout: 'page' }, placeholder: 'basement-hymns', help: 'How the bag and the order name this tape. Letters, numbers and dashes.' },
 ],
 defaults: {
  layout: 'feature',
  eyebrow: 'Latest tape',
  title: 'Basement hymns',
  artist: 'LUCI',
  byline: '8 instrumentals · 24 min',
  cover: { src: '', alt: '' },
  art_kind: 'cover',
  art_caption: 'COVER · Basement Hymns, Micah\'s art',
  tags: [
   { text: 'New tape', tone: 'brand' },
   { text: '8 beats', tone: 'line' },
   { text: 'Jan 2026', tone: 'line' },
  ],
  date_line: '',
  share_label: 'Share ↗',
  now: { title: 'Let go', meta: 'Track 3 of 8 · Basement Hymns', src: '', elapsed: '0:48', length: '3:08' },
  price_min: 8,
  price_default: 12,
  price_label: '$8',
  price_note: 'or more · you pick',
  buy_label: 'Grab the tape',
  tape_to: '/beats/basement-hymns',
  small: 'MP3 + WAV of all 8, emailed once your Venmo lands. Listening only; to put one on your song, lease it below.',
  link_label: 'Open the tape page →',
  link_to: '/beats/basement-hymns',
  panel_title: 'Digital tape',
  panel_note: 'or more',
  panel_text: 'All 8 beats as MP3 + WAV, for listening. Emailed once your Venmo lands, same day usually. Want to rap on one? Lease it from the list below.',
  add_label: 'Grab the tape',
  panel_small: 'You pick the price · $8 minimum · No card forms, pay on Venmo after you order',
  back_label: '← All beats',
  back_to: '/beats',
  product_id: 'basement-hymns',
 },
 wys: {
  'crumbs.*.label': [],
  eyebrow: [],
  title: [],
  artist: [],
  byline: [],
  'tags.*.text': [],
  date_line: [],
  share_label: [],
  'now.title': [],
  'now.meta': [],
  price_label: [],
  price_note: [],
  buy_label: [],
  small: [],
  link_label: [],
  panel_title: [],
  panel_note: [],
  panel_text: [],
  add_label: [],
  panel_small: [],
  back_label: [],
 },
});
