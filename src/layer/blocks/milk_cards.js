import { z } from 'zod';
import { collectionSourceSchema, defineBlock, imageSchema } from '../schema/define.js';
import { MILK_FROM_OPTIONS, MILK_RELEASE_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): small cards in a row. Sketch: dashed cards, each topped with a
// little drawn wireframe (a release page, a numbered series, a brand of its
// own), a red typed label, a caps title and a line; the MILK page's "pick a
// shape". Covers: a head, then square covers with a caps title and a typed
// line, each a link ("More from LUCI").
const text = (max, value = '') => z.string().max(max).default(value);
const ART_KINDS = ['painting', 'tee', 'hoodie', 'face', 'studio', 'cover', 'portrait', 'waves', 'record', 'bars', 'jacket'];

export default defineBlock({
 type: 'milk_cards',
 label: 'Small cards',
 description: 'A row of small cards: sketched options or square covers',
 category: 'common',
 icon: 'cards',
 owner: 'MILK',
 has_items: true,
 keywords: ['cards', 'options', 'covers', 'releases', 'more', 'grid', 'sketch'],
 presets: [
  {
   key: 'collection-covers',
   label: 'Releases, as covers',
   description: 'Cover cards from the Releases collection',
   data: { look: 'covers', from: 'collection', source: milkSourceDefault('releases', MILK_RELEASE_KEYS, { sort: 'released', dir: 'desc' }), eyebrow: 'Keep listening', title: 'More from LUCI', current: '{slug}', max: 4, cards: [] },
  },
  {
   key: 'covers',
   label: 'More from LUCI',
   description: 'Four square covers, each a link',
   data: {
    look: 'covers',
    eyebrow: 'Keep listening',
    title: 'More from LUCI',
    aside_label: 'All beats →',
    aside_to: '/beats',
    cards: [
     { sketch: 'release', image: { src: '', alt: '' }, art_kind: 'cover', art_tone: 'wall', label: '', title: 'Paint thinner EP', text: '', meta: '4 beats · 2025', to: '/beats' },
     { sketch: 'release', image: { src: '', alt: '' }, art_kind: 'face', art_tone: 'paper', label: '', title: 'No middlemen', text: '', meta: 'Single · 2025', to: '/beats' },
     { sketch: 'release', image: { src: '', alt: '' }, art_kind: 'painting', art_tone: 'red', label: '', title: 'Cold water (feat. Dae Moreno)', text: '', meta: 'Produced, mixed & mastered · 2025', to: '/beats' },
     { sketch: 'release', image: { src: '', alt: '' }, art_kind: 'studio', art_tone: 'wall', label: '', title: 'Basement sessions vol. 1', text: '', meta: '10 beats · 2024', to: '/beats' },
    ],
   },
  },
 ],
 schema: z.object({
  // Cards typed here, or the Releases collection (covers): `current` (a
  // Releases page design’s {slug}) leaves that release out; `max` keeps the
  // first few (0: up to eight).
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  current: z.string().max(200).default(''),
  max: z.int().min(0).max(8).default(0),
  look: z.enum(['sketch', 'covers']).default('sketch'),
  eyebrow: text(60),
  title: text(120),
  aside_label: text(40),
  aside_to: text(2000),
  cards: z
   .array(
    z.object({
     sketch: z.enum(['release', 'series', 'brand']).default('release'),
     image: imageSchema.default({ src: '', alt: '' }),
     art_kind: z.enum(ART_KINDS).default('cover'),
     art_tone: z.enum(['wall', 'paper', 'red']).default('wall'),
     label: text(60),
     title: text(80),
     text: text(300),
     meta: text(80),
     to: text(2000),
    }),
   )
   .max(8)
   .default([]),
 }),
 fields: [
  { key: 'from', label: 'Cards from', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Releases, as covers.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Releases, newest first (sort by Out on).' },
  { key: 'current', label: 'Leave out', widget: 'text', placeholder: '{slug}', when: { from: 'collection' }, help: 'In the Releases page design keep {slug}. Empty elsewhere.' },
  { key: 'max', label: 'How many', widget: 'number', min: 0, max: 8, when: { from: 'collection' }, help: '0: up to eight.' },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Sketches', value: 'sketch' },
    { label: 'Covers', value: 'covers' },
   ],
  },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'aside_label', label: 'Link beside the heading', widget: 'text', inline: true, placeholder: 'All beats →' },
  { key: 'aside_to', label: 'That link goes to', widget: 'text', link: true, placeholder: '/beats', when: { aside_label: { filled: true } } },
  {
   key: 'cards',
   when: { from: { not: 'collection' } },
   label: 'Cards',
   widget: 'items',
   itemLabel: 'title',
   max: 8,
   subfields: [
    {
     key: 'sketch',
     label: 'Drawing',
     widget: 'buttons',
     when: { '^look': 'sketch' },
     options: [
      { label: 'Release page', value: 'release' },
      { label: 'Numbered series', value: 'series' },
      { label: 'Own brand', value: 'brand' },
     ],
    },
    { key: 'image', label: 'Cover', widget: 'image', when: { '^look': 'covers' }, help: 'Empty: a drawn stand-in.' },
    { key: 'art_kind', label: 'Stand-in drawing', widget: 'select', when: { '^look': 'covers', image: { filled: false } }, options: ART_KINDS.map((kind) => ({ label: kind[0].toUpperCase() + kind.slice(1), value: kind })) },
    { key: 'art_tone', label: 'Stand-in ground', widget: 'buttons', when: { '^look': 'covers', image: { filled: false } }, options: [{ label: 'Dark', value: 'wall' }, { label: 'Paper', value: 'paper' }, { label: 'Red', value: 'red' }] },
    { key: 'label', label: 'Red label', widget: 'text', inline: true, when: { '^look': 'sketch' } },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'Words', widget: 'textarea', inline: true, when: { '^look': 'sketch' } },
    { key: 'meta', label: 'Line under', widget: 'text', inline: true, help: 'Covers: the typed line under the title. Own brand drawing: the wordmark in it.' },
    { key: 'to', label: 'Link', widget: 'text', link: true, when: { '^look': 'covers' } },
   ],
  },
 ],
 defaults: {
  look: 'sketch',
  eyebrow: '',
  title: '',
  aside_label: '',
  aside_to: '',
  cards: [
   { sketch: 'release', image: { src: '', alt: '' }, art_kind: 'cover', art_tone: 'wall', label: "A · If it's a release", title: 'A release page', text: 'Bandcamp-style: cover, player, tracklist with Get it on each row, "Buy it $8 or more", credits.', meta: '', to: '' },
   { sketch: 'series', image: { src: '', alt: '' }, art_kind: 'cover', art_tone: 'wall', label: "B · If it's ongoing", title: 'A numbered series', text: 'A grid of issues, drops or episodes, newest highlighted. Each one gets its own page. Good for a zine, a mix series or a run of paintings.', meta: '', to: '' },
   { sketch: 'brand', image: { src: '', alt: '' }, art_kind: 'cover', art_tone: 'wall', label: "C · If it's its own thing", title: 'Its own brand', text: 'A sub-site under LUCI: its own wordmark, colour and shop row. Its own domain later if it grows.', meta: 'MILK', to: '' },
  ],
 },
 wys: { eyebrow: [], title: [], aside_label: [], 'cards.*.label': [], 'cards.*.title': [], 'cards.*.text': [], 'cards.*.meta': [] },
});
