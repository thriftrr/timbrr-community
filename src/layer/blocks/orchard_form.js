import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, row, text, timeRowShape, timeRowsField } from '../schema/orchard.js';

// A form page's body (Doop "Prayer request · desktop (form template)"): on
// the left a section head, an optional verse and a sand card of helpful rows
// (keep it private, call the office); on the right one of the site's Forms
// in a white card. The form itself is the studio's (Forms), drawn by the
// shared TbForm, so its fields, emails and thank-you live there.
export default defineBlock({
 type: 'orchard_form',
 label: 'Orchard form',
 description: 'One of the site’s forms in a white card, beside a head, a verse and helpful notes',
 category: 'cta',
 icon: 'form',
 owner: 'The Orchard Church',
 keywords: ['form', 'contact', 'prayer', 'request', 'sign up', 'visit'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  form: z.string().max(64).default(''),
  quote: text(400),
  ref: text(60),
  rows: z.array(timeRowShape).max(4).default([]),
 }),
 fields: [
  ...headFields,
  { key: 'form', label: 'Which form', widget: 'form' },
  { key: 'quote', label: 'Verse (optional)', widget: 'textarea', inline: true },
  { key: 'ref', label: 'Reference', widget: 'text', inline: true },
  timeRowsField('rows', 'Notes beside the form', 4),
 ],
 defaults: {
  eyebrow: 'Prayer',
  title: 'Let us',
  emphasis: 'pray for you',
  lead: 'Share what’s on your heart. Requests go to our Prayer Team and the Elders, who pray over every one.',
  form: '',
  quote: '“Praying at all times in the Spirit, with all prayer and supplication.”',
  ref: 'Ephesians 6:18',
  rows: [row('lock', 'Keep it private', 'Mark it confidential', 'It won’t go to the wider Prayer Team.'), row('phone', 'Need to talk now?', '815-385-3410', 'Call the church office.')],
 },
 wys: { ...headWys, quote: [], ref: [] },
});
