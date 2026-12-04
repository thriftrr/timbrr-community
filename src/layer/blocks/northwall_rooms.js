import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, richText, richTextSchema, taglineField } from '../schema/define.js';

// North Wall's rooms: the gym's two to four rooms under a big headline, each
// a photo, its size (a number and a small unit), a name, a line of summary
// and a few facts (a bold value and what it means), with an optional note of
// small print under them all. It holds no buttons: a room isn't a page.
// The look (`look`) only moves those parts:
//  plan    the photos side by side, each as wide as its room is big (to
//          scale, a tiny room drawn at about 15% of the row), the size on
//          the photo and the words under it (the default)
//  panels  tall photos, the words on the photo under a shade
// Floor plan reads each size's digits ("1,300" → 1300). If any room's size
// is empty or has no number, the rooms share the row evenly instead.
const fact = z.object({
 value: z.string().max(40).default(''),
 label: z.string().max(80).default('New fact'),
});

export default defineBlock({
 type: 'northwall_rooms',
 label: 'Rooms',
 description: 'The gym’s rooms: a photo, its size, a line and a few facts each',
 category: 'common',
 icon: 'cards',
 owner: 'North Wall',
 keywords: ['rooms', 'areas', 'spaces', 'facilities', 'square feet', 'floor plan', 'bouldering', 'auto-belay', 'training', 'our gym'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  items: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     title: z.string().max(80).default('New room'),
     size: z.string().max(20).default(''),
     unit: z.string().max(12).default('ft²'),
     summary: z.string().max(200).default(''),
     facts: z.array(fact).max(4).default([]),
    }),
   )
   .max(4)
   .default([]),
  note: richTextSchema.default(richText('')),
  look: z.enum(['plan', 'panels']).default('plan'),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'items',
   label: 'Rooms',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   help: 'Two to four read best.',
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image' },
    { key: 'title', label: 'Name', widget: 'text', inline: true, placeholder: 'Bouldering room' },
    { key: 'size', label: 'Size', widget: 'text', inline: true, placeholder: '1,300', help: 'A number, like 1,300. In Floor plan each photo is as wide as its room is big. Leave it empty for none.' },
    { key: 'unit', label: 'Unit', widget: 'text', inline: true, placeholder: 'ft²', help: 'Small, after the size.' },
    { key: 'summary', label: 'Summary', widget: 'textarea', inline: true, help: 'A line or two under the name. Leave it empty for none.' },
    {
     key: 'facts',
     label: 'Facts',
     widget: 'items',
     itemLabel: 'label',
     max: 4,
     subfields: [
      { key: 'value', label: 'Value', widget: 'text', inline: true, placeholder: '200+', help: 'Bold, first. Leave it empty for none.' },
      { key: 'label', label: 'Fact', widget: 'text', inline: true, placeholder: 'routes' },
     ],
    },
   ],
  },
  { key: 'note', label: 'Note', widget: 'html', inline: true, help: 'Small print under the rooms. Leave it empty for none.' },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Floor plan', value: 'plan' },
    { label: 'Panels', value: 'panels' },
   ],
   help: 'Floor plan makes each photo as wide as its room is big. Panels reads best on the Dark background.',
  },
 ],
 defaults: {
  tagline: 'Inside the gym',
  headline: 'Built for every kind of session.',
  look: 'plan',
  items: [
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/IMG_5581-scaled.jpg', alt: 'A climber on the bouldering wall while friends watch' },
    title: 'Bouldering room',
    size: '1,300',
    unit: 'ft²',
    summary: 'Every route is graded to outdoor standards.',
    facts: [
     { value: '200+', label: 'routes' },
     { value: 'V0–V10', label: 'with harder ones left ungraded' },
     { value: 'Weekly', label: 'wall resets' },
    ],
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/IMG_4017-scaled.jpg', alt: 'A climber on a rope in the auto-belay room' },
    title: 'Auto-belay room',
    size: '600',
    unit: 'ft²',
    summary: 'Taller walls, and a soft catch if you fall.',
    facts: [
     { value: '30', label: 'routes' },
     { value: 'Top-rope', label: 'lines too' },
    ],
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/IMG_5617-scaled.jpg', alt: 'Lit holds on the systems board' },
    title: 'Training room',
    size: '1,600',
    unit: 'ft²',
    summary: 'Get stronger between climbing days.',
    facts: [
     { value: 'Campus board', label: '+ systems board' },
     { value: '1″ + 2″', label: 'slackline rigs' },
     { value: 'Yoga', label: 'mats + blocks' },
    ],
   },
  ],
  note: richText(''),
 },
 wys: {
  tagline: [],
  headline: [],
  'items.*.title': [],
  'items.*.size': [],
  'items.*.unit': [],
  'items.*.summary': [],
  'items.*.facts.*.value': [],
  'items.*.facts.*.label': [],
  note: ['bold', 'italic', 'link', 'clear'],
 },
});
