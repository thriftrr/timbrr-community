import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// MILK (LUCI): the drops list. A framed box: an eyebrow, a heading and a line
// on the left; an email box and a button on the right. It sends the email to
// the site's "Drops list" form (its field keyed `email`), then says so in
// place of the box.
const text = (max, value = '') => z.string().max(max).default(value);

export default defineBlock({
 type: 'milk_signup',
 label: 'Drops list',
 description: 'Sign up by email to hear about drops',
 category: 'cta',
 icon: 'newsletter',
 owner: 'MILK',
 loads: ['turnstile'],
 keywords: ['newsletter', 'signup', 'sign up', 'email', 'drops', 'mailing list', 'subscribe'],
 schema: z.object({
  form: text(64),
  eyebrow: text(60),
  title: text(120),
  text: text(300),
  label: text(40),
  placeholder: text(80),
  button: text(30),
  done_text: text(200),
 }),
 fields: [
  { key: 'form', label: 'Form', widget: 'form', help: 'The Drops list form. Its email field must have the key email.' },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Heading', widget: 'text', inline: true },
  { key: 'text', label: 'Words', widget: 'textarea', inline: true },
  { key: 'label', label: 'Email label', widget: 'text' },
  { key: 'placeholder', label: 'Email example', widget: 'text' },
  { key: 'button', label: 'Button', widget: 'text', inline: true },
  { key: 'done_text', label: 'Once they’re on the list', widget: 'textarea' },
 ],
 defaults: {
  form: '',
  eyebrow: 'Drops',
  title: 'Get told about drops',
  text: "One email when there's a new tape, a new run of shirts or a show. That's it.",
  label: 'Email',
  placeholder: 'you@email.com',
  button: 'Tell me',
  done_text: "You're on the list. One email when there's something new.",
 },
 wys: { eyebrow: [], title: [], text: [], button: [] },
});
