import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables: the cart page. "Your order" is what the visitor put in
// their cart (app/utils/bpt-cart.js): each table with its photo, number and
// price, then the extras the shop offers as rows to tick, the sum, and one
// honest line about delivery. "Your details" asks for a phone number first
// (Randy calls every buyer), a name, an email if they like, where it's going
// and whether there are stairs, then one button.
//
// There is no payment. Sending posts the picked form (the site's order form,
// found by its fields' labels: order_number, your_name, phone, email,
// delivery_city, where_is_it_going, order, total, notes), so Randy gets the
// form's email; the order is kept in the visitor's browser, the cart is
// emptied, and they go on to the order page (bpt_order) with its number.
//
// On a phone the order is over the details; from 900px the order keeps the
// left and the details are a paper sheet on the right.
const text = (max, value = '') => z.string().max(max).default(value);
const link = (value = '') => z.string().max(2000).default(value);

const EXTRAS = [
 { id: 'package', name: 'Ready-to-Play Package', note: 'Four cues, a full set of balls, a triangle rack and chalk. $199 otherwise.', mode: 'included', price_text: 'Included with a deposit today' },
 { id: 'simonis', name: 'Simonis 860HR cloth upgrade', note: 'Fitted before delivery, in place of the Championship cloth.', mode: 'ask', price_text: 'Price from Randy' },
 { id: 'stairs', name: 'Basement delivery', note: 'Down stairs. You line up 2 or 3 helpers.', mode: 'set', price_text: '+ $50' },
];
const LABELS = { phone: 'Phone', name: 'Name', email: 'Email', city: 'Delivery city and state', where: 'Where is it going?', ground: 'Ground floor or garage', basement: 'Basement, down stairs', notes: 'Anything else' };

