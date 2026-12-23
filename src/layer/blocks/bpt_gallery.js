import { z } from 'zod';
import { defineBlock, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables: a table's photos, as prints laid out on a table. Each one
// sits in a thin mat. "One large" sets the first photo big with the rest as
// small prints beside it (under it on a phone); "Even grid" gives every photo
// the same size, each with its caption.
//
// A photo is a link to its full picture, so it works with scripts off; with
// them on it opens large on night felt, where the others can be stepped
// through (the buttons, the arrow keys or a swipe) and the caption and "3 of 6"
// are read out.
//
// With no photos the site draws nothing at all.
export default defineBlock({
 type: 'bpt_gallery',
 label: 'Photo prints',
 description: 'A table’s photos as matted prints that open large',
 category: 'content',
 icon: 'gallery',
 owner: 'Bar Pool Tables',
 without: ['look_text', 'look_align'],
 keywords: ['photos', 'gallery', 'pictures', 'images', 'prints', 'angles', 'table photos', 'lightbox', 'viewer', 'bar pool tables'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  images: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     caption: z.string().max(160).default(''),
    }),
   )
   .max(24)
   .default([]),
  layout: z.enum(['lead', 'grid']).default('lead'),
  ratio: z.enum(['4:3', 'natural']).default('4:3'),
  count_tag: z.boolean().default(true),
 }),
 fields: [
  taglineField,
  { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' },
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'angle.', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  {
   key: 'images',
   label: 'Photos',
   widget: 'items',
   itemLabel: 'caption',
   max: 24,
   help: 'The first is the large one. A row with no photo is left out on the site.',
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image' },
    { key: 'caption', label: 'Caption', widget: 'text', inline: true, placeholder: 'The rails and pockets', help: 'Shown when the photo is opened large.' },
   ],
  },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'One large', value: 'lead' },
    { label: 'Even grid', value: 'grid' },
   ],
   help: 'One large: the first photo big, the rest as small prints. Even grid: all the same size, with captions.',
  },
  {
   key: 'ratio',
   label: 'Photo shape',
   widget: 'buttons',
   options: [
    { label: '4:3, cropped', value: '4:3' },
    { label: 'Whole photo', value: 'natural' },
   ],
   help: 'Whole photo never crops: the large one keeps its own shape, and a print in the grid shows whole inside its frame. Small prints beside the large one are always 4:3.',
  },
  { key: 'count_tag', label: 'Show how many photos', widget: 'switch', help: 'A small tag by the heading: “6 photos”.' },
 ],
 defaults: {
  tagline: 'Photos',
  headline: 'Every',
  headline_em: 'angle.',
  lede: '',
  images: [],
  layout: 'lead',
  ratio: '4:3',
  count_tag: true,
 },
 wys: { tagline: [], headline: [], headline_em: [], lede: [], 'images.*.caption': [] },
});
