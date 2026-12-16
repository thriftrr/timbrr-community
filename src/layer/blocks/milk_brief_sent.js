import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): the page after the Studio brief is sent. "Heard. I'll be in
// touch." with what happens next, a button to more of his work, and, beside
// it, the taped paper ticket "What you sent me": what the visitor picked and
// answered, read back from this browser tab (the brief keeps it there). Open
// the page in a fresh tab and the ticket isn't there; the words stand alone.
const text = (max, value = '') => z.string().max(max).default(value);

export default defineBlock({
 type: 'milk_brief_sent',
 label: 'Brief sent',
 description: 'Thanks for the brief, with what was sent on a paper ticket',
 category: 'cta',
 icon: 'check',
 owner: 'MILK',
 has_items: true,
 keywords: ['thanks', 'thank you', 'sent', 'brief', 'confirmation', 'studio'],
 schema: z.object({
  eyebrow: text(60),
  title: text(120),
  lead: text(400),
  facts: z
   .array(z.object({ label: text(40), title: text(60), text: text(240) }))
   .max(3)
   .default([]),
  button_label: text(40),
  button_to: text(2000),
  note: text(160),
  ticket_eyebrow: text(60),
  songs_label: text(30),
  have_label: text(30),
  deadline_label: text(30),
  references_label: text(30),
  details_label: text(30),
  copy_line: text(160),
 }),
 fields: [
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'textarea', inline: true, help: 'A new line breaks the heading there.' },
  { key: 'lead', label: 'Lead', widget: 'textarea', inline: true },
  {
   key: 'facts',
   label: 'What happens next',
   widget: 'items',
   itemLabel: 'title',
   max: 3,
   subfields: [
    { key: 'label', label: 'Red label', widget: 'text', inline: true },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'text', label: 'Words', widget: 'textarea', inline: true },
   ],
  },
  { key: 'button_label', label: 'Button', widget: 'text', inline: true },
  { key: 'button_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/beats' },
  { key: 'note', label: 'Beside the button', widget: 'text', inline: true },
  { key: 'ticket_eyebrow', label: 'Ticket heading', widget: 'text', inline: true, section: 'The ticket', help: 'The ticket shows only in the tab the brief was sent from. On the canvas it shows a sample.' },
  { key: 'songs_label', label: 'Songs row', widget: 'text', section: 'The ticket' },
  { key: 'have_label', label: 'What they have row', widget: 'text', section: 'The ticket' },
  { key: 'deadline_label', label: 'Deadline row', widget: 'text', section: 'The ticket' },
  { key: 'references_label', label: 'References row', widget: 'text', section: 'The ticket' },
  { key: 'details_label', label: 'About it row', widget: 'text', section: 'The ticket' },
  { key: 'copy_line', label: 'Copy line', widget: 'text', section: 'The ticket', help: '[email] is the address they gave.' },
 ],
 defaults: {
  eyebrow: 'Brief sent',
  title: "Heard.\nI'll be in touch.",
  lead: "I'll listen to your references and come back with a price and a date within two days. No sign-up, no account. Just reply to my email.",
  facts: [
   { label: 'Within 2 days', title: 'Price + date', text: "One clear number for the whole job and when you'll have it." },
   { label: 'How you pay', title: 'Half, then half', text: 'Half on Venmo to book the time. The other half when you get the files.' },
  ],
  button_label: 'Hear more of my work',
  button_to: '/beats',
  note: 'Nothing back in 2 days? Check spam, then email me.',
  ticket_eyebrow: 'What you sent me',
  songs_label: 'Songs',
  have_label: 'You have',
  deadline_label: 'Need it by',
  references_label: 'Sounds like',
  details_label: 'Project',
  copy_line: 'A copy went to [email].',
 },
 wys: { eyebrow: [], title: [], lead: [], 'facts.*.label': [], 'facts.*.title': [], 'facts.*.text': [], button_label: [], note: [], ticket_eyebrow: [] },
});