export default defineBlock({
 type: 'bpt_cart',
 label: 'Cart and order',
 description: 'The cart page: the tables and extras picked, the buyer’s details, and one button that sends the order to Randy',
 category: 'cta',
 icon: 'form',
 owner: 'Bar Pool Tables',
 loads: ['turnstile'],
 // Its own left-set layout and its own text colours.
 without: ['look_text', 'look_align'],
 keywords: ['cart', 'order', 'checkout', 'basket', 'buy', 'send order', 'extras', 'delivery', 'deposit', 'randy', 'bar pool tables'],
 schema: z.object({
  tagline: text(80),
  headline: text(120),
  headline_em: text(80),
  form: z.string().max(64).default(''),
  lines_title: text(60, 'Your order'),
  extras_title: text(60, 'Add to your order'),
  extras: z
   .array(
    z.object({
     id: text(40),
     name: text(80),
     note: text(200),
     mode: z.enum(['included', 'set', 'ask']).default('included'),
     price_text: text(40),
    }),
   )
   .max(6)
   .default([]),
  sum_label: text(60, 'Tables and extras'),
  sum_note: text(200),
  details_title: text(60, 'Your details'),
  labels: z
   .object({
    phone: text(60, LABELS.phone),
    name: text(60, LABELS.name),
    email: text(60, LABELS.email),
    city: text(60, LABELS.city),
    where: text(60, LABELS.where),
    ground: text(60, LABELS.ground),
    basement: text(60, LABELS.basement),
    notes: text(60, LABELS.notes),
   })
   .default({ ...LABELS }),
  send_label: text(60, 'Send my order to Randy'),
  sending_label: text(40, 'Sending…'),
  send_note: text(200),
  off_line: text(200),
  call_to: link(),
  empty: text(160, 'Your cart is empty.'),
  empty_label: text(60),
  empty_to: link(),
  prefix: z.string().regex(/^[A-Z]{2,8}$/).default('BPT'),
  order_to: link('/order'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'order.', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  {
   key: 'form',
   label: 'Which form',
   widget: 'form',
   help: 'The form the order is sent to: whoever that form emails gets the order. It needs these questions, named so: Order number, Phone, Your name, Email, Delivery city, Where is it going? (a Pick one: Ground floor or garage, Basement, down stairs), Order (a Long answer), Total, Notes (a Long answer).',
  },
  { key: 'lines_title', label: 'Over the order', widget: 'text', inline: true, section: 'The order' },
  { key: 'extras_title', label: 'Over the extras', widget: 'text', inline: true, section: 'The order' },
  {
   key: 'extras',
   label: 'Extras',
   widget: 'items',
   itemLabel: 'name',
   max: 6,
   section: 'The order',
   help: 'Rows a buyer can tick once a table is in their cart. The one with the ID stairs is ticked for them when they pick the basement.',
   subfields: [
    { key: 'name', label: 'Name', widget: 'text', inline: true, placeholder: 'Ready-to-Play Package' },
    { key: 'note', label: 'A line under it', widget: 'textarea', inline: true },
    {
     key: 'mode',
     label: 'Its price is',
     widget: 'select',
     options: [
      { label: 'Included', value: 'included' },
      { label: 'A set price', value: 'set' },
      { label: 'On request', value: 'ask' },
     ],
     help: 'A set price is added to the sum. On request is left for Randy to quote.',
    },
    { key: 'price_text', label: 'Price, as shown', widget: 'text', inline: true, placeholder: '+ $50', help: 'For a set price, the amount: “+ $50”. Otherwise a word or two: “Included”, “Price from Randy”.' },
    { key: 'id', label: 'ID', widget: 'text', placeholder: 'package', help: 'A short word of its own, never shown. The same ID as the Package block’s, so the set is never in a cart twice.' },
   ],
  },
  { key: 'sum_label', label: 'Sum label', widget: 'text', inline: true, section: 'The order' },
  { key: 'sum_note', label: 'Under the sum', widget: 'textarea', inline: true, section: 'The order', help: 'The honest line: delivery is quoted on the phone, nothing is paid here.' },
  { key: 'details_title', label: 'Over the details', widget: 'text', inline: true, section: 'The details' },
  {
   key: 'labels',
   label: 'Questions',
   widget: 'group',
   section: 'The details',
   help: 'Phone, name, city and where it’s going must be answered. Email is asked, not needed, unless the form needs it.',
   subfields: [
    { key: 'phone', label: 'Phone', widget: 'text', inline: true },
    { key: 'name', label: 'Name', widget: 'text', inline: true },
    { key: 'email', label: 'Email', widget: 'text', inline: true },
    { key: 'city', label: 'City and state', widget: 'text', inline: true },
    { key: 'where', label: 'Where is it going', widget: 'text', inline: true },
    { key: 'ground', label: 'No stairs', widget: 'text', inline: true },
    { key: 'basement', label: 'Stairs', widget: 'text', inline: true, help: 'Picking this one ticks the stairs extra.' },
    { key: 'notes', label: 'Anything else', widget: 'text', inline: true },
   ],
  },
  { key: 'send_label', label: 'Send button', widget: 'text', inline: true, section: 'The details' },
  { key: 'sending_label', label: 'While sending', widget: 'text', section: 'The details' },
  { key: 'send_note', label: 'Under the button', widget: 'textarea', inline: true, section: 'The details' },
  { key: 'off_line', label: 'When ordering is off', widget: 'textarea', inline: true, section: 'The details', help: 'Shown under a greyed button while the form isn’t live.' },
  { key: 'call_to', label: 'Phone link', widget: 'text', link: true, format: 'url', section: 'The details', placeholder: 'tel:+18473728477', help: 'Where that line goes. tel: and the number with its country code, no spaces.' },
  { key: 'empty', label: 'Empty cart line', widget: 'text', inline: true, section: 'Empty cart' },
  { key: 'empty_label', label: 'Empty cart link', widget: 'text', inline: true, section: 'Empty cart' },
  { key: 'empty_to', label: 'Empty cart link goes to', widget: 'text', link: true, format: 'url', section: 'Empty cart', placeholder: '/tables' },
  { key: 'prefix', label: 'Order numbers start', widget: 'text', section: 'After sending', placeholder: 'BPT', help: 'Two to eight capital letters: BPT-7KQ2.' },
  { key: 'order_to', label: 'Order page', widget: 'text', link: true, format: 'url', section: 'After sending', help: 'Where they go once it’s sent: the page with the Order sent block.' },
 ],
 defaults: {
  tagline: 'Cart',
  headline: 'Your',
  headline_em: 'order.',
  form: '',
  lines_title: 'Your order',
  extras_title: 'Add to your order',
  extras: EXTRAS.map((extra) => ({ ...extra })),
  sum_label: 'Tables and extras',
  sum_note: 'Delivery is quoted by Randy when he calls. He takes the deposit by phone; nothing to pay here.',
  details_title: 'Your details',
  labels: { ...LABELS },
  send_label: 'Send my order to Randy',
  sending_label: 'Sending…',
  send_note: 'Randy calls you to confirm delivery and take a deposit.',
  off_line: 'Ordering is not switched on yet. Call Randy: (847) 372-8477',
  call_to: 'tel:+18473728477',
  empty: 'Your cart is empty.',
  empty_label: 'See the tables',
  empty_to: '/tables',
  prefix: 'BPT',
  order_to: '/order',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lines_title: [],
  extras_title: [],
  'extras.*.name': [],
  'extras.*.note': [],
  'extras.*.price_text': [],
  sum_label: [],
  sum_note: [],
  details_title: [],
  'labels.phone': [],
  'labels.name': [],
  'labels.email': [],
  'labels.city': [],
  'labels.where': [],
  'labels.ground': [],
  'labels.basement': [],
  'labels.notes': [],
  send_label: [],
  send_note: [],
  off_line: [],
  empty: [],
  empty_label: [],
 },
});
