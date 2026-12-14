import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Locations list (docs/locations.md § The blocks, TIM-99): every location of
// a site with two or more, in the owner's order, as cards or rows. Each has
// a real link to its own page (/locations/<slug>, crawlable without the
// picker), open now and today's hours (worked out in the browser, in room
// kept for them), and "Set as my {word}". The visitor's location is marked;
// with "Theirs first" it leads the list, before the first paint for a
// visitor who remembered it (a rule per location keyed on <html data-loc>),
// so the list never jumps.
export default defineBlock({
 type: 'locations',
 label: 'Locations list',
 description: 'Every location, open now, with a link to each one’s page',
 category: 'dynamic',
 icon: 'locations',
 needs: 'locations',
 keywords: ['locations', 'stores', 'branches', 'gyms', 'find us', 'where', 'our locations', 'directory'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  layout: z.enum(['cards', 'rows']).default('cards'),
  order: z.enum(['owner', 'theirs']).default('owner'),
  nearest: z.boolean().default(true),
 }),
 fields: [
  { key: 'tagline', label: 'Tagline', widget: 'text', placeholder: 'Our {words}', help: '{word} is what your visitors call one of your locations; {words} is more than one.' },
  { key: 'headline', label: 'Headline', widget: 'text' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Cards', value: 'cards' },
    { label: 'Rows', value: 'rows' },
   ],
  },
  {
   key: 'order',
   label: 'Order',
   widget: 'select',
   tab: 'content',
   section: 'Order',
   options: [
    { label: 'Your order (Settings › Locations)', value: 'owner' },
    { label: 'Theirs first, then yours', value: 'theirs' },
   ],
  },
  { key: 'nearest', label: 'Offer “Sort by nearest”', widget: 'switch', tab: 'content', section: 'Order', help: 'Asks the visitor’s browser where they are, only when they tap it. Nothing is kept.' },
 ],
 defaults: {
  tagline: 'Our {words}',
  headline: 'Find us',
  layout: 'cards',
  order: 'owner',
  nearest: true,
 },
});
