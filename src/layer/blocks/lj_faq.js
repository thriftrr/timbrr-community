import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, button, buttonsField, buttonsShape, head, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/lj.js';

// Quick answers: the questions fold open one at a time beside a section head
// and a "Still curious?" card (call us, all answers). With topics on, chips
// above the list narrow it to one topic (Fishing, Hours, Policies…). Each
// question can be linked to straight away (#faq-<n>), so the family can text
// a customer the exact answer.
const qa = (topic, question, answer) => ({ topic, question, answer: richText(answer) });

export default defineBlock({
 type: 'lj_faq',
 label: 'Lake Julian questions',
 description: 'Questions that fold open, with topic chips and a Still-curious card',
 category: 'common',
 icon: 'faq',
 owner: OWNER,
 keywords: ['faq', 'questions', 'answers', 'help', 'quick answers', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  items: z.array(z.object({ question: text(160), answer: richTextSchema.default(richText('')), topic: text(30) })).max(40).default([]),
  topics: z.boolean().default(true),
  all_label: text(20, 'All'),
  card_title: text(60),
  card_body: text(240),
  buttons: buttonsShape,
  tone: toneShape('paper'),
 }),
 fields: [
  ...headFields,
  { key: 'items', label: 'Questions', widget: 'items', itemLabel: 'question', max: 40, subfields: [{ key: 'question', label: 'Question', widget: 'text', inline: true }, { key: 'answer', label: 'Answer', widget: 'html', inline: true }, { key: 'topic', label: 'Topic', widget: 'text', help: 'Questions with the same topic are grouped under one chip.' }] },
  { key: 'topics', label: 'Topic chips', widget: 'switch', help: 'Chips above the questions to narrow them to one topic.' },
  { key: 'all_label', label: 'Chip for every topic', widget: 'text', when: { topics: true } },
  { key: 'card_title', label: 'Card title', widget: 'text', inline: true, section: 'Still curious card' },
  { key: 'card_body', label: 'Card words', widget: 'textarea', inline: true, section: 'Still curious card' },
  { ...buttonsField('Card buttons'), section: 'Still curious card' },
  toneField,
 ],
 defaults: {
  ...head('Quick answers', 'Reel questions,', 'honest answers.'),
  items: [
   qa('Fishing', 'Do I need a fishing license?', 'Nope! We’re a private lake, so you don’t need an Illinois fishing license or a trout stamp.'),
   qa('Hours', 'When are you open?', 'From the first weekend in April to late September, Thursday–Sunday, 8 AM–4 PM. Closed Monday–Wednesday and on July 4th.'),
   qa('Fishing', 'How does pricing work?', 'You pay by the pound for the trout you keep, with no hidden fees. Call 847-639-3734 for this season’s rate.'),
   qa('Fishing', 'Do I need to bring a pole?', 'No. Rental poles and cane poles are here, or bring your own. The bait shop has live bait and tackle too.'),
   qa('Policies', 'Can I bring my dog?', 'Sorry, no pets. We’re dog owners too, but there are just too many chances for something to go wrong.'),
   qa('Groups', 'Do I need a reservation?', 'Not for the main pond. Private group pond bookings (10+), field trips and parts of the Big Lake are by reservation.'),
  ],
  topics: true,
  all_label: 'All',
  card_title: 'Still curious?',
  card_body: 'Give us a call. A real person on the farm picks up.',
  buttons: [button('Call 847-639-3734', 'tel:+18476393734'), button('All quick answers', '/faq', 'text')],
  tone: 'paper',
 },
 wys: { ...headWys, 'items.*.question': [], 'items.*.answer': ['bold', 'italic', 'link', 'ul'], card_title: [], card_body: [] },
});
