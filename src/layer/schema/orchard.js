import { z } from 'zod';
import { buttonSchema, imageSchema } from './define.js';

// Pieces the orchard_ blocks share: their data shapes and how the studio
// edits them, one per molecule on the Doop canvas (GyAhSEuT57). Each block in
// blocks/ spreads these into its own definition. Every piece of text is a
// plain string typed in place on the canvas (TbText); nothing here is markup.

export const text = (max, value = '') => z.string().max(max).default(value);

// Section head (molecule): eyebrow, title, the title's italic phrase, lead.
export const headShape = {
 eyebrow: text(60),
 title: text(140),
 emphasis: text(80),
 lead: text(400),
};
export const headFields = [
 { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, help: 'A few words in capitals above the title.' },
 { key: 'title', label: 'Title', widget: 'text', inline: true },
 { key: 'emphasis', label: 'Title, italic ending', widget: 'text', inline: true, help: 'The last words of the title, set in the green italic. Optional.' },
 { key: 'lead', label: 'Intro', widget: 'textarea', inline: true },
];
export const headWys = { eyebrow: [], title: [], emphasis: [], lead: [] };

// Buttons: the shared buttonSchema (solid, outline, text), at most three.
export const buttonsShape = z.array(buttonSchema).max(3).default([]);
export const buttonsField = (label = 'Buttons') => ({
 key: 'buttons',
 label,
 widget: 'items',
 itemLabel: 'label',
 max: 3,
 subfields: [
  { key: 'label', label: 'Label', widget: 'text', inline: true },
  { key: 'to', label: 'Link', widget: 'text', link: true, placeholder: '/visit or https://…' },
  {
   key: 'style',
   label: 'Style',
   widget: 'buttons',
   options: [
    { label: 'Leaf (main)', value: 'solid' },
    { label: 'Outline', value: 'outline' },
    { label: 'Text link', value: 'text' },
   ],
   help: 'One leaf button per section.',
  },
 ],
});
export const button = (label, to, style = 'solid') => ({ label, to, style, icon: '' });

export const photoShape = imageSchema.prefault({});

// Service-time row (molecule): icon, label, value, note.
export const ICONS = {
 clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
 pin: ['M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
 kids: ['M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M17 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6', 'M15 20c0-2 1-4 3-4s3 1.5 3 4'],
 play: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M10 8.5v7l6-3.5z'],
 lock: ['M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z', 'M8 11V8a4 4 0 0 1 8 0v3'],
 phone: ['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'],
 mail: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3 7l9 6 9-6'],
 heart: ['M12 20s-7-4.4-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5c-2.3 4.6-9.3 9-9.3 9z'],
 arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
 calendar: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M16 3v4M8 3v4M3 10h18'],
};
const iconOptions = [
 { label: 'Clock', value: 'clock' },
 { label: 'Map pin', value: 'pin' },
 { label: 'Kids', value: 'kids' },
 { label: 'Play', value: 'play' },
 { label: 'Lock', value: 'lock' },
 { label: 'Phone', value: 'phone' },
 { label: 'Email', value: 'mail' },
 { label: 'Heart', value: 'heart' },
 { label: 'Calendar', value: 'calendar' },
];
export const timeRowShape = z.object({
 icon: z.enum(Object.keys(ICONS)).default('clock'),
 label: text(40),
 value: text(80),
 note: text(120),
});
export const timeRowsField = (key, label, max) => ({
 key,
 label,
 widget: 'items',
 itemLabel: 'label',
 max,
 subfields: [
  { key: 'icon', label: 'Icon', widget: 'select', options: iconOptions },
  { key: 'label', label: 'Label', widget: 'text', inline: true },
  { key: 'value', label: 'Value', widget: 'text', inline: true },
  { key: 'note', label: 'Note', widget: 'text', inline: true },
 ],
});
export const row = (icon, label, value, note = '') => ({ icon, label, value, note });

// Section ground: the page's linen, the crate-pine band, sage, or dark leaf.
export const toneShape = z.enum(['ground', 'surface', 'sage', 'dark']).default('ground');
export const toneField = {
 key: 'tone',
 label: 'Background',
 widget: 'buttons',
 options: [
  { label: 'Page', value: 'ground' },
  { label: 'Soft band', value: 'surface' },
  { label: 'Brand tint', value: 'sage' },
  { label: 'Dark band', value: 'dark' },
 ],
};

// The Orchard's own blocks draw their own grounds and spacing.
export const WITHOUT = ['background', 'look_text', 'look_align', 'look_width', 'divider'];
