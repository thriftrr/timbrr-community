import { z } from 'zod';
import { buttonSchema, imageSchema } from './define.js';

// Pieces the lj_ blocks (Lake Julian Trout Farm, Cary IL) share: their data
// shapes and how the studio edits them. Every piece of text is a plain string
// typed in place on the canvas (TbText); nothing here is markup.

export const OWNER = 'Lake Julian Trout Farm';

export const text = (max, value = '') => z.string().max(max).default(value);
export const link = (value = '') => z.string().max(2000).default(value);

// Section head: eyebrow, title, the title's italic phrase, lead.
export const headShape = {
 eyebrow: text(60),
 title: text(140),
 emphasis: text(80),
 lead: text(400),
};
export const headFields = [
 { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, help: 'A few words in small capitals above the title, after a short line.' },
 { key: 'title', label: 'Title', widget: 'text', inline: true },
 { key: 'emphasis', label: 'Title, italic ending', widget: 'text', inline: true, help: 'The last words of the title, set in italic in the brand color. Optional.' },
 { key: 'lead', label: 'Intro', widget: 'textarea', inline: true },
];
export const headWys = { eyebrow: [], title: [], emphasis: [], lead: [] };
export const head = (eyebrow, title, emphasis = '', lead = '') => ({ eyebrow, title, emphasis, lead });

// Buttons: the shared buttonSchema (solid, outline, text), at most three.
export const buttonsShape = z.array(buttonSchema).max(3).default([]);
export const buttonsField = (label = 'Buttons', key = 'buttons') => ({
 key,
 label,
 widget: 'items',
 itemLabel: 'label',
 max: 3,
 subfields: [
  { key: 'label', label: 'Label', widget: 'text', inline: true },
  { key: 'to', label: 'Link', widget: 'text', link: true, placeholder: '/contact, tel:+18476393734 or https://…' },
  {
   key: 'style',
   label: 'Style',
   widget: 'buttons',
   options: [
    { label: 'Trout (main)', value: 'solid' },
    { label: 'Outline', value: 'outline' },
    { label: 'Text link', value: 'text' },
   ],
   help: 'One main button per section.',
  },
 ],
});
export const button = (label, to, style = 'solid') => ({ label, to, style, icon: '' });

export const photoShape = imageSchema.prefault({});
export const photo = (src, alt, extra = {}) => ({ src, alt, ...extra });

