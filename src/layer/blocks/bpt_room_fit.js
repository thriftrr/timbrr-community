import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables' "Will it fit?": a visitor taps a table size and sees the
// room it needs. A full-width segmented control over one card: the table's
// outside size, the smallest room, a top-down drawing worked out from the
// inches typed here (room, table, cushions, and the cue reaching the wall on
// all four sides), a line about that size and a link to its tables. Under
// it, every size in one small table, for anyone who would rather read.
//
// Each size keeps its room twice: as words ("16′ × 13′", what the page
// says) and as inches (192 × 156, what the drawing is drawn from).
const inches = (most, start) => z.number().min(1).max(most).default(start);

export default defineBlock({
 type: 'bpt_room_fit',
 label: 'Will it fit?',
 description: 'Pick a table size, see the room it needs, drawn to scale',
 category: 'common',
 icon: 'calculator',
 owner: 'Bar Pool Tables',
 inside: 'wide',
 keywords: ['room size', 'fit', 'dimensions', 'measure', 'cue', 'clearance', 'table size', 'space', 'delivery'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: z.string().max(300).default(''),
  sizes: z
   .array(
    z.object({
     label: z.string().max(12).default('7′'),
     table_length: inches(240, 93),
     table_width: inches(120, 53),
     room: z.string().max(40).default('16′ × 13′'),
     room_length: inches(720, 192),
     room_width: inches(720, 156),
     note: z.string().max(200).default(''),
     button_label: z.string().max(60).default(''),
     button_to: z.string().max(2000).default(''),
    }),
   )
   .max(4)
   .default([]),
  start: z.number().int().min(1).max(4).default(2),
  cue: z.number().min(12).max(72).default(57),
  cue_label: z.string().max(20).default('cue'),
  size_line: z.string().max(120).default('{size} table · {table} outside'),
  fits_line: z.string().max(120).default('Fits a {room} room or bigger'),
  drawing_note: z.string().max(200).default(''),
  show_table: z.boolean().default(true),
  table_left: z.string().max(40).default(''),
  table_right: z.string().max(40).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'intro', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'sizes',
   label: 'Table sizes',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   help: 'Lengths run left to right in the drawing. Rooms are in inches for the drawing: 16′ is 192.',
   subfields: [
    { key: 'label', label: 'Size', widget: 'text', placeholder: '7′', help: 'On the control: keep it to a few characters.' },
    { key: 'table_length', label: 'Table length, outside', widget: 'number', min: 1, max: 240, unit: 'in' },
    { key: 'table_width', label: 'Table width, outside', widget: 'number', min: 1, max: 120, unit: 'in' },
    { key: 'room', label: 'Smallest room', widget: 'text', inline: true, placeholder: '16′ × 13′', help: 'As the page says it, in feet.' },
    { key: 'room_length', label: 'Room length', widget: 'number', min: 1, max: 720, unit: 'in' },
    { key: 'room_width', label: 'Room width', widget: 'number', min: 1, max: 720, unit: 'in' },
    { key: 'note', label: 'Note', widget: 'textarea', inline: true },
    { key: 'button_label', label: 'Link', widget: 'text', inline: true, placeholder: 'See the 7′ tables' },
    { key: 'button_to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/tables#seven-foot' },
   ],
  },
  { key: 'start', label: 'Starts on', widget: 'stepper', min: 1, max: 4, help: 'Which size is picked when the page opens: 1 is the first.' },
  { key: 'cue', label: 'Cue length', widget: 'number', min: 12, max: 72, unit: 'in', section: 'The drawing' },
  { key: 'cue_label', label: 'Cue label', widget: 'text', placeholder: 'cue', section: 'The drawing', help: 'After the length, on the drawing: 57″ cue.' },
  { key: 'drawing_note', label: 'Under the drawing', widget: 'textarea', section: 'The drawing', help: 'Before each size\'s own note. {cue} is the cue length. Leave it empty for none.' },
  { key: 'size_line', label: 'Size line', widget: 'text', section: 'The drawing', help: 'Over the card. {size} is the size and {table} its outside measure.' },
  { key: 'fits_line', label: 'Room line', widget: 'text', section: 'The drawing', help: 'The card\'s heading. {room} is the smallest room.' },
  { key: 'show_table', label: 'All sizes under the card', widget: 'switch', tab: 'content' },
  { key: 'table_left', label: 'First column', widget: 'text', inline: true, when: { show_table: true } },
  { key: 'table_right', label: 'Second column', widget: 'text', inline: true, when: { show_table: true } },
 ],
 defaults: {
  tagline: 'Will it fit?',
  headline: 'Pick a size, see the room',
  intro: 'Measure your room wall to wall, then tap a table size.',
  sizes: [
   {
    label: '6½′',
    table_length: 88,
    table_width: 49,
    room: '15½′ × 12½′',
    room_length: 186,
    room_width: 150,
    note: 'Our smallest size: 180 of the 644 sold.',
    button_label: 'See the 6½′ tables',
    button_to: '/tables#six-and-a-half-foot',
   },
   {
    label: '7′',
    table_length: 93,
    table_width: 53,
    room: '16′ × 13′',
    room_length: 192,
    room_width: 156,
    note: 'Our most sold size: 392 of the 644 sold.',
    button_label: 'See the 7′ tables',
    button_to: '/tables#seven-foot',
   },
   {
    label: '8′',
    table_length: 101,
    table_width: 60,
    room: '16½′ × 13½′',
    room_length: 198,
    room_width: 162,
    note: 'Our biggest size: 72 of the 644 sold.',
    button_label: 'See the 8′ tables',
    button_to: '/tables#eight-foot',
   },
  ],
  start: 2,
  cue: 57,
  cue_label: 'cue',
  size_line: '{size} table · {table} outside',
  fits_line: 'Fits a {room} room or bigger',
  drawing_note: 'Drawn to scale: a standard {cue}″ cue reaches the wall on all four sides.',
  show_table: true,
  table_left: 'Table, outside',
  table_right: 'Smallest room',
 },
 wys: {
  tagline: [],
  headline: [],
  intro: [],
  'sizes.*.label': [],
  'sizes.*.room': [],
  'sizes.*.note': [],
  'sizes.*.button_label': [],
  table_left: [],
  table_right: [],
 },
});
