import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, richText, richTextSchema, taglineField } from '../schema/define.js';

// Prices beside the gym's hours, address and map: North Wall's "Come on out!"
// section as one block. The prices come from a collection (Prices: each entry
// a price, grouped by its Group field, in the order the picker sorts them) or
// are typed into the block in groups, the same rows as the Grouped price list.
// The visit side is Visit's: the same parts, read from Site details, with
// `custom` winning key by key for this block alone.
//
// Nothing shows that has nothing in it: no prices (none typed, none
// published) and the prices side isn't drawn; Visit showing nothing and the
// prices take the width; neither and the block draws nothing.
const PARTS = ['hours', 'open_now', 'address', 'map', 'phone'];

const price = z.object({
 name: z.string().max(60).default('New price'),
 price: z.string().max(30).default('$0'),
 period: z.string().max(30).default(''),
 detail: z.string().max(200).default(''),
 // Drawn across the whole width under its group, with its badge.
 large: z.boolean().default(false),
 badge: z.string().max(30).default(''),
});

// Which of the collection's fields hold what, by the name the editor shows
// (or the key). Group and Show large left empty are the first dimension and
// checkbox field; the rest read nothing (app/utils/northwall-prices.js).
const read = z
 .object({
  price: z.string().max(60).default('Price'),
  period: z.string().max(60).default('Period'),
  detail: z.string().max(60).default('Detail'),
  group: z.string().max(60).default('Group'),
  large: z.string().max(60).default('Show large'),
  badge: z.string().max(60).default('Badge'),
 })
 .prefault({});