// Icons: drawn as a 2px stroke on a 24 × 24 grid (Icon.vue).
export const ICONS = {
 check: ['M5 12.5l4.5 4.5L19 7.5'],
 clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
 pin: ['M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
 phone: ['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'],
 calendar: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M16 3v4M8 3v4M3 10h18'],
 fish: ['M3 12c3-4.5 7-6 11-6 3 0 5.5 2 7 6-1.5 4-4 6-7 6-4 0-8-1.5-11-6z', 'M3 12l-1.5-3.5M3 12l-1.5 3.5', 'M16.5 10.5h.01'],
 hook: ['M15 3v10a5 5 0 0 1-10 0v-2', 'M5 11l-2 2.5', 'M15 3h-2'],
 pole: ['M4 20L18 4', 'M18 4v12', 'M18 16a2 2 0 1 0 0 .01', 'M7 17l-2 2'],
 scale: ['M12 3v3', 'M5 8h14', 'M7 8l-3 7h6z', 'M17 8l-3 7h6z', 'M9 21h6', 'M12 6v15'],
 license: ['M4 5h16v14H4z', 'M8 10h8M8 14h5', 'M3 3l18 18'],
 drop: ['M12 3c3.5 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.5 6-11z'],
 tree: ['M12 3l6 8h-3l4 6H5l4-6H6z', 'M12 17v4'],
 people: ['M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M17 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6', 'M15 20c0-2 1-4 3-4s3 1.5 3 4'],
 cake: ['M4 21h16v-8H4z', 'M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 4 0', 'M12 13V9', 'M12 6.5a1.2 1.2 0 0 0 0-2.4c0 1.2 0 1.2 0 2.4z'],
 bus: ['M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1z', 'M4 11h16', 'M7 19.5a1.5 1.5 0 1 0 0-.01M17 19.5a1.5 1.5 0 1 0 0-.01', 'M4 16v3M20 16v3'],
 worm: ['M4 15c1.5-3 3.5-3 5 0s3.5 3 5 0 3.5-3 5 0', 'M19 15.5h.01'],
 sun: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
 paw: ['M8 11a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 8 11zM16 11a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM5 15a1.6 1.6 0 1 0 0-3.2A1.6 1.6 0 0 0 5 15zM19 15a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z', 'M12 13c-2.5 0-4.5 3-4.5 5 0 1.5 1.5 2 4.5 2s4.5-.5 4.5-2c0-2-2-5-4.5-5z'],
 arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
 heart: ['M12 20s-7-4.4-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5c-2.3 4.6-9.3 9-9.3 9z'],
 star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'],
 mail: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3 7l9 6 9-6'],
};
const ICON_LABELS = {
 check: 'Check',
 clock: 'Clock',
 pin: 'Map pin',
 phone: 'Phone',
 calendar: 'Calendar',
 fish: 'Fish',
 hook: 'Hook',
 pole: 'Fishing pole',
 scale: 'Scale',
 license: 'No license',
 drop: 'Spring water',
 tree: 'Tree',
 people: 'Group',
 cake: 'Birthday',
 bus: 'Field trip',
 worm: 'Bait',
 sun: 'Sun',
 paw: 'Paw',
 arrow: 'Arrow',
 heart: 'Heart',
 star: 'Star',
 mail: 'Email',
};
export const ICON_KEYS = Object.keys(ICONS);
export const iconShape = (value = 'check') => z.enum(['', ...ICON_KEYS]).default(value);
export const iconField = (key = 'icon', label = 'Icon') => ({
 key,
 label,
 widget: 'icon',
 options: [{ label: 'None', value: '' }, ...ICON_KEYS.map((value) => ({ label: ICON_LABELS[value], value, paths: ICONS[value] }))],
});

// Section ground: the page's paper, the soft band, or deep spring water.
export const toneShape = (value = 'paper') => z.enum(['paper', 'soft', 'spring']).default(value);
export const toneField = {
 key: 'tone',
 label: 'Background',
 widget: 'buttons',
 options: [
  { label: 'Paper', value: 'paper' },
  { label: 'Soft band', value: 'soft' },
  { label: 'Spring water', value: 'spring' },
 ],
};

// The water line drawn along a section's bottom edge into the next one.
export const edgeShape = z.enum(['none', 'paper', 'soft', 'spring']).default('none');
export const edgeField = {
 key: 'edge',
 label: 'Water line below',
 widget: 'buttons',
 options: [
  { label: 'None', value: 'none' },
  { label: 'Into paper', value: 'paper' },
  { label: 'Into soft', value: 'soft' },
  { label: 'Into spring', value: 'spring' },
 ],
 help: 'A gentle wave along the bottom, in the color of the section that comes next.',
};

// The season: when the farm is open, which drives "Open now" in the header
// and on the Visit block (utils/lj-season.js). Times are Central.
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABELS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const seasonShape = z
 .object({
  opens: text(10, '2027-04-03'),
  closes: text(10, '2027-09-26'),
  days: z.array(z.enum(DAYS)).max(7).default(['thu', 'fri', 'sat', 'sun']),
  open: text(5, '08:00'),
  close: text(5, '16:00'),
  closed_on: text(200, '07-04'),
 })
 .prefault({});
export const seasonField = {
 key: 'season',
 label: 'Season and hours',
 widget: 'group',
 section: 'Open now',
 tab: 'content',
 help: 'Used to say “Open now”, “Opens at 8 AM”, “Closed today” or “Off-season” in Central time.',
 subfields: [
  { key: 'opens', label: 'Season opens', widget: 'date' },
  { key: 'closes', label: 'Season ends', widget: 'date' },
  { key: 'days', label: 'Open on', widget: 'checks', options: DAYS.map((value) => ({ label: DAY_LABELS[value], value })) },
  { key: 'open', label: 'Opens at', widget: 'time', step: 15 },
  { key: 'close', label: 'Closes at', widget: 'time', step: 15 },
  { key: 'closed_on', label: 'Closed on these days', widget: 'text', placeholder: '07-04, 2027-05-30', help: 'Month-day (every year) or a full date, separated by commas.' },
 ],
};
export const seasonDefaults = { opens: '2027-04-03', closes: '2027-09-26', days: ['thu', 'fri', 'sat', 'sun'], open: '08:00', close: '16:00', closed_on: '07-04' };

// What the status says. {time}, {date}, {days} and {n} are filled in.
export const statusShape = z
 .object({
  open: text(80, 'Open now · until {time}'),
  later: text(80, 'Opens today at {time}'),
  closed: text(80, 'Closed today · open {days}'),
  off: text(120, 'Off-season · reopening {date}'),
  count: text(40, '{n} days to go'),
 })
 .prefault({});
export const statusField = {
 key: 'status',
 label: 'What it says',
 widget: 'group',
 section: 'Open now',
 tab: 'content',
 help: '{time} is the next opening or closing time, {days} the open days, {date} the opening day, {n} the days until it.',
 subfields: [
  { key: 'open', label: 'While open', widget: 'text' },
  { key: 'later', label: 'Before opening, on an open day', widget: 'text' },
  { key: 'closed', label: 'On a closed day', widget: 'text' },
  { key: 'off', label: 'Off-season', widget: 'text' },
  { key: 'count', label: 'Countdown', widget: 'text', help: 'Shown after the off-season words. Empty for none.' },
 ],
};
export const statusDefaults = { open: 'Open now · until {time}', later: 'Opens today at {time}', closed: 'Closed today · open {days}', off: 'Off-season · reopening {date}', count: '{n} days to go' };

// Lake Julian's own blocks draw their own grounds and spacing.
export const WITHOUT = ['background', 'look_text', 'look_align', 'look_width', 'divider'];
