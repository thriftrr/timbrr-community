import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, headFields, headShape, headWys, photoShape, text } from '../schema/orchard.js';

// The sermon band (Doop "Current series" on Home): dark leaf, a section head
// and buttons on the left, and the latest message on the right as a photo
// tile with a honey play button, its title, date and speaker. The tile is the
// newest entry of the Sermons collection when there is one, so it changes by
// itself every Sunday; the typed tile below is what shows until then.
export default defineBlock({
 type: 'orchard_sermon',
 label: 'Orchard sermon band',
 description: 'The latest message beside the current series, from the Sermons collection',
 category: 'dynamic',
 icon: 'media',
 owner: 'The Orchard Church',
 keywords: ['sermon', 'message', 'video', 'watch', 'series', 'livestream'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  buttons: buttonsShape,
  source: collectionSourceSchema,
  tile_label: text(40),
  tile_title: text(80),
  tile_meta: text(60),
  tile_photo: photoShape,
  tile_to: z.string().max(2000).default(''),
 }),
 fields: [
  ...headFields,
  buttonsField(),
  { key: 'source', label: 'Latest message from', widget: 'collection', help: 'The Sermons collection, newest first. Its first entry fills the tile.' },
  { key: 'tile_label', label: 'Tile label', widget: 'text', inline: true },
  { key: 'tile_title', label: 'Tile title (no sermon yet)', widget: 'text', inline: true },
  { key: 'tile_meta', label: 'Tile speaker (no sermon yet)', widget: 'text', inline: true },
  { key: 'tile_photo', label: 'Tile photo', widget: 'image' },
  { key: 'tile_to', label: 'Tile goes to (no sermon yet)', widget: 'text', link: true },
 ],
 defaults: {
  eyebrow: 'Current series',
  title: 'Red Letter Living',
  emphasis: '',
  lead: 'Missed a Sunday, or want to hear it again? Watch this week’s message, or catch the livestream on Facebook at 10 am.',
  buttons: [button('Watch on Facebook', 'https://www.facebook.com/orchardmchenry'), button('All sermons', '/sermons', 'outline')],
  source: { collection: 'sermons', sort: 'date', dir: 'desc', limit: 1 },
  tile_label: 'Latest message',
  tile_title: 'Red Letter Living',
  tile_meta: '',
  tile_photo: { src: '', alt: '' },
  tile_to: 'https://vimeo.com/user2812784',
 },
 wys: { ...headWys, tile_label: [], tile_title: [], tile_meta: [] },
});
