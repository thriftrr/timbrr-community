import { z } from 'zod';
import { defineBlock, headlineField, imageSchema, taglineField } from '../schema/define.js';

// Bar Pool Tables' checklist: what was done to a table, or what comes with
// it. Every line gets a small chalk tick, drawn by hand. One group with no
// title is a plain checklist; several titled groups are a grid of plain
// groups with hairlines between them (never boxed cards): the title in the
// display font, its lines below, and a small note if there is one. A photo,
// when there is one, sits beside the words in a matted frame.
const group = (title, lines, note = '') => ({
 title,
 lines: lines.join('\n'),
 note,
});

export default defineBlock({
 type: 'bpt_checks',
 label: 'Checklist',
 description: 'What was done or what is included, line by line with a chalk tick, optionally in groups and beside a photo',
 category: 'common',
 icon: 'checks',
 owner: 'Bar Pool Tables',
 inside: 'wide',
 has_items: true,
 keywords: ['checklist', 'included', 'restoration', 'what we do', 'features', 'list', 'ticks', 'rebuilt', 'work'],
 without: ['look_align', 'divider'],
 presets: [
  {
   key: 'restoration_work',
   label: 'Restoration work',
   description: 'Four titled groups: playing surface, rails and pockets, locks and coin box, cabinet and finish',
   data: {
    tagline: 'Restoration work',
    headline: 'Every table gets',
    headline_em: 'the same work.',
    lede: '',
    groups: [
     group('Playing surface', ['New Championship Mercury Ultra cloth']),
     group('Rails and pockets', ['New Ridgeback wood and rubber rails', 'New pocket liners', 'New gully boots', 'Ball return tested']),
     group('Locks and coin box', ['New locks on the coin, ball view and cleanout doors', 'Coin mechanism set to free push, free play or quarters', 'New hardware']),
     group('Cabinet and finish', ['Gouges filled and re-stained where needed', 'Trim repainted silver', 'Legs painted black', 'Plexiglass replaced when needed']),
    ],
    more_label: '',
    more_to: '',
   },
  },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  groups: z
   .array(
    z.object({
     title: z.string().max(80).default(''),
     lines: z.string().max(1200).default(''),
     note: z.string().max(160).default(''),
    }),
   )
   .max(6)
   .default([]),
  image: imageSchema.default({ src: '', alt: '' }),
  caption: z.string().max(200).default(''),
  image_side: z.enum(['right', 'left']).default('right'),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'headline_em',
   label: 'Headline, in italic',
   widget: 'text',
   inline: true,
   help: 'One phrase set in the italic, right after the headline. Leave it empty for none.',
  },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'groups',
   label: 'Groups',
   widget: 'items',
   itemLabel: 'title',
   max: 6,
   help: 'One group with no title is a plain checklist. Several titled groups sit side by side with a line between them.',
   subfields: [
    {
     key: 'title',
     label: 'Title',
     widget: 'text',
     inline: true,
     help: 'Leave it empty for a list with no heading.',
    },
    {
     key: 'lines',
     label: 'Lines',
     widget: 'textarea',
     help: 'One line per row. Each gets a tick.',
    },
    {
     key: 'note',
     label: 'Note',
     widget: 'text',
     inline: true,
     placeholder: 'A $450 retail value',
     help: 'A small line under the list. Leave it empty for none.',
    },
   ],
  },
  {
   key: 'image',
   label: 'Photo',
   widget: 'image',
   help: 'Framed beside the words. Leave it empty for none.',
  },
  {
   key: 'caption',
   label: 'Caption',
   widget: 'text',
   inline: true,
   when: { image: { filled: true } },
  },
  {
   key: 'image_side',
   label: 'Photo sits',
   widget: 'buttons',
   tab: 'content',
   when: { image: { filled: true } },
   options: [
    { label: 'Right', value: 'right' },
    { label: 'Left', value: 'left' },
   ],
   help: 'On a wide screen. On a phone the photo comes after the words.',
  },
  {
   key: 'more_label',
   label: 'Link under the list',
   widget: 'text',
   inline: true,
   placeholder: 'How we restore',
  },
  {
   key: 'more_to',
   label: 'Link goes to',
   widget: 'text',
   link: true,
   placeholder: '/restoration',
  },
 ],
 defaults: {
  tagline: 'Every table, before it leaves',
  headline: 'Rebuilt,',
  headline_em: 'not just wiped down.',
  lede: '',
  groups: [group('', ['New Championship cloth', 'New Ridgeback wood and rubber rails', 'New pocket liners, gully boots and locks', 'Coin box set to free push, free play or quarters', 'Delivered and set up by our crew'])],
  image: { src: '', alt: '' },
  caption: '',
  image_side: 'right',
  more_label: 'How we restore',
  more_to: '/restoration',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  'groups.*.title': [],
  'groups.*.note': [],
  caption: [],
  more_label: [],
 },
});
