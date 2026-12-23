import { z } from 'zod';
import { defineBlock, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables' sold archive. A night-felt head says how many tables have
// been sold, as one big number, with a bar for each size under a hairline:
// the bars' widths and percents are worked out from their counts. Under it, a
// wall of the most recent sold tables (a photo with a SOLD stamp, the name,
// when it was listed and for how much). A bar is a button that narrows the
// wall to its size (press it again, or "Show all", for every one), and a line
// over the wall says how many are showing. A tile opens large in a dialog
// with its table number, date and price; with scripts off it is a link to its
// photo. A tile with no photo draws an empty well.
//
// "Order one like it": with `order_label` set, a tile whose `order_to` is
// filled shows that link under it and in its large view, out to the Order a
// table page with the table's picks (/order?size=7′&finish=Light Oak).
//
// A tile's `group` is the label of the bar it belongs to ("7′"). The count
// lines are typed with {n}, {total} and {group} where the numbers go.
const TWELVE = [
 ['7′ Valley Cheyenne Leather', 'Apr 2024 · $2,000', '7′', '042524A', 'Sold 7-foot Valley bar pool table, brown Cheyenne leather finish, blue cloth'],
 ['7′ Shelti', 'Apr 2024 · $1,600', '7′', '041624B', 'Sold 7-foot Shelti bar pool table, orange oak finish, blue cloth'],
 ['7′ Valley Light Oak New Style', 'Apr 2024 · $1,600', '7′', '041624A', 'Sold 7-foot Valley new-style bar pool table, light oak finish, blue cloth'],
 ['7′ Valley Red Mahogany New Style', 'Mar 2024 · $1,900', '7′', '033024A', 'Sold 7-foot Valley new-style bar pool table, red mahogany finish, blue cloth'],
 ['6½′ Valley Light Walnut', 'Mar 2024 · $1,600', '6½′', '030624A', 'Sold 6½-foot Valley bar pool table, light walnut finish, navy blue cloth'],
 ['6½′ Valley White', 'Feb 2024 · $1,600', '6½′', '022124B', 'Sold 6½-foot Valley bar pool table, white finish, black cloth'],
 ['6½′ Shelti Orange Oak', 'Feb 2024 · $1,600', '6½′', '022124A', 'Sold 6½-foot Shelti bar pool table, orange oak finish, blue cloth'],
 ['8′ Valley Light Oak', 'Dec 2023 · $1,700', '8′', '122923C', 'Sold 8-foot Valley bar pool table, light oak finish, blue cloth'],
 ['6½′ Valley Light Walnut', 'Dec 2023 · $1,600', '6½′', '122923B', 'Sold 6½-foot Valley bar pool table, light walnut finish, red cloth'],
 ['8′ Valley Light Oak', 'Dec 2023 · $1,700', '8′', '121623A', 'Sold 8-foot Valley bar pool table, light oak finish, blue cloth, seen from the corner'],
 ['8′ Valley Light Oak Old Style', 'Aug 2023 · $1,775', '8′', '080423B', 'Sold 8-foot Valley old-style bar pool table, light oak finish, blue cloth'],
 ['8′ Valley Light Oak New Style', 'Aug 2023 · $1,700', '8′', '080423A', 'Sold 8-foot Valley new-style bar pool table, light oak finish, blue cloth'],
].map(([name, meta, group, number, alt]) => ({ image: { src: '', alt }, name, meta, group, number }));

export default defineBlock({
 type: 'bpt_sold_wall',
 label: 'Sold wall',
 description: 'How many tables have sold, by size, over a wall of the latest',
 category: 'common',
 icon: 'gallery',
 owner: 'Bar Pool Tables',
 keywords: ['sold', 'archive', 'history', 'past tables', 'gallery', 'wall', 'photos', 'numbers', 'by size', 'bars', 'filter'],
 presets: [{ key: 'twelve', label: 'Twelve recent', description: 'The twelve most recent sold tables, ready for their photos', data: { tiles: TWELVE } }],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  number: z.string().max(12).default(''),
  number_label: z.string().max(40).default(''),
  lede: z.string().max(300).default(''),
  level: z.enum(['h1', 'h2']).default('h1'),
  bars_heading: z.string().max(80).default(''),
  bars: z
   .array(z.object({ label: z.string().max(40).default(''), count: z.number().int().min(0).max(1000000).default(0) }))
   .max(6)
   .default([]),
  tiles: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     name: z.string().max(80).default(''),
     meta: z.string().max(60).default(''),
     group: z.string().max(40).default(''),
     number: z.string().max(20).default(''),
     order_to: z.string().max(2000).default(''),
    }),
   )
   .max(60)
   .default([]),
  note: z.string().max(300).default(''),
  count_all: z.string().max(120).default('{n} tables, newest first'),
  count_some: z.string().max(120).default('{n} of the {total} are {group} tables'),
  show_all: z.string().max(60).default('Show all {total}'),
  order_label: z.string().max(60).default(''),
 }),
 fields: [
  taglineField,
  { key: 'number', label: 'Big number', widget: 'text', inline: true, placeholder: '644' },
  { key: 'number_label', label: 'After the number', widget: 'text', inline: true, placeholder: 'tables sold' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  { key: 'bars_heading', label: 'Over the bars', widget: 'text', inline: true, placeholder: 'All 644, by size' },
  {
   key: 'bars',
   label: 'Bars',
   widget: 'items',
   itemLabel: 'label',
   max: 6,
   help: 'One per size. Each bar’s width and percent are its count’s share of them all.',
   subfields: [
    { key: 'label', label: 'Size', widget: 'text', inline: true, placeholder: '7′' },
    { key: 'count', label: 'Tables sold', widget: 'number', min: 0, max: 1000000, step: 1 },
   ],
  },
  {
   key: 'tiles',
   label: 'Sold tables',
   widget: 'items',
   itemLabel: 'name',
   max: 60,
   help: 'Newest first. Pressing a bar narrows these to its size.',
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image', help: 'Until there is one, the tile is an empty well and doesn’t open.' },
    { key: 'name', label: 'Name', widget: 'text', inline: true, placeholder: '7′ Valley Light Oak' },
    { key: 'meta', label: 'Listed, and for how much', widget: 'text', inline: true, placeholder: 'Apr 2024 · $2,000' },
    { key: 'group', label: 'Size', widget: 'text', placeholder: '7′', help: 'The label of the bar it belongs to, typed the same way.' },
    { key: 'number', label: 'Table number', widget: 'text', placeholder: '042524A', help: 'Shown when the tile is opened large.' },
    { key: 'order_to', label: 'Order one like it goes to', widget: 'text', link: true, format: 'url', placeholder: '/order?size=7′&maker=Valley&finish=Light Oak&cloth=Blue', help: 'The Order a table page with this table’s picks. Shown with the wall’s Order link words.' },
   ],
  },
  { key: 'note', label: 'Under the wall', widget: 'textarea', inline: true },
  {
   key: 'level',
   label: 'The number is',
   widget: 'buttons',
   options: [
    { label: 'The page’s title', value: 'h1' },
    { label: 'A section heading', value: 'h2' },
   ],
   help: 'The page’s title when this block opens the page; a section heading under a hero.',
  },
  { key: 'count_all', label: 'Count line', widget: 'text', placeholder: '{n} tables, newest first', help: '{n} is how many tiles there are.' },
  { key: 'count_some', label: 'Count line for one size', widget: 'text', placeholder: '{n} of the {total} are {group} tables', help: '{n} is how many are showing, {total} every tile, {group} the bar’s label.' },
  { key: 'show_all', label: 'Link back to all', widget: 'text', placeholder: 'Show all {total}' },
  { key: 'order_label', label: 'Order link', widget: 'text', inline: true, placeholder: 'Order one like it', help: 'Under each tile that has its own Order link. Leave it empty for none.' },
 ],
 defaults: {
  tagline: 'Sold tables',
  number: '644',
  number_label: 'tables sold',
  lede: 'The 12 most recent are below. Tap a size to filter them.',
  level: 'h1',
  bars_heading: 'All 644, by size',
  bars: [
   { label: '6½′', count: 180 },
   { label: '7′', count: 392 },
   { label: '8′', count: 72 },
  ],
  tiles: [],
  note: 'These are the 12 most recent of 644. Dates and prices are as each table was listed.',
  count_all: '{n} tables, newest first',
  count_some: '{n} of the {total} are {group} tables',
  show_all: 'Show all {total}',
  order_label: '',
 },
 wys: { tagline: [], number: [], number_label: [], lede: [], bars_heading: [], 'bars.*.label': [], 'tiles.*.name': [], 'tiles.*.meta': [], note: [], order_label: [] },
});
