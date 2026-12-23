import { z } from 'zod';
import { defineBlock, taglineField } from '../schema/define.js';

// Bar Pool Tables' label-and-value rows: a table's specs, what its new parts
// would cost at retail, who to have in the basement on delivery day. A label
// on the left in the quiet colour, its value on the right in the heading's;
// a value too long for the line drops under its label. A row marked as a
// total is heavier, its value in the display face under a full rule.
//
// "Rows" are hairlines on the page. "Sheet" puts them on a white card with a
// stamped title on its corner, like the spec sheet taped inside a cabinet.
// With room, two columns of rows. It may sit in a Split's column.
export default defineBlock({
 type: 'bpt_specs',
 label: 'Specs',
 description: 'Label and value rows: specs, a sum of parts, a short list of facts',
 category: 'content',
 icon: 'table',
 owner: 'Bar Pool Tables',
 inside: true,
 without: ['look_text', 'look_align'],
 keywords: ['specs', 'specifications', 'rows', 'facts', 'details', 'price list', 'sum', 'total', 'retail', 'parts', 'dimensions', 'table'],
 presets: [
  {
   key: 'sheet',
   label: 'Spec sheet',
   description: 'A table’s specs on a white card with a stamped title',
   data: {
    tagline: 'The table',
    headline: 'What you’re',
    headline_em: 'getting.',
    style: 'sheet',
    sheet_title: 'Spec sheet',
    columns: 'two',
    rows: [
     { label: 'Playing surface', value: '', strong: false },
     { label: 'Outside', value: '', strong: false },
     { label: 'Slate', value: '', strong: false },
     { label: 'Cloth', value: '', strong: false },
     { label: 'Rails', value: '', strong: false },
     { label: 'Coin box', value: '', strong: false },
    ],
    note: '',
   },
  },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  rows: z
   .array(z.object({ label: z.string().max(80).default(''), value: z.string().max(160).default(''), strong: z.boolean().default(false) }))
   .max(12)
   .default([]),
  note: z.string().max(400).default(''),
  style: z.enum(['rows', 'sheet']).default('rows'),
  sheet_title: z.string().max(40).default(''),
  columns: z.enum(['one', 'two']).default('one'),
 }),
 fields: [
  taglineField,
  { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' },
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'at retail.', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  {
   key: 'rows',
   label: 'Rows',
   widget: 'items',
   itemLabel: 'label',
   max: 12,
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'Ridgeback rails' },
    { key: 'value', label: 'Value', widget: 'text', inline: true, placeholder: '$325–350' },
    { key: 'strong', label: 'A total', widget: 'switch', help: 'Heavier, under a full rule: the row the others add up to.' },
   ],
  },
  { key: 'note', label: 'Under the rows', widget: 'textarea', inline: true, help: 'One quiet line. Leave it empty for none.' },
  {
   key: 'style',
   label: 'Drawn as',
   widget: 'buttons',
   options: [
    { label: 'Rows', value: 'rows' },
    { label: 'Sheet', value: 'sheet' },
   ],
   help: 'Rows are hairlines on the page. Sheet puts them on a white card with a stamped title.',
  },
  { key: 'sheet_title', label: 'Stamped on the sheet', widget: 'text', inline: true, when: { style: 'sheet' }, placeholder: 'Spec sheet', help: 'The small label on the card’s corner. Leave it empty for none.' },
  {
   key: 'columns',
   label: 'With room',
   widget: 'buttons',
   options: [
    { label: 'One column', value: 'one' },
    { label: 'Two columns', value: 'two' },
   ],
   help: 'Two columns of rows where there is the width for them; a phone always gets one.',
  },
 ],
 defaults: {
  tagline: 'What that’s worth',
  headline: 'The parts alone,',
  headline_em: 'at retail.',
  lede: '',
  rows: [
   { label: 'Mercury Ultra cloth', value: '$140–160', strong: false },
   { label: 'Ridgeback rails', value: '$325–350', strong: false },
   { label: 'Cloth and rails together', value: '$465–510', strong: true },
  ],
  note: 'That is before any labor. With Simonis 860HR cloth ($275–300) instead, it comes to $600–650.',
  style: 'rows',
  sheet_title: 'Spec sheet',
  columns: 'one',
 },
 wys: { tagline: [], headline: [], headline_em: [], lede: [], 'rows.*.label': [], 'rows.*.value': [], note: [], sheet_title: [] },
});
