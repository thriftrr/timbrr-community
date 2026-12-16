import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): numbered steps, two to four across (stacked on a phone): how
// buying works, how a project works, what he stands for. A heading with a
// short line or a link beside it, optional. Plain on the page, Boxed in a
// framed panel, or Band (the same as plain, with a line above and below, for
// a Soft background).
const text = (max, value = '') => z.string().max(max).default(value);

export default defineBlock({
 type: 'milk_steps',
 label: 'Steps',
 description: 'Two to four numbered steps, with a heading',
 category: 'common',
 icon: 'steps',
 owner: 'MILK',
 has_items: true,
 keywords: ['steps', 'how it works', 'process', 'numbered', 'how to buy', 'values'],
 presets: [
  {
   key: 'bag',
   label: 'How buying works (band)',
   description: 'Send order page: "No checkout. Just us."',
   data: {
    look: 'band',
    eyebrow: 'How buying works here',
    title: 'No checkout. Just us.',
    aside: "I don't run cards through anybody. You order, you pay me, I make sure it gets to you.",
    aside_label: '',
    aside_to: '',
    room_above: true,
    background: 'soft',
    steps: [
     { num: '01', title: 'Send the order', text: "Your stash, where it's going and your Venmo name. Takes a minute. 1-of-1 pieces go on hold for you for 48 hours." },
     { num: '02', title: 'Pay me on Venmo', text: 'The next screen shows my Venmo, the exact total and your order number. Tap Open Venmo or scan the code.' },
     { num: '03', title: 'I confirm and send it', text: 'I email you within a day, then ship it (about 5 days), set it aside for pickup, or send your files.' },
    ],
   },
  },
  {
   key: 'beats',
   label: 'How buying a beat works',
   description: 'Beats page: three steps under the rate cards, no heading',
   data: {
    look: 'plain',
    gap: 'tight',
    eyebrow: '',
    title: '',
    aside: '',
    aside_label: '',
    aside_to: '',
    room_above: false,
    steps: [
     { num: '01', title: 'Hit Get it', text: 'Pick Lease or Exclusive on the beat. It goes in your stash.' },
     { num: '02', title: 'Send the order, Venmo me', text: 'No card forms. You get the total, my Venmo, and a note to paste.' },
     { num: '03', title: 'Files in your inbox', text: 'Same day, usually. WAV, MP3, and a one-page lease in plain English.' },
    ],
   },
  },
  {
   key: 'studio',
   label: 'How a project works',
   description: 'Studio page: "From idea to finished track", four steps',
   data: {
    look: 'plain',
    eyebrow: 'How it works',
    title: 'From idea to finished track',
    aside: 'No accounts. No contracts in legalese.',
    aside_label: '',
    aside_to: '',
    room_above: true,
    steps: [
     { num: '01', title: 'Tell me what you need', text: 'Tick the boxes and fill in the brief below. Two minutes, tops.' },
     { num: '02', title: 'Get a price and a date', text: 'I reply by email, usually within two days, with an exact price.' },
     { num: '03', title: 'We make it', text: "Sessions, mix notes, revisions, back and forth until it's right." },
     { num: '04', title: 'Pay and take the files', text: 'Half on Venmo to start, half on delivery. Then the WAVs are yours.' },
    ],
   },
  },
  {
   key: 'purpose',
   label: 'In my words (band)',
   description: 'Purpose page: what he stands for, on a Soft band',
   data: {
    look: 'band',
    gap: 'wide',
    eyebrow: 'What I stand for',
    title: 'In my words',
    aside: '',
    aside_label: '',
    aside_to: '',
    room_above: true,
    background: 'soft',
    steps: [
     { num: '01', title: 'What LUCI means', text: '[Where the name comes from, and what it stands for. One short paragraph.]' },
     { num: '02', title: 'No middlemen', text: "[Why you don't trust banks, platforms and middlemen, and why you'd rather be paid direct. Two sentences.]" },
     { num: '03', title: 'How I make things', text: '[Your process: by hand, at home, small runs, one-offs. What a buyer is actually getting.]' },
    ],
   },
  },
 ],
 schema: z.object({
  look: z.enum(['plain', 'boxed', 'band']).default('plain'),
  gap: z.enum(['tight', 'normal', 'wide']).default('normal'),
  eyebrow: text(60),
  title: text(120),
  aside: text(160),
  aside_label: text(60),
  aside_to: text(2000),
  steps: z
   .array(z.object({ num: text(40), title: text(80), text: text(300) }))
   .max(4)
   .default([]),
  room_above: z.boolean().default(false),
 }),
 fields: [
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Plain', value: 'plain' },
    { label: 'Boxed', value: 'boxed' },
    { label: 'Band', value: 'band' },
   ],
   help: 'Band has a line above and below; give it the Soft background.',
  },
  {
   key: 'gap',
   label: 'Space between steps',
   widget: 'buttons',
   options: [
    { label: 'Tight', value: 'tight' },
    { label: 'Normal', value: 'normal' },
    { label: 'Wide', value: 'wide' },
   ],
   help: 'Tight is 24px (Beats), Normal about 30px, Wide 40px (Purpose). Phones always stack.',
  },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'aside', label: 'Beside the heading', widget: 'text', inline: true, when: { aside_label: { filled: false } } },
  { key: 'aside_label', label: 'Link beside the heading', widget: 'text', inline: true, placeholder: 'Questions? Email me →' },
  { key: 'aside_to', label: 'That link goes to', widget: 'text', link: true, placeholder: 'mailto:… or /studio', when: { aside_label: { filled: true } } },
  {
   key: 'steps',
   label: 'Steps',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   help: 'Two to four.',
   subfields: [
    { key: 'num', label: 'Number', widget: 'text', inline: true, placeholder: '01 · SHIP IT' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'Words', widget: 'textarea', inline: true },
   ],
  },
  { key: 'room_above', label: 'Room above', widget: 'switch', help: 'Off: it starts right where the block above ends (that block’s room below is the gap).' },
 ],
 defaults: {
  look: 'boxed',
  gap: 'normal',
  eyebrow: 'How it gets to you',
  title: 'No checkout. Just me.',
  aside: '',
  aside_label: 'Questions? Email me →',
  aside_to: '',
  steps: [
   { num: '01 · SHIP IT', title: 'About 5 days', text: 'Packed by me, sent USPS with tracking. Shipping is added to your Venmo total.' },
   { num: '02 · PICK IT UP', title: 'Local, free', text: "Pick it up in [neighborhood]. I'll message you to set a time." },
   { num: '03 · PAY ME', title: 'Venmo, after you order', text: 'Send the order, then Venmo the total with your order number in the note. I ship once it lands.' },
  ],
  room_above: false,
 },
 wys: { eyebrow: [], title: [], aside: [], aside_label: [], 'steps.*.num': [], 'steps.*.title': [], 'steps.*.text': [] },
});
