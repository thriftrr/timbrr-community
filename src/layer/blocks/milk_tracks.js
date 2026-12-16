import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { MILK_BEAT_KEYS, MILK_FROM_OPTIONS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): a list of beats to play and lease (Doop "Track row"). Beats'
// "Every beat" shelf and a tape's tracklist. A section head, an optional row
// of mood chips that filters the rows by their tags (in the browser, no
// reload) with a "Sort: Newest ↓" label beside them, a heavy rule, then the
// rows. Each row's play button plays it through the page's one shared player
// (utils/milk-audio.js), and the playing row lights up red. Rows past `show`
// wait behind "SHOW n MORE".
//
// GET IT opens a small panel under the row: "Lease · $40" puts the lease in
// the bag (utils/milk-bag.js, a digital line), "Exclusive · ask" goes to the
// studio's brief. A sold-out row says "Gone" and its GET IT is off.
const row = (title, bpm, key, tags, length, extra = {}) => ({ title, bpm, key, tags, length, src: '', price: 40, out: false, product_id: '', ...extra });

const SHELF = [
 row('Cold water', '88', 'D minor', ['Dark', 'Piano'], '2:54'),
 row('Static saint', '140', 'G minor', ['Drill'], '3:21'),
 row('Let go', '92', 'F minor', ['Soul', 'Samples'], '3:08'),
 row('Red room', '76', 'A minor', ['Lo-fi'], '2:40'),
 row('Paint thinner', '150', 'C# minor', ['Dark', 'Bounce'], '3:02'),
 row('Sunday fuzz', '84', 'E♭ major', ['Soul'], '2:47'),
 row('Bad landlord', '98', 'B minor', ['Bounce'], '3:15'),
 row('No middlemen', '90', 'F♯ minor', [], '2:58', { out: true }),
];

const TAPE = [
 row('Cold water', '88', 'D minor', ['Dark'], '2:54'),
 row('Static saint', '140', 'G minor', ['Drill'], '3:21'),
 row('Let go', '92', 'F minor', ['Soul'], '3:08'),
 row('Red room', '76', 'A minor', ['Lo-fi'], '2:40'),
 row('Paint thinner', '150', 'C# minor', ['Bounce'], '3:02'),
 row('Sunday fuzz', '84', 'E♭ major', ['Soul'], '2:47'),
 row('Bad landlord', '98', 'B minor', ['Bounce'], '3:15'),
 row('Hymn for the wall', '70', 'D major', ['Ambient'], '3:30'),
];

