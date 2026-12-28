import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, head, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// Then & now: two photos of the same place, one over the other, with a
// handle to drag between them (a real range input, so keys and screen
// readers work). The old one is shown in sepia, each side wears its year.
export default defineBlock({
 type: 'lj_then_now',
 label: 'Lake Julian then & now',
 description: 'Drag between an old photo and a new one of the same place',
 category: 'content',
 icon: 'before_after',
 owner: OWNER,
 keywords: ['before', 'after', 'then', 'now', 'compare', 'slider', 'history', 'lake julian'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  then_photo: photoShape,
  then_label: text(30, 'Then'),
  now_photo: photoShape,
  now_label: text(30, 'Now'),
  caption: text(160),
  sepia: z.boolean().default(true),
  tone: toneShape('spring'),
 }),
 fields: [
  ...headFields,
  { key: 'then_photo', label: 'Old photo', widget: 'image' },
  { key: 'then_label', label: 'Old photo label', widget: 'text', inline: true },
  { key: 'now_photo', label: 'New photo', widget: 'image' },
  { key: 'now_label', label: 'New photo label', widget: 'text', inline: true },
  { key: 'caption', label: 'Caption', widget: 'text', inline: true },
  { key: 'sepia', label: 'Warm the old photo', widget: 'switch', help: 'A gentle sepia on the old photo.' },
  toneField,
 ],
 defaults: {
  ...head('Then & now', 'Drag to travel', 'through time.'),
  then_photo: { src: '', alt: 'The lake decades ago, in black and white' },
  then_label: 'Then',
  now_photo: { src: '', alt: 'The pond today in summer sun' },
  now_label: 'Now',
  caption: 'Same springs, same shade trees, nearly ninety years apart.',
  sepia: true,
  tone: 'spring',
 },
 wys: { ...headWys, then_label: [], now_label: [], caption: [] },
});
