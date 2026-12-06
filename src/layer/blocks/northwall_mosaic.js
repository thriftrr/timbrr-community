import { z } from 'zod';
import { buttonSchema, buttonsField, collectionSourceSchema, defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// North Wall's gallery preview: a few photos under a heading and one button
// to the full gallery. No captions and no lightbox: the button is the way
// in. The look (`look`) only moves those parts:
//  mosaic  the first photo large, the next four two by two beside it, the
//          heading left and the button right above them (the default)
//  strip   up to five tall photos edge to edge, the heading centered over
//          them and the button centered under
// The photos are typed in (`from` typed, the default, so saved blocks keep
// theirs) or come from a collection (`from` collection): the Gallery
// collection's lead photos first, then the newest, five of them
// (app/utils/northwall-gallery.js). Then {count} in the button's label is how
// many photos the collection holds: "See all {count} photos". With too few
// published yet (three for Mosaic), the typed-in photos show, and {count}
// drops out.
// Mosaic with fewer photos: four are two by two, three are the large one
// and two beside it, and fewer than three are left out (the heading and
// button stay).
export default defineBlock({
 type: 'northwall_mosaic',
 label: 'Photo mosaic',
 description: 'A few photos and one button to the full gallery',
 category: 'common',
 icon: 'gallery',
 owner: 'North Wall',
 keywords: ['gallery', 'photos', 'mosaic', 'pictures', 'collage', 'strip', 'preview', 'our gym'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  items: z
   .array(z.object({ image: imageSchema.default({ src: '', alt: '' }) }))
   .max(5)
   .default([]),
  buttons: z.array(buttonSchema).max(1).default([]),
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  look: z.enum(['mosaic', 'strip']).default('mosaic'),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'from',
   label: 'Photos from',
   widget: 'buttons',
   options: [
    { label: 'Typed in', value: 'typed' },
    { label: 'A collection', value: 'collection' },
   ],
   help: 'A collection keeps this in step with the gallery: add a photo there and it shows here.',
  },
  {
   key: 'items',
   label: 'Photos',
   widget: 'items',
   max: 5,
   help: 'Five read best. In Mosaic the first is the large one.',
   subfields: [{ key: 'image', label: 'Photo', widget: 'image' }],
   when: { from: 'typed' },
  },
  { key: 'source', label: 'Collection', widget: 'collection', help: 'The Gallery collection. Lead photos come first, then the newest; five show.', when: { from: 'collection' } },
  { ...buttonsField, label: 'Button', max: 1, help: 'With a collection, {count} in the label is how many photos it holds.' },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Mosaic', value: 'mosaic' },
    { label: 'Strip', value: 'strip' },
   ],
   help: 'Strip runs the photos from edge to edge of the page.',
  },
 ],
 defaults: {
  tagline: 'From the gym floor',
  headline: 'Take a look for yourself.',
  look: 'mosaic',
  from: 'typed',
  source: { collection: 'gallery', sort: 'published', dir: 'desc', limit: 5 },
  items: [
   { image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/af9def_7aa9a6601b84472d93e168d83534e833mv2_d_1363_1311_s_2.jpg', alt: 'A climber reaching for a hold on an overhang' } },
   { image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/af9def_e9173c8a5f3a4a1dac547599885611b3mv2.jpg', alt: 'A chalked hand on a hold' } },
   { image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/11/IMG_2067-scaled.jpg', alt: 'Kids climbing at North Wall' } },
   { image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/ct.jpg', alt: 'A climber smiling from the top of a wall' } },
   { image: { src: 'https://climbnorthwall.com/wp-content/uploads/2020/12/abl.jpg', alt: 'A group of North Wall climbers' } },
  ],
  buttons: [{ label: 'View full gallery', to: '/our-gym/gallery', style: 'solid', icon: 'arrow' }],
 },
 wys: { tagline: [], headline: [] },
});
