import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, iconDrawing, taglineField } from '../schema/define.js';

// North Wall's stat strip: a few big numbers with what they mean, in the
// gym's look. A Strip between two heavy rules, framed Tiles with the hard
// offset shadow, or a centered Band with an icon over each number. "Words
// beside" puts a headline, a few words and a button to the left and the
// numbers two by two. Each number can carry a small unit after it (ft²,
// rooms). Numbers are kept as { value, label } like the Core Stats block's,
// so a page's stats carry over when the block is swapped.
const ICONS = buttonsField.subfields.find((field) => field.key === 'icon');

export default defineBlock({
 type: 'northwall_stats',
 label: 'Stat strip',
 description: 'A few big numbers with what they mean',
 category: 'common',
 icon: 'stats',
 owner: 'North Wall',
 keywords: ['stats', 'numbers', 'by the numbers', 'facts', 'figures', 'square feet', 'counter'],
 presets: [
  { key: 'band', label: 'Number band', description: 'Centered numbers under icons, on the brand color', data: { look: 'band', background: 'brand' } },
  { key: 'beside', label: 'Numbers beside words', description: 'A headline and a button beside the numbers', data: { layout: 'beside', headline: 'By the numbers' } },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: z.string().max(400).default(''),
  buttons: z.array(buttonSchema).max(1).default([]),
  items: z
   .array(
    z.object({
     value: z.string().max(20).default('100'),
     unit: z.string().max(12).default(''),
     label: z.string().max(80).default(''),
     icon: z.union([z.string().max(24), iconDrawing]).default(''),
    }),
   )
   .max(4)
   .default([]),
  look: z.enum(['strip', 'tiles', 'band']).default('strip'),
  layout: z.enum(['row', 'beside']).default('row'),
  count_up: z.boolean().default(false),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'items',
   label: 'Numbers',
   widget: 'items',
   itemLabel: 'value',
   max: 4,
   help: 'Two to four read best.',
   subfields: [
    { key: 'value', label: 'Number', widget: 'text', inline: true, placeholder: '3,500' },
    { key: 'unit', label: 'Unit', widget: 'text', inline: true, placeholder: 'ft²', help: 'Small, after the number. Leave it empty for none.' },
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'of climbing and training space' },
    { ...ICONS, label: 'Icon', when: { '^look': 'band' }, help: 'Over the number. Leave it empty for none.' },
   ],
  },
  { key: 'intro', label: 'Intro', widget: 'textarea', inline: true, when: { layout: 'beside' } },
  { ...buttonsField, label: 'Button', max: 1, when: { layout: 'beside' } },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Strip', value: 'strip' },
    { label: 'Tiles', value: 'tiles' },
    { label: 'Band', value: 'band' },
   ],
   help: 'Band centers the numbers under their icons; it reads best on the Brand background.',
  },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'In a row', value: 'row' },
    { label: 'Words beside', value: 'beside' },
   ],
   help: 'Words beside puts the headline, intro and button on the left and the numbers two by two.',
  },
  { key: 'count_up', label: 'Count up', widget: 'switch', help: 'Numbers climb to their value as they come into view. Words like “Weekly” just show. Anyone who has asked for less motion sees the number.' },
 ],
 defaults: {
  tagline: '',
  headline: '',
  intro: '',
  buttons: [],
  items: [
   { value: '3,500', unit: 'ft²', label: 'of climbing and training space', icon: '' },
   { value: '3', unit: 'rooms', label: 'Bouldering, auto-belay and top-rope, and training', icon: '' },
   { value: 'Weekly', unit: '', label: "a section of wall is reset, so there's always something new", icon: '' },
   { value: '$17', unit: '', label: 'for an adult day pass. Kids are $13.', icon: '' },
  ],
  look: 'strip',
  layout: 'row',
  count_up: false,
 },
 wys: { tagline: [], headline: [], intro: [], 'items.*.value': [], 'items.*.unit': [], 'items.*.label': [] },
});
