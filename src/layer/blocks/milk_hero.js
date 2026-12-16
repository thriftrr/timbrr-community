import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// MILK (LUCI): the home page's title. One of Micah's paintings fills the
// block (or, until there's a photo, the drawn stand-in), with "— LUCI —"
// huge in the middle and a typed line under it. A phone shows the short line.
export default defineBlock({
 type: 'milk_hero',
 label: 'LUCI title',
 description: 'The home page opener: the name huge over a painting',
 category: 'content',
 icon: 'hero',
 owner: 'MILK',
 keywords: ['hero', 'title', 'opener', 'banner', 'home', 'luci', 'painting'],
 schema: z.object({
  title: z.string().max(24).default('LUCI'),
  tagline: z.string().max(120).default(''),
  tagline_short: z.string().max(60).default(''),
  image: imageSchema.default({ src: '', alt: '' }),
  art_caption: z.string().max(120).default(''),
  art_caption_short: z.string().max(120).default(''),
 }),
 fields: [
  { key: 'title', label: 'Name', widget: 'text', inline: true, placeholder: 'LUCI' },
  { key: 'tagline', label: 'Line under it', widget: 'text', inline: true, placeholder: 'Paintings · beats · clothes' },
  { key: 'tagline_short', label: 'Line on a phone', widget: 'text', placeholder: 'Paintings · beats · clothes', help: 'Shorter, for narrow screens. Empty: the line above.' },
  { key: 'image', label: 'Painting behind', widget: 'image', help: 'Fills the block. Empty: the drawn stand-in.' },
  { key: 'art_caption', label: 'Stand-in caption', widget: 'text', when: { image: { filled: false } }, help: 'Says which photo goes here, while there isn’t one.' },
  { key: 'art_caption_short', label: 'Stand-in caption on phones', widget: 'text', when: { image: { filled: false } }, help: 'Shorter words for small screens. Empty: the caption above.' },
 ],
 defaults: {
  title: 'LUCI',
  tagline: 'Paintings · beats · clothes · made by hand in [city]',
  tagline_short: 'Paintings · beats · clothes',
  image: { src: '', alt: '' },
  art_caption: "Background art · one of Micah's paintings, full bleed",
  art_caption_short: '',
 },
 wys: { title: [], tagline: [] },
});
