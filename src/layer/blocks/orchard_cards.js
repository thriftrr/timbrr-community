import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/orchard.js';

// A grid of cards (Doop "Card" molecule, "Faith was never meant to be walked
// alone"): a section head with a link at its right, then two to four columns
// of cards, each a photo, a chip (when it meets), a title, a few words and a
// link. The cards are typed here, or come from a collection (Ministries): a
// card per entry, its photo, chip and words from the fields named below.
export default defineBlock({
 type: 'orchard_cards',
 label: 'Orchard cards',
 description: 'A grid of photo cards, typed here or from a collection like Ministries',
 category: 'content',
 icon: 'cards',
 owner: 'The Orchard Church',
 keywords: ['cards', 'grid', 'ministries', 'groups', 'next steps', 'collection'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  more_label: text(40),
  more_to: z.string().max(2000).default(''),
  columns: z.enum(['2', '3', '4']).default('3'),
  tone: toneShape,
  from: z.enum(['own', 'collection']).default('own'),
  cards: z
   .array(z.object({ photo: photoShape, chip: text(40), title: text(80), text: text(300), link: text(40), to: z.string().max(2000).default('') }))
   .max(12)
   .default([]),
  source: collectionSourceSchema,
  chip_field: z.string().max(40).default(''),
  text_field: z.string().max(40).default(''),
  link: text(40),
 }),
 fields: [
  ...headFields,
  { key: 'more_label', label: 'Link beside the title', widget: 'text', inline: true },
  { key: 'more_to', label: 'Link beside the title goes to', widget: 'text', link: true },
  { key: 'columns', label: 'Columns', widget: 'buttons', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }] },
  toneField,
  { key: 'from', label: 'Cards come from', widget: 'buttons', options: [{ label: 'Typed here', value: 'own' }, { label: 'A collection', value: 'collection' }] },
  { key: 'cards', label: 'Cards', widget: 'items', itemLabel: 'title', max: 12, when: { from: 'own' }, subfields: [
   { key: 'photo', label: 'Photo', widget: 'image' },
   { key: 'chip', label: 'Chip', widget: 'text', inline: true, help: 'When it meets, or who it’s for.' },
   { key: 'title', label: 'Title', widget: 'text', inline: true },
   { key: 'text', label: 'Words', widget: 'textarea', inline: true },
   { key: 'link', label: 'Link words', widget: 'text', inline: true },
   { key: 'to', label: 'Goes to', widget: 'text', link: true },
  ] },
  { key: 'source', label: 'Which entries', widget: 'collection', when: { from: 'collection' } },
  { key: 'chip_field', label: 'Chip from the field', widget: 'text', when: { from: 'collection' }, help: 'The key of a field, like "when". Empty: no chip.' },
  { key: 'text_field', label: 'Words from the field', widget: 'text', when: { from: 'collection' }, help: 'The key of a field, like "summary". Empty: the first long text.' },
  { key: 'link', label: 'Link words on each card', widget: 'text', inline: true, when: { from: 'collection' } },
 ],
 defaults: {
  eyebrow: 'Get connected',
  title: 'Faith was never meant to be',
  emphasis: 'walked alone',
  lead: '',
  more_label: 'All ministries',
  more_to: '/connect',
  columns: '3',
  tone: 'ground',
  from: 'own',
  cards: [
   { photo: { src: '', alt: '' }, chip: 'Weekly, in homes', title: 'Connect Groups', text: 'A few families, a living room and last Sunday’s message. More conversation than class.', link: 'Find a group', to: '/connect' },
   { photo: { src: '', alt: '' }, chip: 'Wednesdays 6:30 pm', title: 'Orchard Youth', text: 'Students in 6th to 12th grade, together for fun, encouragement and a challenging time in the Word.', link: 'Meet the youth team', to: '/youth' },
   { photo: { src: '', alt: '' }, chip: 'When you’re ready', title: 'Baptism', text: 'Ready to take the step? We’d love to celebrate your faith in Jesus with you.', link: 'Ask about baptism', to: '/baptism' },
  ],
  source: { collection: 'ministries', sort: 'title', dir: 'asc', limit: 12 },
  chip_field: 'when',
  text_field: 'summary',
  link: 'Learn more',
 },
 wys: { ...headWys, more_label: [], link: [], 'cards.chip': [], 'cards.title': [], 'cards.text': [], 'cards.link': [] },
});
