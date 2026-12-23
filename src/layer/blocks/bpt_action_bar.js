import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// Bar Pool Tables: the thumb bar pinned to the bottom of the screen on phones
// (under 760px; wider screens draw nothing). On a page it's Call Randy and
// one button; on a table's page it's the table's price and status, a round
// call button and the same button. Place it last on the page: it leaves its
// own height free there, so the footer's last line is never under it.
//
// On a table's page the button can add the table to the cart instead of
// going somewhere (Button does: Add to cart): the item fields say what goes
// in, and in a collection's page design they hold the entry's tokens
// ({table_number}, {title}). A table whose status is the Sold or On hold
// word can't be added, so the button isn't drawn for it.
const text = (max, value) => z.string().max(max).default(value);
const link = (value) => z.string().max(2000).default(value);

export default defineBlock({
 type: 'bpt_action_bar',
 label: 'Phone action bar',
 description: 'Call Randy and Ask Randy, pinned to the bottom of the screen on phones',
 category: 'cta',
 icon: 'cta',
 owner: 'Bar Pool Tables',
 keywords: ['action bar', 'sticky', 'bottom bar', 'thumb bar', 'call', 'phone', 'ask randy', 'price', 'cart', 'add to cart', 'cta', 'bar pool tables'],
 // It sits on the screen, not in the page: none of the look applies.
 without: ['background', 'look_text', 'look_width', 'look_align', 'above', 'below', 'divider'],
 schema: z.object({
  mode: z.enum(['page', 'table']).default('page'),
  call_label: text(30, 'Call Randy'),
  call_to: link('tel:+18473728477'),
  button_label: text(40, 'Ask Randy'),
  button_to: link('/contact'),
  price: text(20, '$1,700'),
  status: text(30, 'Available now'),
  action: z.enum(['link', 'cart']).default('link'),
  item_id: text(80, ''),
  item_name: text(120, ''),
  item_detail: text(120, ''),
  item_to: link(''),
  item_image: imageSchema.default({ src: '', alt: '' }),
  added_label: text(40, 'In your cart'),
  sold_value: text(30, 'Sold'),
  hold_value: text(30, 'On hold'),
 }),
 fields: [
  {
   key: 'mode',
   label: 'Shows',
   widget: 'buttons',
   options: [
    { label: 'Call and button', value: 'page' },
    { label: 'A table’s price', value: 'table' },
   ],
   help: 'A table’s price puts the price and status on the left and makes the call button a round icon.',
  },
  { key: 'call_label', label: 'Call button label', widget: 'text', inline: true, placeholder: 'Call Randy', help: 'With a table’s price it isn’t shown; screen readers still say it.' },
  { key: 'call_to', label: 'Phone link', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18473728477', help: 'tel: and the number with its country code, no spaces.' },
  { key: 'button_label', label: 'Button label', widget: 'text', inline: true, placeholder: 'Ask Randy' },
  {
   key: 'action',
   label: 'Button does',
   widget: 'buttons',
   when: { mode: 'table' },
   options: [
    { label: 'Goes to a page', value: 'link' },
    { label: 'Add to cart', value: 'cart' },
   ],
   help: 'Add to cart puts this table in the visitor’s cart and opens it. It needs the item’s number and name below and a price it can read; without them the button goes to its page instead.',
  },
  { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, format: 'url', placeholder: '/contact' },
  { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$1,700', when: { mode: 'table' } },
  { key: 'status', label: 'Status', widget: 'text', inline: true, placeholder: 'Available now', when: { mode: 'table' } },
  { key: 'item_id', label: 'Item number', widget: 'text', section: 'Cart', placeholder: '{table_number}', when: { mode: 'table', action: 'cart' }, help: 'What tells this table from any other. In a page design: {table_number}.' },
  { key: 'item_name', label: 'Item name', widget: 'text', section: 'Cart', placeholder: '{title}', when: { mode: 'table', action: 'cart' } },
  { key: 'item_detail', label: 'Item detail', widget: 'text', section: 'Cart', placeholder: 'Table {table_number}', when: { mode: 'table', action: 'cart' }, help: 'A small line under the name in the cart.' },
  { key: 'item_image', label: 'Item photo', widget: 'image', section: 'Cart', when: { mode: 'table', action: 'cart' }, help: 'The small photo beside the table in the cart. In the Table page design it is each table’s own photo. Left empty, the bar uses the photo at the top of the page.' },
  { key: 'item_to', label: 'Item’s page', widget: 'text', link: true, format: 'url', section: 'Cart', when: { mode: 'table', action: 'cart' }, help: 'Leave it empty to use the page the bar is on.' },
  { key: 'added_label', label: 'Once it’s in the cart', widget: 'text', section: 'Cart', placeholder: 'In your cart', when: { mode: 'table', action: 'cart' }, help: 'The button reads this, and opens the cart.' },
  { key: 'sold_value', label: 'Sold status', widget: 'text', section: 'Cart', placeholder: 'Sold', when: { mode: 'table', action: 'cart' }, help: 'A table whose status is this can’t be added: the button isn’t drawn.' },
  { key: 'hold_value', label: 'On hold status', widget: 'text', section: 'Cart', placeholder: 'On hold', when: { mode: 'table', action: 'cart' } },
 ],
 defaults: {
  mode: 'page',
  call_label: 'Call Randy',
  call_to: 'tel:+18473728477',
  button_label: 'Ask Randy',
  button_to: '/contact',
  price: '$1,700',
  status: 'Available now',
  action: 'link',
  item_id: '',
  item_name: '',
  item_detail: '',
  item_to: '',
  item_image: { src: '', alt: '' },
  added_label: 'In your cart',
  sold_value: 'Sold',
  hold_value: 'On hold',
 },
 wys: { call_label: [], button_label: [], price: [], status: [] },
});
