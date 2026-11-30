import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, richText, richTextSchema, taglineField } from '../schema/define.js';

// timbrr.app's opener with a website address field where the buttons go
// (Doop SwECc4msic, LSJf_JqNr1): "See my site" goes to the studio's try page,
// /forestrr/start/try?url=<what was typed>, which fills it in and starts by
// itself after a 3-second countdown (the studio's docs/try-your-site.md).
// It's a plain GET form, so it works without JavaScript and posts nothing
// anywhere: no AI is spent until the visitor gives an email there (Jon's rule). Under it, a small link for people with no website yet. The
// Hero draws it (its #action slot), so the two never drift apart. Advanced:
// staff turn it on for the Timbrr site only; on any other site it would send
// that site's visitors to Timbrr.
export default defineBlock({
 type: 'timbrr_try_hero',
 label: 'Timbrr try hero',
 description: 'The opener with a website address field that shows a visitor their own site on Timbrr',
 category: 'common',
 icon: 'hero',
 advanced: true,
 keywords: ['timbrr', 'hero', 'try', 'see my site', 'website address', 'url', 'rebuild', 'opener'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  description: richTextSchema.default(richText('')),
  layout: z.enum(['image_right', 'image_left', 'centered', 'bleed']).default('image_right'),
  image: imageSchema.default({ src: '', alt: '' }),
  field_label: z.string().max(60).default(''),
  placeholder: z.string().max(60).default(''),
  button_label: z.string().max(40).default(''),
  link_lead: z.string().max(80).default(''),
  link_label: z.string().max(60).default(''),
  link_to: z.string().max(500).default(''),
  note: z.string().max(120).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'description', label: 'Description', widget: 'html', inline: true, ai: 'improve' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Image right', value: 'image_right' },
    { label: 'Image left', value: 'image_left' },
    { label: 'Centered', value: 'centered' },
    { label: 'Full bleed', value: 'bleed' },
   ],
  },
  { key: 'image', label: 'Image', widget: 'image' },
  { key: 'field_label', label: 'Field name, read aloud', widget: 'text', help: 'Not shown; screen readers say it.' },
  { key: 'placeholder', label: 'Placeholder', widget: 'text' },
  { key: 'button_label', label: 'Button words', widget: 'text', inline: true, help: 'Sends people to the try page with what they typed; it starts after a 3-second countdown. Nothing is posted: it’s a link.' },
  { key: 'link_lead', label: 'Small line under it', widget: 'text', inline: true },
  { key: 'link_label', label: 'Its link words', widget: 'text', inline: true },
  { key: 'link_to', label: 'Its link goes to', widget: 'text', link: true, placeholder: '/forestrr/start' },
  { key: 'note', label: 'Note', widget: 'text', inline: true, help: 'Small print under it all.' },
 ],
 defaults: {
  tagline: '',
  headline: 'A website that looks made for you. Without the work.',
  description: richText('See your own site rebuilt on Timbrr in 30 seconds. Free, for businesses that would rather be busy.'),
  layout: 'image_right',
  field_label: 'Your website address',
  placeholder: 'yourbusiness.com',
  button_label: 'See my site',
  link_lead: 'No website yet?',
  link_label: 'Start from scratch',
  link_to: '/forestrr/start',
  note: '',
 },
 wys: { tagline: [], headline: [], description: ['bold', 'italic', 'link'], button_label: [], link_lead: [], link_label: [], note: [] },
});
