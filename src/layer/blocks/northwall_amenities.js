import { z } from 'zod';
import { buttonsField, defineBlock, headlineField, iconDrawing, imageSchema, richText, richTextSchema, taglineField } from '../schema/define.js';

// North Wall's "Pro shop" and what else the gym has: a heading and a few
// words on one side, a short list of amenities on the other, each an icon, a
// name and an optional line. No buttons and no links in the list. The look
// (`look`) only moves those parts:
//  list    the words left, the amenities as icon rows right (the default)
//  photo   a photo left, the words and a compact list right
const ICONS = buttonsField.subfields.find((field) => field.key === 'icon');

export default defineBlock({
 type: 'northwall_amenities',
 label: 'Shop & amenities',
 description: 'A few words beside a short list of what else is here',
 category: 'common',
 icon: 'list',
 owner: 'North Wall',
 keywords: ['amenities', 'pro shop', 'shop', 'gear', 'features', 'also here', 'list', 'icons', 'wifi', 'our gym'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  body: richTextSchema.default(richText('')),
  list_label: z.string().max(80).default(''),
  items: z
   .array(
    z.object({
     icon: z.union([z.string().max(24), iconDrawing]).default(''),
     title: z.string().max(80).default('New amenity'),
     line: z.string().max(140).default(''),
    }),
   )
   .max(6)
   .default([]),
  image: imageSchema.default({ src: '', alt: '' }),
  look: z.enum(['list', 'photo']).default('list'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'body', label: 'Words', widget: 'html', inline: true },
  { key: 'list_label', label: 'List label', widget: 'text', inline: true, placeholder: 'Also at North Wall', help: 'Small, over the list. Leave it empty for none.' },
  {
   key: 'items',
   label: 'Amenities',
   widget: 'items',
   itemLabel: 'title',
   max: 6,
   help: 'Three to six read best.',
   subfields: [
    { ...ICONS, label: 'Icon', help: 'Leave it empty for none.' },
    { key: 'title', label: 'Name', widget: 'text', inline: true, placeholder: 'Free Wi-Fi' },
    { key: 'line', label: 'Line', widget: 'text', inline: true, help: 'A few words under the name. Leave it empty for none.' },
   ],
  },
  { key: 'image', label: 'Photo', widget: 'image', when: { look: 'photo' } },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'List', value: 'list' },
    { label: 'Photo', value: 'photo' },
   ],
  },
 ],
 defaults: {
  tagline: 'Pro shop',
  headline: 'Gear up before you climb.',
  body: richText('Climbing shoes, harnesses, chalk bags, chalk and the rest of the essentials. Gift cards too, online or in person.'),
  list_label: 'Also at North Wall',
  items: [
   { icon: '', title: 'Scouts, youth & non-profit groups', line: '' },
   { icon: '', title: 'Climbing classes + personal training', line: '' },
   { icon: '', title: 'Free Wi-Fi', line: '' },
  ],
  image: { src: '', alt: '' },
  look: 'list',
 },
 wys: { tagline: [], headline: [], body: ['bold', 'italic', 'link', 'ul', 'clear'], list_label: [], 'items.*.title': [], 'items.*.line': [] },
});
