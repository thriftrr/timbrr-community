import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// Bar Pool Tables' Ready-to-Play set: the cues, the balls, the rack and the
// chalk that come with a table. One night-felt card that reads as a gift you
// can see and count, not as a call to action: a drawing of the whole set (a
// racked triangle of fifteen balls, the cue ball, four cues and a chalk),
// the contents as an inventory of big numerals, and the price as a ticket:
// the value struck through beside "Free", its condition on the stub.
//
// The action is one quiet link under it (an empty label: none at all).
// "Added" draws a ticked line in its place (the contact page, once the set
// is on the enquiry). Art is the drawing, the two photos, or nothing.
const text = (max, value = '') => z.string().max(max).default(value);

export default defineBlock({
 type: 'bpt_package',
 label: 'Ready-to-Play Package',
 description: 'What comes with a table: cues, balls, rack and chalk, drawn and counted',
 category: 'cta',
 icon: 'product',
 owner: 'Bar Pool Tables',
 inside: true,
 keywords: ['package', 'set', 'free', 'gift', 'comes with', 'add-on', 'ready to play', 'balls', 'cues', 'rack', 'chalk', 'accessories', 'deposit', 'offer', 'bonus'],
 presets: [
  {
   key: 'deposit_bonus',
   label: 'Deposit bonus',
   description: 'Free with the table, once it is held with a deposit',
   data: {
    eyebrow: 'Comes with your table',
    was: '$199 value',
    price: 'Free',
    price_note: 'with your table',
    offer: 'When you hold this table with a deposit.',
    button_label: 'Hold this table',
    button_to: '/contact?hold=yes&package=ready-to-play',
   },
  },
  {
   key: 'sold_separately',
   label: 'Sold separately',
   description: 'The set as an add-on, at its price',
   data: {
    eyebrow: 'Add it to your table',
    body: 'Everything for the first break, delivered with your table.',
    was: '',
    price: '+ $199',
    price_note: 'with any table',
    offer: '',
    button_label: 'See the tables',
    button_to: '/tables',
   },
  },
 ],
 schema: z.object({
  art: z.enum(['drawing', 'photos', 'none']).default('drawing'),
  photo: imageSchema.default({ src: '', alt: '' }),
  photo2: imageSchema.default({ src: '', alt: '' }),
  eyebrow: text(80),
  title: text(120),
  title_em: text(80),
  body: text(300),
  items: z
   .array(z.object({ qty: text(6), text: text(60), note: text(60) }))
   .max(6)
   .default([]),
  price: text(20),
  price_note: text(40),
  was: text(20),
  offer: text(200),
  button_label: text(60),
  button_to: z.string().max(2000).default(''),
  state: z.enum(['off', 'added']).default('off'),
  added_label: text(60, 'Added to your table'),
  remove_label: text(40),
  remove_to: z.string().max(2000).default(''),
 }),
 fields: [
  {
   key: 'art',
   label: 'Picture',
   widget: 'buttons',
   options: [
    { label: 'Drawing', value: 'drawing' },
    { label: 'Photos', value: 'photos' },
    { label: 'None', value: 'none' },
   ],
   help: 'The drawing is the whole set on the felt: the racked balls, the cue ball, four cues and a chalk.',
  },
  { key: 'photo', label: 'Photo', widget: 'image', when: { art: 'photos' }, help: 'The wide one, on the left.' },
  { key: 'photo2', label: 'Second photo', widget: 'image', when: { art: 'photos' }, help: 'The narrow one beside it.' },
  { key: 'eyebrow', label: 'Tagline', widget: 'text', inline: true },
  { key: 'title', label: 'Title', widget: 'text', inline: true },
  { key: 'title_em', label: 'Title, in italic', widget: 'text', inline: true, help: 'One phrase set in the italic, right after the title. Leave it empty for none.' },
  { key: 'body', label: 'Body', widget: 'textarea', inline: true },
  {
   key: 'items',
   label: "What's in it",
   widget: 'items',
   itemLabel: 'text',
   max: 6,
   help: 'An inventory: how many, and of what. An item with no number is a plain line.',
   subfields: [
    { key: 'qty', label: 'How many', widget: 'text', inline: true, placeholder: '4' },
    { key: 'text', label: 'Item', widget: 'text', inline: true, placeholder: 'cues' },
    { key: 'note', label: 'Note', widget: 'text', inline: true, placeholder: 'the full set', help: 'A few small words under the item. Leave it empty for none.' },
   ],
  },
  { key: 'was', label: 'Value', widget: 'text', inline: true, placeholder: '$199 value', help: 'Struck through beside the price. Leave it empty for none.' },
  { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: 'Free' },
  { key: 'price_note', label: 'On the ticket’s stub', widget: 'text', inline: true, placeholder: 'with your table' },
  { key: 'offer', label: 'Condition', widget: 'textarea', inline: true, placeholder: 'When you hold this table with a deposit.', help: 'One line under the ticket. Leave it empty for none.' },
  {
   key: 'state',
   label: 'Shows as',
   widget: 'buttons',
   tab: 'content',
   options: [
    { label: 'Not added', value: 'off' },
    { label: 'Added', value: 'added' },
   ],
   help: 'Added swaps the link for a ticked "Added to your table".',
  },
  { key: 'button_label', label: 'Link', widget: 'text', inline: true, when: { state: 'off' }, help: 'A quiet link under the ticket. Leave it empty for no link at all.' },
  { key: 'button_to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/tables', when: { state: 'off' } },
  { key: 'added_label', label: 'Added label', widget: 'text', inline: true, when: { state: 'added' } },
  { key: 'remove_label', label: 'Remove link', widget: 'text', inline: true, placeholder: 'Remove', when: { state: 'added' }, help: 'A small link beside the ticked line. Leave it empty for none.' },
  { key: 'remove_to', label: 'Remove link goes to', widget: 'text', link: true, placeholder: '/contact', when: { state: 'added' } },
 ],
 defaults: {
  art: 'drawing',
  photo: { src: '', alt: 'A full set of pool balls racked in a triangle on green cloth, with a cue lying behind' },
  photo2: { src: '', alt: 'A pool cue lying on the cloth among the balls' },
  eyebrow: 'Comes with your table',
  title: 'Ready to play',
  title_em: 'the night it arrives.',
  body: 'Hold a table with a deposit and Randy sends the whole set with it.',
  items: [
   { qty: '4', text: 'cues', note: '' },
   { qty: '16', text: 'balls', note: 'the full set' },
   { qty: '1', text: 'triangle rack', note: '' },
   { qty: '', text: 'Chalk for the cues', note: '' },
  ],
  was: '$199 value',
  price: 'Free',
  price_note: 'with your table',
  offer: '',
  button_label: '',
  button_to: '/tables',
  state: 'off',
  added_label: 'Added to your table',
  remove_label: 'Remove',
  remove_to: '/contact',
 },
 wys: {
  eyebrow: [],
  title: [],
  title_em: [],
  body: [],
  'items.*.qty': [],
  'items.*.text': [],
  'items.*.note': [],
  price: [],
  price_note: [],
  was: [],
  offer: [],
  button_label: [],
  added_label: [],
  remove_label: [],
 },
});
