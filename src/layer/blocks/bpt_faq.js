import { z } from 'zod';
import { defineBlock, taglineField } from '../schema/define.js';

// Bar Pool Tables' questions that fold. Each is a native <details>: it opens
// with scripts off, from the keyboard and for a screen reader, with nothing
// of ours in the way. The question is a 60px row with a drawn plus that
// turns to a minus; the answer is set under it at a comfortable measure. The
// first can start open.
//
// On a phone the head is over the questions; with room it holds the left
// third and the questions the right two. In the studio's editor every
// question is open, so its answer can be typed in place.
export default defineBlock({
 type: 'bpt_faq',
 label: 'Questions',
 description: 'Questions that fold open, one row each',
 category: 'common',
 icon: 'faq',
 owner: 'Bar Pool Tables',
 has_items: true,
 without: ['look_text', 'look_align'],
 keywords: ['faq', 'questions', 'answers', 'accordion', 'good to know', 'help', 'delivery', 'fold'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  headline_em: z.string().max(80).default(''),
  lede: z.string().max(300).default(''),
  items: z
   .array(z.object({ question: z.string().max(200).default(''), answer: z.string().max(1200).default('') }))
   .max(12)
   .default([]),
  open_first: z.boolean().default(true),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' },
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, placeholder: 'to know.', help: 'The phrase that ends the headline, set in the italic. Leave it empty for none.' },
  { key: 'lede', label: 'Intro', widget: 'textarea', inline: true, ai: 'generate' },
  {
   key: 'items',
   label: 'Questions',
   widget: 'items',
   itemLabel: 'question',
   max: 12,
   subfields: [
    { key: 'question', label: 'Question', widget: 'text', inline: true, placeholder: 'How much is delivery?' },
    { key: 'answer', label: 'Answer', widget: 'textarea', inline: true },
   ],
  },
  { key: 'open_first', label: 'Start with the first one open', widget: 'switch', help: 'Off, every question starts folded.' },
  { key: 'more_label', label: 'Link under the questions', widget: 'text', inline: true, placeholder: 'Ask Randy something else', help: 'Leave it empty for none.' },
  { key: 'more_to', label: 'That link goes to', widget: 'text', link: true, when: { more_label: { filled: true } }, placeholder: '/contact' },
 ],
 defaults: {
  tagline: 'Questions',
  headline: 'Good',
  headline_em: 'to know.',
  lede: '',
  items: [
   {
    question: 'How much is delivery?',
    answer: 'It depends on how far we’re driving from North Carolina. Send your city, the table and whether there are stairs, and Randy will quote it to your door.',
   },
   { question: 'Does it have to take quarters?', answer: 'No. We set the coin box to free push, free play or quarters, whichever you want.' },
   { question: 'Can you find a size you don’t have right now?', answer: 'Often, yes. Tell Randy what you need and he will keep a lookout.' },
  ],
  open_first: true,
  more_label: '',
  more_to: '',
 },
 wys: { tagline: [], headline: [], headline_em: [], lede: [], 'items.*.question': [], 'items.*.answer': [], more_label: [] },
});
