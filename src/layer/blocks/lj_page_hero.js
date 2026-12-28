import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, buttonsField, buttonsShape, edgeField, edgeShape, photoShape, text } from '../schema/lj.js';

// An inner page's opener on spring water: eyebrow, the page's h1 with its
// italic ending, a line or two, buttons, and a round-cornered photo set
// beside it that drops below the band's foot. A water line can run along
// the foot into the page.
export default defineBlock({
 type: 'lj_page_hero',
 label: 'Lake Julian page opener',
 description: 'An inner page’s heading on spring water, with a photo beside it',
 category: 'common',
 icon: 'hero',
 owner: OWNER,
 keywords: ['page hero', 'page header', 'opener', 'title', 'banner', 'lake julian'],
 without: WITHOUT,
 schema: z.object({
  eyebrow: text(80),
  title: text(80),
  emphasis: text(60),
  lead: text(320),
  buttons: buttonsShape,
  photo: photoShape,
  caption: text(80),
  edge: z.enum(['none', 'paper', 'soft', 'spring']).default('paper'),
 }),
 fields: [
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Title', widget: 'text', inline: true },
  { key: 'emphasis', label: 'Title, italic ending', widget: 'text', inline: true },
  { key: 'lead', label: 'Intro', widget: 'textarea', inline: true },
  buttonsField(),
  { key: 'photo', label: 'Photo', widget: 'image', help: 'Optional. Without one the words take the width.' },
  { key: 'caption', label: 'Handwritten caption', widget: 'text', inline: true },
  edgeField,
 ],
 defaults: {
  eyebrow: 'Fishing & Ponds',
  title: 'Three ponds,',
  emphasis: 'one spring.',
  lead: 'Everything you need to know before you cast: the water, the fish, the bait shop and how it all works.',
  buttons: [],
  photo: { src: '', alt: '' },
  caption: '',
  edge: 'paper',
 },
 wys: { eyebrow: [], title: [], emphasis: [], lead: [], caption: [] },
});
