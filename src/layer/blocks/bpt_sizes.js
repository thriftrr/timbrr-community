import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables' "Shop by size": the Home page's way into the tables. Each
// size is drawn from above, to one scale, from the inches typed here (rail,
// cloth, six pockets), so the 8′ visibly outgrows the 6½′. Beside each
// drawing: the size as a big numeral, how many are in the shop and from what
// price, and the room it needs. The whole of it is one link to that size's
// tables. Stacked on a phone; with room, three columns whose drawings stand
// on one baseline.
const inches = (most, start) => z.number().min(1).max(most).default(start);

export default defineBlock({
 type: 'bpt_sizes',
 label: 'Shop by size',
 description: 'The table sizes drawn to scale side by side, each a link to its tables',
 category: 'common',
 icon: 'grid',
 owner: 'Bar Pool Tables',
 keywords: ['sizes', 'shop by size', 'table size', 'dimensions', 'room', 'fit', '7 foot', '8 foot', 'to scale', 'tables'],
 without: ['look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  sizes: z
   .array(
    z.object({
     label: z.string().max(12).default('7′'),
     length: inches(240, 93),
     width: inches(120, 53),
     count: z.string().max(40).default(''),
     price: z.string().max(40).default(''),
     room: z.string().max(80).default(''),
     link: z.string().max(2000).default(''),
     photo: imageSchema.default({ src: '', alt: '' }),
    }),
   )
   .max(4)
   .default([]),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'headline_em',
   label: 'Headline, in italic',
   widget: 'text',
   inline: true,
   help: 'One phrase set in the italic, right after the headline. Leave it empty for none.',
  },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'sizes',
   label: 'Table sizes',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   help: 'The drawings are worked out from the inches, all to one scale.',
   subfields: [
    {
     key: 'label',
     label: 'Size',
     widget: 'text',
     inline: true,
     placeholder: '7′',
     help: 'The big numeral: keep it to a few characters.',
    },
    {
     key: 'length',
     label: 'Table length, outside',
     widget: 'number',
     min: 1,
     max: 240,
     unit: 'in',
    },
    {
     key: 'width',
     label: 'Table width, outside',
     widget: 'number',
     min: 1,
     max: 120,
     unit: 'in',
    },
    {
     key: 'count',
     label: 'How many',
     widget: 'text',
     inline: true,
     placeholder: '5 available',
    },
    {
     key: 'price',
     label: 'Price',
     widget: 'text',
     inline: true,
     placeholder: 'from $1,300',
    },
    {
     key: 'room',
     label: 'Room it needs',
     widget: 'text',
     inline: true,
     placeholder: 'Fits a 16′ × 13′ room or bigger',
    },
    {
     key: 'link',
     label: 'Goes to',
     widget: 'text',
     link: true,
     placeholder: '/tables#seven-foot',
    },
    {
     key: 'photo',
     label: 'Photo',
     widget: 'image',
     help: 'A small framed photo beside the words. The drawing stays the main picture; leave this empty for none.',
    },
   ],
  },
  {
   key: 'more_label',
   label: 'Link under the sizes',
   widget: 'text',
   inline: true,
   placeholder: 'Delivery & fit',
  },
  {
   key: 'more_to',
   label: 'Link goes to',
   widget: 'text',
   link: true,
   placeholder: '/delivery',
  },
 ],
 defaults: {
  tagline: 'Shop by size',
  headline: 'Start with',
  headline_em: 'your room.',
  lede: 'Each size lists the room it needs with a standard 57″ cue.',
  sizes: [
   {
    label: '6½′',
    length: 88,
    width: 49,
    count: '5 available',
    price: 'from $1,600',
    room: 'Fits a 15½′ × 12½′ room or bigger',
    link: '/tables#six-half-foot',
    photo: { src: '', alt: '' },
   },
   {
    label: '7′',
    length: 93,
    width: 53,
    count: '5 available',
    price: 'from $1,300',
    room: 'Fits a 16′ × 13′ room or bigger',
    link: '/tables#seven-foot',
    photo: { src: '', alt: '' },
   },
   {
    label: '8′',
    length: 101,
    width: 60,
    count: '5 available',
    price: 'from $1,700',
    room: 'Fits a 16½′ × 13½′ room or bigger',
    link: '/tables#eight-foot',
    photo: { src: '', alt: '' },
   },
  ],
  more_label: 'Delivery & fit',
  more_to: '/delivery',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  'sizes.*.label': [],
  'sizes.*.count': [],
  'sizes.*.price': [],
  'sizes.*.room': [],
  more_label: [],
 },
});
