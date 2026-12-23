import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Bar Pool Tables: the makers' strip. The names of the makers whose tables
// the shop restores, in the display italic, with one of the rail's diamonds
// between each. It is a seam between two sections, not a section: slim, with
// a hairline above and below on the page's ground, or a band of night felt.
// "Drift slowly" turns it into a slow marquee that stops under the pointer
// or the keyboard, and stays still for anyone who asked for less motion.
export default defineBlock({
 type: 'bpt_marquee',
 label: 'Makers strip',
 description: 'A slim strip of names in italic, a diamond between each: Valley, Dynamo, Great American',
 category: 'content',
 icon: 'divider',
 owner: 'Bar Pool Tables',
 keywords: ['marquee', 'makers', 'brands', 'names', 'strip', 'ticker', 'logos', 'valley', 'dynamo', 'bar pool tables'],
 // A seam with its own ground, room and lines.
 without: ['background', 'look_text', 'look_width', 'look_align', 'above', 'below', 'divider'],
 schema: z.object({
  items: z
   .array(z.object({ text: z.string().max(40).default('') }))
   .max(10)
   .default([]),
  label: z.string().max(80).default('Makers we restore'),
  tone: z.enum(['page', 'felt']).default('page'),
  motion: z.boolean().default(false),
 }),
 fields: [
  {
   key: 'items',
   label: 'Names',
   widget: 'items',
   itemLabel: 'text',
   max: 10,
   subfields: [{ key: 'text', label: 'Name', widget: 'text', inline: true, placeholder: 'Valley' }],
  },
  { key: 'label', label: 'Heading for screen readers', widget: 'text', placeholder: 'Makers we restore', help: 'Not shown. It says what the names are.' },
  {
   key: 'tone',
   label: 'Ground',
   widget: 'buttons',
   options: [
    { label: 'Page', value: 'page' },
    { label: 'Night felt', value: 'felt' },
   ],
   help: 'On the page the strip has a thin line above and below.',
  },
  { key: 'motion', label: 'Drift slowly', widget: 'switch', help: 'The names drift from right to left, and stop under the pointer. Still for visitors who ask for less motion.' },
 ],
 defaults: {
  items: [{ text: 'Valley' }, { text: 'Dynamo' }, { text: 'Great American' }, { text: 'Shelti' }, { text: 'Venture' }],
  label: 'Makers we restore',
  tone: 'page',
  motion: false,
 },
 wys: { 'items.*.text': [] },
});
