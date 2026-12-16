import { z } from 'zod';
import { defineBlock, imageSchema, richText, richTextSchema } from '../schema/define.js';

// MILK (LUCI): who's behind it. Two layouts:
//  portrait  Purpose's "Who I am": a taped paper flyer (tilted) holding the
//            photo and a mono caption line, and beside it the eyebrow, the
//            heading, the words and a row of three big numbers
//  liner     a tape's "About the tape": the words (a lead paragraph and a
//            smaller one), then CREDITS and TAGS side by side under a
//            hairline; beside it an artist card with a portrait, the name, a
//            mono line, a sentence and two underlined links
// Photos are image fields; empty, they show the drawn stand-in and caption.
const link = (label, to, quiet = false) => ({ label, to, quiet });

export default defineBlock({
 type: 'milk_about',
 label: 'About',
 description: 'Who’s behind it: a photo, words and a few numbers, or liner notes',
 category: 'content',
 icon: 'story',
 owner: 'MILK',
 has_items: true,
 keywords: ['about', 'bio', 'who i am', 'artist', 'liner notes', 'credits', 'story', 'portrait', 'luci'],
 presets: [
  {
   key: 'liner',
   label: 'Liner notes',
   description: 'About a tape: words, credits, tags and the artist’s card',
   data: {
    layout: 'liner',
    eyebrow: 'About the tape',
    title: '',
    text: richText('[Micah, in his words: where these came from. e.g. "Made all of these in the basement between October and January, mostly at night, mostly on the MPC. Every one started as a sample from a record I found at (shop)."]'),
    small: richText('[A second paragraph: what the tape is for, who should rap on it, anything he wants people to know. Keep it short; the beats do the talking.]'),
    stats: [],
   },
  },
 ],
 schema: z.object({
  layout: z.enum(['portrait', 'liner']).default('portrait'),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  text: richTextSchema.default(richText('')),
  small: richTextSchema.default(richText('')),
  image: imageSchema.default({ src: '', alt: '' }),
  art_caption: z.string().max(80).default(''),
  photo_line: z.string().max(120).default(''),
  stats: z
   .array(z.object({ value: z.string().max(12).default('[#]'), label: z.string().max(40).default('') }))
   .max(3)
   .default([]),
  credits_label: z.string().max(30).default('Credits'),
  credits: z.array(z.object({ text: z.string().max(120).default('') })).max(10).default([]),
  tags_label: z.string().max(30).default('Tags'),
  tags: z.array(z.object({ text: z.string().max(30).default('') })).max(10).default([]),
  tags_note: z.string().max(160).default(''),
  card_image: imageSchema.default({ src: '', alt: '' }),
  card_caption: z.string().max(80).default(''),
  card_name: z.string().max(60).default(''),
  card_meta: z.string().max(120).default(''),
  card_text: z.string().max(300).default(''),
  card_links: z
   .array(z.object({ label: z.string().max(60).default(''), to: z.string().max(2000).default(''), quiet: z.boolean().default(false) }))
   .max(3)
   .default([]),
 }),
 fields: [
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Portrait', value: 'portrait' },
    { label: 'Liner notes', value: 'liner' },
   ],
   help: 'Portrait: a taped photo beside the words and three numbers. Liner notes: words, credits and tags beside the artist’s card.',
  },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true, help: 'Leave it empty for none.' },
  { key: 'text', label: 'Words', widget: 'html', inline: true, help: 'Drawn large. [Brackets] are notes for Micah to replace.' },
  { key: 'small', label: 'Smaller paragraph', widget: 'html', inline: true, when: { layout: 'liner' } },
  { key: 'image', label: 'Photo', widget: 'image', when: { layout: 'portrait' }, help: 'Upright (4 × 5). Until there’s one, the drawn stand-in shows.' },
  { key: 'art_caption', label: 'Stand-in caption', widget: 'text', when: { layout: 'portrait' }, placeholder: 'PHOTO · Micah, at the easel' },
  { key: 'photo_line', label: 'Line under the photo', widget: 'text', inline: true, when: { layout: 'portrait' } },
  {
   key: 'stats',
   label: 'Numbers',
   widget: 'items',
   itemLabel: 'label',
   max: 3,
   when: { layout: 'portrait' },
   subfields: [
    { key: 'value', label: 'Number', widget: 'text', inline: true, placeholder: '12' },
    { key: 'label', label: 'What it counts', widget: 'text', inline: true, placeholder: 'Years painting' },
   ],
  },
  { key: 'credits_label', label: 'Credits label', widget: 'text', inline: true, when: { layout: 'liner' } },
  { key: 'credits', label: 'Credits', widget: 'items', itemLabel: 'text', max: 10, when: { layout: 'liner' }, subfields: [{ key: 'text', label: 'Line', widget: 'text', inline: true }] },
  { key: 'tags_label', label: 'Tags label', widget: 'text', inline: true, when: { layout: 'liner' } },
  { key: 'tags', label: 'Tags', widget: 'items', itemLabel: 'text', max: 10, when: { layout: 'liner' }, subfields: [{ key: 'text', label: 'Tag', widget: 'text', inline: true }] },
  { key: 'tags_note', label: 'Line under the tags', widget: 'text', inline: true, when: { layout: 'liner' } },
  { key: 'card_image', label: 'Card portrait', widget: 'image', when: { layout: 'liner' }, help: 'Square.' },
  { key: 'card_caption', label: 'Card stand-in caption', widget: 'text', when: { layout: 'liner' } },
  { key: 'card_name', label: 'Card name', widget: 'text', inline: true, when: { layout: 'liner' } },
  { key: 'card_meta', label: 'Card line', widget: 'text', inline: true, when: { layout: 'liner' } },
  { key: 'card_text', label: 'Card words', widget: 'textarea', inline: true, when: { layout: 'liner' } },
  {
   key: 'card_links',
   label: 'Card links',
   widget: 'items',
   itemLabel: 'label',
   max: 3,
   when: { layout: 'liner' },
   subfields: [
    { key: 'label', label: 'Words', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
    { key: 'quiet', label: 'Quiet underline', widget: 'switch', help: 'A grey underline instead of a light one.' },
   ],
  },
 ],
 defaults: {
  layout: 'portrait',
  eyebrow: 'Who I am',
  title: 'Painter. Producer. [Third thing].',
  text: richText(
   '[Two or three sentences: where you\'re from, how long you\'ve been painting and making music, and how the two feed each other.]',
   '[What people should know before they buy something from you or book a session.]',
  ),
  small: richText(''),
  image: { src: '', alt: '' },
  art_caption: 'PHOTO · Micah, at the easel',
  photo_line: 'Micah · [year] · [where this was taken]',
  stats: [
   { value: '[#]', label: 'Years painting' },
   { value: '[#]', label: 'Songs mixed' },
   { value: '[#]', label: 'Pieces sold' },
  ],
  credits_label: 'Credits',
  credits: [{ text: 'Produced, mixed & mastered by LUCI' }, { text: 'Cover painting by LUCI' }, { text: '[Samples cleared / sample credits]' }, { text: 'Released Jan 30, 2026' }],
  tags_label: 'Tags',
  tags: [{ text: 'Instrumental' }, { text: 'Boom bap' }, { text: 'Soul samples' }, { text: 'Dark' }, { text: '[City]' }],
  tags_note: 'All rights reserved · leases in plain English, one page',
  card_image: { src: '', alt: '' },
  card_caption: 'PHOTO · Micah, portrait',
  card_name: 'LUCI',
  card_meta: '[City] · producer, engineer, painter',
  card_text: '[One line from Micah about himself.] I make the beats, mix the songs, and paint the covers. All of it, by hand.',
  card_links: [link('Mix my song →', '/studio'), link('Purpose →', '/purpose', true)],
 },
 wys: {
  eyebrow: [],
  title: [],
  text: ['bold', 'italic', 'link'],
  small: ['bold', 'italic', 'link'],
  photo_line: [],
  'stats.*.value': [],
  'stats.*.label': [],
  credits_label: [],
  'credits.*.text': [],
  tags_label: [],
  'tags.*.text': [],
  tags_note: [],
  card_name: [],
  card_meta: [],
  card_text: [],
  'card_links.*.label': [],
 },
});
