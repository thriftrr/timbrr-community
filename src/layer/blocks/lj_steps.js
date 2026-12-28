import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, edgeField, edgeShape, head, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/lj.js';

// How it works: numbered steps, each on a red-and-white bobber, strung along
// a dotted fishing line that runs across the row (down the side on phones).
// A handwritten note can sit under the row ("First time? We'll show you.").
const step = (title, body) => ({ title, body: richText(body) });

export default defineBlock({
 type: 'lj_steps',
 label: 'Lake Julian steps',
 description: 'How it works: numbered steps on bobbers, strung on a fishing line',
 category: 'common',
 icon: 'cards',
 owner: OWNER,
 keywords: ['steps', 'how it works', 'process', 'first visit', 'numbered', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  items: z.array(z.object({ title: text(60), body: richTextSchema.default(richText('')) })).max(4).default([]),
  note: text(120),
  tone: toneShape('paper'),
  edge: edgeShape,
 }),
 fields: [
  ...headFields,
  { key: 'items', label: 'Steps', widget: 'items', itemLabel: 'title', max: 4, subfields: [{ key: 'title', label: 'Title', widget: 'text', inline: true }, { key: 'body', label: 'Words', widget: 'html', inline: true }] },
  { key: 'note', label: 'Handwritten note', widget: 'text', inline: true, help: 'Under the steps. Optional.' },
  toneField,
  edgeField,
 ],
 defaults: {
  ...head('How it works', 'Three steps to', 'your first trout.'),
  items: [
   step('Come as you are', 'No license, no reservation, no gear required. Rental and cane poles are waiting for you, and so is bait.'),
   step('Catch your fish', 'Our ponds are stocked with trout raised right here on the farm. First time? Staff will help you get started.'),
   step('Pay by the pound', 'Weigh your catch and pay for what you keep. We’ll clean it for you, too. Supper’s on you tonight.'),
  ],
  note: 'First time holding a rod? We’ll show you.',
  tone: 'paper',
  edge: 'none',
 },
 wys: { ...headWys, 'items.*.title': [], 'items.*.body': ['bold', 'italic', 'link'], note: [] },
});
