import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/orchard.js';

// A path of numbered steps (Doop "Step" molecule, "What your first Sunday
// looks like", the Connection Pathway): a section head, two to five steps on
// a dotted branch line, each a leaf-shaped number, a title, a when-line and a
// few words. On a phone they run down a dashed line instead.
export default defineBlock({
 type: 'orchard_steps',
 label: 'Orchard steps path',
 description: 'Numbered steps along a path: a first Sunday, the Connection Pathway',
 category: 'content',
 icon: 'steps',
 owner: 'The Orchard Church',
 keywords: ['steps', 'process', 'path', 'pathway', 'first visit', 'timeline'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  layout: z.enum(['row', 'split']).default('row'),
  tone: toneShape,
  steps: z
   .array(z.object({ title: text(60), when: text(60), text: text(320) }))
   .min(1)
   .max(5)
   .default([]),
  buttons: buttonsShape,
 }),
 fields: [
  ...headFields,
  { key: 'layout', label: 'Head', widget: 'buttons', options: [{ label: 'Above', value: 'row' }, { label: 'Intro beside the title', value: 'split' }] },
  toneField,
  { key: 'steps', label: 'Steps', widget: 'items', itemLabel: 'title', max: 5, subfields: [
   { key: 'title', label: 'Title', widget: 'text', inline: true },
   { key: 'when', label: 'When', widget: 'text', inline: true, help: 'A short line in capitals, like "After the service".' },
   { key: 'text', label: 'Words', widget: 'textarea', inline: true },
  ] },
  buttonsField(),
 ],
 defaults: {
  eyebrow: 'New here?',
  title: 'What your first Sunday',
  emphasis: 'looks like',
  lead: 'Casual clothes, contemporary music and teaching straight from the Bible. Here’s the whole morning, so nothing is a surprise.',
  layout: 'split',
  tone: 'surface',
  steps: [
   { title: 'A friendly hello', when: 'When you arrive', text: 'Someone from our Welcome Team will greet you, show you around and help you check your kids in at the Treehouse Desk.' },
   { title: 'Coffee and a snack', when: 'Before the service', text: 'Grab a coffee and something to eat, then find a seat in the sanctuary. Fill out a communication card so we can say hi.' },
   { title: 'Music and the Bible', when: '10 am · about 75 minutes', text: 'About 15 minutes of uplifting songs with the words on screen, then relevant teaching right from the Bible.' },
   { title: 'Stay and meet people', when: 'After the service', text: 'Pick up your kids from their classrooms, grab another drink and get to know a few people. No rush.' },
  ],
  buttons: [button('Plan your visit', '/visit'), button('Read the full guide', '/visit', 'text')],
 },
 wys: { ...headWys, 'steps.title': [], 'steps.when': [], 'steps.text': [] },
});
