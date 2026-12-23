import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// Bar Pool Tables: the top of one table's page, a buy box. The table's photo
// in a matted well with its number stamped on the corner; then its status,
// its name (the page's h1), the price as one very large numeral, what room
// it needs and what was done to it, Add to cart beside Ask Randy, and how
// it gets to the buyer. From 900px the photo stays on the left while the
// details scroll on the right.
//
// It is made for the Tables collection's page design ("Table page"): there
// the words hold tokens ({title}, {price}, {availability}, {table_number},
// {room}) that the studio fills for each table, and the photo is the
// entry's own (`image.from` names its picture field; docs/README.md
// § Collections, "A collection's page design"). On its own it shows one real
// table, so it looks right before it is bound to anything.
//
// The status badge takes its colour from the status's own words: `hold_value`
// and `sold_value` say which mean on hold and sold.
//
// Add to cart puts the table in the visitor's cart (app/utils/bpt-cart.js)
// under `item_id`. It isn't offered for a table that's sold or on hold, and
// then Ask Randy is the main button. With `cart_label` empty the older pair
// shows instead: Ask Randy and Hold this table (the hold fields are kept for
// that, and for pages saved before the cart).
const text = (max, value = '') => z.string().max(max).default(value);
const link = (value = '') => z.string().max(2000).default(value);

// The add-ons a buyer can tick with the table ("I want this, this or that
// with my table"). The ticked ones go into the cart with the table; once the
// table is in the cart a tick adds or removes its row there. The same shape
// and the same IDs as the Cart block's extras, so one is never in a cart twice.
const EXTRAS = [
 { id: 'package', name: 'Ready-to-Play Package', note: 'Four cues, a full set of balls, a triangle rack and chalk.', mode: 'included', price_text: 'Included with a deposit today' },
 { id: 'simonis', name: 'Simonis 860HR cloth', note: 'Fitted before delivery, in place of the Championship cloth.', mode: 'ask', price_text: 'Price from Randy' },
 { id: 'stairs', name: 'Basement delivery', note: 'Down stairs. You line up 2 or 3 helpers.', mode: 'set', price_text: '+ $50' },
];