export default defineBlock({
 type: 'milk_tracks',
 label: 'Track list',
 description: 'Beats to play, filter and lease, one row each',
 category: 'common',
 icon: 'list',
 owner: 'MILK',
 has_items: true,
 keywords: ['beats', 'tracks', 'tracklist', 'songs', 'instrumentals', 'lease', 'license', 'licence', 'audio', 'player', 'luci'],
 presets: [
  {
   key: 'collection',
   label: 'From the Beats collection',
   description: 'Every beat in the Beats collection',
   data: { from: 'collection', source: milkSourceDefault('beats', MILK_BEAT_KEYS), eyebrow: 'The shelf', title: 'Beats', price_style: 'lease' },
  },
  {
   key: 'collection-release',
   label: 'Tracklist (Releases page design)',
   description: 'The beats on the release the page is for',
   data: { from: 'collection', source: milkSourceDefault('beats', MILK_BEAT_KEYS), current: '{slug}', eyebrow: 'Tracklist', title: '[n] beats', price_style: 'lease' },
  },
  {
   key: 'tracklist',
   label: 'Tape tracklist',
   description: 'A tape’s beats, each leasable, no chips',
   data: {
    eyebrow: 'Tracklist',
    title: '8 beats',
    aside: 'Lease any one for $40 · Exclusive, ask',
    chips: [],
    sort_label: '',
    price_style: 'lease',
    rows: TAPE,
   },
  },
 ],
 schema: z.object({
  // Rows typed here, or the Beats collection; in the Releases page design
  // `current` is {slug}: only the beats on that release.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  current: z.string().max(200).default(''),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  aside: z.string().max(200).default(''),
  chips: z
   .array(z.object({ label: z.string().max(30).default('New chip'), value: z.string().max(40).default('') }))
   .max(10)
   .default([]),
  sort_label: z.string().max(40).default(''),
  show: z.int().min(1).max(60).default(8),
  more_label: z.string().max(40).default('Show [n] more'),
  price_style: z.enum(['from', 'lease']).default('from'),
  lease: z.int().min(0).max(10000).default(40),
  get_label: z.string().max(20).default('Get it'),
  gone_label: z.string().max(20).default('Gone'),
  out_tag: z.string().max(20).default('All gone'),
  lease_label: z.string().max(40).default('Lease'),
  exclusive_label: z.string().max(40).default('Exclusive · ask'),
  exclusive_to: z.string().max(2000).default(''),
  licence_note: z.string().max(300).default(''),
  rows: z
   .array(
    z.object({
     title: z.string().max(120).default('New beat'),
     bpm: z.string().max(10).default(''),
     key: z.string().max(30).default(''),
     tags: z.array(z.string().max(30)).max(4).default([]),
     length: z.string().max(12).default(''),
     src: z.string().max(2000).default(''),
     price: z.int().min(0).max(10000).default(40),
     out: z.boolean().default(false),
     product_id: z.string().max(80).default(''),
    }),
   )
   .max(60)
   .default([]),
 }),
 fields: [
  { key: 'from', label: 'Beats from', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Beats. Micah adds a beat there once and it shows on every list.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Beats, in their order. Up to 50.' },
  { key: 'current', label: 'Only the release', widget: 'text', placeholder: '{slug}', when: { from: 'collection' }, help: 'In the Releases page design keep {slug}: only the beats on that release. Empty: every beat.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'The shelf' },
  { key: 'title', label: 'Heading', widget: 'text', inline: true, help: '[n] is how many beats the list has ("[n] beats").' },
  { key: 'aside', label: 'Line beside the heading', widget: 'text', inline: true, placeholder: '14 beats · one player, it keeps going while you scroll' },
  {
   key: 'rows',
   when: { from: { not: 'collection' } },
   label: 'Beats',
   widget: 'items',
   itemLabel: 'title',
   max: 60,
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'bpm', label: 'BPM', widget: 'text', placeholder: '88' },
    { key: 'key', label: 'Key', widget: 'text', placeholder: 'D minor' },
    { key: 'tags', label: 'Moods', widget: 'tags', max: 4, placeholder: 'Dark', help: 'The chips filter by these words.' },
    { key: 'length', label: 'Length', widget: 'text', placeholder: '2:54' },
    { key: 'src', label: 'Audio file (MP3 address)', widget: 'text', placeholder: 'https://…/cold-water.mp3', help: 'Upload the MP3 to the media library (or anywhere public over https) and paste its address. Left empty, the row still lights up when played, with no sound.' },
    { key: 'price', label: 'Lease price ($)', widget: 'number', min: 0, max: 10000, step: 1 },
    { key: 'out', label: 'Sold out', widget: 'switch', help: 'Says Gone, and Get it is off. For a beat sold as an exclusive.' },
    { key: 'product_id', label: 'Product id', widget: 'text', placeholder: 'cold-water', help: 'How the bag and the order name this beat. Left empty, it’s made from the title.' },
   ],
  },
  {
   key: 'chips',
   label: 'Mood chips',
   widget: 'items',
   itemLabel: 'label',
   max: 10,
   help: 'A row of chips over the list that shows only the beats with that mood. The first, with no mood, shows them all. None, and there’s no row.',
   subfields: [
    { key: 'label', label: 'Chip', widget: 'text', inline: true, placeholder: 'Dark' },
    { key: 'value', label: 'Shows beats tagged', widget: 'text', placeholder: 'Dark', help: 'Empty shows every beat (the All chip).' },
   ],
  },
  { key: 'sort_label', label: 'Sort label', widget: 'text', inline: true, placeholder: 'Newest ↓', help: 'Drawn as “Sort: Newest ↓” beside the chips. The rows stay in the order above.' },
  { key: 'show', label: 'Rows before Show more', widget: 'stepper', min: 1, max: 60 },
  { key: 'more_label', label: 'Show more button', widget: 'text', inline: true, help: '[n] becomes how many more there are.' },
  {
   key: 'price_style',
   label: 'Price wording',
   widget: 'buttons',
   options: [
    { label: 'from $40', value: 'from' },
    { label: '$40 lease', value: 'lease' },
   ],
  },
  { key: 'lease', label: 'Usual lease price ($)', widget: 'number', min: 0, max: 10000, step: 1, help: 'For a beat with no price of its own.' },
  { key: 'get_label', label: 'Get it button', widget: 'text', inline: true },
  { key: 'gone_label', label: 'Sold-out price', widget: 'text', inline: true },
  { key: 'out_tag', label: 'Sold-out tag', widget: 'text', inline: true },
  { key: 'lease_label', label: 'Lease choice', widget: 'text', inline: true, help: 'Drawn as “Lease · $40” in the Get it panel. It puts the lease in the bag.' },
  { key: 'exclusive_label', label: 'Exclusive choice', widget: 'text', inline: true },
  { key: 'exclusive_to', label: 'Exclusive goes to', widget: 'text', link: true, placeholder: '/studio/brief?need=Custom%20beat#brief' },
  { key: 'licence_note', label: 'Line about the licence', widget: 'textarea', inline: true },
 ],
 defaults: {
  eyebrow: 'The shelf',
  title: 'Every beat',
  aside: '14 beats · one player, it keeps going while you scroll',
  chips: [
   { label: 'All', value: '' },
   { label: 'Dark', value: 'Dark' },
   { label: 'Bounce', value: 'Bounce' },
   { label: 'Soul', value: 'Soul' },
   { label: 'Drill', value: 'Drill' },
   { label: 'Lo-fi', value: 'Lo-fi' },
  ],
  sort_label: 'Newest ↓',
  show: 8,
  more_label: 'Show [n] more',
  price_style: 'from',
  lease: 40,
  get_label: 'Get it',
  gone_label: 'Gone',
  out_tag: 'All gone',
  lease_label: 'Lease',
  exclusive_label: 'Exclusive · ask',
  exclusive_to: '/studio/brief?need=Custom%20beat#brief',
  licence_note: 'Lease: WAV + MP3, put it on your song, stream it, sell it; credit “prod. LUCI”. Exclusive: it\'s yours alone and comes off the site.',
  rows: SHELF,
 },
 wys: {
  eyebrow: [],
  title: [],
  aside: [],
  'rows.*.title': [],
  'chips.*.label': [],
  sort_label: [],
  more_label: [],
  get_label: [],
  gone_label: [],
  out_tag: [],
  lease_label: [],
  exclusive_label: [],
  licence_note: [],
 },
});
