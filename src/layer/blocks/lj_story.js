import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, edgeField, edgeShape, head, headFields, headShape, headWys, link, photo, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// A chapter of the story: an old photo as a tilted print with a handwritten
// caption (and a second, smaller print tucked over its corner), beside the
// words, a pull quote and a link on. Photo left or right.
export default defineBlock({
 type: 'lj_story',
 label: 'Lake Julian story',
 description: 'Words beside a tilted old print with a handwritten caption, and a pull quote',
 category: 'content',
 icon: 'text_image',
 owner: OWNER,
 keywords: ['story', 'history', 'about', 'family', 'photo', 'quote', 'lake julian'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  body: richTextSchema.default(richText('')),
  quote: text(240),
  quote_by: text(80),
  more: text(40),
  to: link(''),
  photo: photoShape,
  caption: text(80),
  photo2: photoShape,
  side: z.enum(['left', 'right']).default('left'),
  tone: toneShape('spring'),
  edge: edgeShape,
 }),
 fields: [
  ...headFields,
  { key: 'body', label: 'Words', widget: 'html', inline: true },
  { key: 'quote', label: 'Pull quote', widget: 'textarea', inline: true },
  { key: 'quote_by', label: 'Who said it', widget: 'text', inline: true },
  { key: 'more', label: 'Link words', widget: 'text', inline: true },
  { key: 'to', label: 'Link', widget: 'text', link: true },
  { key: 'photo', label: 'Photo', widget: 'image' },
  { key: 'caption', label: 'Handwritten caption', widget: 'text', inline: true },
  { key: 'photo2', label: 'Small second photo', widget: 'image', help: 'Tucked over the corner. Optional.' },
  { key: 'side', label: 'Photo on the', widget: 'buttons', options: [{ label: 'Left', value: 'left' }, { label: 'Right', value: 'right' }] },
  toneField,
  edgeField,
 ],
 defaults: {
  ...head('Our story', 'It all began', 'in 1937…'),
  body: richText('Julian Dvorak had a love for nature and a vision for a family-friendly retreat. He stocked a spring-fed lake in Cary with trout and opened it to anyone who wanted to fish.', 'Nearly ninety years later, the springs still run, and the family still welcomes every guest like one of their own.'),
  quote: 'Whether you’re casting your very first line or returning for your fiftieth visit, you’re family here.',
  quote_by: 'The family',
  more: 'Walk through the decades',
  to: '/our-story',
  photo: photo('', 'Four kids at a picnic table in the 1960s, one proudly holding up a trout'),
  caption: 'Bragging rights, 1960s style',
  photo2: { src: '', alt: '' },
  side: 'left',
  tone: 'spring',
  edge: 'none',
 },
 wys: { ...headWys, body: ['bold', 'italic', 'link'], quote: [], quote_by: [], more: [], caption: [] },
});
