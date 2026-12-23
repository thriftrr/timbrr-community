import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables: the order page, where the cart (bpt_cart) sends a buyer
// once their order is in. A night-felt head with the order's number stamped
// like a table's tag, "Order sent." and the phone number Randy will call;
// then what was sent (the lines and their sum), three short next steps on
// numbered balls, a Call Randy link and a way back to the tables.
//
// The order is read from the visitor's own browser (app/utils/bpt-cart.js:
// the number in ?n=, or the last one sent), so the server draws only the
// head. On another device, or once the browser's storage is cleared, a calm
// line says Randy has it all the same.
const text = (max, value = '') => z.string().max(max).default(value);
const link = (value = '') => z.string().max(2000).default(value);

const STEPS = [
 { title: 'Randy calls you', text: 'He confirms the table and quotes delivery to your door.' },
 { title: 'A deposit holds it', text: 'Taken by phone. Nothing was charged here.' },
 { title: 'We deliver and set it up', text: 'Our crew carries it in and stays for a game.' },
];

export default defineBlock({
 type: 'bpt_order',
 label: 'Order sent',
 description: 'The page after an order is sent: its number, what was ordered, and what happens next',
 category: 'cta',
 icon: 'checks',
 owner: 'Bar Pool Tables',
 // Its head is always night felt, with its own text colours and a left-set heading.
 without: ['look_text', 'look_align'],
 keywords: ['order', 'order sent', 'confirmation', 'thank you', 'receipt', 'next steps', 'cart', 'randy', 'bar pool tables'],
 schema: z.object({
  tagline: text(80),
  headline: text(120),
  headline_em: text(80),
  call_line: text(120),
  lines_title: text(60, 'What you sent'),
  sum_label: text(60, 'Tables and extras'),
  sum_note: text(200),
  steps_title: text(60, 'What happens next'),
  steps: z
   .array(z.object({ title: text(80), text: text(200) }))
   .max(4)
   .default([]),
  call_label: text(40),
  call_to: link(),
  back_label: text(60),
  back_to: link(),
  missing: text(240, 'We could not find that order on this device. If you sent it, Randy has it.'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'Randy will call you.', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'call_line', label: 'Under the headline', widget: 'text', inline: true, placeholder: 'He’ll call [phone]', help: '[phone] is the number the buyer gave.' },
  { key: 'lines_title', label: 'Over the order', widget: 'text', inline: true },
  { key: 'sum_label', label: 'Sum label', widget: 'text', inline: true },
  { key: 'sum_note', label: 'Under the sum', widget: 'textarea', inline: true },
  { key: 'steps_title', label: 'Over the steps', widget: 'text', inline: true },
  {
   key: 'steps',
   label: 'Next steps',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   help: 'Numbered in this order.',
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'A line under it', widget: 'textarea', inline: true },
   ],
  },
  { key: 'call_label', label: 'Call link', widget: 'text', inline: true, placeholder: 'Call Randy' },
  { key: 'call_to', label: 'Call link goes to', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18473728477', help: 'tel: and the number with its country code, no spaces.' },
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true, placeholder: 'Back to the tables' },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, format: 'url', placeholder: '/tables' },
  { key: 'missing', label: 'When the order isn’t here', widget: 'textarea', inline: true, help: 'Shown on another device, or once the browser has forgotten the order. The call link stays under it.' },
 ],
 defaults: {
  tagline: 'Thank you',
  headline: 'Order sent.',
  headline_em: 'Randy will call you.',
  call_line: 'He’ll call [phone]',
  lines_title: 'What you sent',
  sum_label: 'Tables and extras',
  sum_note: 'Delivery is quoted by Randy when he calls. Nothing was charged here.',
  steps_title: 'What happens next',
  steps: STEPS.map((step) => ({ ...step })),
  call_label: 'Call Randy',
  call_to: 'tel:+18473728477',
  back_label: 'Back to the tables',
  back_to: '/tables',
  missing: 'We could not find that order on this device. If you sent it, Randy has it.',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  call_line: [],
  lines_title: [],
  sum_label: [],
  sum_note: [],
  steps_title: [],
  'steps.*.title': [],
  'steps.*.text': [],
  call_label: [],
  back_label: [],
  missing: [],
 },
});
