import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables: the night-felt page head. Home is the big hero (eyebrow,
// headline, a line, one brass button, a table's photo with its caption and
// three numbers); Page is an inner page's head; Compact is the Tables page's,
// with less room around it. The headline is the page's h1. From 900px a photo
// sits beside the words; without one the words keep a readable measure.
export default defineBlock({
 type: 'bpt_hero',
 label: 'Felt page head',
 description: 'The night-felt top of a page: headline, a line, a button, a photo and numbers',
 category: 'common',
 icon: 'hero',
 owner: 'Bar Pool Tables',
 keywords: ['hero', 'page head', 'header', 'headline', 'title', 'felt', 'intro', 'stats', 'bar pool tables'],
 presets: [
  { key: 'page', label: 'Inner page head', description: 'Eyebrow, the page’s title and a line', data: { size: 'page', tagline: 'Every table, before it leaves', headline: 'How we restore', body: 'New cloth, rails, pockets and locks on every table, in our family shop.', buttons: [], caption: '', stats: [] } },
  { key: 'compact', label: 'Tables page head', description: 'The title and one line, close to what follows', data: { size: 'compact', tagline: '', headline: '12 tables for sale', body: 'New cloth, rails, pockets and locks.', buttons: [], caption: '', stats: [] } },
 ],
 // Always night felt, with its own text colors and a left-set heading.
 without: ['background', 'look_text', 'look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  body: z.string().max(400).default(''),
  buttons: z.array(buttonSchema).max(2).default([]),
  image: imageSchema.default({ src: '', alt: '' }),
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
  { key: 'body', label: 'Body', widget: 'textarea', inline: true, ai: 'generate' },
  { ...buttonsField, max: 2 },
  { key: 'image', label: 'Photo', widget: 'image', help: 'Optional. A 4:3 well: under the button on phones, beside the words on wide screens.' },
  { key: 'caption', label: 'Photo caption', widget: 'text', inline: true, when: { image: { filled: true } }, help: 'One line under the photo.' },
  {
   key: 'stats',
   label: 'Numbers',
   widget: 'items',
   itemLabel: 'value',
   max: 3,
   help: 'Up to three, in a row above a thin line.',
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
  headline: 'The table from your favorite bar, rebuilt for your game room.',
  body: 'Real Valley, Dynamo and Great American tables, restored in our family shop and delivered to your door.',
  buttons: [{ label: 'See the tables', to: '/tables', style: 'solid', icon: '' }],
  image: { src: '', alt: '' },
  caption: '7′ Dynamo Knotted Pine, $1,600, one of 12 for sale.',
  stats: [
   { value: '644', label: 'tables sold' },
   { value: '2016', label: 'selling online since' },
   { value: '16', label: 'letters from buyers' },
  ],
  size: 'home',
 },
 wys: { tagline: [], headline: [], body: [], caption: [], 'stats.*.value': [], 'stats.*.label': [] },
});
