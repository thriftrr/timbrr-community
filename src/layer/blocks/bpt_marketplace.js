import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Bar Pool Tables: the way out to Facebook Marketplace. Randy lists every
// table he has finished there and nowhere else, so this card is how a buyer
// who wants one today finds them: the Facebook mark, a line in brass, a
// heading, one line, and a brass button that opens his Marketplace listings
// in a new tab. On night felt it is a raised card; on the page's ground it is
// a felt card of its own, so it reads the same anywhere.
const text = (max, value = '') => z.string().max(max).default(value);

export default defineBlock({
 type: 'bpt_marketplace',
 label: 'Marketplace link',
 description: 'A card with the Facebook mark and a brass button out to Randy’s Facebook Marketplace listings',
 category: 'cta',
 icon: 'cta',
 owner: 'Bar Pool Tables',
 keywords: ['marketplace', 'facebook', 'listings', 'for sale', 'ready now', 'link out', 'buy', 'bar pool tables'],
 without: ['look_text', 'look_align'],
 schema: z.object({
  tone: z.enum(['page', 'felt']).default('page'),
  layout: z.enum(['card', 'wide']).default('card'),
  eyebrow: text(60, 'Want one today?'),
  title: text(120, 'See what Randy has finished right now.'),
  body: text(240, 'Every table that’s done and for sale is on Facebook Marketplace, with photos and a price.'),
  label: text(40, 'Open Marketplace'),
  to: z.string().max(2000).default(''),
 }),
 fields: [
  { key: 'eyebrow', label: 'Over the heading', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'body', label: 'A line', widget: 'textarea', inline: true },
  { key: 'label', label: 'Button', widget: 'text', inline: true },
  { key: 'to', label: 'Marketplace link', widget: 'text', link: true, format: 'url', placeholder: 'https://www.facebook.com/marketplace/profile/…', help: 'Randy’s Marketplace profile, so every table he has listed shows. It opens in a new tab. Without it the card shows no button.' },
  {
   key: 'tone',
   label: 'Ground',
   widget: 'buttons',
   options: [
    { label: 'Page', value: 'page' },
    { label: 'Night felt', value: 'felt' },
   ],
   help: 'Night felt paints the whole section; on the page the card is felt on its own.',
  },
  {
   key: 'layout',
   label: 'Shape',
   widget: 'buttons',
   options: [
    { label: 'Card', value: 'card' },
    { label: 'Wide band', value: 'wide' },
   ],
   help: 'A wide band lays the words beside the button from 900px.',
  },
 ],
 defaults: {
  tone: 'page',
  layout: 'card',
  eyebrow: 'Want one today?',
  title: 'See what Randy has finished right now.',
  body: 'Every table that’s done and for sale is on Facebook Marketplace, with photos and a price.',
  label: 'Open Marketplace',
  to: '',
 },
 wys: { eyebrow: [], title: [], body: [], label: [] },
});
