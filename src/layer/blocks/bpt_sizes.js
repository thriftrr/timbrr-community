import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables' "Shop by size": the Home page's way into the tables, and
// it starts from the visitor's room. Each option is a room: the smallest room
// a table size plays well in, as the big numeral ("15½′ × 12½′") under a
// small label ("Room at least"), and the answer under it ("fits a 6½′
// table"), then how many are in the shop and from what price. The options are
// lettered A, B, C so they read as a set of choices, and each is one link to
// that size's tables.
//
// Each option's drawing is its room from above with the table in the middle,
// worked out from the inches typed here and all to one scale, so the room
// and the table both grow from A to C. The room's two sides carry their
// length in feet.
//
// `room` is the line this block drew before it led with the room ("Fits a
// 16′ × 13′ room or bigger"). It's kept so pages saved then still open, and
// is drawn only for an option with no room size.
const inches = (most, start) => z.number().min(1).max(most).default(start);
// A room's side: 0 is "not given", and then only the table is drawn.
const roomInches = z.number().min(0).max(720).default(0);

export default defineBlock({
 type: 'bpt_sizes',
 label: 'Shop by size',
 description: 'The smallest room each table size needs, lettered A, B, C and drawn to scale, each a link to its tables',
 category: 'common',
 icon: 'grid',
 owner: 'Bar Pool Tables',
 keywords: ['sizes', 'shop by size', 'room size', 'room', 'fit', 'will it fit', 'table size', 'dimensions', '7 foot', '8 foot', 'to scale', 'tables'],
 without: ['look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  room_label: z.string().max(40).default('Room at least'),
  fits_label: z.string().max(40).default('fits a'),
  fits_after: z.string().max(40).default('table'),
  letters: z.boolean().default(true),
  sizes: z
   .array(
    z.object({
     label: z.string().max(12).default('7′'),
     length: inches(240, 93),
     width: inches(120, 53),
     room_size: z.string().max(24).default(''),
     room_length: roomInches,
     room_width: roomInches,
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
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, help: 'One phrase set in the italic, right after the headline. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'sizes',
   label: 'Rooms and their tables',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   help: 'Smallest room first. The drawings are worked out from the inches, all to one scale: 16′ is 192.',
   subfields: [
    { key: 'room_size', label: 'Smallest room', widget: 'text', inline: true, placeholder: '16′ × 13′', help: 'The big numeral, in feet. Keep it this short so it stays on one line.' },
    { key: 'room_length', label: 'Room length', widget: 'number', min: 0, max: 720, unit: 'in', help: 'For the drawing. 0 draws the table with no room around it.' },
    { key: 'room_width', label: 'Room width', widget: 'number', min: 0, max: 720, unit: 'in' },
    { key: 'label', label: 'Table size', widget: 'text', inline: true, placeholder: '7′', help: 'Set in the italic after "fits a".' },
    { key: 'length', label: 'Table length, outside', widget: 'number', min: 1, max: 240, unit: 'in' },
    { key: 'width', label: 'Table width, outside', widget: 'number', min: 1, max: 120, unit: 'in' },
    { key: 'count', label: 'How many', widget: 'text', inline: true, placeholder: '5 available' },
    { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: 'from $1,300' },
    { key: 'link', label: 'Goes to', widget: 'text', link: true, placeholder: '/tables#seven-foot' },
    { key: 'photo', label: 'Photo', widget: 'image', help: 'A small framed photo under the words. The drawing stays the main picture; leave this empty for none.' },
    { key: 'room', label: 'Room line (old)', widget: 'text', inline: true, when: { room_size: { filled: false } }, help: 'Drawn only while Smallest room is empty.' },
   ],
  },
  { key: 'letters', label: 'Letter the rooms A, B, C', widget: 'switch', tab: 'content' },
  { key: 'room_label', label: 'Over the room size', widget: 'text', inline: true, placeholder: 'Room at least' },
  { key: 'fits_label', label: 'Before the table size', widget: 'text', inline: true, placeholder: 'fits a' },
  { key: 'fits_after', label: 'After the table size', widget: 'text', inline: true, placeholder: 'table' },
  { key: 'more_label', label: 'Link under the rooms', widget: 'text', inline: true, placeholder: 'Delivery & fit' },
  { key: 'more_to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/delivery' },
 ],
 defaults: {
  tagline: 'Shop by size',
  headline: 'Start with',
  headline_em: 'your room.',
  lede: 'Measure your room wall to wall. Pick the smallest room yours clears, and that table fits with space to play on every side.',
  room_label: 'Room at least',
  fits_label: 'fits a',
  fits_after: 'table',
  letters: true,
  sizes: [
   {
    label: '6½′',
    length: 88,
    width: 49,
    room_size: '15½′ × 12½′',
    room_length: 186,
    room_width: 150,
    count: '5 available',
    price: 'from $1,600',
    room: '',
    link: '/tables#six-half-foot',
    photo: { src: '', alt: '' },
   },
   {
    label: '7′',
    length: 93,
    width: 53,
    room_size: '16′ × 13′',
    room_length: 192,
    room_width: 156,
    count: '3 available',
    price: 'from $1,300',
    room: '',
    link: '/tables#seven-foot',
    photo: { src: '', alt: '' },
   },
   {
    label: '8′',
    length: 101,
    width: 60,
    room_size: '16½′ × 13½′',
    room_length: 198,
    room_width: 162,
    count: '4 available',
    price: 'from $1,700',
    room: '',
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
  room_label: [],
  fits_label: [],
  fits_after: [],
  'sizes.*.label': [],
  'sizes.*.room_size': [],
  'sizes.*.count': [],
  'sizes.*.price': [],
  'sizes.*.room': [],
  more_label: [],
 },
});
