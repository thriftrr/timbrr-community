import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/orchard.js';

// A list of short terms and their meaning (Doop "Term" molecule): our values
// as tiles (the last one can be the dark mission tile), the Treehouse rooms
// as rows with a tag ("Room 100"), names and roles. An optional photo sits
// under the section head when the list is beside it.
export default defineBlock({
 type: 'orchard_terms',
 label: 'Orchard term list',
 description: 'Short terms and what they mean: values as tiles, rooms or roles as rows',
 category: 'content',
 icon: 'list',
 owner: 'The Orchard Church',
 keywords: ['values', 'list', 'rooms', 'terms', 'roles', 'beliefs', 'features'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  look: z.enum(['tiles', 'rows']).default('tiles'),
  columns: z.enum(['2', '3', '4']).default('3'),
  last_dark: z.boolean().default(false),
  photo: photoShape,
  tone: toneShape,
  items: z.array(z.object({ tag: text(30), term: text(80), text: text(400) })).max(16).default([]),
 }),
 fields: [
  ...headFields,
  { key: 'look', label: 'Look', widget: 'buttons', options: [{ label: 'Tiles', value: 'tiles' }, { label: 'Rows beside the head', value: 'rows' }] },
  { key: 'columns', label: 'Columns', widget: 'buttons', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }], when: { look: 'tiles' } },
  { key: 'last_dark', label: 'Last tile in dark leaf', widget: 'switch', when: { look: 'tiles' } },
  { key: 'photo', label: 'Photo under the head', widget: 'image', when: { look: 'rows' } },
  toneField,
  { key: 'items', label: 'Items', widget: 'items', itemLabel: 'term', max: 16, subfields: [
   { key: 'tag', label: 'Tag', widget: 'text', inline: true, help: 'A short label in capitals beside it, like "Room 100". Rows only.' },
   { key: 'term', label: 'Term', widget: 'text', inline: true },
   { key: 'text', label: 'What it means', widget: 'textarea', inline: true },
  ] },
 ],
 defaults: {
  eyebrow: 'Our values',
  title: 'What guides',
  emphasis: 'everything we do',
  lead: 'Values are the beliefs of our church body that help guide our decisions and how we carry out everyday life.',
  look: 'tiles',
  columns: '3',
  last_dark: true,
  photo: { src: '', alt: '' },
  tone: 'surface',
  items: [
   { tag: '', term: 'People matter', text: 'Whoever you are, wherever you are at, whatever you are experiencing, you are important.' },
   { tag: '', term: 'Biblically rooted', text: 'Everything we do flows through the filter of Scripture.' },
   { tag: '', term: 'Selfless service', text: 'Using our gifts to meet the tangible needs of others.' },
   { tag: '', term: 'Persistent prayer', text: 'Recognizing God’s presence and seeking His will in all circumstances.' },
   { tag: '', term: 'Branching out', text: 'Reaching others here, near and far, with a gospel-centered love of Jesus.' },
   { tag: '', term: 'Our mission', text: 'Experiencing and sharing the life-changing love of Jesus.' },
  ],
 },
 wys: { ...headWys, 'items.tag': [], 'items.term': [], 'items.text': [] },
});
