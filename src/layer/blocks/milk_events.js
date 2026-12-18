import { z } from 'zod';
import { collectionSourceSchema, defineBlock, imageSchema } from '../schema/define.js';
import { MILK_EVENT_KEYS, MILK_FROM_OPTIONS, milkSourceDefault } from '../app/utils/milk-collections.js';

// MILK (LUCI): shows, drops and pop-ups. Dated rows (a red typed date, a caps
// title, where and when in type, a link), greyed for a list of past ones; and,
// when it's on, a big taped paper flyer for the next one first: its poster,
// tags, the day and time, the title, a few words, a little table (where,
// entry, what to bring), Add to calendar (an .ics file of the date, times and
// place) and Directions.
const text = (max, value = '') => z.string().max(max).default(value);
const ART_KINDS = ['painting', 'tee', 'hoodie', 'face', 'studio', 'cover', 'portrait', 'waves', 'record', 'bars', 'jacket'];

const NEWS_ROWS = [
 { date: 'Fri · Jan 30', title: 'New beat tape drops', where: '8 instrumentals · lease them or buy outright · on the Beats page at noon', action: 'Details →', to: '/beats' },
 { date: 'Sat · Feb 14', title: 'Pop-up: tees, stickers, prints', where: '[Shop or market] · [city] · 12–6pm · new one-offs on the rack', action: 'Details →', to: '' },
 { date: 'Sat · Mar 07', title: 'Open studio night', where: 'Bring a rough mix, hear it back on my monitors · [address] · 7pm', action: 'Details →', to: '' },
];

const FEATURE_OFF = {
 on: false,
 image: { src: '', alt: '' },
 art_kind: 'face',
 art_caption: "Flyer · the show poster, Micah's art",
 tags: [
  { text: 'Next up', tone: 'brand' },
  { text: 'Free entry', tone: 'ink' },
 ],
 when: 'Sat · Jan 17 · 9pm',
 date: '2027-01-17',
 start: '21:00',
 end: '',
 title: 'Live painting + set',
 text: "I'm painting one big canvas live while the set runs. Everything finished that night goes up for sale after, first come, first served.",
 facts: [
  { label: 'Where', value: '[Venue] · [address], [city]' },
  { label: 'Entry', value: 'Free · [age limit]' },
  { label: 'Bring', value: 'Cash or Venmo for prints & tees' },
 ],
 calendar_label: 'Add to calendar',
 directions_label: 'Directions',
 directions_to: '',
 to: '',
};

