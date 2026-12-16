import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { MILK_FROM_OPTIONS, MILK_RATE_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): rate cards (Doop "Rate card"). Beats' "How buying a beat
// works" (Download, Lease, Exclusive) and Studio's "What it usually costs"
// (Recording, Mix + master, Mixing, Mastering). A section head with a short
// line beside it, then the cards in a row, three or four across (two on a
// tablet, stacked on a phone). Each card: the service in caps, the price big
// in mono with its unit beside it, what's included, a dashed hairline and
// the policy line in red mono with the ↻ mark. One card can be featured: a
// red top edge and an outline.
const card = (service, price, unit, text, policy, featured = false) => ({ service, price, unit, text, policy, featured });

export default defineBlock({
 type: 'milk_rates',
 label: 'Rate cards',
 description: 'Prices side by side, one card each, one featured',
 category: 'common',
 icon: 'pricing',
 owner: 'MILK',
 has_items: true,
 keywords: ['rates', 'prices', 'pricing', 'cost', 'licence', 'license', 'lease', 'mixing', 'mastering', 'recording', 'luci'],
 presets: [
  {
   key: 'collection',
   label: 'From the Studio rates collection',
   description: 'Read from the Studio rates collection',
   data: { from: 'collection', source: milkSourceDefault('rates', MILK_RATE_KEYS) },
  },
  {
   key: 'studio',
   label: 'Studio rates',
   description: 'Recording, mixing and mastering, four across',
   data: {
    eyebrow: 'Rates',
    title: 'What it usually costs',
    aside: 'Sample prices · you get an exact one before anything starts',
    cards: [
     card('Recording', '$40', 'per hour', 'Tracking at [my place]. Rough mix to take home the same night.', '2-hour minimum'),
     card('Mix + master', '$160', 'per song, typical', 'Stems in, a finished record out. WAV + MP3, instrumental and clean version.', '2 rounds of notes', true),
     card('Mixing', '$120', 'per song, typical', 'Up to 40 stems. Vocal tuning and timing included.', '2 rounds of notes'),
     card('Mastering', '$40', 'per song', 'Streaming-ready master, plus a loud club version if you want it.', '1 round of notes'),
    ],
   },
  },
 ],
 schema: z.object({
  // Typed here, or the Studio rates collection, in its order.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  aside: z.string().max(200).default(''),
  cards: z
   .array(
    z.object({
     service: z.string().max(60).default('New service'),
     price: z.string().max(20).default(''),
     unit: z.string().max(40).default(''),
     text: z.string().max(400).default(''),
     policy: z.string().max(80).default(''),
     featured: z.boolean().default(false),
    }),
   )
   .max(4)
   .default([]),
 }),
 fields: [
  { key: 'from', label: 'From', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Studio rates. Micah edits them there.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Studio rates, in their order.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'Plain words' },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'aside', label: 'Line beside the heading', widget: 'text', inline: true, placeholder: 'Every beat, same three ways' },
  {
   key: 'cards',
   when: { from: { not: 'collection' } },
   label: 'Cards',
   widget: 'items',
   itemLabel: 'service',
   max: 4,
   help: 'Three or four read best.',
   subfields: [
    { key: 'service', label: 'Service', widget: 'text', inline: true },
    { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$40' },
    { key: 'unit', label: 'Unit', widget: 'text', inline: true, placeholder: 'per song' },
    { key: 'text', label: 'What’s included', widget: 'textarea', inline: true },
    { key: 'policy', label: 'Policy line', widget: 'text', inline: true, placeholder: '2 rounds of notes' },
    { key: 'featured', label: 'Featured', widget: 'switch', help: 'A red top edge and an outline. One per row.' },
   ],
  },
 ],
 defaults: {
  eyebrow: 'Plain words',
  title: 'How buying a beat works',
  aside: 'Every beat, same three ways',
  cards: [
   card('Download', '$8+', 'name your price', 'MP3 of the tape or the track, for listening. You can\'t put it on your own release.', 'Emailed once paid'),
   card('Lease', '$40', 'per beat', 'WAV + MP3. Put it on your song, stream it, sell it, play it live. Others can lease it too.', 'Credit: prod. LUCI', true),
   card('Exclusive', 'Ask', 'from $300, sample', 'WAV, MP3 and the stems. It\'s yours alone: it comes off the site the day you pay.', 'One buyer, ever'),
  ],
 },
 wys: { eyebrow: [], title: [], aside: [], 'cards.*.service': [], 'cards.*.price': [], 'cards.*.unit': [], 'cards.*.text': [], 'cards.*.policy': [] },
});
