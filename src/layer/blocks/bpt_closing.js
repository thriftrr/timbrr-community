import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables: the night-felt band that closes Home. The rail's sights,
// a small line, a large headline ending in its italic phrase, a line of
// body, one brass button, and the phone number set big as a link of its own:
// calling Randy is the brand's second call to action. From 900px the words
// are on the left and the button and number on the right, bottoms level.
export default defineBlock({
 type: 'bpt_closing',
 label: 'Closing band',
 description: 'The night-felt band that ends a page: a question, a button, and the phone number set big',
 category: 'cta',
 icon: 'cta',
 owner: 'Bar Pool Tables',
 keywords: ['closing', 'cta', 'call to action', 'ask randy', 'phone', 'call', 'contact', 'felt', 'band', 'bar pool tables'],
 // Always night felt, with its own text colors and a left-set heading.
 without: ['background', 'look_text', 'look_align', 'divider'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  // The headline's last phrase, set in the italic. Empty: the headline alone.
  headline_em: z.string().max(120).default(''),
  body: z.string().max(300).default(''),
  button_label: z.string().max(60).default(''),
  button_to: z.string().max(2000).default(''),
  phone_label: z.string().max(40).default(''),
  phone: z.string().max(40).default(''),
  phone_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'Randy will tell you what fits.', help: 'The headline’s last phrase, set in the italic. Leave it empty for none.' },
  { key: 'body', label: 'Body', widget: 'textarea', inline: true, ai: 'generate' },
  { key: 'button_label', label: 'Button', widget: 'text', inline: true },
  { key: 'button_to', label: 'Button link', widget: 'text', link: true, placeholder: '/contact' },
  { key: 'phone_label', label: 'Before the number', widget: 'text', inline: true, placeholder: 'or call' },
  { key: 'phone', label: 'Phone number', widget: 'text', inline: true, placeholder: '(847) 372-8477', help: 'Set big, as a link to call. Leave it empty for none.' },
  { key: 'phone_to', label: 'Phone link', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18473728477', help: 'tel: and the number with its country code, no spaces.' },
 ],
 defaults: {
  tagline: 'Not sure which size?',
  headline: 'Send your room size.',
  headline_em: 'Randy will tell you what fits.',
  body: 'Tell him if there are stairs, and he’ll match you to a table and quote delivery.',
  button_label: 'Ask Randy',
  button_to: '/contact',
  phone_label: 'or call',
  phone: '(847) 372-8477',
  phone_to: 'tel:+18473728477',
 },
 wys: { tagline: [], headline: [], headline_em: [], body: [], button_label: [], phone_label: [], phone: [] },
});