export default defineBlock({
 type: 'milk_events',
 label: 'Events',
 description: 'Dated rows of shows and drops, with a flyer for the next one',
 category: 'common',
 icon: 'events',
 owner: 'MILK',
 has_items: true,
 keywords: ['events', 'shows', 'news', 'dates', 'calendar', 'pop-up', 'gig', 'upcoming', 'past'],
 presets: [
  {
   key: 'collection-upcoming',
   label: 'Upcoming, from Events',
   description: 'The next shows from the Events collection, the featured one as the flyer',
   data: { from: 'collection', source: milkSourceDefault('events', MILK_EVENT_KEYS, { sort: 'starts' }), eyebrow: 'Coming up', title: 'Upcoming', feature: { ...FEATURE_OFF, on: true, calendar_label: 'Add to calendar', directions_label: 'Tickets' } },
  },
  {
   key: 'collection-page',
   label: 'Event page design',
   description: 'In the Events page design: the event as a flyer, with its About',
   data: { from: 'collection', source: milkSourceDefault('events', MILK_EVENT_KEYS, { sort: 'starts' }), current: '{slug}', feature: { ...FEATURE_OFF, on: true, calendar_label: 'Add to calendar', directions_label: 'Tickets' } },
  },
  {
   key: 'news-upcoming',
   label: 'Next up flyer + upcoming',
   description: 'The next show on a big paper flyer, then the rest',
   data: { eyebrow: 'Coming up', title: 'Upcoming', aside: '3 more after Jan 17', aside_label: '', aside_to: '', wall: false, feature: { ...FEATURE_OFF, on: true, directions_to: 'https://www.google.com/maps/search/?api=1&query=%5BVenue%5D%20%5Baddress%5D' }, items: NEWS_ROWS },
  },
  {
   key: 'news-past',
   label: 'Past',
   description: 'What already happened, greyed',
   data: {
    eyebrow: 'Already happened',
    title: 'Past',
    aside: '',
    aside_label: '',
    aside_to: '',
    past: true,
    wall: false,
    items: [
     { date: 'Sat · Dec 06', title: 'Holiday pop-up', where: '[Venue] · sold out of the Fuck You tee in an hour', action: 'Photos →', to: '' },
     { date: 'Fri · Nov 21', title: '“Cold water” is out', where: 'Dae Moreno · produced, mixed & mastered by LUCI', action: 'Listen →', to: '/beats' },
     { date: 'Sat · Oct 18', title: 'Group show: three new paintings', where: '[Gallery] · [city]', action: 'Photos →', to: '' },
    ],
   },
  },
 ],
 schema: z.object({
  // Rows typed here, or the Events collection: the upcoming ones (or, with
  // `past`, the ones gone), soonest first; the flyer, when it’s on, is the
  // one marked Feature it (else the next). In the Event page design
  // `current` is {slug}: the flyer is that event, with its About under it.
  from: z.enum(['typed', 'collection']).default('typed'),
  source: collectionSourceSchema,
  current: z.string().max(200).default(''),
  max: z.int().min(0).max(24).default(0),
  action_label: text(30, 'Details'),
  // The flyer's own page (an event from the collection): a Details button on
  // a list (Jon, 18 Dec: "these should be their own detail pages"), and on
  // the event's page a way back.
  details_label: text(40, 'Details'),
  crumbs: z
   .array(z.object({ label: z.string().max(60).default(''), to: z.string().max(2000).default('') }))
   .max(5)
   .default([]),
  back_label: text(60),
  back_to: text(2000),
  eyebrow: text(60),
  title: text(120),
  aside: text(120),
  aside_label: text(40),
  aside_to: text(2000),
  past: z.boolean().default(false),
  wall: z.boolean().default(false),
  phone: z.enum(['list', 'swipe']).default('list'),
  feature: z
   .object({
    on: z.boolean().default(false),
    image: imageSchema.default({ src: '', alt: '' }),
    art_kind: z.enum(ART_KINDS).default('face'),
    art_caption: text(80),
    tags: z
     .array(z.object({ text: text(30), tone: z.enum(['brand', 'ink']).default('brand') }))
     .max(4)
     .default([]),
    when: text(60),
    date: z.union([z.iso.date(), z.literal('')]).default(''),
    start: z.union([z.string().regex(/^\d{2}:\d{2}$/), z.literal('')]).default(''),
    end: z.union([z.string().regex(/^\d{2}:\d{2}$/), z.literal('')]).default(''),
    title: text(120),
    text: text(500),
    facts: z
     .array(z.object({ label: text(30), value: text(160) }))
     .max(5)
     .default([]),
    calendar_label: text(40),
    directions_label: text(40),
    directions_to: text(2000),
    to: text(2000),
   })
   .default(FEATURE_OFF),
  items: z
   .array(z.object({ date: text(40), title: text(120), where: text(200), where_phone: text(120), action: text(30), to: text(2000) }))
   .max(24)
   .default([]),
 }),
 fields: [
  { key: 'from', label: 'Events from', widget: 'buttons', options: MILK_FROM_OPTIONS, help: 'A collection: Events. Micah adds a show there and it lands here, upcoming or past by its date.' },
  { key: 'source', label: 'Collection', widget: 'collection', when: { from: 'collection' }, help: 'Events, by Date and time. Up to 50.' },
  { key: 'current', label: 'This event', widget: 'text', placeholder: '{slug}', when: { from: 'collection' }, help: 'In the Event page design keep {slug}: the flyer is that event. Empty elsewhere.' },
  { key: 'max', label: 'How many rows', widget: 'number', min: 0, max: 24, when: { from: 'collection' }, help: '0: all of them.' },
  { key: 'action_label', label: 'Row link words', widget: 'text', when: { from: 'collection' }, help: 'When an event has no Link words of its own.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'aside', label: 'Beside the heading', widget: 'text', inline: true, when: { aside_label: { filled: false } }, help: 'A short typed line. Or give it a link label below instead.' },
  { key: 'aside_label', label: 'Link beside the heading', widget: 'text', inline: true, placeholder: 'Everything →' },
  { key: 'aside_to', label: 'That link goes to', widget: 'text', link: true, placeholder: '/news', when: { aside_label: { filled: true } } },
  {
   key: 'items',
   when: { from: { not: 'collection' } },
   label: 'Rows',
   widget: 'items',
   itemLabel: 'title',
   max: 24,
   subfields: [
    { key: 'date', label: 'Date', widget: 'text', inline: true, placeholder: 'Sat · Jan 17' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'where', label: 'Where and when', widget: 'text', inline: true, placeholder: '[Venue] · 9pm' },
    { key: 'where_phone', label: 'Where and when, on phones', widget: 'text', inline: true, placeholder: '[Venue] · 9pm', help: 'A shorter line for small screens. Empty: the line above.' },
    { key: 'action', label: 'Link label', widget: 'text', inline: true, placeholder: 'Details →' },
    { key: 'to', label: 'Link', widget: 'text', link: true, placeholder: '/news or https://…', help: 'Empty: the row is not a link.' },
   ],
  },
  { key: 'past', label: 'Past events', widget: 'switch', help: 'Greys the rows, for what already happened.' },
  {
   key: 'phone',
   label: 'On phones',
   widget: 'buttons',
   options: [
    { label: 'A list', value: 'list' },
    { label: 'One row, swipe', value: 'swipe' },
   ],
   help: 'One row, swipe: the rows sit side by side and swipe, one at a time, and the link beside the heading is hidden (the home page).',
  },
  {
   key: 'feature',
   label: 'Next up flyer',
   widget: 'group',
   subfields: [
    { key: 'on', label: 'Show the flyer', widget: 'switch' },
    { key: 'image', label: 'Poster', widget: 'image', when: { on: true }, help: 'Empty: a drawn stand-in.' },
    {
     key: 'art_kind',
     label: 'Stand-in drawing',
     widget: 'select',
     when: { on: true, image: { filled: false } },
     options: ART_KINDS.map((kind) => ({ label: kind[0].toUpperCase() + kind.slice(1), value: kind })),
    },
    { key: 'art_caption', label: 'Stand-in caption', widget: 'text', when: { on: true, image: { filled: false } } },
    {
     key: 'tags',
     label: 'Tags',
     widget: 'items',
     itemLabel: 'text',
     max: 4,
     when: { on: true },
     subfields: [
      { key: 'text', label: 'Tag', widget: 'text', inline: true },
      { key: 'tone', label: 'Colour', widget: 'buttons', options: [{ label: 'Red', value: 'brand' }, { label: 'Black', value: 'ink' }] },
     ],
    },
    { key: 'when', label: 'Day and time', widget: 'text', inline: true, placeholder: 'Sat · Jan 17 · 9pm', when: { on: true } },
    { key: 'date', label: 'Date (for the calendar)', widget: 'date', when: { on: true } },
    { key: 'start', label: 'Starts', widget: 'time', when: { on: true }, help: 'Chicago time.' },
    { key: 'end', label: 'Ends', widget: 'time', when: { on: true }, help: 'Empty: three hours after it starts.' },
    { key: 'title', label: 'Title', widget: 'text', inline: true, when: { on: true } },
    { key: 'text', label: 'Words', widget: 'textarea', inline: true, when: { on: true } },
    {
     key: 'facts',
     label: 'Facts',
     widget: 'items',
     itemLabel: 'label',
     max: 5,
     when: { on: true },
     subfields: [
      { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'Where' },
      { key: 'value', label: 'Value', widget: 'text', inline: true },
     ],
    },
    { key: 'calendar_label', label: 'Calendar button', widget: 'text', inline: true, when: { on: true }, help: 'Needs the date above.' },
    { key: 'directions_label', label: 'Directions button', widget: 'text', inline: true, when: { on: true } },
    { key: 'directions_to', label: 'Directions link', widget: 'text', link: true, placeholder: 'https://maps.google.com/…', when: { on: true } },
    { key: 'to', label: 'Details link', widget: 'text', link: true, placeholder: '/news/live-painting-set', when: { on: true }, help: 'From the collection: the event’s own page.' },
   ],
  },
  { key: 'details_label', label: 'Details button', widget: 'text', inline: true, help: 'On the flyer, to the event’s own page. Not on the event’s page itself.' },
  {
   key: 'crumbs',
   label: 'Breadcrumb',
   widget: 'items',
   itemLabel: 'label',
   max: 5,
   help: 'On an event’s page, above the flyer, as on the item pages: "News & events / Live painting + set". Leave the last label empty in the Events page design and it says the event’s title. Shown instead of the back link.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
   ],
  },
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true, placeholder: '← All news & events', help: 'On an event’s page, above the flyer. Empty: none.', when: { crumbs: { filled: false } } },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, placeholder: '/news', when: { crumbs: { filled: false }, back_label: { filled: true } } },
 ],
 defaults: {
  eyebrow: 'Next up',
  title: 'News & events',
  aside: '',
  aside_label: 'Everything →',
  aside_to: '/news',
  past: false,
  wall: true,
  phone: 'swipe',
  feature: FEATURE_OFF,
  items: [
   { date: 'Sat · Jan 17', title: 'Live painting + set', where: '[Venue] · 9pm · Pieces from the night for sale after', where_phone: '[Venue] · 9pm', action: 'Details →', to: '/news' },
   { date: 'Fri · Jan 30', title: 'New beat tape drops', where: '8 instrumentals · lease or buy outright', where_phone: '', action: 'Details →', to: '/news' },
  ],
 },
 wys: {
  'crumbs.*.label': [],
  eyebrow: [],
  title: [],
  aside: [],
  aside_label: [],
  'items.*.date': [],
  'items.*.title': [],
  'items.*.where': [],
  'items.*.where_phone': [],
  'items.*.action': [],
  'feature.tags.*.text': [],
  'feature.when': [],
  'feature.title': [],
  'feature.text': [],
  'feature.facts.*.label': [],
  'feature.facts.*.value': [],
  'feature.calendar_label': [],
  'feature.directions_label': [],
  details_label: [],
  back_label: [],
 },
});
