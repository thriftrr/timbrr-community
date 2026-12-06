import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, taglineField } from '../schema/define.js';

// North Wall's photo gallery, read from a collection (the site's Gallery:
// photo, caption, area, lead, credit; app/utils/northwall-gallery.js). Staff
// add a photo to the collection and it shows here, with no page to edit.
// Lead photos come first, then the newest. Chips over the photos narrow them
// to one area (Bouldering, Events, …: the collection's Area values, each with
// a count); they are plain links (?area=bouldering), so they work with
// scripts off. A photo opens large in a lightbox: arrows and the arrow keys
// step through what the chips left, Esc closes, focus comes back to the
// photo. Captions show in the lightbox only. `first` photos show, then a
// button adds twelve more at a time (?more=1, a plain link with scripts off).
// No photos at all: visitors see nothing; the canvas says what to do.
// The look (`look`) only moves the photos:
//  grid  the first photo large, two by two, the rest square, four across
//        (the default); with 2–4 photos all are the same size, one is wide
//  wall  rows of photos at their own shape, nothing cropped
export default defineBlock({
 type: 'northwall_gallery',
 label: 'Photo gallery',
 description: 'Every photo in a collection, narrowed by area, opening large',
 category: 'dynamic',
 icon: 'gallery',
 owner: 'North Wall',
 keywords: ['gallery', 'photos', 'pictures', 'lightbox', 'grid', 'masonry', 'wall', 'filter', 'area', 'collection'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  source: collectionSourceSchema,
  chips: z.boolean().default(true),
  all_label: z.string().max(30).default('All'),
  counts: z.boolean().default(true),
  first: z.number().int().min(4).max(50).default(13),
  more_label: z.string().max(40).default('Show more photos'),
  lightbox: z.boolean().default(true),
  look: z.enum(['grid', 'wall']).default('grid'),
  empty: z.string().max(160).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'source', label: 'Photos from', widget: 'collection', help: 'The Gallery collection. Lead photos first, then the newest.' },
  { key: 'chips', label: 'Area chips', widget: 'switch', help: 'Buttons over the photos that narrow them by the Area field.' },
  { key: 'all_label', label: 'First chip', widget: 'text', inline: true, placeholder: 'All', when: { chips: true } },
  { key: 'counts', label: 'Show counts on the chips', widget: 'switch', when: { chips: true } },
  { key: 'first', label: 'Photos at first', widget: 'number', min: 4, max: 50, step: 1, help: 'The rest wait behind a button that adds 12 at a time. 13 fills the grid’s rows.' },
  { key: 'more_label', label: 'Button for the rest', widget: 'text', inline: true, placeholder: 'Show more photos' },
  { key: 'lightbox', label: 'Open photos large', widget: 'switch', help: 'Click a photo to see it full size, with its caption.' },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Grid', value: 'grid' },
    { label: 'Wall', value: 'wall' },
   ],
   help: 'Wall keeps every photo’s own shape; Grid crops them square around one large one.',
  },
  { key: 'empty', label: 'When a chip leaves nothing', widget: 'text', inline: true, placeholder: 'No photos here yet.' },
 ],
 defaults: {
  tagline: 'Gallery',
  headline: 'Every corner of the gym.',
  source: { collection: 'gallery', sort: 'published', dir: 'desc', limit: 50 },
  chips: true,
  all_label: 'All',
  counts: true,
  first: 13,
  more_label: 'Show more photos',
  lightbox: true,
  look: 'grid',
  empty: 'No photos here yet.',
 },
 wys: { tagline: [], headline: [] },
});
