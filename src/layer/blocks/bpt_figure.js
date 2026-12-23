import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// Bar Pool Tables: one photo, shown whole, with its caption. In a thin mat
// like a print on the shop wall; "Edge to edge" drops the mat and runs the
// photo across the screen, its caption back on the page's line. A table's
// number can be stamped on the top corner.
export default defineBlock({
 type: 'bpt_figure',
 label: 'Framed photo',
 description: 'One photo shown whole in a mat, with a caption and a table’s number',
 category: 'content',
 icon: 'media',
 owner: 'Bar Pool Tables',
 inside: true,
 insideWithout: ['width'],
 keywords: ['photo', 'figure', 'image', 'picture', 'frame', 'caption', 'crew', 'shop', 'bar pool tables'],
 // Its ground is its own (Ground, below), and nothing in it is a heading.
 without: ['background', 'look_text', 'look_width', 'look_align'],
 schema: z.object({
  image: imageSchema.default({ src: '', alt: '' }),
  caption: z.string().max(240).default(''),
  // 'whole' shows all of the photo at its own shape; 'well' crops it to 4:3.
  fit: z.enum(['whole', 'well']).default('whole'),
  width: z.enum(['text', 'wide', 'bleed']).default('wide'),
  tag: z.string().max(40).default(''),
  tone: z.enum(['page', 'felt']).default('page'),
 }),
 fields: [
  { key: 'image', label: 'Photo', widget: 'image' },
  { key: 'caption', label: 'Caption', widget: 'textarea', inline: true, help: 'A line under the photo. Leave it empty for none.' },
  {
   key: 'fit',
   label: 'Photo shape',
   widget: 'buttons',
   options: [
    { label: 'Whole photo', value: 'whole' },
    { label: '4:3, cropped', value: 'well' },
   ],
   help: 'Whole photo keeps its own shape and is never cropped.',
  },
  {
   key: 'width',
   label: 'Width',
   widget: 'buttons',
   options: [
    { label: 'Text', value: 'text' },
    { label: 'Page', value: 'wide' },
    { label: 'Edge to edge', value: 'bleed' },
   ],
   help: 'Text is as wide as a column of reading. Edge to edge has square corners and no mat.',
  },
  { key: 'tag', label: 'Photo tag', widget: 'text', inline: true, placeholder: 'Table 031124A', help: 'A table’s number, stamped on the photo’s top corner. Leave it empty for none.' },
  {
   key: 'tone',
   label: 'Ground',
   widget: 'buttons',
   options: [
    { label: 'Page', value: 'page' },
    { label: 'Night felt', value: 'felt' },
   ],
  },
 ],
 defaults: {
  image: { src: '', alt: '' },
  caption: 'Randy and the crew in the shop, between tables.',
  fit: 'whole',
  width: 'wide',
  tag: '',
  tone: 'page',
 },
 wys: { caption: [], tag: [] },
});
