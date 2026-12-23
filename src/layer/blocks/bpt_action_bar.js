import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Bar Pool Tables: the thumb bar pinned to the bottom of the screen on phones
// (under 760px; wider screens draw nothing). On a page it's Call Randy and
// one button; on a table's page it's the table's price and status, a round
// call button and the same button. Place it last on the page: it leaves its
// own height free there, so the footer's last line is never under it.
const text = (max, value) => z.string().max(max).default(value);
const link = (value) => z.string().max(2000).default(value);

export default defineBlock({
 type: 'bpt_action_bar',
 label: 'Phone action bar',
 description: 'Call Randy and Ask Randy, pinned to the bottom of the screen on phones',
 category: 'cta',
 icon: 'cta',
 owner: 'Bar Pool Tables',
 keywords: ['action bar', 'sticky', 'bottom bar', 'thumb bar', 'call', 'phone', 'ask randy', 'price', 'cta', 'bar pool tables'],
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
  { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, format: 'url', placeholder: '/contact' },
  { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$1,700', when: { mode: 'table' } },
  { key: 'status', label: 'Status', widget: 'text', inline: true, placeholder: 'Available now', when: { mode: 'table' } },
 ],
 defaults: {
  mode: 'page',
  call_label: 'Call Randy',
  call_to: 'tel:+18473728477',
  button_label: 'Ask Randy',
  button_to: '/contact',
  price: '$1,700',
  status: 'Available now',
 },
 wys: { call_label: [], button_label: [], price: [], status: [] },
});
