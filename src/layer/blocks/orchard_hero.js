import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, photoShape, row, text, timeRowShape, timeRowsField } from '../schema/orchard.js';

// The home page's opener (Doop "Home · desktop", hero): eyebrow, the page's
// h1 with its italic word, a lead, two buttons, and a big rounded photo with
// the "This Sunday" card over its corner (when, where, kids, directions).
// On a phone the words come first, then the photo with the card under it.
export default defineBlock({
 type: 'orchard_hero',
 label: 'Orchard home hero',
 description: 'The home page opener: headline, buttons, a big photo and the This Sunday card',
 category: 'content',
 icon: 'hero',
 owner: 'The Orchard Church',
 keywords: ['hero', 'home', 'opener', 'service times', 'sunday'],
 without: WITHOUT,
 schema: z.object({
  eyebrow: text(60),
  title: text(80),
  emphasis: text(40),
  title_after: text(60),
  lead: text(300),
  buttons: buttonsShape,
  photo: photoShape,
  card_title: text(60),
  rows: z.array(timeRowShape).max(4).default([]),
  directions_label: text(40),
  directions_to: z.string().max(2000).default(''),
 }),
 fields: [
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Headline, first line', widget: 'text', inline: true },
  { key: 'emphasis', label: 'Italic word', widget: 'text', inline: true, help: 'Starts the second line, in green italic.' },
  { key: 'title_after', label: 'Headline, the rest', widget: 'text', inline: true },
  { key: 'lead', label: 'Intro', widget: 'textarea', inline: true },
  buttonsField(),
  { key: 'photo', label: 'Photo', widget: 'image' },
  { key: 'card_title', label: 'Card title', widget: 'text', inline: true },
  timeRowsField('rows', 'Card rows', 4),
  { key: 'directions_label', label: 'Directions link words', widget: 'text', inline: true },
  { key: 'directions_to', label: 'Directions link', widget: 'text', link: true },
 ],
 defaults: {
  eyebrow: 'A church family in McHenry, Illinois',
  title: 'Come as you are.',
  emphasis: 'Grow',
  title_after: 'with us.',
  lead: 'The Orchard is full of people just like you, learning what it means to take the next step in their walk with God. We’d love to meet you this Sunday.',
  buttons: [button('Plan your visit', '/visit'), button('Watch online', '/sermons', 'outline')],
  photo: { src: '', alt: 'The congregation standing in worship on a Sunday morning at The Orchard' },
  card_title: 'This Sunday at The Orchard',
  rows: [row('clock', 'When', '10 am worship', 'About 75 minutes'), row('pin', 'Where', '768 Ridgeview Drive, McHenry'), row('kids', 'Kids', 'Treehouse, birth to 8th grade')],
  directions_label: 'Get directions',
  directions_to: 'https://www.google.com/maps/dir/?api=1&destination=768+Ridgeview+Dr,+McHenry,+IL+60050',
 },
 wys: { eyebrow: [], title: [], emphasis: [], title_after: [], lead: [], card_title: [] },
});
