import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, head, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// The story by decade: a line runs down the middle like a stream, each
// decade a round year badge on it, with its words on one side and an old
// print on the other, swapping sides as it goes. On phones the line runs
// down the left.
const era = (year, title, body, caption = '') => ({ year, title, body: richText(body), photo: { src: '', alt: '' }, caption });

export default defineBlock({
 type: 'lj_timeline',
 label: 'Lake Julian timeline',
 description: 'The story decade by decade, on a stream line with old prints',
 category: 'content',
 icon: 'events',
 owner: OWNER,
 keywords: ['timeline', 'history', 'story', 'decades', 'years', 'about', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  items: z.array(z.object({ year: text(16), title: text(80), body: richTextSchema.default(richText('')), photo: photoShape, caption: text(80) })).max(16).default([]),
  tone: toneShape('paper'),
 }),
 fields: [
  ...headFields,
  { key: 'items', label: 'Decades', widget: 'items', itemLabel: 'year', max: 16, subfields: [{ key: 'year', label: 'Year or decade', widget: 'text', inline: true }, { key: 'title', label: 'Title', widget: 'text', inline: true }, { key: 'body', label: 'Words', widget: 'html', inline: true }, { key: 'photo', label: 'Photo', widget: 'image' }, { key: 'caption', label: 'Handwritten caption', widget: 'text', inline: true }] },
  toneField,
 ],
 defaults: {
  ...head('Decade by decade', 'Nearly ninety years', 'on the same springs.'),
  items: [
   era('1937', 'Julian’s lake', 'Julian Dvorak stocks a spring-fed lake in Cary with trout and opens it to anyone who wants to fish.'),
   era('1960s', 'A family place', 'Kids, picnic tables and bragging rights. Families start coming back every summer.'),
   era('Today', 'Still family-run', 'The springs still run, and the family still welcomes every guest like one of their own.'),
  ],
  tone: 'paper',
 },
 wys: { ...headWys, 'items.*.year': [], 'items.*.title': [], 'items.*.body': ['bold', 'italic', 'link'], 'items.*.caption': [] },
});
