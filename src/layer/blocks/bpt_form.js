import { z } from 'zod';
import { defineBlock, taglineField } from '../schema/define.js';

// Bar Pool Tables: a form from the site's Forms, in the pool hall's look. The
// form is the studio's, by id, exactly as the Form block holds it (blocks/form.js,
// docs/manifest.md § Forms): its fields, its emails and what it says when it's
// sent all stay there, and TbForm draws and sends it. This block is the frame:
// a section head of its own, the form on a sheet of white paper (a letter you
// fill in) or on a night-felt card with a brass inlay (a short form: a size, a
// phone number, a button), and a few short lines beside it.
//
// With room the head and the lines keep the left third and the form the right
// two thirds; on a phone they stack: head, form, lines.
export default defineBlock({
 type: 'bpt_form',
 label: 'Framed form',
 description: 'A form on a paper sheet or a night-felt card, with its heading beside it',
 category: 'dynamic',
 loads: ['turnstile'],
 icon: 'form',
 owner: 'Bar Pool Tables',
 // Its ground is its own (Ground, below), and its head always opens from the left.
 without: ['background', 'look_text', 'look_align'],
 keywords: ['form', 'contact', 'table finder', 'ask', 'question', 'call back', 'phone', 'lookout', 'wanted', 'inquiry', 'randy', 'bar pool tables'],
 presets: [
  {
   key: 'ask_randy',
   label: 'Ask Randy',
   description: 'The Contact form on a paper sheet, with two short lines beside it',
   data: {
    tagline: 'Ask about a table',
    headline: 'Tell Randy',
    headline_em: 'what you need.',
    lede: '',
    layout: 'card',
    aside: [
     { title: 'He calls you back', text: 'With a delivered price.' },
     { title: 'Nothing to pay here', text: 'A deposit only when you decide.' },
    ],
   },
  },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  form: z.string().max(64).default(''),
  layout: z.enum(['card', 'felt']).default('felt'),
  aside: z
   .array(z.object({ title: z.string().max(80).default(''), text: z.string().max(200).default('') }))
   .max(4)
   .default([]),
  tone: z.enum(['page', 'felt']).default('page'),
 }),
 fields: [
  taglineField,
  { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' },
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'your size?', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  { key: 'form', label: 'Which form', widget: 'form', help: 'Its questions, its button’s words and its thank-you are the form’s own, in Forms.' },
  {
   key: 'layout',
   label: 'The form sits on',
   widget: 'buttons',
   options: [
    { label: 'A paper sheet', value: 'card' },
    { label: 'A felt card', value: 'felt' },
   ],
   help: 'Paper for a form with several questions. Felt, with a brass button, for a short one.',
  },
  {
   key: 'aside',
   label: 'Lines beside the form',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   help: 'Short reassurances. Beside the form with room, under it on a phone.',
   subfields: [
    { key: 'title', label: 'Line', widget: 'text', inline: true, placeholder: 'Randy calls you back' },
    { key: 'text', label: 'A few words under it', widget: 'text', inline: true, placeholder: 'With a delivered price.' },
   ],
  },
  {
   key: 'tone',
   label: 'Ground',
   widget: 'buttons',
   options: [
    { label: 'Page', value: 'page' },
    { label: 'Night felt', value: 'felt' },
   ],
  },
 ],
 defaults: {
  tagline: 'Table finder',
  headline: 'Don’t see',
  headline_em: 'your size?',
  lede: 'Tell Randy what you want. He keeps a lookout and calls when one comes in.',
  form: '',
  layout: 'felt',
  aside: [],
  tone: 'page',
 },
 wys: { tagline: [], headline: [], headline_em: [], lede: [], 'aside.*.title': [], 'aside.*.text': [] },
});
