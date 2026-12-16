import { z } from 'zod';
import { collectionSourceSchema, defineBlock, richText, richTextSchema } from '../schema/define.js';
import { MILK_FROM_OPTIONS, MILK_FAQ_KEYS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): "Good to know", Studio's questions. The eyebrow and heading on
// the left; on the right a heavy rule, then one row per question with the
// question in caps on the left and the answer beside it. Every answer stays
// open, as drawn (no accordion). On a phone it stacks.
export default defineBlock({
 type: 'milk_faq',
 label: 'Good to know',
 description: 'A few questions, each answered beside it',
 category: 'content',
 icon: 'faq',
 owner: 'MILK',
 has_items: true,
 keywords: ['faq', 'questions', 'answers', 'good to know', 'help', 'luci'],
 presets: [
  {
   key: 'collection',
   label: 'From the FAQ collection',
   description: 'Read from the FAQ collection',
   data: { from: 'collection', source: milkSourceDefault('faq', MILK_FAQ_KEYS) },
  },
 ],
 schema: z.object({
  // Typed here, or the FAQ collection, in its order.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  items: z
   .array(z.object({ q: z.string().max(200).default('New question'), a: richTextSchema.default(richText('')) }))
   .max(20)
   .default([]),
 }),
 fields: [
  { key: 'from', label: 'From', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: FAQ. Micah edits them there.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'FAQ, in their order.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'Questions' },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  {
   key: 'items',
   when: { from: { not: 'collection' } },
   label: 'Questions',
   widget: 'items',
   itemLabel: 'q',
   max: 20,
   subfields: [
    { key: 'q', label: 'Question', widget: 'text', inline: true },
    { key: 'a', label: 'Answer', widget: 'html', inline: true },
   ],
  },
 ],
 defaults: {
  eyebrow: 'Questions',
  title: 'Good to know',
  items: [
   { q: 'How long does it take?', a: richText('A mix is about a week. Mastering a single, a day or two. Rush jobs, ask, and I\'ll tell you honestly if I can.') },
   { q: 'How many revisions?', a: richText('Two rounds of notes on a mix, one on a master. After that it\'s [$__] a round. Most songs land in one.') },
   { q: 'What files do I send and get?', a: richText('Send WAV stems, 24-bit, all starting at zero. You get the final WAV + MP3, an instrumental and a clean version.') },
   { q: 'How do I pay?', a: richText('Venmo, straight to me. Half to book the work, half when you approve the final. [Cash in person works too.] No card forms, no middlemen.') },
  ],
 },
 wys: { eyebrow: [], title: [], 'items.*.q': [], 'items.*.a': ['bold', 'italic', 'link'] },
});
