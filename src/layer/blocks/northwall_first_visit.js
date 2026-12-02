import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, taglineField } from '../schema/define.js';

// How a first visit to the gym goes, for someone who has never been: a few
// words and a button or two beside numbered steps, each a card with a large
// number over a title and a sentence. Three steps to start with, four at
// most. The cards are North Wall's own: paper, a dark border and a hard
// offset shadow, as the Prices & visit tiles are.
//
// Nothing shows that has nothing in it: a step with no title and no body
// isn't drawn (and the ones after it count up from where it would have
// been), nor a button with no label, nor an empty note.
const step = z.object({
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
 keywords: ['first visit', 'first time', 'new here', 'newcomers', 'beginners', 'steps', 'how it works', 'getting started', 'waiver', 'day pass', 'orientation'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: z.string().max(400).default(''),
  steps: z.array(step).max(4).default([]),
  buttons: z.array(buttonSchema).max(2).default([]),
  note: z.string().max(300).default(''),
  layout: z.enum(['side', 'stacked']).default('side'),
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
   help: 'Numbered in this order. Up to four.',
   subfields: [
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'body', label: 'Body', widget: 'textarea', inline: true },
   ],
  },
  {
   ...buttonsField,
   max: 2,
  },
  { key: 'note', label: 'Note', widget: 'text', inline: true, help: 'Small print under the steps. Leave it empty for none.' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Side by side', value: 'side' },
    { label: 'Stacked', value: 'stacked' },
   ],
   help: 'Side by side puts the words beside the steps. Stacked puts them above, the steps under. On a phone they always stack.',
  },
 ],
 defaults: {
  tagline: 'Your first visit',
  headline: 'New here? Just walk in.',
  intro: "Come any time we're open. There are no time slots, and you don't need experience or gear of your own.",
  steps: [
   {
    title: 'Sign your waiver',
    body: 'Every climber needs one, and they expire after a year. Climbers under 18 need theirs completed by a parent or legal guardian.',
   },
   {
    title: 'Come in any time',
    body: 'No reservations. Grab a day pass at the front desk, and rent shoes, a harness and chalk if you need them.',
   },
   {
    title: 'Get oriented, then climb',
    body: 'New or out-of-practice climbers get a quick safety orientation before they start.',
   },
  ],
  buttons: [
   { label: 'Complete your waiver', to: 'https://waiver.smartwaiver.com/w/5b08559cb6db5/web/', style: 'solid' },
   { label: 'See day pass prices', to: '#prices', style: 'text' },
  ],
  note: '',
  layout: 'side',
  background: 'soft',
 },
 wys: {
  tagline: [],
  headline: [],
  intro: [],
  note: [],
  'steps.*.title': [],
  'steps.*.body': [],
  'buttons.*.label': [],
 },
});
