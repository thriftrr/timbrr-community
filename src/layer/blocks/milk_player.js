import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): a song to press play on (Doop "Player bar"). Two layouts:
//  featured  Home's "Featured production": centred eyebrow, a big heading,
//            a mono line ("↓ Example track ↓"), the player bar and a row of
//            underlined mono links under it
//  compare   Studio's "Hear the difference": a section head with a short
//            line beside it, then each track with a mono label above it (the
//            rough as sent, the finished master), and a mono note under them
// Every bar on a page plays through one shared player (utils/milk-audio.js):
// starting one pauses any other. A track with no audio address still lights
// up as playing, silently, with its typed times, so the page works before
// Micah has uploaded the files. Drawn on the Soft background in the design.
const AUDIO_HELP = 'The MP3’s address: upload it to the media library (or anywhere public over https) and paste its link here. Left empty, the player still lights up when pressed, with no sound.';

export default defineBlock({
 type: 'milk_player',
 label: 'Player',
 description: 'A featured song, or a before/after, to press play on',
 category: 'common',
 icon: 'media',
 owner: 'MILK',
 has_items: true,
 keywords: ['audio', 'music', 'song', 'track', 'player', 'mp3', 'play', 'before after', 'mix', 'featured production', 'luci'],
 presets: [
  {
   key: 'compare',
   label: 'Hear the difference',
   description: 'The rough as sent beside the finished master, each labelled',
   data: {
    layout: 'compare',
    eyebrow: 'Before / after',
    title: 'Hear the difference',
    sub: '',
    aside: 'Same song, same stems',
    wall: false,
    tracks: [
     { label: 'Rough (as sent)', red: false, title: 'Cold water', meta: 'Rough bounce from the artist', src: '', elapsed: '0:00', length: '3:08' },
     { label: 'Mixed & mastered by LUCI', red: true, title: 'Cold water', meta: 'Dae Moreno · final master', src: '', elapsed: '1:12', length: '3:08' },
    ],
    links: [],
    note: 'My role: I produced the beat, recorded the vocals, and mixed and mastered it. [Swap in a real before/after Micah has permission to share.]',
    background: 'soft',
   },
  },
 ],
 schema: z.object({
  layout: z.enum(['featured', 'compare']).default('featured'),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  sub: z.string().max(120).default(''),
  aside: z.string().max(200).default(''),
  wall: z.boolean().default(false),
  tracks: z
   .array(
    z.object({
     label: z.string().max(80).default(''),
     red: z.boolean().default(false),
     title: z.string().max(120).default('New track'),
     meta: z.string().max(160).default(''),
     meta_phone: z.string().max(80).default(''),
     src: z.string().max(2000).default(''),
     elapsed: z.string().max(12).default('0:00'),
     length: z.string().max(12).default(''),
    }),
   )
   .max(4)
   .default([]),
  links: z
   .array(
    z.object({
     label: z.string().max(80).default(''),
     to: z.string().max(2000).default(''),
     red: z.boolean().default(false),
     phone: z.boolean().default(true),
    }),
   )
   .max(3)
   .default([]),
  note: z.string().max(400).default(''),
 }),
 fields: [
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Featured', value: 'featured' },
    { label: 'Compare', value: 'compare' },
   ],
   help: 'Featured: one song, centred, with links under it. Compare: a section head, then each track with a label above it.',
  },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'Featured production' },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'sub', label: 'Line under the heading', widget: 'text', inline: true, placeholder: '↓ Example track ↓', when: { layout: 'featured' } },
  { key: 'aside', label: 'Line beside the heading', widget: 'text', inline: true, placeholder: 'Same song, same stems', when: { layout: 'compare' } },
  {
   key: 'tracks',
   label: 'Tracks',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   subfields: [
    { key: 'label', label: 'Label above', widget: 'text', inline: true, placeholder: 'Rough (as sent)', when: { '^layout': 'compare' } },
    { key: 'red', label: 'Red label', widget: 'switch', when: { '^layout': 'compare' }, help: 'For the one that’s Micah’s work.' },
    { key: 'title', label: 'Song title', widget: 'text', inline: true },
    { key: 'meta', label: 'Who and what', widget: 'text', inline: true, placeholder: 'Dae Moreno · produced, mixed & mastered by LUCI' },
    { key: 'meta_phone', label: 'Who and what, on phones', widget: 'text', inline: true, placeholder: 'Dae Moreno · mixed by LUCI', help: 'A shorter line for small screens. Empty: the line above.' },
    { key: 'src', label: 'Audio file (MP3 address)', widget: 'text', placeholder: 'https://…/cold-water.mp3', help: AUDIO_HELP },
    { key: 'elapsed', label: 'Time shown before it plays', widget: 'text', placeholder: '1:12', help: 'Where the progress line sits until the file plays.' },
    { key: 'length', label: 'Length', widget: 'text', placeholder: '3:08' },
   ],
  },
  {
   key: 'links',
   label: 'Links under the player',
   widget: 'items',
   itemLabel: 'label',
   max: 3,
   when: { layout: 'featured' },
   subfields: [
    { key: 'label', label: 'Words', widget: 'text', inline: true, placeholder: 'More beats →' },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, placeholder: '/beats' },
    { key: 'red', label: 'Red underline', widget: 'switch' },
    { key: 'phone', label: 'Show on phones', widget: 'switch', help: 'Off hides it on a phone, where one link reads better.' },
   ],
  },
  { key: 'note', label: 'Note under the tracks', widget: 'textarea', inline: true, when: { layout: 'compare' }, placeholder: 'My role: I produced the beat…' },
  { key: 'wall', label: 'Gutter wall', widget: 'switch', help: 'Background art in both side gutters on wide screens, as on the home page.' },
 ],
 defaults: {
  layout: 'featured',
  eyebrow: 'Featured production',
  title: 'Hear what I do',
  sub: '↓ Example track ↓',
  aside: '',
  wall: true,
  tracks: [{ label: '', red: false, title: 'Cold water', meta: 'Dae Moreno · produced, mixed & mastered by LUCI', meta_phone: 'Dae Moreno · mixed by LUCI', src: '', elapsed: '1:12', length: '3:08' }],
  links: [
   { label: 'More beats →', to: '/beats', red: false, phone: false },
   { label: 'Want your song to sound like this? →', to: '/studio', red: true, phone: true },
  ],
  note: '',
  background: 'soft',
 },
 wys: { eyebrow: [], title: [], sub: [], aside: [], note: [], 'tracks.*.label': [], 'tracks.*.title': [], 'tracks.*.meta': [], 'tracks.*.meta_phone': [], 'links.*.label': [] },
});
