import { z } from 'zod';
import { defineBlock, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables' letters: what customers wrote after their table arrived.
// Not quote cards. Each one is a sheet of paper on the page: its opening
// sentence as the bold first line, the rest under it, a short rule, then the
// signature in the italic with a postmark (the town, or the month) beside it.
// One letter can be set large on night felt, over or under the others, with a
// drawn opening quote mark. A photo, framed, can sit among the sheets.
//
// On a phone the sheets are one column; with room they fall into two, each
// as long as its letter.
const letter = z.object({
 lead: z.string().max(200).default(''),
 body: z.string().max(1200).default(''),
 name: z.string().max(80).default(''),
 place: z.string().max(60).default(''),
});

export default defineBlock({
 type: 'bpt_letters',
 label: 'Letters',
 description: 'Customers’ letters as paper notes, one set large on felt',
 category: 'common',
 icon: 'testimonials',
 owner: 'Bar Pool Tables',
 has_items: true,
 without: ['look_text', 'look_align'],
 keywords: ['letters', 'reviews', 'testimonials', 'customers', 'quotes', 'proof', 'feedback', 'notes', 'as described'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  feature_at: z.enum(['top', 'bottom', 'none']).default('top'),
  feature: letter.default({ lead: '', body: '', name: '', place: '' }),
  letters: z.array(letter).max(12).default([]),
  image: imageSchema.default({ src: '', alt: '' }),
  caption: z.string().max(200).default(''),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' },
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'as described?', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  {
   key: 'feature_at',
   label: 'The large letter',
   widget: 'buttons',
   options: [
    { label: 'Over the others', value: 'top' },
    { label: 'Under them', value: 'bottom' },
    { label: 'None', value: 'none' },
   ],
   help: 'One letter set large on night felt, across the full width.',
  },
  {
   key: 'feature',
   label: 'The large letter',
   widget: 'group',
   section: 'The large letter',
   when: { feature_at: { not: 'none' } },
   subfields: [
    { key: 'lead', label: 'Opening sentence', widget: 'textarea', inline: true, help: 'Drawn large. One sentence reads best.' },
    { key: 'body', label: 'The rest', widget: 'textarea', inline: true, help: 'Leave it empty for the sentence alone.' },
    { key: 'name', label: 'Signed', widget: 'text', inline: true, placeholder: 'Shawn Kelley' },
    { key: 'place', label: 'Postmark', widget: 'text', inline: true, placeholder: 'March 2018', help: 'The town, or when it was written.' },
   ],
  },
  {
   key: 'letters',
   label: 'Letters',
   widget: 'items',
   itemLabel: 'name',
   max: 12,
   subfields: [
    { key: 'lead', label: 'Opening sentence', widget: 'textarea', inline: true, help: 'The letter’s bold first line.' },
    { key: 'body', label: 'The rest', widget: 'textarea', inline: true },
    { key: 'name', label: 'Signed', widget: 'text', inline: true, placeholder: 'Brendan' },
    { key: 'place', label: 'Postmark', widget: 'text', inline: true, placeholder: 'Asbury Park, NJ', help: 'The town, or when it was written.' },
   ],
  },
  { key: 'image', label: 'Photo', widget: 'image', help: 'Framed, among the letters: a customer’s table in its new room. Leave it empty for none.' },
  { key: 'caption', label: 'Photo caption', widget: 'text', inline: true, when: { image: { filled: true } }, help: 'One line under the photo.' },
  { key: 'more_label', label: 'Link under the letters', widget: 'text', inline: true, placeholder: 'Read every letter', help: 'Leave it empty for none.' },
  { key: 'more_to', label: 'That link goes to', widget: 'text', link: true, when: { more_label: { filled: true } }, placeholder: '/reviews' },
 ],
 defaults: {
  tagline: 'Buying unseen',
  headline: 'Is it',
  headline_em: 'as described?',
  lede: '',
  feature_at: 'top',
  feature: { lead: 'No hidden surprises, and he showed up on time from 3 states away.', body: '', name: 'Shawn Kelley', place: 'March 2018' },
  letters: [
   {
    lead: 'I just fulfilled a lifelong dream of owning a pool table.',
    body: 'My table was delivered ahead of schedule and Sam could not have been more helpful, even after driving many hours to get our table to us. Set up was quick and easy and we were playing within an hour.',
    name: 'Brendan',
    place: 'Asbury Park, NJ',
   },
   {
    lead: 'You said you would be here and you were here.',
    body: 'Antonio basically said whatever happens, I’m not leaving till you’re playing a game of pool!',
    name: 'Pat',
    place: 'Michigan',
   },
  ],
  image: { src: '', alt: '' },
  caption: '',
  more_label: '',
  more_to: '',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  'feature.lead': [],
  'feature.body': [],
  'feature.name': [],
  'feature.place': [],
  'letters.*.lead': [],
  'letters.*.body': [],
  'letters.*.name': [],
  'letters.*.place': [],
  caption: [],
  more_label: [],
 },
});
