import { z } from 'zod';
import { CARD_ICONS } from '../app/utils/card-icons.js';
import { buttonSchema, buttonsField, collectionSourceSchema, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// North Wall's home-page carousel: a row of cards you swipe through, the
// next one peeking in at the edge so the row reads as more than it shows,
// with one pair of arrows and a button beside them (All programs). Each card
// is a tag, a line of details (when, who), a title, a few words and a link;
// the whole card follows the link. Two looks: Cards, three across (one on a
// phone) with a picture on top or none (an icon in the corner instead), and
// Spotlight, one wide card at a time with the picture on one side and the
// words on the other, the block's first 50/50 look. Cards come from a
// collection (`from: 'collection'`) or are typed in here (`from: 'typed'`).
// Nothing moves on its own: `autoplay` and `interval` stay in the schema so
// pages saved with them still load, but no field sets them and the block
// ignores them.
const ICON_OPTIONS = [
 ['None', ''],
 ['Check', 'check'],
 ['Star', 'star'],
 ['Shield', 'shield'],
 ['Heart', 'heart'],
 ['Leaf', 'leaf'],
 ['Clock', 'clock'],
 ['Calendar', 'calendar'],
 ['Pin', 'pin'],
 ['Chat', 'chat'],
].map(([label, value]) => ({ label, value, ...(value ? { paths: CARD_ICONS[value] } : {}) }));

export default defineBlock({
 type: 'northwall_carousel',
 label: 'Carousel',
 description: 'Cards you swipe through, the next one peeking in, from a collection or typed in',
 category: 'common',
 icon: 'carousel',
 owner: 'North Wall',
 inside: true,
 keywords: ['carousel', 'slider', 'slideshow', 'slides', 'cards', 'swipe', 'split', 'halves', 'highlights', 'programs', 'collection', 'rotator', 'spotlight'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: z.string().max(300).default(''),
  // Where the cards come from. 'collection' shows the `source` picker and
  // the `read` group below; 'typed' shows `items`. The other keeps its data.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  // Collection mode: which of the collection's fields hold what, by the name
  // the editor shows (or the field's key). Empty: the first of the kind that
  // fits (or the entry's own title / page for the title and the link).
  read: z
   .object({
    picture: z.string().max(60).default(''),
    eyebrow: z.string().max(60).default(''),
    details: z.string().max(60).default(''),
    title: z.string().max(60).default(''),
    text: z.string().max(60).default(''),
    button: z.string().max(60).default(''),
    link: z.string().max(60).default(''),
   })
   .prefault({}),
  // Typed mode: the cards. Every part is optional; a card with nothing in
  // it is left out. `eyebrow` is drawn as the Tag pill, `button_label` and
  // `button_to` as the card's link (their keys are from the 50/50 days).
  items: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     eyebrow: z.string().max(80).default(''),
     details: z.string().max(80).default(''),
     icon: z.enum(ICON_OPTIONS.map((option) => option.value)).default(''),
     title: z.string().max(120).default(''),
     body: z.string().max(400).default(''),
     button_label: z.string().max(60).default(''),
     button_to: z.string().max(2000).default(''),
    }),
   )
   .max(12)
   .default([]),
  // The button beside the arrows: the way out to the full list.
  buttons: z.array(buttonSchema).max(1).default([]),
  look: z.enum(['cards', 'spotlight']).default('cards'),
  picture: z.enum(['top', 'none']).default('top'),
  image_side: z.enum(['left', 'right']).default('right'),
  skin: z.enum(['light', 'charcoal', 'blue']).default('light'),
  autoplay: z.boolean().default(false),
  interval: z.number().int().min(3).max(20).default(5),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'intro', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'from',
   label: 'Cards come from',
   widget: 'buttons',
   options: [
    { label: 'Typed in here', value: 'typed' },
    { label: 'A collection', value: 'collection' },
   ],
   help: 'A collection keeps each card in one place, so every page that shows it agrees. Typed lets you pick and order the cards yourself.',
  },
  { key: 'source', label: 'Cards from', widget: 'collection', when: { from: 'collection' }, help: 'The collection’s published entries, in this order. Up to 12.' },
  {
   key: 'read',
   label: 'Fields it reads',
   widget: 'group',
   when: { from: 'collection' },
   help: 'The name of each field in the collection. Leave one empty for the first of its kind.',
   subfields: [
    { key: 'picture', label: 'Picture', widget: 'text', placeholder: 'Photo' },
    { key: 'eyebrow', label: 'Tag', widget: 'text', placeholder: 'Program' },
    { key: 'details', label: 'Details', widget: 'text', placeholder: 'Schedule', help: 'A short line like "Saturdays · 9am". Leave it empty for none.' },
    { key: 'title', label: 'Title', widget: 'text', placeholder: 'Name', help: 'Leave it empty for the entry’s own title.' },
    { key: 'text', label: 'Text', widget: 'text', placeholder: 'Summary' },
    { key: 'button', label: 'Link text', widget: 'text', placeholder: 'Sign up', help: 'Leave it empty for "Learn more".' },
    { key: 'link', label: 'Link to', widget: 'text', placeholder: 'Booking link', help: 'Leave it empty for the entry’s own page.' },
   ],
  },
  {
   key: 'items',
   label: 'Cards',
   widget: 'items',
   itemLabel: 'title',
   max: 12,
   when: { from: 'typed' },
   help: 'Every part of a card is optional. A card with nothing in it is left out.',
   subfields: [
    { key: 'image', label: 'Picture', widget: 'image', help: 'Not shown with Look: Cards and Picture: None.' },
    { key: 'eyebrow', label: 'Tag', widget: 'text', inline: true, placeholder: 'Youth', help: 'A word or two, drawn as a pill.' },
    { key: 'details', label: 'Details', widget: 'text', inline: true, placeholder: 'Saturdays · 9am', help: 'When, or who it’s for. Leave it empty for none.' },
    { key: 'icon', label: 'Icon', widget: 'icon', when: { look: 'cards', picture: 'none' }, options: ICON_OPTIONS, help: 'Shown in the card’s corner when there are no pictures.' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Text', widget: 'textarea', inline: true, help: 'Two or three lines; longer is cut off on the site.' },
    { key: 'button_label', label: 'Link text', widget: 'text', inline: true, placeholder: 'Learn more' },
    { key: 'button_to', label: 'Link to', widget: 'text', link: true, placeholder: '/programs or https://…', help: 'The whole card opens it. Leave it empty and the card isn’t a link.' },
   ],
  },
  {
   ...buttonsField,
   max: 1,
   help: 'Beside the arrows: the way to the full list, like All programs.',
  },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Cards', value: 'cards' },
    { label: 'Spotlight', value: 'spotlight' },
   ],
   help: 'Cards puts three across (one on a phone) with the next one peeking in. Spotlight shows one wide card at a time, the picture on one side and the words on the other.',
  },
  {
   key: 'picture',
   label: 'Picture',
   widget: 'buttons',
   when: { look: 'cards' },
   options: [
    { label: 'On top', value: 'top' },
    { label: 'None', value: 'none' },
   ],
   help: 'None leaves the pictures out and shows each card’s Icon in the corner.',
  },
  {
   key: 'image_side',
   label: 'Image',
   widget: 'buttons',
   when: { look: 'spotlight' },
   options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
   ],
  },
  {
   key: 'skin',
   label: 'Card color',
   widget: 'buttons',
   options: [
    { label: 'Light', value: 'light' },
    { label: 'Charcoal', value: 'charcoal' },
    { label: 'Blue', value: 'blue' },
   ],
   help: 'The color of the cards. Light is the page color; Charcoal and Blue are the site’s dark and brand colors. Pick one that stands off the Background.',
  },
 ],
 defaults: {
  tagline: 'North Wall · Crystal Lake',
  headline: 'Ready to climb?',
  intro: 'Clubs, camps and classes for every age, from a first climb to a competition team.',
  from: 'typed',
  items: [
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/ycc-1.jpg', alt: 'Youth climbers at North Wall' },
    eyebrow: 'Youth',
    details: 'Every week · Kids & teens',
    icon: 'star',
    title: 'Teen & Youth Climbing Club',
    body: 'A fun, safe weekly club where kids challenge themselves physically and mentally alongside friends their age.',
    button_label: 'Learn more',
    button_to: '/programs/youth-climbing-club',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2021/05/cta2.png', alt: 'Summer camp climbers at North Wall' },
    eyebrow: 'Summer camps',
    details: 'Week-long · All summer',
    icon: 'calendar',
    title: 'A summer built on climbing',
    body: 'A great way to introduce your child to a sport they can keep pursuing well into their teen and adult years.',
    button_label: 'See camps',
    button_to: '/programs/summer-camps',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2021/12/Yoga-Pic-1-scaled.jpg', alt: 'Yoga class at North Wall' },
    eyebrow: 'Drop in',
    details: 'Saturdays · 9:00am',
    icon: 'clock',
    title: 'Saturday morning yoga',
    body: 'An invigorating class led by Tatiana Enders. No sign-up. Free to members, or use a punch pass or day pass.',
    button_label: 'Class details',
    button_to: '/programs',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/af9def_917b565598f14cb0badce03b9fed43famv2_d_3260_3456_s_4_20-scaled.jpg', alt: 'Climbers on the wall at North Wall' },
    eyebrow: 'Community',
    details: 'Monthly meet-ups',
    icon: 'heart',
    title: 'UpENDing Parkinson’s',
    body: 'Meet-ups that help people affected by Parkinson’s disease move, connect and climb.',
    button_label: 'Get involved',
    button_to: '/programs/up-ending-parkinsons',
   },
  ],
  buttons: [{ label: 'All programs', to: '/programs', style: 'outline', icon: '' }],
  look: 'cards',
  picture: 'top',
  image_side: 'right',
  skin: 'light',
 },
 wys: {
  tagline: [],
  headline: [],
  intro: [],
  'items.*.eyebrow': [],
  'items.*.details': [],
  'items.*.title': [],
  'items.*.body': [],
  'items.*.button_label': [],
  'buttons.*.label': [],
 },
});
