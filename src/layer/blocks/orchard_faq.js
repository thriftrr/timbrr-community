import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/orchard.js';

// Questions that open to their answers (Doop "FAQ item" molecule; Plan your
// visit's "Things people often ask", About's statement of faith): the section
// head on the left, the questions on the right, all closed but the first
// (when `first_open`). Real <details>, so it works without scripts.
export default defineBlock({
 type: 'orchard_faq',
 label: 'Orchard questions',
 description: 'Questions that open to their answers, beside a section head',
 category: 'content',
 icon: 'faq',
 owner: 'The Orchard Church',
 keywords: ['faq', 'questions', 'accordion', 'beliefs', 'statement of faith'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  tone: toneShape,
  first_open: z.boolean().default(true),
  items: z.array(z.object({ q: text(160), a: text(2400) })).max(20).default([]),
 }),
 fields: [
  ...headFields,
  toneField,
  { key: 'first_open', label: 'First one starts open', widget: 'switch' },
  { key: 'items', label: 'Questions', widget: 'items', itemLabel: 'q', max: 20, subfields: [
   { key: 'q', label: 'Question', widget: 'text', inline: true },
   { key: 'a', label: 'Answer', widget: 'textarea', inline: true },
  ] },
 ],
 defaults: {
  eyebrow: 'Good questions',
  title: 'Things people',
  emphasis: 'often ask',
  lead: '',
  tone: 'ground',
  first_open: true,
  items: [
   { q: 'What should I wear?', a: 'Whatever you’re comfortable in. You’ll find us fairly casual: jeans are normal here.' },
   { q: 'How long is the service?', a: 'Usually 75 to 80 minutes. Afterwards, stay for a drink and a chat, or head out. Either is fine.' },
   { q: 'Do I have to give?', a: 'No. Toward the end we give regular attenders a chance to give. As a guest, please don’t feel any pressure.' },
  ],
 },
 wys: { ...headWys, 'items.q': [], 'items.a': [] },
});
