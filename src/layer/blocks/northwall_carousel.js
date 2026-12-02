import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// North Wall's home-page 50/50 carousel: one slide at a time, a picture on
// one side and words on the other (eyebrow, title, a few words, a button),
// with Previous and Next, dots and a count. Slides come from a collection
// (`from: 'collection'`) or are typed in here (`from: 'typed'`, like Feed's
// or Carousel's rows). Collection mode draws each entry from the fields the
// owner names, the way Collection list's rows do. The skin is the slide's
// own surface: the page's color, the site's dark, or the brand color. It can
// play through the slides on its own, never on the studio's canvas and never
// for anyone who has asked for less motion.
export default defineBlock({
 type: 'northwall_carousel',
 label: '50/50 carousel',
 description: 'A headline over slides that split a picture and words, from a collection or typed in',
 category: 'common',
 icon: 'carousel',
 owner: 'North Wall',
 inside: true,
 keywords: ['carousel', 'slider', 'slideshow', 'slides', 'hero', 'split', 'halves', 'highlights', 'programs', 'collection', 'rotator', 'banner'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  // Where the slides come from. 'collection' shows the `source` picker and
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
    title: z.string().max(60).default(''),
    text: z.string().max(60).default(''),
    button: z.string().max(60).default(''),
    link: z.string().max(60).default(''),
   })
   .prefault({}),
  // Typed mode: the slides. Every part of a slide is optional; a slide with
  // nothing in it is left out.
  items: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     eyebrow: z.string().max(80).default(''),
     title: z.string().max(120).default(''),
     body: z.string().max(400).default(''),
     button_label: z.string().max(60).default(''),
     button_to: z.string().max(2000).default(''),
    }),
   )
   .max(12)
   .default([]),
  image_side: z.enum(['left', 'right']).default('right'),
  skin: z.enum(['light', 'charcoal', 'blue']).default('light'),
  autoplay: z.boolean().default(true),
  interval: z.number().int().min(3).max(20).default(5),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'from',
   label: 'Slides come from',
   widget: 'buttons',
   options: [
    { label: 'Typed in here', value: 'typed' },
    { label: 'A collection', value: 'collection' },
   ],
   help: 'A collection keeps each slide in one place, so every page that shows it agrees. Typed lets you pick and order the slides yourself.',
  },
  { key: 'source', label: 'Slides from', widget: 'collection', when: { from: 'collection' }, help: 'The collection’s published entries, in this order. Up to 12.' },
  {
   key: 'read',
   label: 'Fields it reads',
   widget: 'group',
   when: { from: 'collection' },
   help: 'The name of each field in the collection. Leave one empty for the first of its kind.',
   subfields: [
    { key: 'picture', label: 'Picture', widget: 'text', placeholder: 'Photo' },
    { key: 'eyebrow', label: 'Eyebrow', widget: 'text', placeholder: 'Program' },
    { key: 'title', label: 'Title', widget: 'text', placeholder: 'Name', help: 'Leave it empty for the entry’s own title.' },
    { key: 'text', label: 'Text', widget: 'text', placeholder: 'Summary' },
    { key: 'button', label: 'Button', widget: 'text', placeholder: 'Sign up', help: 'Leave it empty for "Learn more".' },
    { key: 'link', label: 'Button goes to', widget: 'text', placeholder: 'Booking link', help: 'Leave it empty for the entry’s own page.' },
   ],
  },
  {
   key: 'items',
   label: 'Slides',
   widget: 'items',
   itemLabel: 'title',
   max: 12,
   when: { from: 'typed' },
   help: 'Every part of a slide is optional. A slide with nothing in it is left out.',
   subfields: [
    { key: 'image', label: 'Picture', widget: 'image' },
    { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Text', widget: 'text', inline: true },
    { key: 'button_label', label: 'Button', widget: 'text', inline: true, placeholder: 'Learn more' },
    { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/programs or https://…', when: { button_label: { filled: true } } },
   ],
  },
  {
   key: 'image_side',
   label: 'Image',
   widget: 'buttons',
   options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
   ],
  },
  {
   key: 'skin',
   label: 'Skin',
   widget: 'buttons',
   options: [
    { label: 'Light', value: 'light' },
    { label: 'Charcoal', value: 'charcoal' },
    { label: 'Blue', value: 'blue' },
   ],
   help: 'The color of the slide itself. Light sits on the page color; Charcoal and Blue are the site’s dark and brand colors.',
  },
  { key: 'autoplay', label: 'Play through the slides', widget: 'switch', help: 'Off on the studio’s canvas, and for anyone who asks for less motion.' },
  { key: 'interval', label: 'Every (seconds)', widget: 'stepper', min: 3, max: 20, when: { autoplay: true }, help: 'How long each slide stays.' },
 ],
 defaults: {
  tagline: 'North Wall · Crystal Lake',
  headline: 'Ready to climb?',
  from: 'typed',
  items: [
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/11/IMG_8413-scaled.jpg', alt: 'Inside North Wall climbing gym' },
    eyebrow: 'Visit us',
    title: 'Climb on your own schedule.',
    body: 'No time slots. Walk in any time we are open — new and out-of-practice climbers get a quick safety orientation before their first climb.',
    button_label: 'Plan your visit',
    button_to: '/contact',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/ycc-1.jpg', alt: 'Youth climbers at North Wall' },
    eyebrow: 'Youth Climbing Club',
    title: 'Kids climb, grow and make friends.',
    body: 'A fun, safe weekly club that challenges kids physically and mentally alongside peers their age.',
    button_label: 'Learn more',
    button_to: '/programs/youth-climbing-club',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/af9def_917b565598f14cb0badce03b9fed43famv2_d_3260_3456_s_4_20-scaled.jpg', alt: 'Climbers on the wall' },
    eyebrow: 'UpENDing Parkinson’s',
    title: 'Move, connect & climb.',
    body: 'Monthly meet-ups that empower people affected by Parkinson’s to keep moving and stay social.',
    button_label: 'Get involved',
    button_to: '/programs/upending-parkinsons',
   },
   {
    image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/ct.jpg', alt: 'Climbers training at North Wall' },
    eyebrow: 'Summer Camps',
    title: 'A summer built on climbing.',
    body: 'Week-long camps that introduce your child to a sport they will keep coming back to for years.',
    button_label: 'See camps',
    button_to: '/programs/summer-camps',
   },
  ],
  image_side: 'right',
  skin: 'light',
  autoplay: true,
  interval: 5,
 },
 wys: { tagline: [], headline: [], 'items.*.eyebrow': [], 'items.*.title': [], 'items.*.body': [], 'items.*.button_label': [] },
});
