import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, iconDrawing, imageSchema, taglineField } from '../schema/define.js';

// How a first visit to the gym goes, for someone who has never been: a few
// words and one button beside numbered steps, each a title and a sentence,
// with an optional small "when" over it (Before you come, At the front desk).
// Three steps to start with, four at most.
//
// Four looks: a Route of holds down a rope (the steps a climb), the gym's
// framed Cards with the hard offset shadow, a ruled List, or a Timeline that
// runs the steps across. Side by side puts the words beside the steps;
// Stacked puts them above; With a picture puts a photo on one side and the
// words and steps on the other.
//
// One call to action, and none in the steps: a link halfway down the list
// takes a newcomer away from the rest of it. The button opens a page off
// the site (the waiver) in a new tab, so the steps are still here after.
// Saved blocks may hold two buttons from before; only the first is drawn.
//
// Nothing shows that has nothing in it: a step with no title and no body
// isn't drawn (and the ones after it count up from where it would have
// been), nor a button with no label, nor an empty note.
const ICONS = buttonsField.subfields.find((field) => field.key === 'icon');

const step = z.object({
 when: z.string().max(40).default(''),
 icon: z.union([z.string().max(24), iconDrawing]).default(''),
 title: z.string().max(80).default('New step'),
 body: z.string().max(300).default(''),
});

export default defineBlock({
 type: 'northwall_first_visit',
 label: 'First visit',
 description: 'How a first visit works, in numbered steps',
 category: 'common',
 icon: 'columns',
 owner: 'North Wall',
 keywords: ['first visit', 'first time', 'new here', 'newcomers', 'beginners', 'steps', 'how it works', 'getting started', 'waiver', 'day pass', 'orientation', 'route', 'timeline'],
 presets: [
  { key: 'route', label: 'First visit route', description: 'The steps as holds down a rope, beside the words', data: { look: 'route', layout: 'side', background: 'page' } },
  { key: 'picture', label: 'First visit with a photo', description: 'A photo beside the words and a ruled list of steps', data: { look: 'list', layout: 'picture', background: 'page' } },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: z.string().max(400).default(''),
  steps: z.array(step).max(4).default([]),
  // Up to two from before the block took one; the inspector offers one.
  buttons: z.array(buttonSchema).max(2).default([]),
  note: z.string().max(300).default(''),
  image: imageSchema.default({ src: '', alt: '' }),
  look: z.enum(['route', 'cards', 'list', 'timeline']).default('cards'),
  layout: z.enum(['side', 'stacked', 'picture']).default('side'),
  marker: z.enum(['numbers', 'icons']).default('numbers'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'intro', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'steps',
   label: 'Steps',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   help: 'Numbered in this order. Up to four. Steps are words only, so nobody leaves the page halfway down the list.',
   subfields: [
    { key: 'when', label: 'When', widget: 'text', inline: true, placeholder: 'Before you come', help: 'Optional. A small label over the title: where or when this step happens.' },
    { ...ICONS, label: 'Icon', when: { '^marker': 'icons' }, help: 'Shown in place of the number. Without one, the step keeps its number.' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Body', widget: 'textarea', inline: true },
   ],
  },
  { ...buttonsField, label: 'Button', max: 1, help: 'The one thing to do. A link to another site opens in a new tab, so the steps stay where they were.' },
  { key: 'note', label: 'Note', widget: 'text', inline: true, help: 'Small print under the steps (on the photo, With a picture). Leave it empty for none.' },
  { key: 'image', label: 'Picture', widget: 'image', when: { layout: 'picture' } },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Route', value: 'route' },
    { label: 'Cards', value: 'cards' },
    { label: 'List', value: 'list' },
    { label: 'Timeline', value: 'timeline' },
   ],
   help: 'Route hangs the steps down a rope like holds. Cards are framed tiles. List is ruled rows. Timeline runs the steps across, and always puts the words above.',
  },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Side by side', value: 'side' },
    { label: 'Stacked', value: 'stacked' },
    { label: 'With a picture', value: 'picture' },
   ],
   help: 'Side by side puts the words beside the steps; Stacked puts them above. With a picture puts the Picture on one side and the words and steps on the other. On a phone they always stack.',
  },
  {
   key: 'marker',
   label: 'Step marker',
   widget: 'buttons',
   options: [
    { label: 'Numbers', value: 'numbers' },
    { label: 'Icons', value: 'icons' },
   ],
   help: "Icons shows each step's icon in place of its number. A step without one keeps its number.",
  },
 ],
 defaults: {
  tagline: 'Your first visit',
  headline: 'New here? Just walk in.',
  intro: "Come any time we're open. There are no time slots, and you don't need experience or gear of your own.",
  steps: [
   {
    when: 'Before you come',
    icon: '',
    title: 'Sign your waiver',
    body: 'Every climber needs one, and they expire after a year. Climbers under 18 need theirs completed by a parent or legal guardian.',
   },
   {
    when: 'At the front desk',
    icon: '',
    title: 'Come in any time',
    body: 'No reservations. Grab a day pass at the front desk, and rent shoes, a harness and chalk if you need them.',
   },
   {
    when: 'On the wall',
    icon: '',
    title: 'Get oriented, then climb',
    body: 'New or out-of-practice climbers get a quick safety orientation before they start.',
   },
  ],
  buttons: [{ label: 'Complete your waiver', to: 'https://waiver.smartwaiver.com/w/5b08559cb6db5/web/', style: 'solid' }],
  note: '',
  look: 'route',
  layout: 'side',
  marker: 'numbers',
  background: 'page',
 },
 wys: {
  tagline: [],
  headline: [],
  intro: [],
  note: [],
  'steps.*.when': [],
  'steps.*.title': [],
  'steps.*.body': [],
  'buttons.*.label': [],
 },
});
