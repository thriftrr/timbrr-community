import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): the flyer band, an ask to get in touch. Paper: a wide taped
// paper flyer, a huge heading on the left and the words and a red button on
// the right. Quote: a centred paper card with one big line in red brackets and
// who said it. Dark: no paper, a huge heading, words and two buttons, beside a
// framed table of ways to reach him (a row can be red, as the Venmo one).
const text = (max, value = '') => z.string().max(max).default(value);
const button = z.object({ label: text(40), to: text(2000), tone: z.enum(['primary', 'outline']).default('primary') });

export default defineBlock({
 type: 'milk_cta',
 label: 'Flyer band',
 description: 'A taped paper flyer, a big quote or a dark band asking people to get in touch',
 category: 'cta',
 icon: 'cta',
 owner: 'MILK',
 keywords: ['cta', 'call to action', 'hire', 'contact', 'quote', 'flyer', 'start a project', 'make something', 'commission'],
 presets: [
  {
   key: 'art',
   label: 'Commissions flyer',
   description: 'Art page: "Want one made for you?"',
   data: {
    eyebrow: 'Commissions open',
    title: 'Want one made for you?',
    text: "Portraits, album covers, a wall, a jacket. Tell me what you're after. I'll come back with a price and a date. Half up front on Venmo, half when it's done.",
    buttons: [{ label: "Let's make something", to: '/studio/brief?need=Commissioned%20painting#brief', tone: 'primary' }],
    tilt: 'right',
    room_above: true,
    wall: true,
   },
  },
  {
   key: 'beats',
   label: 'Custom beat flyer',
   description: 'Beats page: "None of these yours?"',
   data: {
    eyebrow: 'Made for you',
    title: "None of these yours? I'll build one.",
    text: "Send me two songs you love and the one you're writing. Custom beats start at [$__], stems included.",
    buttons: [{ label: "Let's make something", to: '/studio/brief?need=Custom%20beat#brief', tone: 'primary' }],
    tilt: 'right',
    wall: false,
   },
  },
  {
   key: 'purpose-quote',
   label: 'Quote card',
   description: 'One big line in red brackets on paper',
   data: { look: 'quote', quote: "[A line you'd print on a shirt]", by: '— LUCI', room_above: true, wall: false },
  },
  {
   key: 'purpose-contact',
   label: 'Work with me',
   description: 'A dark band with two buttons and ways to reach me',
   data: {
    look: 'dark',
    eyebrow: 'Work with me',
    title: 'Got something you want made?',
    text: "Songs, beats, paintings, a piece to wear. Tell me about it and I'll come back with a price and a date.",
    buttons: [
     { label: "Let's make something", to: '/studio/brief', tone: 'primary' },
     { label: 'See the art', to: '/art', tone: 'outline' },
    ],
    details: [
     { label: 'Find me', value: '[city] · [neighbourhood or studio]', red: false },
     { label: 'Instagram', value: '@[handle]', red: false },
     { label: 'Email', value: '[email]', red: false },
     { label: 'Pay direct', value: 'Venmo @luci-[handle]', red: true },
    ],
    room_above: true,
    wall: false,
   },
  },
 ],
 schema: z.object({
  look: z.enum(['paper', 'quote', 'dark']).default('paper'),
  eyebrow: text(60),
  title: text(160),
  text: text(400),
  text_phone: text(200),
  buttons: z.array(button).max(2).default([]),
  quote: text(200),
  by: text(60),
  details: z
   .array(z.object({ label: text(30), value: text(120), red: z.boolean().default(false) }))
   .max(6)
   .default([]),
  tilt: z.enum(['left', 'right', 'none']).default('left'),
  room_above: z.boolean().default(false),
  wall: z.boolean().default(false),
 }),
 fields: [
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Paper flyer', value: 'paper' },
    { label: 'Quote', value: 'quote' },
    { label: 'Dark', value: 'dark' },
   ],
  },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, when: { look: ['paper', 'dark'] } },
  { key: 'title', label: 'Heading', widget: 'text', inline: true, when: { look: ['paper', 'dark'] } },
  { key: 'text', label: 'Words', widget: 'textarea', inline: true, when: { look: ['paper', 'dark'] } },
  { key: 'text_phone', label: 'Words on phones', widget: 'textarea', inline: true, when: { look: ['paper', 'dark'] }, help: 'Shorter words for small screens. Empty: the words above.' },
  {
   key: 'buttons',
   label: 'Buttons',
   widget: 'items',
   itemLabel: 'label',
   max: 2,
   when: { look: ['paper', 'dark'] },
   help: 'One red button per view: make the second an outline.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Link', widget: 'text', link: true, placeholder: '/studio/brief' },
    { key: 'tone', label: 'Style', widget: 'buttons', options: [{ label: 'Red', value: 'primary' }, { label: 'Outline', value: 'outline' }] },
   ],
  },
  { key: 'quote', label: 'Quote', widget: 'textarea', inline: true, when: { look: 'quote' }, help: 'Square brackets [ ] are drawn red.' },
  { key: 'by', label: 'Who said it', widget: 'text', inline: true, when: { look: 'quote' } },
  {
   key: 'details',
   label: 'Details',
   widget: 'items',
   itemLabel: 'label',
   max: 6,
   when: { look: 'dark' },
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'value', label: 'Value', widget: 'text', inline: true },
    { key: 'red', label: 'Red', widget: 'switch' },
   ],
  },
  {
   key: 'tilt',
   label: 'Paper hangs',
   widget: 'buttons',
   when: { look: 'paper' },
   options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
    { label: 'Straight', value: 'none' },
   ],
  },
  { key: 'room_above', label: 'Room above', widget: 'switch', help: 'Off: it starts right where the block above ends (that block’s room below is the gap), as on the home page.' },
  { key: 'wall', label: 'Gutter wall', widget: 'switch', help: 'Background art down both sides on wide screens.' },
 ],
 defaults: {
  look: 'paper',
  eyebrow: 'Hire me',
  title: 'Need a beat, a mix, a painting or a fit?',
  text: "Tell me what you're making. I'll come back with a price and a date, usually within two days.",
  text_phone: "Tell me what you're making. Price and date back within two days.",
  buttons: [{ label: "Let's make something", to: '/studio', tone: 'primary' }],
  quote: '',
  by: '',
  details: [],
  tilt: 'left',
  room_above: false,
  wall: true,
 },
 wys: { eyebrow: [], title: [], text: [], text_phone: [], 'buttons.*.label': [], quote: [], by: [], 'details.*.label': [], 'details.*.value': [] },
});
