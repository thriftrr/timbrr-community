import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables' play kits, good, better, best: up to four kits side by
// side, each a card with a numbered pool ball, its rank ("Good"), its name
// in the display font, a line ("Everything in Base, plus:"), a checklist of
// what's in it and a button at the foot. One kit can be featured: night
// felt with a brass edge. A price shows only when one is typed (the site
// leaves it to Randy to sell them).
const text = (max, value = '') => z.string().max(max).default(value);
const link = (value = '') => z.string().max(2000).default(value);

const KITS = [
 {
  ball: 1,
  rank: 'Good',
  name: 'Base',
  line: 'Everything you need to play the night it arrives.',
  items: '4 house cues (one short, for tight rooms)\nA ball set that works with your table\nTriangle and 9-ball racks\nChalk\nTable brush',
  price: '',
  button_label: 'Ask about Base',
  button_to: '/contact?kit=Base%20Play%20Kit#ask',
  featured: false,
 },
 {
  ball: 2,
  rank: 'Better',
  name: 'Deluxe',
  line: 'Everything in Base, plus:',
  items: 'Wall cue rack\nTable cover\nBridge stick',
  price: '',
  button_label: 'Ask about Deluxe',
  button_to: '/contact?kit=Deluxe%20Play%20Kit#ask',
  featured: true,
 },
 {
  ball: 3,
  rank: 'Best',
  name: 'Ultimate',
  line: 'Everything in Deluxe, plus:',
  items: 'Tournament ball set\nBreak cue\nWall scoreboard\nCue care kit',
  price: '',
  button_label: 'Ask about Ultimate',
  button_to: '/contact?kit=Ultimate%20Play%20Kit#ask',
  featured: false,
 },
];

export default defineBlock({
 type: 'bpt_kits',
 label: 'Play kits',
 description: 'Good, better, best: up to four kits side by side, each with a pool ball, what’s in it and a button',
 category: 'common',
 icon: 'grid',
 owner: 'Bar Pool Tables',
 inside: 'wide',
 has_items: true,
 keywords: ['kits', 'play kit', 'tiers', 'good better best', 'packages', 'bundles', 'accessories', 'cues', 'balls', 'add-ons', 'pricing', 'bar pool tables'],
 without: ['look_align', 'divider'],
 schema: z.object({
  tagline: text(80),
  headline: text(160),
  headline_em: text(80),
  lede: text(300),
  kits: z
   .array(
    z.object({
     ball: z.number().int().min(1).max(8).default(1),
     rank: text(30),
     name: text(60),
     line: text(160),
     items: text(800),
     price: text(40),
     button_label: text(60),
     button_to: link(),
     featured: z.boolean().default(false),
    }),
   )
   .max(4)
   .default([]),
  note: text(200),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, help: 'One phrase set in the italic, right after the headline. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true },
  {
   key: 'kits',
   label: 'Kits',
   widget: 'items',
   itemLabel: 'name',
   max: 4,
   help: 'Side by side on a wide screen, in this order: good, better, best.',
   subfields: [
    {
     key: 'ball',
     label: 'Pool ball',
     widget: 'select',
     options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ label: `${n} ball`, value: n })),
     help: 'The number and colour of the ball on the card: 1 yellow, 2 blue, 3 red, 4 purple.',
    },
    { key: 'rank', label: 'Rank', widget: 'text', inline: true, placeholder: 'Good' },
    { key: 'name', label: 'Name', widget: 'text', inline: true, placeholder: 'Base' },
    { key: 'line', label: 'A line under the name', widget: 'text', inline: true, placeholder: 'Everything in Base, plus:' },
    { key: 'items', label: 'What’s in it', widget: 'textarea', help: 'One thing per line. Each gets a tick.' },
    { key: 'price', label: 'Price', widget: 'text', inline: true, help: 'Optional. Leave it empty and no price shows.' },
    { key: 'button_label', label: 'Button', widget: 'text', inline: true, placeholder: 'Ask about Base' },
    { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/contact#ask' },
    { key: 'featured', label: 'Feature this kit', widget: 'switch', help: 'Night felt with a brass edge. One kit at most.' },
   ],
  },
  { key: 'note', label: 'Under the kits', widget: 'text', inline: true, help: 'A small line under the cards. Leave it empty for none.' },
 ],
 defaults: {
  tagline: 'Play kits',
  headline: 'Ready to play',
  headline_em: 'the night it arrives.',
  lede: 'Randy can bring one of these with your table. He’ll talk you through them when he calls.',
  kits: KITS.map((kit) => ({ ...kit })),
  note: '',
 },
 wys: {
  tagline: [],
  headline: [],
  headline_em: [],
  lede: [],
  'kits.*.rank': [],
  'kits.*.name': [],
  'kits.*.line': [],
  'kits.*.price': [],
  'kits.*.button_label': [],
  note: [],
 },
});
