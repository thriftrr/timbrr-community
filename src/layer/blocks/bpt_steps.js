import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables' numbered steps: how delivery works, how a deposit works.
// Each step is numbered with a pool ball (1, 2, 3…), has a title in the
// display font and a short body, and a thin dotted "cue line" runs through
// the balls: down the page on a phone, across it with room.
export default defineBlock({
 type: 'bpt_steps',
 label: 'Steps',
 description: 'Numbered steps, each on a pool ball, joined by a dotted cue line',
 category: 'common',
 icon: 'steps',
 owner: 'Bar Pool Tables',
 inside: 'wide',
 has_items: true,
 keywords: ['steps', 'how it works', 'process', 'delivery', 'numbered', 'timeline', 'order', 'deposit'],
 without: ['look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  steps: z
   .array(
    z.object({
     title: z.string().max(80).default(''),
     body: z.string().max(240).default(''),
    }),
   )
   .max(6)
   .default([]),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'headline_em',
   label: 'Headline, in italic',
   widget: 'text',
   inline: true,
   help: 'One phrase set in the italic, right after the headline. Leave it empty for none.',
  },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'steps',
   label: 'Steps',
   widget: 'items',
   itemLabel: 'title',
   max: 6,
   help: 'Numbered in this order. Up to four sit in one row on a wide screen; five or six make two rows.',
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Body', widget: 'textarea', inline: true },
   ],
  },
  {
   key: 'more_label',
   label: 'Link under the steps',
   widget: 'text',
   inline: true,
   placeholder: 'Delivery & fit',
  },
  {
   key: 'more_to',
   label: 'Link goes to',
   widget: 'text',
   link: true,
   placeholder: '/delivery',
  },
 ],
 defaults: {
  tagline: 'How delivery works',
  headline: 'From our shop',
  headline_em: 'to your room.',
  lede: '',
  steps: [
   {
    title: 'Pick a table',
    body: 'Choose one in stock, or tell Randy the size you want.',
   },
   {
    title: 'Get your delivered price',
    body: 'Send your city and Randy quotes delivery to your door.',
   },
   {
    title: 'Hold it with a deposit',
    body: 'A deposit holds your table. Randy confirms by phone.',
   },
   {
    title: 'We deliver and set it up',
    body: 'Our crew drives it from North Carolina, carries it in and stays for a game.',
   },
  ],
  more_label: '',
  more_to: '',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  'steps.*.title': [],
  'steps.*.body': [],
  more_label: [],
 },
});