export default defineBlock({
 type: 'northwall_prices_visit',
 label: 'Prices & visit',
 description: 'Your prices beside your hours, address and map',
 category: 'common',
 icon: 'pricing',
 owner: 'North Wall',
 // The map and Get directions open the address in Google Maps. With a map
 // pin, the map is OpenStreetMap's tiles around it.
 loads: ['google_maps', 'openstreetmap'],
 keywords: ['pricing', 'price list', 'day pass', 'rentals', 'rates', 'visit', 'hours', 'address', 'map', 'directions', 'come on out'],
 presets: [
  { key: 'prices_only', label: 'Prices alone', description: 'Tiles or a list, the whole width', data: { show: [] } },
  { key: 'price_list', label: 'Price list and visit', description: 'Prices as a list beside the map', data: { style: 'list' } },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  read,
  groups: z
   .array(z.object({ name: z.string().max(60).default('New group'), prices: z.array(price).max(40).default([]) }))
   .max(20)
   .default([]),
  // Rich text, so each line of small print can sit on its own. Pages saved
  // when it was one line of text still read: a string is drawn as paragraphs.
  note: richTextSchema.default(richText('')),
  style: z.enum(['tiles', 'list']).default('tiles'),
  visit_headline: z.string().max(160).default(''),
  show: z.array(z.enum(PARTS)).max(PARTS.length).default(PARTS),
  side: z.enum(['right', 'left']).default('right'),
  // How far out the map sits (app/utils/northwall-prices.js, NW_MAP_ZOOM).
  map_zoom: z.enum(['street', 'town', 'area']).default('area'),
  custom: z
   .object({
    phone: z.string().max(40).default(''),
    email: z.string().max(120).default(''),
    address: z.string().max(240).default(''),
    hours: z
     .array(z.object({ title: z.string().max(40).default(''), body: z.string().max(60).default('') }))
     .max(10)
     .default([]),
    note: richTextSchema.default(richText('')),
    map_url: z.string().max(2000).default(''),
    // Where the map's pin goes: "lat, lng". Empty: the drawn map.
    map_pin: z.string().max(200).default(''),
   })
   .prefault({}),
 }),
 fields: [
  taglineField,
  headlineField,
  // Style tab (buttons fields go there).
  {
   key: 'from',
   label: 'Prices come from',
   widget: 'buttons',
   options: [
    { label: 'Typed in here', value: 'typed' },
    { label: 'A collection', value: 'collection' },
   ],
   help: 'A collection keeps each price in one place, so every page that shows it agrees.',
  },
  { key: 'source', label: 'Prices from', widget: 'collection', when: { from: 'collection' }, help: 'Grouped by the Group field, in this order. Up to 50.' },
  {
   key: 'read',
   label: 'Fields it reads',
   widget: 'group',
   when: { from: 'collection' },
   help: 'The name of each field in the collection, as the editor shows it, or its key.',
   subfields: [
    { key: 'price', label: 'Price', widget: 'text', placeholder: 'Price' },
    { key: 'period', label: 'Period', widget: 'text', placeholder: 'Period' },
    { key: 'detail', label: 'Detail', widget: 'text', placeholder: 'Detail' },
    { key: 'group', label: 'Group', widget: 'text', placeholder: 'Group', help: 'Empty: the first dimension field. Prices with no group show first, under no name.' },
    { key: 'large', label: 'Show large', widget: 'text', placeholder: 'Show large', help: 'A checkbox field. Empty: the first one.' },
    { key: 'badge', label: 'Badge', widget: 'text', placeholder: 'Badge' },
   ],
  },
  {
   key: 'groups',
   label: 'Groups',
   widget: 'items',
   itemLabel: 'name',
   max: 20,
   when: { from: 'typed' },
   help: 'A group with no name always shows.',
   subfields: [
    { key: 'name', label: 'Group name', widget: 'text', inline: true, placeholder: 'Day Passes' },
    {
     key: 'prices',
     label: 'Rows',
     widget: 'items',
     itemLabel: 'name',
     max: 40,
     subfields: [
      { key: 'name', label: 'Name', widget: 'text', inline: true },
      { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '$17' },
      { key: 'period', label: 'Period', widget: 'text', inline: true, placeholder: '/month' },
      { key: 'detail', label: 'Detail', widget: 'text', inline: true, help: 'One line under the name. Leave it empty for none.' },
      { key: 'large', label: 'Show large', widget: 'switch', help: 'Across the whole width, under its group.' },
      { key: 'badge', label: 'Badge', widget: 'text', inline: true, placeholder: 'Save $2', when: { large: true } },
     ],
    },
   ],
  },
  { key: 'note', label: 'Note', widget: 'html', inline: true, help: 'Small print under the prices, a line each. Leave it empty for none.' },
  {
   key: 'style',
   label: 'Prices look like',
   widget: 'buttons',
   options: [
    { label: 'Tiles', value: 'tiles' },
    { label: 'List', value: 'list' },
   ],
  },
  { key: 'visit_headline', label: 'Visit headline', widget: 'text', inline: true, placeholder: 'Visit us', when: { show: { filled: true } } },
  {
   key: 'show',
   label: 'Visit shows',
   widget: 'checks',
   options: [
    { label: 'Hours', value: 'hours' },
    { label: 'Open now', value: 'open_now', help: 'Worked out from your hours and time zone in Site settings. With neither, it just doesn’t show.' },
    { label: 'Address', value: 'address' },
    { label: 'Map', value: 'map', help: 'A map of the area around your pin (Map pin, below) that opens the address in Google Maps. With no pin, a drawn one.' },
    { label: 'Phone and email', value: 'phone', help: 'Each with its icon.' },
   ],
   help: 'Untick them all for prices alone.',
  },
  {
   key: 'side',
   label: 'Visit sits',
   widget: 'buttons',
   when: { show: { filled: true } },
   options: [
    { label: 'Right', value: 'right' },
    { label: 'Left', value: 'left' },
   ],
   help: 'On a phone the visit details always come after the prices.',
  },
  {
   key: 'map_zoom',
   label: 'Map shows',
   widget: 'buttons',
   when: { show: 'map' },
   options: [
    { label: 'Street', value: 'street' },
    { label: 'Town', value: 'town' },
    { label: 'Area', value: 'area' },
   ],
   help: 'Street: the block around you. Town: where you are in town. Area: your town and the ones next to it, for people driving in.',
  },
  {
   key: 'custom',
   label: 'From site settings',
   widget: 'group',
   when: { show: { filled: true } },
   help: 'These come from Site settings. Override one to use your own on this block only.',
   subfields: [
    { key: 'phone', label: 'Phone', widget: 'text', format: 'tel', follows: 'phone', when: { '^show': 'phone' } },
    { key: 'email', label: 'Email', widget: 'text', format: 'email', follows: 'email', when: { '^show': 'phone' } },
    { key: 'address', label: 'Address', widget: 'textarea', follows: 'address', when: { '^show': ['address', 'map'] } },
    {
     key: 'hours',
     follows: 'hours',
     when: { '^show': ['hours', 'open_now'] },
     label: 'Hours',
     widget: 'items',
     itemLabel: 'title',
     max: 10,
     subfields: [
      { key: 'title', label: 'Days', widget: 'text', placeholder: 'Mon – Fri' },
      { key: 'body', label: 'Hours', widget: 'text', placeholder: '9:00 am – 5:00 pm' },
     ],
    },
    { key: 'note', label: 'Note', widget: 'html' },
    { key: 'map_url', label: 'Map link', widget: 'text', link: true, when: { '^show': ['address', 'map'] } },
    {
     key: 'map_pin',
     label: 'Map pin',
     widget: 'text',
     placeholder: '42.2184, -88.3155',
     when: { '^show': 'map' },
     help: 'Where the pin goes. In Google Maps, right-click your door and click the numbers at the top to copy them. Empty: a drawn map.',
    },
   ],
  },
 ],
 defaults: {
  tagline: '',
  headline: 'Come on out!',
  from: 'typed',
  groups: [
   {
    name: 'Day Passes',
    prices: [
     { name: 'Adults', price: '$17', period: '', detail: '', large: false, badge: '' },
     { name: 'Kids', price: '$13', period: '', detail: '12 and under', large: false, badge: '' },
    ],
   },
   {
    name: 'Day Rentals',
    prices: [
     { name: 'Shoes', price: '$6', period: '', detail: '', large: false, badge: '' },
     { name: 'Harness', price: '$4', period: '', detail: '', large: false, badge: '' },
    ],
   },
  ],
  note: richText(''),
  style: 'tiles',
  visit_headline: 'Visit us',
  show: PARTS,
  side: 'right',
  map_zoom: 'area',
 },
 wys: {
  tagline: [],
  headline: [],
  note: ['bold', 'italic', 'link', 'ul', 'clear'],
  visit_headline: [],
  'groups.*.name': [],
  'groups.*.prices.*.name': [],
  'groups.*.prices.*.price': [],
  'groups.*.prices.*.period': [],
  'groups.*.prices.*.detail': [],
  'groups.*.prices.*.badge': [],
 },
});
