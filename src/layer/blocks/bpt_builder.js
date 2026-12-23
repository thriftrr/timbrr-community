import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables: "Order a table". Randy lists the tables he has finished on
// Facebook Marketplace and nowhere else, so the site sells nothing off a
// shelf: it takes orders. The buyer picks, step by step, from what Randy has
// sold: a size (with the room it needs), a maker, a finish (each a photo of a
// table that sold in it), a cloth colour and how the coin box plays; ticks
// the Ready-to-Play Package if they like; and sends it with a phone number.
// "Your table" sums it up beside the price the last tables of that size sold
// for, so nobody is quoted a number that goes stale.
//
// There is no payment. Sending posts the picked form, each answer to the
// question with the same words (labels.*, app/utils/bpt-builder.js), so
// whoever the form emails gets the order; then the visitor goes to `sent_to`.
// A link can arrive with the picks made: ?size=7′&maker=Valley&finish=Light
// Oak&cloth=Blue&coin=Free play (by their words, any case).
//
// On a phone the steps run down the page and the summary and details come
// last. From 900px the steps keep the left and the summary with the details
// is a paper sheet on the right that stays in view.
const text = (max, value = '') => z.string().max(max).default(value);
const link = (value = '') => z.string().max(2000).default(value);
const hex = z
 .string()
 .regex(/^#[0-9a-f]{6}$/i)
 .default('#1f7fd0');

const media = (id, hash) => `https://media.timbrr.app/${id}/${hash}/master.webp`;
const photo = (id, hash, alt) => ({ src: media(id, hash), alt, id, width: 1600, height: 1200 });

const LABELS = {
 size: 'Size',
 maker: 'Maker',
 finish: 'Finish',
 cloth: 'Cloth',
 coin: 'Coin box',
 package: 'Ready-to-Play Package',
 phone: 'Phone',
 name: 'Name',
 city: 'Delivery city and state',
 notes: 'Anything else?',
};

const SIZES = [
 { label: '6½′', note: 'Room 15½′ × 12½′' },
 { label: '7′', note: 'Room 16′ × 13′' },
 { label: '8′', note: 'Room 16½′ × 13½′' },
 { label: 'Not sure yet', note: 'Randy will help' },
];
const MAKERS = ['Valley', 'Dynamo', 'Great American', 'Shelti', 'Any maker is fine'].map((label) => ({ label }));
const FINISHES = [
 { name: 'Light Oak', note: 'Sold Apr 2024 · $1,600', image: photo('I4ghC-1hstGcjMfz', 'e5e7e59c', 'Sold 7-foot Valley bar pool table, light oak finish, blue cloth') },
 { name: 'Light Walnut', note: 'Sold Mar 2024 · $1,600', image: photo('UdGYaeOOJRLrPGKu', '50c9677f', 'Sold 6½-foot Valley bar pool table, light walnut finish, navy blue cloth') },
 { name: 'Red Mahogany', note: 'Sold Mar 2024 · $1,900', image: photo('6-qYbNE5A5CA-ucx', '0d4766db', 'Sold 7-foot Valley bar pool table, red mahogany finish, blue cloth') },
 { name: 'Cheyenne Leather', note: 'Sold Apr 2024 · $2,000', image: photo('A311t1iCNDTanbiJ', 'b0ba8849', 'Sold 7-foot Valley bar pool table, brown Cheyenne leather finish, blue cloth') },
 { name: 'Orange Oak', note: 'Sold Feb 2024 · $1,600', image: photo('OJFN2j-Lxrn6m0Sl', '2f7eb19d', 'Sold 6½-foot Shelti bar pool table, orange oak finish, blue cloth') },
 { name: 'White', note: 'Sold Feb 2024 · $1,600', image: photo('86KNgXG8U7UZw_ha', '492bb525', 'Sold 6½-foot Valley bar pool table, white finish, black cloth') },
];
const CLOTHS = [
 { name: 'Blue', color: '#1f7fd0' },
 { name: 'Navy', color: '#1d2f5c' },
 { name: 'Green', color: '#1e6b3a' },
 { name: 'Red', color: '#9b1f24' },
 { name: 'Black', color: '#1a1a1a' },
];
const COINS = [
 { label: 'Free play', note: 'No coins' },
 { label: 'Free push', note: 'Push the slide' },
 { label: 'Quarters', note: 'Like at the bar' },
];
const PRICES = [
 { size: '6½′', text: '$1,600' },
 { size: '7′', text: '$1,600 to $2,000' },
 { size: '8′', text: '$1,700 to $1,775' },
];
const PACKAGE_ITEMS = [
 { qty: '4', text: 'cues' },
 { qty: '16', text: 'balls, the full set' },
 { qty: '1', text: 'triangle rack' },
 { qty: '', text: 'Chalk for the cues' },
];

const step = (key, n, tagline, title, lede = '') => ({ [`${key}_tagline`]: tagline || `Step ${n} of 5`, [`${key}_title`]: title, [`${key}_lede`]: lede });
const stepSchema = (key) => ({ [`${key}_tagline`]: text(60), [`${key}_title`]: text(120), [`${key}_lede`]: text(240) });
const stepFields = (key, section) => [
 { key: `${key}_tagline`, label: 'Over the step', widget: 'text', inline: true, section, placeholder: 'Step 1 of 5' },
 { key: `${key}_title`, label: 'Question', widget: 'text', inline: true, section },
 { key: `${key}_lede`, label: 'A line under it', widget: 'textarea', inline: true, section, help: 'Leave it empty for none.' },
];

export default defineBlock({
 type: 'bpt_builder',
 label: 'Order a table',
 description: 'The buyer picks a size, maker, finish, cloth and coin box from tables Randy has sold, and sends the order to him',
 category: 'cta',
 icon: 'form',
 owner: 'Bar Pool Tables',
 loads: ['turnstile'],
 // Its own left-set layout and its own text colours.
 without: ['look_text', 'look_align'],
 keywords: ['order', 'order a table', 'custom', 'made to order', 'build', 'builder', 'configurator', 'size', 'finish', 'cloth', 'coin box', 'randy', 'bar pool tables'],
 schema: z.object({
  tagline: text(80),
  headline: text(120),
  headline_em: text(80),
  lede: text(300),
  form: z.string().max(64).default(''),
  ...stepSchema('size'),
  sizes: z.array(z.object({ label: text(40), note: text(60) })).max(6).default([]),
  size_line: text(200),
  ...stepSchema('maker'),
  makers: z.array(z.object({ label: text(40) })).max(8).default([]),
  ...stepSchema('finish'),
  finishes: z.array(z.object({ name: text(40), note: text(60), image: imageSchema.default({ src: '', alt: '' }) })).max(12).default([]),
  ...stepSchema('cloth'),
  cloths: z.array(z.object({ name: text(30), color: hex })).max(8).default([]),
  ...stepSchema('coin'),
  coins: z.array(z.object({ label: text(40), note: text(60) })).max(4).default([]),
  package_show: z.boolean().default(true),
  package_tagline: text(60),
  package_title: text(120),
  package_name: text(60),
  package_body: text(200),
  package_items: z.array(z.object({ qty: text(6), text: text(40) })).max(6).default([]),
  package_price: text(60),
  package_was: text(20),
  package_offer: text(120),
  package_add: text(60),
  package_added: text(60),
  send_tagline: text(60),
  send_title: text(120),
  summary_title: text(60),
  summary_none: text(40),
  prices: z.array(z.object({ size: text(40), text: text(60) })).max(6).default([]),
  price_line: text(200),
  labels: z
   .object({
    size: text(60, LABELS.size),
    maker: text(60, LABELS.maker),
    finish: text(60, LABELS.finish),
    cloth: text(60, LABELS.cloth),
    coin: text(60, LABELS.coin),
    package: text(60, LABELS.package),
    phone: text(60, LABELS.phone),
    name: text(60, LABELS.name),
    city: text(60, LABELS.city),
    notes: text(60, LABELS.notes),
   })
   .default({ ...LABELS }),
  send_label: text(60, 'Send to Randy'),
  sending_label: text(40, 'Sending…'),
  send_note: text(200),
  off_line: text(200),
  call_to: link(),
  sent_to: link('/contact/sent'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'your table.', help: 'The phrase that ends the headline, set in the italic. Leave the headline empty for no opening at all (when a page head is above).' },
  { key: 'lede', label: 'A line under it', widget: 'textarea', inline: true },
  {
   key: 'form',
   label: 'Which form',
   widget: 'form',
   help: 'The form the order is sent to: whoever that form emails gets it. Give it questions named as under Questions (Size, Maker, Finish, Cloth, Coin box, Ready-to-Play Package, Phone, Name, Delivery city and state, Anything else?), each a Short answer. A pick the form has no question for goes at the top of Anything else.',
  },
  ...stepFields('size', '1. Size'),
  {
   key: 'sizes',
   label: 'Sizes',
   widget: 'items',
   itemLabel: 'label',
   max: 6,
   section: '1. Size',
   subfields: [
    { key: 'label', label: 'Size', widget: 'text', inline: true, placeholder: '7′' },
    { key: 'note', label: 'Room it needs', widget: 'text', inline: true, placeholder: 'Room 16′ × 13′' },
   ],
  },
  { key: 'size_line', label: 'Under the sizes', widget: 'textarea', inline: true, section: '1. Size' },
  ...stepFields('maker', '2. Maker'),
  { key: 'makers', label: 'Makers', widget: 'items', itemLabel: 'label', max: 8, section: '2. Maker', subfields: [{ key: 'label', label: 'Maker', widget: 'text', inline: true, placeholder: 'Valley' }] },
  ...stepFields('finish', '3. Finish'),
  {
   key: 'finishes',
   label: 'Finishes',
   widget: 'items',
   itemLabel: 'name',
   max: 12,
   section: '3. Finish',
   help: 'Each one a photo of a table that sold in it.',
   subfields: [
    { key: 'image', label: 'Photo', widget: 'image' },
    { key: 'name', label: 'Finish', widget: 'text', inline: true, placeholder: 'Light Oak' },
    { key: 'note', label: 'Under it', widget: 'text', inline: true, placeholder: 'Sold Apr 2024 · $1,600' },
   ],
  },
  ...stepFields('cloth', '4. Cloth'),
  {
   key: 'cloths',
   label: 'Cloths',
   widget: 'items',
   itemLabel: 'name',
   max: 8,
   section: '4. Cloth',
   subfields: [
    { key: 'name', label: 'Colour', widget: 'text', inline: true, placeholder: 'Blue' },
    { key: 'color', label: 'Swatch', widget: 'text', placeholder: '#1f7fd0', help: 'The cloth’s colour as # and six letters or digits.' },
   ],
  },
  ...stepFields('coin', '5. Coin box'),
  {
   key: 'coins',
   label: 'Coin box',
   widget: 'items',
   itemLabel: 'label',
   max: 4,
   section: '5. Coin box',
   subfields: [
    { key: 'label', label: 'Setting', widget: 'text', inline: true, placeholder: 'Free play' },
    { key: 'note', label: 'Beside it', widget: 'text', inline: true, placeholder: 'No coins' },
   ],
  },
  { key: 'package_show', label: 'Offer the package', widget: 'switch', section: 'Package', help: 'A card to tick: the Ready-to-Play Package goes in the order.' },
  { key: 'package_tagline', label: 'Over it', widget: 'text', inline: true, section: 'Package', when: { package_show: true } },
  { key: 'package_title', label: 'Heading', widget: 'text', inline: true, section: 'Package', when: { package_show: true } },
  { key: 'package_name', label: 'Name', widget: 'text', inline: true, section: 'Package', when: { package_show: true } },
  { key: 'package_body', label: 'A line', widget: 'textarea', inline: true, section: 'Package', when: { package_show: true } },
  {
   key: 'package_items',
   label: 'What’s in it',
   widget: 'items',
   itemLabel: 'text',
   max: 6,
   section: 'Package',
   when: { package_show: true },
   subfields: [
    { key: 'qty', label: 'How many', widget: 'text', inline: true, placeholder: '4' },
    { key: 'text', label: 'What', widget: 'text', inline: true, placeholder: 'cues' },
   ],
  },
  { key: 'package_was', label: 'Its price, crossed out', widget: 'text', inline: true, section: 'Package', when: { package_show: true }, placeholder: '$199' },
  { key: 'package_price', label: 'Price words', widget: 'text', inline: true, section: 'Package', when: { package_show: true }, placeholder: 'Included with a deposit today' },
  { key: 'package_offer', label: 'Under the price', widget: 'text', inline: true, section: 'Package', when: { package_show: true } },
  { key: 'package_add', label: 'To tick', widget: 'text', inline: true, section: 'Package', when: { package_show: true } },
  { key: 'package_added', label: 'Once ticked', widget: 'text', inline: true, section: 'Package', when: { package_show: true }, help: 'Also what the form gets as the answer.' },
  { key: 'send_tagline', label: 'Over the last step', widget: 'text', inline: true, section: 'Sending' },
  { key: 'send_title', label: 'Last step', widget: 'text', inline: true, section: 'Sending' },
  { key: 'summary_title', label: 'Over the summary', widget: 'text', inline: true, section: 'Sending' },
  { key: 'summary_none', label: 'A step not picked', widget: 'text', inline: true, section: 'Sending', placeholder: 'No preference' },
  {
   key: 'prices',
   label: 'What tables sold for',
   widget: 'items',
   itemLabel: 'size',
   max: 6,
   section: 'Sending',
   help: 'One per size, typed as in Sizes. Shown under the summary once a size is picked.',
   subfields: [
    { key: 'size', label: 'Size', widget: 'text', inline: true, placeholder: '7′' },
    { key: 'text', label: 'Sold for', widget: 'text', inline: true, placeholder: '$1,600 to $2,000' },
   ],
  },
  { key: 'price_line', label: 'Price line', widget: 'text', section: 'Sending', help: '{size} is the size picked, {text} what it sold for.' },
  {
   key: 'labels',
   label: 'Questions',
   widget: 'group',
   section: 'Sending',
   help: 'The words of each question: on the page for the details, and in the form for every answer. Phone, name and city must be answered.',
   subfields: [
    { key: 'size', label: 'Size', widget: 'text' },
    { key: 'maker', label: 'Maker', widget: 'text' },
    { key: 'finish', label: 'Finish', widget: 'text' },
    { key: 'cloth', label: 'Cloth', widget: 'text' },
    { key: 'coin', label: 'Coin box', widget: 'text' },
    { key: 'package', label: 'Package', widget: 'text' },
    { key: 'phone', label: 'Phone', widget: 'text', inline: true },
    { key: 'name', label: 'Name', widget: 'text', inline: true },
    { key: 'city', label: 'City and state', widget: 'text', inline: true },
    { key: 'notes', label: 'Anything else', widget: 'text', inline: true },
   ],
  },
  { key: 'send_label', label: 'Send button', widget: 'text', inline: true, section: 'Sending' },
  { key: 'sending_label', label: 'While sending', widget: 'text', section: 'Sending' },
  { key: 'send_note', label: 'Under the button', widget: 'textarea', inline: true, section: 'Sending' },
  { key: 'off_line', label: 'When ordering is off', widget: 'textarea', inline: true, section: 'Sending', help: 'Shown under a greyed button while the form isn’t live.' },
  { key: 'call_to', label: 'Phone link', widget: 'text', link: true, format: 'url', section: 'Sending', placeholder: 'tel:+18473728477' },
  { key: 'sent_to', label: 'Once it’s sent', widget: 'text', link: true, format: 'url', section: 'Sending', placeholder: '/contact/sent', help: 'The page they go to.' },
 ],
 defaults: {
  tagline: '',
  headline: '',
  headline_em: '',
  lede: '',
  form: '',
  ...step('size', 1, '', 'What size fits your room?', 'Measure wall to wall. Pick the biggest table your room clears.'),
  sizes: SIZES.map((item) => ({ ...item })),
  size_line: '7′ is the size most people pick: 392 of the 644 tables Randy has sold.',
  ...step('maker', 2, '', 'Which maker?', 'The bar-table makers Randy restores most.'),
  makers: MAKERS.map((item) => ({ ...item })),
  ...step('finish', 3, '', 'Pick a finish', 'Each photo is a table Randy restored and sold.'),
  finishes: FINISHES.map((item) => ({ ...item, image: { ...item.image } })),
  ...step('cloth', 4, '', 'Pick a cloth', 'New cloth goes on every table before it leaves the shop.'),
  cloths: CLOTHS.map((item) => ({ ...item })),
  ...step('coin', 5, '', 'How should it play?', 'Set the coin box the way you want it. No charge.'),
  coins: COINS.map((item) => ({ ...item })),
  package_show: true,
  package_tagline: 'Optional',
  package_title: 'Ready to play the night it arrives',
  package_name: 'The Ready-to-Play Package',
  package_body: 'Everything for the first break, delivered with your table.',
  package_items: PACKAGE_ITEMS.map((item) => ({ ...item })),
  package_price: 'Included with a deposit today',
  package_was: '$199',
  package_offer: 'Otherwise $199 with any table.',
  package_add: 'Add it to my order',
  package_added: 'Added to my order',
  send_tagline: 'Last step',
  send_title: 'Send it to Randy',
  summary_title: 'Your table',
  summary_none: 'No preference',
  prices: PRICES.map((item) => ({ ...item })),
  price_line: 'The last {size} tables Randy sold went for {text}. He quotes yours with delivery.',
  labels: { ...LABELS },
  send_label: 'Send to Randy',
  sending_label: 'Sending…',
  send_note: 'Nothing to pay here. A deposit only when you decide.',
  off_line: 'Ordering is not switched on yet. Call Randy: (847) 372-8477',
  call_to: 'tel:+18473728477',
  sent_to: '/contact/sent',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  size_tagline: [],
  size_title: [],
  size_lede: [],
  'sizes.*.label': [],
  'sizes.*.note': [],
  size_line: [],
  maker_tagline: [],
  maker_title: [],
  maker_lede: [],
  'makers.*.label': [],
  finish_tagline: [],
  finish_title: [],
  finish_lede: [],
  'finishes.*.name': [],
  'finishes.*.note': [],
  cloth_tagline: [],
  cloth_title: [],
  cloth_lede: [],
  'cloths.*.name': [],
  coin_tagline: [],
  coin_title: [],
  coin_lede: [],
  'coins.*.label': [],
  'coins.*.note': [],
  package_tagline: [],
  package_title: [],
  package_name: [],
  package_body: [],
  'package_items.*.qty': [],
  'package_items.*.text': [],
  package_price: [],
  package_was: [],
  package_offer: [],
  package_add: [],
  package_added: [],
  send_tagline: [],
  send_title: [],
  summary_title: [],
  'labels.phone': [],
  'labels.name': [],
  'labels.city': [],
  'labels.notes': [],
  send_label: [],
  send_note: [],
  off_line: [],
 },
});
