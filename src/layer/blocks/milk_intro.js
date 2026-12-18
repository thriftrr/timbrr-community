import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';

// MILK (LUCI): the top of every inner page. An eyebrow and the page's h1 in
// big caps, with five layouts from the design: Split (lead on the right;
// Wear, Art, Beats), Stack (lead under it; News), Hero (a taped paper note
// beside a four-line heading, over the studio picture; Studio), Giant (one
// huge word and the note; MILK) and Quote (a giant bracketed line under a
// draft strip; Purpose). Split, Stack and Hero can carry tabs to sibling
// pages or anchors, the "How buying works" strip and filter chips that the
// Flyer wall listens to.
const note = (fields = {}) => ({ eyebrow: '', title: '', text: '', button_label: '', button_to: '', small: '', ...fields });
const NONE = { tabs: [], strip: '', chips: [], crumbs: [], back_label: '', back_to: '', meta: '', draft_note: '', wall: false, image: { src: '', alt: '' }, note: note() };
const WITH_PARTS = ['split', 'stack', 'hero'];

export default defineBlock({
 type: 'milk_intro',
 label: 'Page opener',
 description: 'An inner page’s heading, with tabs, a buying note and filter chips',
 category: 'content',
 icon: 'hero',
 owner: 'MILK',
 keywords: ['opener', 'page title', 'heading', 'intro', 'hero', 'tabs', 'filter', 'chips', 'quote'],
 presets: [
  { key: 'wear', label: 'Shop page', description: 'Heading and lead, tabs to the other shop pages, the buying note and filter chips', data: {} },
  {
   key: 'art',
   label: 'Art page',
   description: 'Heading and lead with tabs that jump down the page',
   data: {
    ...NONE,
    eyebrow: 'Art',
    title: 'Original artwork & prints',
    lead: "Originals come straight off my wall. There's one of each. Prints are made to order from the ones people keep asking about.",
    tabs: [
     { label: 'Originals', count: '6', to: '#originals' },
     { label: 'Prints', count: '4', to: '#prints' },
     { label: 'Commissions', count: '', to: '#commissions' },
    ],
    wall: true,
   },
  },
  {
   key: 'beats',
   label: 'Beats page',
   description: 'Heading on the left, the lead on the right',
   data: { ...NONE, eyebrow: 'Sound', title: 'Beats & instrumentals', lead: "Press play, nothing loads a new page. If one's yours, lease it or buy it outright. Files come by email once you've paid." },
  },
  {
   key: 'news',
   label: 'News page',
   description: 'Heading with the lead under it',
   data: { ...NONE, layout: 'stack', eyebrow: 'News & events', title: 'Shows, drops & pop-ups', lead: "Where I'll be painting, playing and selling next. Most things go up here first." },
  },
  {
   key: 'studio',
   label: 'Studio hero',
   description: 'A big heading over the studio picture, with a taped note and a button',
   data: {
    ...NONE,
    layout: 'hero',
    eyebrow: 'Recording · Mixing · Mastering',
    title: 'Bring the song.\nLeave with the record.',
    lead: 'One person, start to finish. I track it, mix it, master it, and if you want, make the beat and paint the cover too.',
    meta: "[Micah's place / studio name], [city] · or send stems from anywhere",
    note: note({
     eyebrow: 'Next opening',
     title: 'Week of Jan 12',
     text: "Mixes turn around in about a week. Tell me what you're making and I'll come back with a price and a date.",
     button_label: "Let's make something",
     button_to: '#brief',
     small: '↕ Sticks to the right edge as you scroll · No account needed',
    }),
   },
  },
  {
   key: 'milk',
   label: 'Giant word',
   description: 'One huge word with a taped note beside it',
   data: {
    ...NONE,
    layout: 'giant',
    eyebrow: '',
    title: 'MILK',
    lead: '',
    note: note({
     eyebrow: 'Placeholder · open question',
     title: 'We still need Micah to tell us what MILK is.',
     text: "A project, a series, a release, a brand? It's on his menu between the studio and the news. Pick a shape below and we'll design it.",
    }),
   },
  },
  {
   key: 'purpose',
   label: 'Big quote',
   description: 'A giant bracketed line, who said it, and a draft note above',
   data: {
    ...NONE,
    layout: 'quote',
    eyebrow: 'Purpose',
    title: 'The one line that says why you make anything at all',
    lead: '',
    meta: '— Micah · LUCI · [city]',
    draft_note: 'Draft for Micah · everything in [brackets] is a prompt for you to answer in your own words · we wrote no opinions for you',
   },
  },
 ],
 schema: z.object({
  layout: z.enum(['split', 'stack', 'hero', 'giant', 'quote']).default('split'),
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(160).default(''),
  lead: z.string().max(400).default(''),
  meta: z.string().max(160).default(''),
  draft_note: z.string().max(240).default(''),
  tabs: z
   .array(z.object({ label: z.string().max(40).default(''), count: z.string().max(8).default(''), to: z.string().max(2000).default(''), match: z.array(z.string().max(200)).max(8).default([]), panel: z.string().max(60).default('') }))
   .max(8)
   .default([]),
  strip: z.string().max(200).default(''),
  chips: z
   .array(z.object({ label: z.string().max(30).default(''), value: z.string().max(30).default('') }))
   .max(8)
   .default([]),
  note: z
   .object({
    eyebrow: z.string().max(80).default(''),
    title: z.string().max(120).default(''),
    text: z.string().max(300).default(''),
    button_label: z.string().max(40).default(''),
    button_to: z.string().max(2000).default(''),
    small: z.string().max(120).default(''),
   })
   .default(note()),
  image: imageSchema.default({ src: '', alt: '' }),
  crumbs: z
   .array(z.object({ label: z.string().max(60).default(''), to: z.string().max(2000).default('') }))
   .max(5)
   .default([]),
  back_label: z.string().max(60).default(''),
  back_to: z.string().max(2000).default(''),
  wall: z.boolean().default(false),
 }),
 fields: [
  {
   key: 'crumbs',
   label: 'Breadcrumb',
   widget: 'items',
   itemLabel: 'label',
   max: 5,
   when: { layout: WITH_PARTS },
   help: 'As on the item pages: "Art / Commissions / Commission a piece". The last one is this page (bold, hidden on phones). Shown instead of the back link.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
   ],
  },
  { key: 'back_label', label: 'Back link', widget: 'text', inline: true, placeholder: 'Back to Wear', when: { layout: WITH_PARTS, crumbs: { filled: false } } },
  { key: 'back_to', label: 'Back link goes to', widget: 'text', link: true, when: { layout: WITH_PARTS, crumbs: { filled: false }, back_label: { filled: true } } },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'Wear' },
  { key: 'title', label: 'Heading', widget: 'textarea', inline: true, help: 'The page’s main heading. A new line breaks it there.' },
  { key: 'lead', label: 'Lead', widget: 'textarea', inline: true, when: { layout: WITH_PARTS } },
  { key: 'meta', label: 'Typed line', widget: 'text', inline: true, when: { layout: ['hero', 'quote'] }, help: 'Hero: where, after a red square. Quote: who said it.' },
  { key: 'draft_note', label: 'Draft strip', widget: 'text', inline: true, when: { layout: 'quote' }, help: 'A typed strip across the top. Words in [brackets] show red. Empty: none.' },
  {
   key: 'tabs',
   label: 'Tabs',
   widget: 'items',
   itemLabel: 'label',
   max: 8,
   when: { layout: WITH_PARTS },
   help: 'The tab whose address is this page (or the #anchor in view) is underlined red.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'One-off clothing' },
    { key: 'count', label: 'Count', widget: 'text', inline: true, placeholder: '5' },
    { key: 'to', label: 'Goes to', widget: 'text', link: true, placeholder: '/wear/one-offs or #prints' },
    { key: 'match', label: 'Also current on', widget: 'tags', placeholder: '/art', help: 'Other pages this tab is underlined on, by exact path, as /art for Originals.' },
    { key: 'panel', label: 'Shows section', widget: 'text', inline: true, placeholder: 'prints', help: 'The anchor of the section on this page that this tab shows. With panels, a tab swaps the section in place and changes the address without loading a page; the other panels hide. Every address a tab goes to must be a page with the same sections.' },
   ],
  },
  { key: 'strip', label: 'Buying note', widget: 'text', inline: true, when: { layout: WITH_PARTS }, help: 'A typed line under the tabs. The words before the first colon are bold.' },
  {
   key: 'chips',
   label: 'Filter chips',
   widget: 'items',
   itemLabel: 'label',
   max: 8,
   when: { layout: WITH_PARTS },
   help: 'Beside the buying note. A Flyer wall set to “Filtered” shows the cards tagged with the chip’s value; All (or an empty value) shows every card.',
   subfields: [
    { key: 'label', label: 'Label', widget: 'text', inline: true, placeholder: 'Tees' },
    { key: 'value', label: 'Filter value', widget: 'text', placeholder: 'tees' },
   ],
  },
  {
   key: 'note',
   label: 'Taped note',
   widget: 'group',
   when: { layout: ['hero', 'giant'] },
   subfields: [
    { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'Text', widget: 'textarea', inline: true },
    { key: 'button_label', label: 'Button', widget: 'text', inline: true, when: { '^layout': 'hero' } },
    { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, when: { '^layout': 'hero' } },
    { key: 'small', label: 'Small print', widget: 'text', inline: true, when: { '^layout': 'hero' } },
   ],
  },
  { key: 'image', label: 'Picture behind', widget: 'image', when: { layout: ['hero', 'giant'] }, help: 'Hero: empty draws the studio stand-in. Giant: empty draws nothing.' },
  {
   key: 'layout',
   label: 'Layout',
   widget: 'buttons',
   options: [
    { label: 'Split', value: 'split' },
    { label: 'Stack', value: 'stack' },
    { label: 'Hero', value: 'hero' },
    { label: 'Giant', value: 'giant' },
    { label: 'Quote', value: 'quote' },
   ],
  },
 ],
 defaults: {
  layout: 'split',
  eyebrow: 'Wear',
  title: 'T-shirts & hoodies',
  lead: "Printed in small runs. When a run's gone, it's gone. Some come back, most don't.",
  meta: '',
  draft_note: '',
  tabs: [
   { label: 'T-shirts & Hoodies', count: '8', to: '/wear' },
   { label: 'One-off Clothing', count: '5', to: '/wear/one-offs' },
   { label: 'Stickers', count: '4', to: '/wear/stickers' },
  ],
  strip: 'How buying works: grab it → send the order → pay me on Venmo. No card forms.',
  chips: [
   { label: 'All', value: 'all' },
   { label: 'Tees', value: 'tees' },
   { label: 'Hoodies', value: 'hoodies' },
  ],
  note: note(),
  image: { src: '', alt: '' },
  crumbs: [],
  back_label: '',
  back_to: '',
  wall: false,
 },
 wys: {
  'crumbs.*.label': [],
  back_label: [],
  eyebrow: [],
  title: [],
  lead: [],
  meta: [],
  draft_note: [],
  strip: [],
  'tabs.*.label': [],
  'tabs.*.count': [],
  'chips.*.label': [],
  'note.eyebrow': [],
  'note.title': [],
  'note.text': [],
  'note.button_label': [],
  'note.small': [],
 },
});
