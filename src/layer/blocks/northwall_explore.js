import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// North Wall's "Explore North Wall": two to four tiles under a big headline,
// each a photo, a title, a line of summary, a few facts and a text link,
// with no frames or rules between their parts. Five looks (`look`): Columns,
// a small square photo beside each title; Rows, one a row with the photo at
// the left and the link at the right; Alternating, a half-width photo that
// swaps sides each row; Index, the first photo large beside a numbered list;
// Photo strip, words in columns over the photos edge to edge. The tiles are typed in here (`from: 'typed'`) or come from a
// collection (`from: 'collection'`), each entry read from the fields the
// owner names (app/utils/northwall-explore.js). The photo and the title go
// where the text link goes; the tile as a whole is not a link.
const fact = z.object({
 label: z.string().max(80).default('New fact'),
 value: z.string().max(40).default(''),
});

// Which of the collection's fields hold what, by the name the editor shows
// (or the key). Picture left empty is the first image field, Link the
// entry's own page, Link words "Learn more"; the rest read nothing. The
// defaults fit North Wall's Programs collection.
const read = z
 .object({
  picture: z.string().max(60).default(''),
  summary: z.string().max(60).default('Summary'),
  link: z.string().max(60).default('Button Link'),
  link_label: z.string().max(60).default('Button Label'),
  facts: z.string().max(60).default(''),
 })
 .prefault({});

export default defineBlock({
 type: 'northwall_explore',
 label: 'Explore tiles',
 description: 'Framed photos over a title, a few facts and a link, typed in or from a collection',
 category: 'common',
 icon: 'cards',
 owner: 'North Wall',
 keywords: ['explore', 'tiles', 'cards', 'teasers', 'photos', 'facts', 'links', 'our gym', 'memberships', 'programs', 'collection'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  // Where the tiles come from. 'collection' shows the `source` picker and
  // the `read` group; 'typed' shows `items`. The other keeps its data.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  read,
  items: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     title: z.string().max(80).default('New tile'),
     summary: z.string().max(200).default(''),
     facts: z.array(fact).max(6).default([]),
     link_label: z.string().max(60).default(''),
     to: z.string().max(2000).default(''),
    }),
   )
   .max(4)
   .default([]),
  look: z.enum(['columns', 'rows', 'alternate', 'index', 'strip']).default('columns'),
  columns: z.enum(['2', '3', '4']).default('3'),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'from',
   label: 'Tiles come from',
   widget: 'buttons',
   options: [
    { label: 'Typed in here', value: 'typed' },
    { label: 'A collection', value: 'collection' },
   ],
   help: 'A collection keeps each tile in one place, so every page that shows it agrees. Typed lets you pick and order the tiles yourself.',
  },
  { key: 'source', label: 'Tiles from', widget: 'collection', when: { from: 'collection' }, help: 'The collection’s published entries, in this order. Each one’s title is its tile’s.' },
  {
   key: 'read',
   label: 'Fields it reads',
   widget: 'group',
   when: { from: 'collection' },
   help: 'The name of each field in the collection, as the editor shows it, or its key.',
   subfields: [
    { key: 'picture', label: 'Picture', widget: 'text', placeholder: 'Featured Image', help: 'Empty: the first image field.' },
    { key: 'summary', label: 'Summary', widget: 'text', placeholder: 'Summary' },
    { key: 'link', label: 'Link goes to', widget: 'text', placeholder: 'Button Link', help: 'Empty: the entry’s own page.' },
    { key: 'link_label', label: 'Link words', widget: 'text', placeholder: 'Button Label', help: 'Empty: "Learn more".' },
    { key: 'facts', label: 'Facts', widget: 'text', placeholder: 'Facts', help: 'A repeating field of a label and a value. Empty: no facts.' },
   ],
  },
  {
   key: 'items',
   label: 'Tiles',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   when: { from: 'typed' },
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'summary', label: 'Summary', widget: 'text', inline: true, help: 'One line under the title. Leave it empty for none.' },
    {
     key: 'facts',
     label: 'Facts',
     widget: 'items',
     itemLabel: 'label',
     max: 6,
     subfields: [
      { key: 'label', label: 'Fact', widget: 'text', inline: true, placeholder: 'Bouldering room' },
      { key: 'value', label: 'Value', widget: 'text', inline: true, placeholder: '1,300 ft²', help: 'Bold, beside the fact. Leave it empty for none.' },
     ],
    },
    { key: 'link_label', label: 'Link words', widget: 'text', inline: true, placeholder: 'Tour the gym' },
    { key: 'to', label: 'Link goes to', widget: 'text', link: true, placeholder: '/our-gym or https://…', help: 'The photo and the title go there too.' },
   ],
  },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Columns', value: 'columns' },
    { label: 'Rows', value: 'rows' },
    { label: 'Alternating', value: 'alternate' },
    { label: 'Index', value: 'index' },
    { label: 'Photo strip', value: 'strip' },
   ],
   help: 'Index shows the first tile’s photo, large. Photo strip reads best on the Brand background.',
  },
  {
   key: 'columns',
   label: 'Across',
   widget: 'buttons',
   when: { look: ['columns', 'strip'] },
   options: [
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '4', value: '4' },
   ],
   help: 'On a phone the tiles always stack.',
  },
 ],
 defaults: {
  tagline: 'Explore North Wall',
  headline: 'Find your way up.',
  from: 'typed',
  look: 'columns',
  items: [
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/11/north-wall-has-a-couch.jpg', alt: 'Inside North Wall Rock Climbing Gym' },
    title: 'Our Gym',
    summary: '3,500 ft² set up in three main areas.',
    facts: [
     { label: 'Bouldering room', value: '1,300 ft²' },
     { label: 'Auto-belay & top-rope room', value: '600 ft²' },
     { label: 'Workout + training', value: '1,600 ft²' },
    ],
    link_label: 'Tour the gym',
    to: '/our-gym',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/11/IMG_8413-scaled.jpg', alt: 'Climbers on the wall at North Wall' },
    title: 'Memberships',
    summary: 'Three ways to climb regularly.',
    facts: [
     { label: 'Punch Pass', value: '' },
     { label: 'Prepaid Membership', value: '' },
     { label: 'Full Membership', value: '' },
    ],
    link_label: 'Compare memberships',
    to: '/memberships',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/11/IMG_2067-scaled.jpg', alt: 'Kids climbing at North Wall' },
    title: 'Programs',
    summary: 'From Youth Climbing Clubs to Bouldering League.',
    facts: [
     { label: 'Youth Climbing Club', value: '' },
     { label: "UpENDing Parkinson's", value: '' },
     { label: 'Summer Camps', value: '' },
    ],
    link_label: 'See all programs',
    to: '/programs',
   },
  ],
  columns: '3',
 },
 wys: {
  tagline: [],
  headline: [],
  'items.*.title': [],
  'items.*.summary': [],
  'items.*.facts.*.label': [],
  'items.*.facts.*.value': [],
  'items.*.link_label': [],
 },
});
