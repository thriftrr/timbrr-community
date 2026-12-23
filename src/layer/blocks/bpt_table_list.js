import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables' tables for sale: every table in a collection, sorted into
// groups by size, each group opened by a heading that says the size once (its
// outside measure and the room it needs). Chips over the list ("All 12",
// "6½′ 5") narrow it to one group; with scripts off they are links that jump
// to the group. Each card is a link to the table's own page. A table marked
// sold is left out; one on hold wears an amber badge.
//
// Nothing is hard-wired to the collection: `read` names the fields the photo,
// price, group, status, table number and note come from (app/utils/
// bpt-table-list.js reads them). The block asks the site for those fields
// itself; the studio's canvas reads the list with `source.show`, so the
// defaults name them there too.
//
// A table that fits none of the groups goes in a last "More tables" group.
// With no tables at all the `empty` line shows; in the studio's editor,
// stand-in cards hold the block's place until its list arrives.
export default defineBlock({
 type: 'bpt_table_list',
 label: 'Tables for sale',
 description: 'Every table for sale, grouped by size, narrowed with chips',
 category: 'dynamic',
 icon: 'list',
 owner: 'Bar Pool Tables',
 keywords: ['tables', 'pool tables', 'for sale', 'inventory', 'listings', 'sizes', 'filter', 'chips', 'cards', 'collection'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  source: collectionSourceSchema,
  read: z
   .object({
    photo: z.string().max(40).default('photo'),
    price: z.string().max(40).default('price'),
    group: z.string().max(40).default('size'),
    status: z.string().max(40).default('availability'),
    number: z.string().max(40).default('table_number'),
    note: z.string().max(40).default(''),
   })
   .prefault({}),
  sold_value: z.string().max(60).default('Sold'),
  hold_value: z.string().max(60).default('On hold'),
  groups: z
   .array(
    z.object({
     value: z.string().max(60).default(''),
     title: z.string().max(80).default(''),
     detail: z.string().max(240).default(''),
     anchor: z.string().max(60).default(''),
    }),
   )
   .max(6)
   .default([]),
  chips: z.boolean().default(true),
  pill: z.string().max(40).default('Photos + video'),
  link_label: z.string().max(40).default('View table'),
  empty: z.string().max(240).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'source', label: 'Tables from', widget: 'collection', help: 'The Tables collection. Up to 50, in this order inside each size.' },
  {
   key: 'groups',
   label: 'Size groups',
   widget: 'items',
   itemLabel: 'title',
   max: 6,
   help: 'One per size, in the order they show. A table that fits none goes in a last “More tables” group; a group with no tables is left out.',
   subfields: [
    { key: 'value', label: 'Size it holds', widget: 'text', placeholder: '7′', help: 'Exactly as the collection says it. It is also the words on the chip.' },
    { key: 'title', label: 'Heading', widget: 'text', inline: true, placeholder: '7′ tables' },
    { key: 'detail', label: 'Under the heading', widget: 'textarea', inline: true, placeholder: '93″ × 53″ outside. Fits a 16′ × 13′ room or bigger.', help: 'Said once for the whole size. Leave it empty for none.' },
    { key: 'anchor', label: 'Link name', widget: 'text', placeholder: 'seven-foot', help: 'Lowercase, with dashes. A link to this page ending in #seven-foot opens at this size.' },
   ],
  },
  { key: 'chips', label: 'Size chips', widget: 'switch', help: 'Buttons over the list, “All” and one per size with how many it has.' },
  { key: 'pill', label: 'On the photo', widget: 'text', placeholder: 'Photos + video', help: 'A small label in the corner of each large photo. Leave it empty for none.' },
  { key: 'link_label', label: 'Card link', widget: 'text', placeholder: 'View table' },
  { key: 'empty', label: 'When every table is sold', widget: 'textarea', inline: true, placeholder: 'Every table is sold right now.' },
  {
   key: 'read',
   label: 'Fields it reads',
   widget: 'group',
   help: 'The key of each field in the collection. Change these only if the collection’s fields are renamed.',
   subfields: [
    { key: 'photo', label: 'Photo', widget: 'text', placeholder: 'photo', help: 'Leave it empty for the first picture field.' },
    { key: 'price', label: 'Price', widget: 'text', placeholder: 'price' },
    { key: 'group', label: 'Group by', widget: 'text', placeholder: 'size' },
    { key: 'status', label: 'Status', widget: 'text', placeholder: 'availability' },
    { key: 'number', label: 'Table number', widget: 'text', placeholder: 'table_number' },
    { key: 'note', label: 'Note', widget: 'text', placeholder: 'note', help: 'One short line under the name, like “Has a dent. See the photos.” Leave it empty for none.' },
   ],
  },
  { key: 'sold_value', label: 'Status that means sold', widget: 'text', placeholder: 'Sold', help: 'Tables with this status are left out.' },
  { key: 'hold_value', label: 'Status that means on hold', widget: 'text', placeholder: 'On hold', help: 'Tables with this status wear an amber badge.' },
 ],
 defaults: {
  tagline: '',
  headline: '',
  source: { collection: 'tables', sort: 'published', dir: 'desc', limit: 50, show: ['photo', 'price', 'size', 'availability', 'table_number'] },
  read: { photo: 'photo', price: 'price', group: 'size', status: 'availability', number: 'table_number', note: '' },
  sold_value: 'Sold',
  hold_value: 'On hold',
  groups: [
   { value: '6½′', title: '6½′ tables', detail: '88″ × 49″ outside. Fits a 15½′ × 12½′ room or bigger.', anchor: 'six-half-foot' },
   { value: '7′', title: '7′ tables', detail: '93″ × 53″ outside. Fits a 16′ × 13′ room or bigger.', anchor: 'seven-foot' },
   { value: '8′', title: '8′ tables', detail: '101″ × 60″ outside. Fits a 16½′ × 13½′ room or bigger. Call first for a basement.', anchor: 'eight-foot' },
  ],
  chips: true,
  pill: 'Photos + video',
  link_label: 'View table',
  empty: 'Every table is sold right now. Tell Randy what you want and he’ll call when one comes in.',
 },
 wys: { tagline: [], headline: [], 'groups.*.title': [], 'groups.*.detail': [], empty: [] },
});
