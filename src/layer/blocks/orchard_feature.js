import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/orchard.js';

// Words beside one or two photos (Doop "Treehouse kids" on Home): a section
// head, a row of chips (ages, days), buttons, and the photos side by side,
// the second one smaller and raised. Photos left or right.
export default defineBlock({
 type: 'orchard_feature',
 label: 'Orchard feature',
 description: 'A section head, chips and buttons beside one or two photos',
 category: 'content',
 icon: 'text_image',
 owner: 'The Orchard Church',
 keywords: ['feature', 'split', 'image and text', 'photo', 'kids', 'about'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  chips: z.array(z.object({ text: text(40) })).max(8).default([]),
  buttons: buttonsShape,
  photo: photoShape,
  photo_two: photoShape,
  side: z.enum(['left', 'right']).default('left'),
  tone: toneShape,
 }),
 fields: [
  ...headFields,
  { key: 'chips', label: 'Chips', widget: 'items', itemLabel: 'text', max: 8, subfields: [{ key: 'text', label: 'Words', widget: 'text', inline: true }] },
  buttonsField(),
  { key: 'photo', label: 'Photo', widget: 'image' },
  { key: 'photo_two', label: 'Second photo (optional)', widget: 'image' },
  { key: 'side', label: 'Photos', widget: 'buttons', options: [{ label: 'Left', value: 'left' }, { label: 'Right', value: 'right' }] },
  toneField,
 ],
 defaults: {
  eyebrow: 'Treehouse kids',
  title: 'Safe, fun and rooted',
  emphasis: 'in God’s Word',
  lead: 'Kids start the morning worshiping with their families, then head to their own classrooms for Bible lessons with songs and crafts, led by teachers who love them.',
  chips: [{ text: 'Nursery · birth to 3' }, { text: 'PreK–K' }, { text: '1st–3rd grade' }, { text: '4th–5th grade' }, { text: 'Jr. High' }],
  buttons: [button('Meet the Treehouse', '/kids', 'outline')],
  photo: { src: '', alt: '' },
  photo_two: { src: '', alt: '' },
  side: 'left',
  tone: 'ground',
 },
 wys: { ...headWys, 'chips.text': [] },
});
