import { z } from 'zod';
import { defineBlock, headlineField, richText, richTextSchema, taglineField } from '../schema/define.js';

// North Wall's questions and answers: the Information page's FAQ, every
// answer folded shut until it's opened. Questions with the same topic sit
// together, topics in the order they first appear. The look (`look`) only
// changes how the topics are reached:
//  index  every topic, three across, so all of it scans without a click
//         (the default); on a phone it turns into the chips
//  chips  one topic at a time, picked from a row of chips
// The item shape is the core FAQ's, so a page's FAQ blocks copy straight in.
// Unlike the core FAQ it holds 60, so one block can carry a whole page.
export default defineBlock({
 type: 'northwall_faq',
 label: 'FAQ',
 description: 'Questions in topics, each answer folded until it’s opened',
 category: 'common',
 icon: 'faq',
 owner: 'North Wall',
 keywords: ['faq', 'questions', 'answers', 'help', 'accordion', 'topics', 'information'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  look: z.enum(['index', 'chips']).default('index'),
  items: z
   .array(
    z.object({
     question: z.string().max(200).default('New question'),
     answer: richTextSchema.default(richText('')),
     topic: z.string().max(60).default(''),
    }),
   )
   .max(60)
   .default([]),
  note: z.string().max(160).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Index', value: 'index' },
    { label: 'Chips', value: 'chips' },
   ],
   help: 'Index: every topic, three across (chips on a phone). Chips: one topic at a time.',
  },
  {
   key: 'items',
   label: 'Questions',
   widget: 'items',
   itemLabel: 'question',
   max: 60,
   subfields: [
    { key: 'question', label: 'Question', widget: 'text', inline: true },
    { key: 'answer', label: 'Answer', widget: 'html', inline: true },
    { key: 'topic', label: 'Topic', widget: 'text', placeholder: 'First time', help: 'Questions with the same topic sit together under it, in the order the topics first appear.' },
   ],
  },
  {
   key: 'note',
   label: 'Quiet line',
   widget: 'text',
   inline: true,
   placeholder: 'Still stuck? Call (815) 356-6855.',
   help: 'One short line under the questions. A phone number or email in it becomes a link. Leave it empty for none.',
  },
 ],
 defaults: {
  tagline: '',
  headline: 'Frequently asked questions',
  look: 'index',
  items: [
   { question: 'Do I need a climbing partner?', answer: richText('No. The auto-belays and the bouldering room are both for climbing on your own.'), topic: 'First time' },
   { question: 'What should I wear?', answer: richText('Comfortable, stretchy clothes that cover your knees, and socks if you’re renting shoes.'), topic: 'First time' },
   { question: 'Can I use my own gear?', answer: richText('Yes. Ask the staff if you’re not sure it’s safe.'), topic: 'Rentals' },
  ],
  note: '',
 },
 wys: { tagline: [], headline: [], 'items.*.question': [], 'items.*.answer': ['bold', 'italic', 'link', 'ul'], note: [] },
});
