import { z } from 'zod';
import { defineBlock, headlineField, richText, richTextSchema, taglineField } from '../schema/define.js';

// North Wall's membership options as a ladder: what each plan is and who it's
// for, with no prices and no button (the rate card beside it has both). A
// featured plan draws as a card with a blue top rule, its perks in two
// columns and a line under them; the rest are ruled rows. It goes beside the
// rate card in a Split, or across the page on its own.
export default defineBlock({
 type: 'northwall_plans',
 label: 'Plans',
 description: 'Membership options, one featured with its perks',
 category: 'common',
 icon: 'list',
 owner: 'North Wall',
 inside: true,
 keywords: ['plans', 'memberships', 'options', 'tiers', 'punch pass', 'perks', 'compare', 'ladder', 'pricing'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  items: z
   .array(
    z.object({
     kicker: z.string().max(60).default(''),
     title: z.string().max(80).default('New plan'),
     summary: z.string().max(280).default(''),
     featured: z.boolean().default(false),
     badge: z.string().max(30).default(''),
     perks: z
      .array(z.object({ text: z.string().max(80).default('New perk') }))
      .max(12)
      .default([]),
     extra: richTextSchema.default(richText('')),
    }),
   )
   .max(6)
   .default([]),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'items',
   label: 'Plans',
   widget: 'items',
   itemLabel: 'title',
   max: 6,
   help: 'In the order they show. Feature the one most people should pick.',
   subfields: [
    { key: 'kicker', label: 'Who it’s for', widget: 'text', inline: true, placeholder: 'For regulars', help: 'Small, over the name. Leave it empty for none.' },
    { key: 'title', label: 'Name', widget: 'text', inline: true },
    { key: 'summary', label: 'How it works', widget: 'text', inline: true, help: 'A sentence or two under the name.' },
    { key: 'featured', label: 'Featured', widget: 'switch', help: 'Draws it as a card with its perks.' },
    { key: 'badge', label: 'Badge', widget: 'text', inline: true, placeholder: 'Best rate', when: { featured: true }, help: 'Leave it empty for none.' },
    {
     key: 'perks',
     label: 'Perks',
     widget: 'items',
     itemLabel: 'text',
     max: 12,
     when: { featured: true },
     subfields: [{ key: 'text', label: 'Perk', widget: 'text', inline: true }],
    },
    { key: 'extra', label: 'Line under the perks', widget: 'html', inline: true, when: { featured: true }, help: 'Leave it empty for none.' },
   ],
  },
 ],
 defaults: {
  tagline: 'Memberships & passes',
  headline: 'Every option gets you the whole gym.',
  items: [
   {
    kicker: 'For regulars',
    title: 'Monthly membership',
    summary: 'Billed each month. No minimum term.',
    featured: true,
    badge: 'Best rate',
    perks: [{ text: 'Unlimited climbing' }, { text: 'Free intro class' }, { text: 'Guest passes' }, { text: 'Gear discounts' }],
    extra: richText(''),
   },
   { kicker: 'For now and then', title: 'Ten-visit pass', summary: 'Ten visits at a reduced rate.', featured: false, badge: '', perks: [], extra: richText('') },
  ],
 },
 wys: {
  tagline: [],
  headline: [],
  'items.*.kicker': [],
  'items.*.title': [],
  'items.*.summary': [],
  'items.*.badge': [],
  'items.*.perks.*.text': [],
  'items.*.extra': ['bold', 'italic', 'link', 'clear'],
 },
});
