import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, richText, richTextSchema, taglineField } from '../schema/define.js';

// A price list in groups that open and close: day passes, memberships,
// rentals. A group has a name and its own prices, so a price is added to
// the group it belongs under. A group with no name is always showing.
//
// `prices` is what the block held before groups were their own thing (each
// price named its group). It stays in the schema, unedited, so a page that
// still has it keeps saving and drawing until its prices are put in groups.
//
// Three looks (`look`):
//  list   the groups as a list that opens and closes (the default)
//  card   a blue rate card: the groups as tabs; a group with Counter on is a
//         stepper that looks each count's price up from its rows' People
//         (app/utils/northwall-rates.js), with an add-on per person; then fine
//         print, one button and a quiet line under it. It can sit in a Split.
//  board  the price board: groups side by side as ruled columns of big
//         prices; a group with a single price is the deal, a dark band
//         across under them (its group name isn't drawn, so it's not said
//         twice), with its badge. Then one quiet line and link.
const price = z.object({
 name: z.string().max(60).default('New price'),
 price: z.string().max(30).default('$0'),
 period: z.string().max(30).default(''),
 detail: z.string().max(200).default(''),
 people: z.coerce.number().int().min(0).max(10).default(0),
 badge: z.string().max(30).default(''),
});

export default defineBlock({
 type: 'northwall_price_groups',
 label: 'Grouped price list',
 description: 'Prices in groups that open and close',
 category: 'common',
 icon: 'pricing',
 owner: 'North Wall',
 keywords: ['pricing', 'price list', 'accordion', 'rates', 'passes', 'membership', 'rentals', 'groups', 'rate card', 'calculator', 'tabs'],
 inside: true,
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  opens: z.enum(['first', 'all']).default('first'),
  look: z.enum(['list', 'card', 'board']).default('list'),
  groups: z
   .array(
    z.object({
     name: z.string().max(60).default('New group'),
     counter: z.boolean().default(false),
     unit: z.string().max(30).default(''),
     per: z.string().max(30).default(''),
     addon: z.string().max(60).default(''),
     addon_price: z.string().max(30).default(''),
     prices: z.array(price).max(40).default([]),
    }),
   )
   .max(20)
   .default([]),
  prices: z
   .array(price.extend({ group: z.string().max(60).default('') }))
   .max(40)
   .default([]),
  note: z.string().max(300).default(''),
  fine: richTextSchema.default(richText('')),
  buttons: z.array(buttonSchema).max(1).default([]),
  aside: z.string().max(80).default(''),
  aside_label: z.string().max(60).default(''),
  aside_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'List', value: 'list' },
    { label: 'Card', value: 'card' },
    { label: 'Board', value: 'board' },
   ],
   help: 'Card is a blue rate card with a tab for each group, named by the group. It can go in a Split column. Board puts the groups side by side, and a group with one price becomes a band across under them.',
  },
  {
   key: 'opens',
   label: 'To begin with',
   when: { look: 'list' },
   widget: 'buttons',
   options: [
    { label: 'First group open', value: 'first' },
    { label: 'All open', value: 'all' },
   ],
   help: 'With the first open, opening another closes it.',
  },
  {
   key: 'groups',
   label: 'Groups',
   widget: 'items',
   itemLabel: 'name',
   max: 20,
   subfields: [
    { key: 'name', label: 'Group name', widget: 'text', inline: true, placeholder: 'Day passes', help: 'Leave it empty for prices that always show.' },
    { key: 'counter', label: 'Counter', widget: 'switch', when: { '^look': 'card' }, help: 'Pick how many people and show their price. Give each price its People.' },
    { key: 'unit', label: 'Counting', widget: 'text', placeholder: 'climber', when: { '^look': 'card', counter: true }, help: 'What the number counts.' },
    { key: 'per', label: 'Total says', widget: 'text', placeholder: 'a month', when: { '^look': 'card', counter: true }, help: 'Words after the total.' },
    { key: 'addon', label: 'Add-on', widget: 'text', placeholder: 'Add gear rental', when: { '^look': 'card', counter: true }, help: 'A box to tick that adds its price for each person. Leave it empty for none.' },
    { key: 'addon_price', label: 'Add-on price, each', widget: 'text', placeholder: '$20', when: { '^look': 'card', counter: true, addon: { filled: true } } },
    {
     key: 'prices',
     label: 'Rows',
     widget: 'items',
     itemLabel: 'name',
     max: 40,
     subfields: [
      { key: 'name', label: 'Name', widget: 'text', inline: true },
      { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$40' },
      { key: 'period', label: 'Period', widget: 'text', inline: true, placeholder: '/month' },
      { key: 'detail', label: 'Detail', widget: 'text', inline: true, help: 'One line under the name. Leave it empty for none.' },
      { key: 'badge', label: 'Badge', widget: 'text', inline: true, placeholder: 'Save $2', when: { '^look': 'board' }, help: 'A few words on the band, for a group with one price. Leave it empty for none.' },
      { key: 'people', label: 'People', widget: 'stepper', min: 0, max: 10, when: { '^look': 'card' }, help: 'With Counter on: how many people this price covers. 0 lists it under the total.' },
     ],
    },
   ],
  },
  { key: 'note', label: 'Note', widget: 'text', inline: true, when: { look: 'list' }, help: 'Small print under the list. Leave it empty for none.' },
  { key: 'fine', label: 'Fine print', widget: 'html', inline: true, when: { look: 'card' }, help: 'Under the prices, on the card. Leave it empty for none.' },
  { ...buttonsField, label: 'Button', max: 1, when: { look: 'card' }, help: 'The one thing to do. tel: links call.' },
  { key: 'aside', label: 'Quiet line', widget: 'text', inline: true, placeholder: 'Already a member?', when: { look: ['card', 'board'] }, help: 'Small, under the button (on the board, under the prices). Leave it empty for none.' },
  { key: 'aside_label', label: 'Quiet link', widget: 'text', inline: true, placeholder: 'Update your membership', when: { look: ['card', 'board'], aside: { filled: true } } },
  { key: 'aside_to', label: 'Quiet link goes to', widget: 'text', link: true, when: { look: ['card', 'board'], aside_label: { filled: true } } },
 ],
 defaults: {
  tagline: '',
  headline: 'Prices',
  look: 'list',
  opens: 'first',
  groups: [
   {
    name: 'Day passes',
    prices: [
     { name: 'Adults', price: '$17', period: '', detail: '' },
     { name: 'Kids', price: '$13', period: '', detail: '12 and under' },
    ],
   },
   {
    name: 'Rentals',
    prices: [
     { name: 'Shoes', price: '$6', period: '', detail: '' },
     { name: 'Harness', price: '$4', period: '', detail: '' },
    ],
   },
  ],
  note: '',
  fine: richText(''),
  buttons: [],
  aside: '',
  aside_label: '',
  aside_to: '',
 },
 wys: {
  tagline: [],
  headline: [],
  note: [],
  fine: ['bold', 'italic', 'link', 'clear'],
  aside: [],
  aside_label: [],
  'buttons.*.label': [],
  'groups.*.name': [],
  'groups.*.prices.*.name': [],
  'groups.*.prices.*.price': [],
  'groups.*.prices.*.period': [],
  'groups.*.prices.*.detail': [],
  'prices.*.name': [],
  'prices.*.price': [],
  'prices.*.period': [],
  'prices.*.detail': [],
 },
});
