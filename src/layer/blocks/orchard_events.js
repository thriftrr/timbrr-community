import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/orchard.js';

// What's coming up (Doop "Event row" molecule, "Life together, all week"):
// a section head and buttons on the left; on the right the next events from
// the Events collection, soonest first, each a date tile, a title and a line
// (time · where), and below them the weekly rhythms typed here ("Every
// week"). Past events drop off by themselves: the list only asks for events
// from today on.
export default defineBlock({
 type: 'orchard_events',
 label: 'Orchard events',
 description: 'The next events from the Events collection, and what happens every week',
 category: 'dynamic',
 icon: 'events',
 owner: 'The Orchard Church',
 keywords: ['events', 'calendar', 'coming up', 'schedule', 'weekly'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  buttons: buttonsShape,
  tone: toneShape,
  layout: z.enum(['side', 'full']).default('side'),
  from: z.enum(['collection', 'own']).default('collection'),
  source: collectionSourceSchema,
  items: z
   .array(z.object({ date: z.string().max(10).default(''), title: text(100), meta: text(160), to: z.string().max(2000).default('') }))
   .max(20)
   .default([]),
  empty: text(160),
  weekly_label: text(40),
  weekly: z.array(z.object({ term: text(60), text: text(120) })).max(8).default([]),
 }),
 fields: [
  ...headFields,
  buttonsField(),
  toneField,
  { key: 'layout', label: 'Layout', widget: 'buttons', options: [{ label: 'Head beside the list', value: 'side' }, { label: 'Head above', value: 'full' }] },
  { key: 'from', label: 'Events come from', widget: 'buttons', options: [{ label: 'The Events collection', value: 'collection' }, { label: 'Typed here', value: 'own' }] },
  { key: 'source', label: 'Events from', widget: 'collection', help: 'The Events collection, sorted by date, soonest first.', when: { from: 'collection' } },
  { key: 'items', label: 'Events', widget: 'items', itemLabel: 'title', max: 20, when: { from: 'own' }, help: 'Past dates drop off by themselves.', subfields: [
   { key: 'date', label: 'Date', widget: 'date' },
   { key: 'title', label: 'What', widget: 'text', inline: true },
   { key: 'meta', label: 'Time and place', widget: 'text', inline: true },
   { key: 'to', label: 'Link (optional)', widget: 'text', link: true },
  ] },
  { key: 'empty', label: 'When nothing is coming up', widget: 'text', inline: true },
  { key: 'weekly_label', label: 'Weekly heading', widget: 'text', inline: true },
  { key: 'weekly', label: 'Every week', widget: 'items', itemLabel: 'term', max: 8, subfields: [
   { key: 'term', label: 'What', widget: 'text', inline: true },
   { key: 'text', label: 'When and where', widget: 'text', inline: true },
  ] },
 ],
 defaults: {
  eyebrow: 'Coming up',
  title: 'Life together,',
  emphasis: 'all week',
  lead: 'Wednesday nights for students, monthly lunches, serving our neighbors. Here’s what’s next, and this week’s bulletin.',
  buttons: [button('Full calendar', '/events', 'outline'), button('This week’s bulletin', '/events#bulletins', 'text')],
  tone: 'ground',
  layout: 'side',
  source: { collection: 'events', sort: 'starts', dir: 'asc', limit: 5, filters: [{ field: 'starts', op: 'gte', value: 'today' }] },
  empty: 'Nothing on the calendar just yet. Check back soon, or join us Sunday at 10.',
  weekly_label: 'Every week',
  weekly: [
   { term: 'Sunday worship', text: '10 am · Adult Sunday School 9 am, room 300' },
   { term: 'Orchard Youth', text: 'Wednesdays 6:30–8:30 pm · grades 6–12' },
   { term: 'Connect Groups', text: 'Weekly in homes' },
   { term: 'Casa de Vida Food Pantry', text: 'Thursdays' },
  ],
 },
 wys: { ...headWys, empty: [], weekly_label: [], 'weekly.term': [], 'weekly.text': [] },
});
