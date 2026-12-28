import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, head, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// A photo reel: prints in a row that runs off the edge of the page, scrolled
// with a branded bar (a trout-colored thumb on a soft track), the arrow
// buttons or a swipe. Prints alternate tall and wide, each with a
// handwritten caption under it.
export default defineBlock({
 type: 'lj_gallery',
 label: 'Lake Julian photo reel',
 description: 'Photos in a row that scrolls sideways, with handwritten captions and a branded scrollbar',
 category: 'content',
 icon: 'gallery',
 owner: OWNER,
 keywords: ['gallery', 'photos', 'reel', 'carousel', 'slider', 'pictures', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  items: z.array(z.object({ image: photoShape, caption: text(80) })).max(24).default([]),
  tone: toneShape('paper'),
 }),
 fields: [
  ...headFields,
  { key: 'items', label: 'Photos', widget: 'items', itemLabel: 'caption', max: 24, subfields: [{ key: 'image', label: 'Photo', widget: 'image' }, { key: 'caption', label: 'Caption', widget: 'text', inline: true }] },
  toneField,
 ],
 defaults: {
  ...head('From the farm', 'Generations of', 'good days.'),
  items: [
   { image: { src: '', alt: 'Families fishing around the pond under a bright blue sky' }, caption: 'A Saturday at the main pond' },
   { image: { src: '', alt: 'A man helping a young girl hold her first small fish' }, caption: 'A first catch, years ago' },
   { image: { src: '', alt: 'Red picnic tables beside the lake' }, caption: 'Picnic tables by the water' },
  ],
  tone: 'paper',
 },
 wys: { ...headWys, 'items.*.caption': [] },
});
