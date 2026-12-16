import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { MILK_FROM_OPTIONS, MILK_SERVICE_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): the Studio's step 1, "Pick what you need": tiles to tick (a
// check box, a "from" price, a caps title and a line), and under them a bar
// that adds up what's picked ("2 picked: Mixing + Mastering · typically $160
// a song") with a button down to the brief. What's ticked is shared with the
// Studio brief block (sessionStorage and a window event), and a link can
// tick tiles with ?need=Mixing,Mastering (each tile's Form option).
const tile = z.object({
 title: z.string().max(40).default(''),
 text: z.string().max(200).default(''),
 from: z.string().max(24).default(''),
 typical: z.string().max(8).default(''),
 need: z.string().max(60).default(''),
});

export default defineBlock({
 type: 'milk_services',
 label: 'Pick what you need',
 description: 'Service tiles to tick, adding up a typical price',
 category: 'cta',
 icon: 'checks',
 owner: 'MILK',
 has_items: true,
 keywords: ['services', 'studio', 'pick', 'tiles', 'hire', 'mixing', 'mastering', 'recording', 'brief', 'quote'],
 presets: [
  {
   key: 'collection',
   label: 'From the Studio services collection',
   description: 'Read from the Studio services collection',
   data: { from: 'collection', source: milkSourceDefault('services', MILK_SERVICE_KEYS) },
  },
 ],
 schema: z.object({
  // Typed here, or the Studio services collection, in its order.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  eyebrow: z.string().max(60).default(''),
  title: z.string().max(120).default(''),
  aside: z.string().max(160).default(''),
  tiles: z.array(tile).max(9).default([]),
  summary_unit: z.string().max(30).default('a song'),
  none_text: z.string().max(80).default(''),
  next_label: z.string().max(40).default(''),
  next_to: z.string().max(2000).default(''),
 }),
 fields: [
  { key: 'from', label: 'From', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Studio services. Micah edits them there.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Studio services, in their order.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'aside', label: 'Beside the heading', widget: 'text', inline: true },
  {
   key: 'tiles',
   when: { from: { not: 'collection' } },
   label: 'Tiles',
   widget: 'items',
   itemLabel: 'title',
   max: 9,
   help: 'Three across, two rows read best.',
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'Line', widget: 'textarea', inline: true },
    { key: 'from', label: 'From price', widget: 'text', inline: true, placeholder: 'from $40', help: 'Red, top right. "ask" for none.' },
    { key: 'typical', label: 'Typical price', widget: 'number', min: 0, placeholder: '120', help: 'What it usually costs, in dollars, for the total under the tiles. Leave it empty and the total says "+ ask".' },
    { key: 'need', label: 'Form option', widget: 'text', placeholder: 'Mixing', help: 'The exact option in the Hire form this tile ticks. Also what ?need= in a link matches.' },
   ],
  },
  { key: 'summary_unit', label: 'Price is for', widget: 'text', placeholder: 'a song', help: 'After the typical total: "$160 a song".' },
  { key: 'none_text', label: 'With nothing picked', widget: 'text', inline: true },
  { key: 'next_label', label: 'Button', widget: 'text', inline: true },
  { key: 'next_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '#brief' },
 ],
 defaults: {
  eyebrow: 'Step 1',
  title: 'Pick what you need',
  aside: "Tick as many as you want. It's all me.",
  tiles: [
   { title: 'Recording', text: 'Vocals or instruments, tracked clean at [my place]. Bring your session or a rough.', from: 'from $40/hr', typical: '', need: 'Recording' },
   { title: 'Mixing', text: 'Send stems, get a mix that hits. Two rounds of notes included.', from: 'from $120', typical: '120', need: 'Mixing' },
   { title: 'Mastering', text: 'Loud, clear, ready for streaming. Same day for singles, usually.', from: 'from $40', typical: '40', need: 'Mastering' },
   { title: 'Custom beat', text: 'Built from scratch around your sound. Stems and exclusive rights included.', from: 'from $200', typical: '200', need: 'Custom beat' },
   { title: 'Cover art', text: 'An original painting or a digital piece for your single or album.', from: 'from $150', typical: '150', need: 'Cover art' },
   { title: 'The whole thing', text: 'Beat, recording, mix, master and cover. One price, one person.', from: 'ask', typical: '', need: 'The whole thing' },
  ],
  summary_unit: 'a song',
  none_text: 'Pick one or more',
  next_label: 'Next: tell me about it',
  next_to: '#brief',
 },
 wys: { eyebrow: [], title: [], aside: [], 'tiles.*.title': [], 'tiles.*.text': [], 'tiles.*.from': [], none_text: [], next_label: [] },
});
