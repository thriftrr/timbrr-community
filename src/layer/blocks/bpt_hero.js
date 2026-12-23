import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables: the night-felt page head. Home is the big hero (the rail's
// sights, eyebrow, headline, a line, one brass button, a table's photo in its
// mat with a caption, and three numbers); Page is an inner page's head;
// Compact is the Tables page's, with less room around it. The headline is the
// page's h1, and may end in one phrase set in the italic (`headline_em`).
// From 900px a photo sits beside the words, and on Home it hangs over the
// felt's bottom edge; without one the words keep a readable measure.
export default defineBlock({
 type: 'bpt_hero',
 label: 'Felt page head',
 description: 'The night-felt top of a page: headline, a line, a button, a photo and numbers',
 category: 'common',
 icon: 'hero',
 owner: 'Bar Pool Tables',
 keywords: ['background photo', 'backdrop', 'hero', 'page head', 'header', 'headline', 'title', 'felt', 'intro', 'stats', 'bar pool tables'],
 presets: [
  { key: 'page', label: 'Inner page head', description: 'Eyebrow, the page’s title and a line', data: { size: 'page', tagline: 'Every table, before it leaves', headline: 'How we restore', headline_em: '', body: 'New cloth, rails, pockets and locks on every table, in our family shop.', buttons: [], caption: '', stats: [] } },
  { key: 'compact', label: 'Tables page head', description: 'The title and one line, close to what follows', data: { size: 'compact', tagline: '', headline: '12 tables for sale', headline_em: '', body: 'New cloth, rails, pockets and locks.', buttons: [], caption: '', stats: [] } },
 ],
 // Always night felt, with its own text colors and a left-set heading.
 without: ['background', 'look_text', 'look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  // The headline's last phrase, set in the italic. Empty: the headline alone.
  headline_em: z.string().max(120).default(''),
  body: z.string().max(400).default(''),
  buttons: z.array(buttonSchema).max(2).default([]),
  image: imageSchema.default({ src: '', alt: '' }),
  // A photo behind the felt: the room the brand comes from (a bar, a pool
  // hall), darkened so the words read. Decoration only: it has no alt.
  backdrop: imageSchema.default({ src: '', alt: '' }),
  // 'well' crops the photo to 4:3; 'whole' shows all of it at its own shape.
  image_fit: z.enum(['well', 'whole']).default('well'),
  image_tag: z.string().max(40).default(''),
  caption: z.string().max(200).default(''),
  stats: z
   .array(z.object({ value: z.string().max(20).default(''), label: z.string().max(60).default('') }))
   .max(3)
   .default([]),
  size: z.enum(['home', 'page', 'compact']).default('home'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'rebuilt for your game room.', help: 'The headline’s last phrase, set in the italic. Leave it empty for none.' },
  { key: 'body', label: 'Body', widget: 'textarea', inline: true, ai: 'generate' },
  { ...buttonsField, max: 2 },
  { key: 'backdrop', label: 'Background photo', widget: 'image', help: 'Optional. Fills the felt behind the words, darkened so they stay readable: a bar, a pool hall, the shop. Wide photos work best.' },
  { key: 'image', label: 'Photo', widget: 'image', help: 'Optional. In a mat: under the button on phones, beside the words on wide screens.' },
  {
   key: 'image_fit',
   label: 'Photo shape',
   widget: 'buttons',
   when: { image: { filled: true } },
   options: [
    { label: '4:3, cropped', value: 'well' },
    { label: 'Whole photo', value: 'whole' },
   ],
   help: 'Whole photo keeps its own shape and is never cropped: for a photo of people.',
  },
  { key: 'image_tag', label: 'Photo tag', widget: 'text', inline: true, when: { image: { filled: true } }, placeholder: 'Table 031124A', help: 'A table’s number, stamped on the photo’s top corner. Leave it empty for none.' },
  { key: 'caption', label: 'Photo caption', widget: 'text', inline: true, when: { image: { filled: true } }, help: 'One line in the mat, under the photo.' },
  {
   key: 'stats',
   label: 'Numbers',
   widget: 'items',
   itemLabel: 'value',
   max: 3,
   help: 'Up to three, big, side by side under a thin line.',
   subfields: [
    { key: 'value', label: 'Number', widget: 'text', inline: true, placeholder: '644' },
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'tables sold' },
   ],
  },
  {
   key: 'size',
   label: 'Size',
   widget: 'buttons',
   options: [
    { label: 'Home', value: 'home' },
    { label: 'Page', value: 'page' },
    { label: 'Compact', value: 'compact' },
   ],
   help: 'Home is the big hero. Page is an inner page’s head. Compact is the Tables page’s, with the least room around it.',
  },
 ],
 defaults: {
  tagline: 'Restored in North Carolina',
  headline: 'The table from your favorite bar,',
  headline_em: 'rebuilt for your game room.',
  body: 'Real Valley, Dynamo and Great American tables, restored in our family shop and delivered to your door.',
  buttons: [{ label: 'See the tables', to: '/tables', style: 'solid', icon: '' }],
  image: { src: '', alt: '' },
  backdrop: { src: '', alt: '' },
  image_fit: 'well',
  image_tag: '',
  caption: '7′ Dynamo Knotted Pine, $1,600, one of 12 for sale.',
  stats: [
   { value: '644', label: 'tables sold' },
   { value: '2016', label: 'selling online since' },
   { value: '16', label: 'letters from buyers' },
  ],
  size: 'home',
 },
 wys: { tagline: [], headline: [], headline_em: [], body: [], image_tag: [], caption: [], 'stats.*.value': [], 'stats.*.label': [] },
});
