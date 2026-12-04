import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { PRICE_PRESET_KEYS, PRICE_PRESETS, PRICE_VIEWS } from '../app/utils/timbrr-prices.js';

// Timbrr's own prices, for timbrr.app's pricing page (Doop nPqa4pVz4x). Every
// number comes from the studio's catalog (/__timbrr/prices, from the studio's
// shared/utils/addons.js, which Stripe bills from), so there is no price field:
// the owner picks the view, the words and the link, never a number.
//  picker      Tick what your site needs: presets, a checkbox per add-on with
//              its price, and a live receipt of what the bill would be
//  packs       the packs, each with its one-by-one price struck and the saving
//  everything  the Everything band: one price, against every add-on one by one
//  addons      every add-on, cheapest first, Coming soon last
// Advanced: staff turn it on for the Timbrr site only.
export default defineBlock({
 type: 'timbrr_prices',
 label: 'Timbrr prices',
 description: "Timbrr's add-on prices, straight from billing",
 category: 'common',
 icon: 'pricing',
 advanced: true,
 inside: true,
 keywords: ['timbrr', 'prices', 'pricing', 'add-ons', 'addons', 'packs', 'everything', 'calculator', 'picker', 'receipt'],
 schema: z.object({
  view: z.enum(PRICE_VIEWS).default('picker'),
  headline: z.string().max(160).default(''),
  presets: z.array(z.enum(PRICE_PRESET_KEYS)).max(PRICE_PRESET_KEYS.length).default([...PRICE_PRESET_KEYS]),
  link_label: z.string().max(60).default(''),
  link_to: z.string().max(500).default(''),
  note: z.string().max(240).default(''),
 }),
 fields: [
  {
   key: 'view',
   label: 'Show',
   widget: 'select',
   help: 'Prices come from Timbrr billing, so they can never be typed here or drift from the bill.',
   options: [
    { label: 'Picker with a live receipt', value: 'picker' },
    { label: 'Packs', value: 'packs' },
    { label: 'Everything', value: 'everything' },
    { label: 'Every add-on', value: 'addons' },
   ],
  },
  { key: 'headline', label: 'Headline', widget: 'text', inline: true },
  {
   key: 'presets',
   label: 'Quick picks',
   widget: 'checks',
   help: 'The first one shown starts ticked.',
   when: { view: 'picker' },
   options: PRICE_PRESET_KEYS.map((key) => ({ label: PRICE_PRESETS[key].label, value: key })),
  },
  { key: 'link_label', label: 'Link words', widget: 'text', inline: true, when: { view: ['picker', 'everything'] } },
  { key: 'link_to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/forestrr/start', when: { view: ['picker', 'everything'] } },
  { key: 'note', label: 'Small print', widget: 'text', inline: true, help: 'Under the prices, like "US dollars, per site, before tax".' },
 ],
 defaults: {
  view: 'picker',
  headline: 'Tick what your site needs',
  presets: [...PRICE_PRESET_KEYS],
  link_label: 'Start with these, free',
  link_to: '/forestrr/start',
  note: '',
 },
 presets: [
  { key: 'packs', label: 'Timbrr packs', description: 'Add-ons grouped for a kind of business', data: { view: 'packs', headline: 'Packs: add-ons grouped for your kind of business' } },
  { key: 'everything', label: 'Timbrr Everything', description: 'Every add-on at one price', data: { view: 'everything', headline: 'Everything: your site and every add-on, one price', link_label: 'Start with Everything' } },
  { key: 'addons', label: 'Timbrr add-ons', description: 'Every add-on and its price', data: { view: 'addons', headline: 'Or turn on just one', note: 'All prices a month, per site, in US dollars, before tax.' } },
 ],
 wys: { headline: [], link_label: [], note: [] },
});