export default defineBlock({
 type: 'bpt_table_head',
 label: 'Table page head',
 description: 'The top of one table’s page: its photo, name, price and the two buttons',
 category: 'dynamic',
 icon: 'product',
 owner: 'Bar Pool Tables',
 keywords: ['table', 'pool table', 'table page', 'buy box', 'product', 'price', 'photo', 'hold', 'ask randy', 'page head', 'title', 'collection', 'bar pool tables'],
 // Its own left-set layout and its own text colours.
 without: ['look_text', 'look_align'],
 schema: z.object({
  back_label: text(60),
  back_to: link(),
  image: imageSchema.default({ src: '', alt: '' }),
  status: text(40),
  number: text(40),
  title: text(160),
  price: text(20),
  price_note: text(40),
  fit: text(200),
  condition: text(200),
  cart_label: text(60, 'Add to cart'),
  in_cart_label: text(60, 'In your cart · view cart'),
  item_id: text(60, ''),
  extras_title: text(60, 'Add to your table'),
  extras: z
   .array(
    z.object({
     id: text(40),
     name: text(80),
     note: text(200),
     mode: z.enum(['included', 'set', 'ask']).default('included'),
     price_text: text(40),
    }),
   )
   .max(6)
   .default([]),
  button_label: text(60),
  button_to: link(),
  hold_label: text(60),
  hold_to: link(),
  hold_note: text(200),
  delivery: text(300),
  more_label: text(60),
  more_to: link(),
  hold_value: text(60, 'On hold'),
  sold_value: text(60, 'Sold'),
 }),
 fields: [
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true, placeholder: 'Tables for sale', help: 'Over the photo. Leave it empty for none.' },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, placeholder: '/tables' },
  { key: 'image', label: 'Photo', widget: 'image', help: 'A 4:3 framed well. In the Table page design it is each table’s own photo.' },
  { key: 'number', label: 'Table number', widget: 'text', inline: true, placeholder: 'Table {table_number}', help: 'Stamped on the photo’s corner.' },
  { key: 'status', label: 'Status', widget: 'text', inline: true, placeholder: '{availability}' },
  { key: 'title', label: 'Name', widget: 'text', inline: true, placeholder: '{title}', help: 'The page’s title.' },
  { key: 'price', label: 'Price', widget: 'text', inline: true, placeholder: '{price}' },
  { key: 'price_note', label: 'Beside the price', widget: 'text', inline: true, placeholder: 'plus delivery', help: 'A small label. Leave it empty for none.' },
  { key: 'fit', label: 'Room it needs', widget: 'text', inline: true, placeholder: 'Room it needs: {room}' },
  { key: 'condition', label: 'What was done', widget: 'text', inline: true, placeholder: 'New cloth, rails, pockets and locks.' },
  { key: 'cart_label', label: 'Cart button', widget: 'text', inline: true, placeholder: 'Add to cart', help: 'The main button. Not shown on a table that’s sold or on hold. Leave it empty for no cart button.' },
  { key: 'in_cart_label', label: 'Cart button, once added', widget: 'text', placeholder: 'In your cart · view cart', when: { cart_label: { filled: true } } },
  { key: 'item_id', label: 'Cart item’s id', widget: 'text', placeholder: '{table_number}', when: { cart_label: { filled: true } }, help: 'What the cart knows this table by: its table number.' },
  { key: 'extras_title', label: 'Over the add-ons', widget: 'text', inline: true, section: 'Add-ons', placeholder: 'Add to your table', when: { cart_label: { filled: true } } },
  {
   key: 'extras',
   label: 'Add-ons',
   widget: 'items',
   itemLabel: 'name',
   max: 6,
   section: 'Add-ons',
   when: { cart_label: { filled: true } },
   help: 'Rows a buyer can tick before pressing Add to cart: the ticked ones go into the cart with the table. Leave the list empty for none.',
   subfields: [
    { key: 'name', label: 'Name', widget: 'text', inline: true, placeholder: 'Ready-to-Play Package' },
    { key: 'note', label: 'A line under it', widget: 'textarea', inline: true },
    {
     key: 'mode',
     label: 'Its price is',
     widget: 'select',
     options: [
      { label: 'Included', value: 'included' },
      { label: 'A set price', value: 'set' },
      { label: 'On request', value: 'ask' },
     ],
     help: 'A set price is added to the cart’s sum. On request is left for Randy to quote.',
    },
    { key: 'price_text', label: 'Price, as shown', widget: 'text', inline: true, placeholder: '+ $50', help: 'For a set price, the amount: “+ $50”. Otherwise a word or two: “Included with a deposit today”, “Price from Randy”.' },
    { key: 'id', label: 'ID', widget: 'text', placeholder: 'package', help: 'A short word of its own, never shown. The same ID as on the Cart block, so it is never in a cart twice.' },
   ],
  },
  { key: 'button_label', label: 'Ask button', widget: 'text', inline: true, placeholder: 'Ask Randy', help: 'Outlined beside the cart button; the main button when there is none.' },
  { key: 'button_to', label: 'Ask button goes to', widget: 'text', link: true, placeholder: '/contact?table={table_number}' },
  { key: 'hold_label', label: 'Hold button', widget: 'text', inline: true, placeholder: 'Hold this table', when: { cart_label: { filled: false } }, help: 'Only without a cart button, and not on a sold table.' },
  { key: 'hold_to', label: 'Hold button goes to', widget: 'text', link: true, placeholder: '/contact?table={table_number}&hold=yes', when: { cart_label: { filled: false } } },
  { key: 'hold_note', label: 'Under the buttons', widget: 'text', inline: true, placeholder: 'A deposit holds it. Randy takes it by phone after you order.' },
  { key: 'delivery', label: 'Delivery', widget: 'textarea', inline: true },
  { key: 'more_label', label: 'Delivery link', widget: 'text', inline: true, placeholder: 'Delivery & fit' },
  { key: 'more_to', label: 'Delivery link goes to', widget: 'text', link: true, placeholder: '/delivery' },
  { key: 'hold_value', label: 'Status that means on hold', widget: 'text', placeholder: 'On hold', help: 'With this status the badge is amber.' },
  { key: 'sold_value', label: 'Status that means sold', widget: 'text', placeholder: 'Sold', help: 'With this status the badge is dark and the second button is left out.' },
 ],
 defaults: {
  back_label: 'Tables for sale',
  back_to: '/tables',
  image: { src: '', alt: '8-foot Valley bar pool table, light oak finish' },
  status: 'Available',
  number: 'Table 042524D',
  title: '8′ Valley Light Oak',
  price: '$1,700',
  price_note: 'plus delivery',
  fit: 'Room it needs: 16½′ × 13½′ or bigger',
  condition: 'New cloth, rails, pockets and locks.',
  cart_label: 'Add to cart',
  in_cart_label: 'In your cart · view cart',
  item_id: '042524D',
  extras_title: 'Add to your table',
  extras: EXTRAS.map((extra) => ({ ...extra })),
  button_label: 'Ask Randy',
  button_to: '/contact?table=042524D',
  hold_label: 'Hold this table',
  hold_to: '/contact?table=042524D&hold=yes',
  hold_note: 'A deposit holds it. Randy takes it by phone after you order.',
  delivery: 'Our crew drives it from North Carolina, carries it in and sets it up. Delivery is quoted to your door.',
  more_label: 'Delivery & fit',
  more_to: '/delivery',
  hold_value: 'On hold',
  sold_value: 'Sold',
 },
 wys: { back_label: [], number: [], status: [], title: [], price: [], price_note: [], fit: [], condition: [], cart_label: [], extras_title: [], 'extras.*.name': [], 'extras.*.note': [], 'extras.*.price_text': [], button_label: [], hold_label: [], hold_note: [], delivery: [], more_label: [] },
});
