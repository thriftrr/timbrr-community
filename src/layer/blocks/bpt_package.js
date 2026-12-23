import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// Bar Pool Tables' headline add-on: the Ready-to-Play Package (balls, a
// triangle rack, two cues, chalk and a brush) sold with a table. One night
// felt card with a brass rack-of-balls mark, on whatever ground the page
// has. "Added" draws the ticked, outlined control in place of the button
// (the contact page, once the package is on the enquiry). Randy's deposit
// bonus is the same card with a struck-through price above "Free" and a
// brass-outlined banner: fill Was and Offer, or start from the preset.
export default defineBlock({
 type: 'bpt_package',
 label: 'Ready-to-Play Package',
 description: 'The add-on card: balls, rack, cues, chalk and brush with a table',
 category: 'cta',
 icon: 'product',
 owner: 'Bar Pool Tables',
 inside: true,
 keywords: ['package', 'add-on', 'upsell', 'ready to play', 'balls', 'cues', 'rack', 'accessories', 'deposit', 'offer', 'bonus'],
 presets: [
  {
   key: 'deposit_bonus',
   label: 'Deposit bonus',
   description: "Randy's offer: the package free with a deposit",
   data: {
    eyebrow: "Randy's offer",
    was: '$199',
    price: 'Free',
    price_note: 'with your deposit',
    offer: 'Free when you hold this table with a deposit.',
    button_label: 'Hold this table and get it free',
   },
  },
 ],
 schema: z.object({
  photo: imageSchema.default({ src: '', alt: '' }),
  photo2: imageSchema.default({ src: '', alt: '' }),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(120).default(''),
  body: z.string().max(300).default(''),
  items: z
   .array(z.object({ text: z.string().max(60).default('') }))
   .max(6)
   .default([]),
  price: z.string().max(20).default(''),
  price_note: z.string().max(40).default(''),
  was: z.string().max(20).default(''),
  offer: z.string().max(200).default(''),
  button_label: z.string().max(60).default(''),
  button_to: z.string().max(2000).default(''),
  state: z.enum(['off', 'added']).default('off'),
  added_label: z.string().max(60).default('Added to your table'),
  remove_label: z.string().max(40).default(''),
  remove_to: z.string().max(2000).default(''),
 }),
 fields: [
  { key: 'photo', label: 'Photo', widget: 'image', help: 'The wide one, on the left. With no photos the card starts at the price.' },
  { key: 'photo2', label: 'Second photo', widget: 'image', help: 'The narrow one beside it.' },
  { key: 'eyebrow', label: 'Tagline', widget: 'text', inline: true },
  { key: 'title', label: 'Title', widget: 'text', inline: true },
  { key: 'body', label: 'Body', widget: 'textarea', inline: true },
  {
   key: 'items',
   label: "What's in it",
   widget: 'items',
   itemLabel: 'text',
   max: 6,
   subfields: [{ key: 'text', label: 'Item', widget: 'text', inline: true }],
  },
  { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '+ $199' },
  { key: 'price_note', label: 'Price note', widget: 'text', inline: true, placeholder: 'with any table' },
  { key: 'was', label: 'Was', widget: 'text', inline: true, placeholder: '$199', help: 'Struck through above the price. Leave it empty outside an offer.' },
  { key: 'offer', label: 'Offer', widget: 'textarea', inline: true, help: 'A brass-outlined banner on the card. Leave it empty for none.' },
  {
   key: 'state',
   label: 'Shows as',
   widget: 'buttons',
   tab: 'content',
   options: [
    { label: 'Not added', value: 'off' },
    { label: 'Added', value: 'added' },
   ],
   help: 'Added swaps the button for a ticked "Added to your table".',
  },
  { key: 'button_label', label: 'Button', widget: 'text', inline: true, when: { state: 'off' } },
  { key: 'button_to', label: 'Button link', widget: 'text', link: true, placeholder: '/contact?package=ready-to-play', when: { state: 'off' } },
  { key: 'added_label', label: 'Added label', widget: 'text', inline: true, when: { state: 'added' } },
  { key: 'remove_label', label: 'Remove link', widget: 'text', inline: true, placeholder: 'Remove', when: { state: 'added' }, help: 'A small link under the ticked control. Leave it empty for none.' },
  { key: 'remove_to', label: 'Remove link goes to', widget: 'text', link: true, placeholder: '/contact', when: { state: 'added' } },
 ],
 defaults: {
  photo: { src: '', alt: 'A full set of pool balls racked in a triangle on green cloth, with a cue lying behind' },
  photo2: { src: '', alt: 'A pool cue lying on the cloth among the balls' },
  eyebrow: 'Add it to your table',
  title: 'The Ready-to-Play Package',
  body: 'Everything for the first break, delivered with your table.',
  items: [{ text: 'Full set of balls' }, { text: 'Triangle rack' }, { text: 'Two cues' }, { text: 'Chalk and brush' }],
  price: '+ $199',
  price_note: 'with any table',
  was: '',
  offer: '',
  button_label: 'Add to my table',
  button_to: '/contact?package=ready-to-play',
  state: 'off',
  added_label: 'Added to your table',
  remove_label: 'Remove',
  remove_to: '/contact',
 },
 wys: {
  eyebrow: [],
  title: [],
  body: [],
  'items.*.text': [],
  price: [],
  price_note: [],
  was: [],
  offer: [],
  button_label: [],
  added_label: [],
  remove_label: [],
 },
});
