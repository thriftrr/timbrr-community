import { z } from 'zod';
import { defineBlock, collectionSourceSchema, imageSchema } from '../schema/define.js';

// One slide at a time, with Previous and Next, dots and a count. A slide is
// a picture, a title, a few words and a button, and every one of them is
// optional: a slide with only a picture is fine, and so is one with only
// words. A slide with nothing in it isn't drawn. It never moves on its own.
// Slides are typed in here, like Feed's rows, or come from a collection
// (`from`: 'collection'): one slide for each entry `source` lists, its parts
// from the fields `map_*` name (app/utils/collection-cards.js), its button
// opening the entry's own page with `map_link`'s words. A carousel kept before
// `from` existed is 'own', and draws as it did.
export default defineBlock({
 type: 'carousel',
 label: 'Carousel',
 description: 'Slides you click through, one at a time',
 category: 'dynamic',
 icon: 'carousel',
 keywords: ['slider', 'slideshow', 'slides', 'rotator', 'banner', 'highlights', 'news', 'gallery', 'collection'],
 inside: true,
 schema: z.object({
  from: z.enum(['own', 'collection']).default('own'),
  items: z
   .array(
    z.object({
     image: imageSchema.default({ src: '', alt: '' }),
     title: z.string().max(120).default(''),
     body: z.string().max(400).default(''),
     button_label: z.string().max(60).default(''),
     button_to: z.string().max(2000).default(''),
    }),
   )
   .max(12)
   .default([]),
  source: collectionSourceSchema,
  map_picture: z.string().max(40).default(''),
  map_small: z.string().max(40).default(''),
  map_title: z.string().max(40).default(''),
  map_text: z.string().max(40).default(''),
  map_link: z.string().max(60).default(''),
 }),
 fields: [
  {
   key: 'from',
   label: 'Content comes from',
   widget: 'buttons',
   options: [
    { label: 'My own slides', value: 'own' },
    { label: 'From a collection', value: 'collection' },
   ],
  },
  {
   key: 'items',
   label: 'Slides',
   widget: 'items',
   itemLabel: 'title',
   max: 12,
   when: { from: { not: 'collection' } },
   help: 'Every part of a slide is optional. A slide with nothing in it is left out.',
   subfields: [
    { key: 'image', label: 'Featured image', widget: 'image' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Short description', widget: 'text', inline: true },
    { key: 'button_label', label: 'Button', widget: 'text', inline: true, placeholder: 'Sign up' },
    { key: 'button_to', label: 'Button links to', widget: 'text', link: true, placeholder: '/contact or https://…', when: { button_label: { filled: true } } },
   ],
  },
  { key: 'source', label: 'Show', widget: 'collection', when: { from: 'collection' } },
  { key: 'map_picture', label: 'Picture', widget: 'text', when: { from: 'collection' }, placeholder: 'Photo', help: 'The name of a picture field.' },
  { key: 'map_title', label: 'Title', widget: 'text', when: { from: 'collection' }, placeholder: 'Title', help: 'The name of a field. Leave it empty for each entry’s title.' },
  { key: 'map_small', label: 'Small line', widget: 'text', when: { from: 'collection' }, placeholder: 'Ages', help: 'The name of a field, shown small over the title.' },
  { key: 'map_text', label: 'Text', widget: 'text', when: { from: 'collection' }, placeholder: 'Summary', help: 'The name of a field, shown under the title.' },
  { key: 'map_link', label: 'Button', widget: 'text', when: { from: 'collection' }, placeholder: 'Learn more', help: 'Opens each entry’s own page. Leave it empty for no button.' },
 ],
 defaults: {
  from: 'own',
  items: [
   { title: 'Open mic night', body: 'Every first Friday. Sign up at the counter and bring a friend.', button_label: 'Learn more', button_to: '/events' },
   { title: 'Youth league starts in March', body: 'Six weeks of climbing, games and snacks for ages 8 to 12. Spots are limited and fill fast.', button_label: 'Sign up', button_to: '/contact' },
   { title: 'New route setting', body: 'Fresh problems on every wall, every other Tuesday.' },
  ],
  map_picture: '',
  map_small: '',
  map_title: '',
  map_text: '',
  map_link: 'Learn more',
 },
});
