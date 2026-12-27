import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, buttonsField, buttonsShape, headFields, headShape, headWys, photoShape } from '../schema/orchard.js';

// An inner page's opener (Doop "Page hero"): eyebrow, the page's h1 with its
// italic ending, an intro, optional buttons, and a wide rounded photo beside
// them (or none, for words only).
export default defineBlock({
 type: 'orchard_page_hero',
 label: 'Orchard page hero',
 description: 'An inner page opener: eyebrow, the page title, an intro and a photo',
 category: 'content',
 icon: 'hero',
 owner: 'The Orchard Church',
 keywords: ['hero', 'page', 'opener', 'title', 'heading'],
 without: WITHOUT,
 presets: [{ key: 'words', label: 'Words only', description: 'No photo', data: { photo_on: false } }],
 schema: z.object({ ...headShape, buttons: buttonsShape, photo_on: z.boolean().default(true), photo: photoShape }),
 fields: [
  ...headFields,
  buttonsField(),
  { key: 'photo_on', label: 'Photo', widget: 'switch' },
  { key: 'photo', label: 'Photo', widget: 'image', when: { photo_on: true } },
 ],
 defaults: {
  eyebrow: 'Plan your visit',
  title: 'We’ve saved you',
  emphasis: 'a seat',
  lead: 'Everything you need for your first Sunday at The Orchard, from where to go to checking in your kids. Come as you are: we’d love to meet you.',
  buttons: [],
  photo_on: true,
  photo: { src: '', alt: '' },
 },
 wys: headWys,
});
