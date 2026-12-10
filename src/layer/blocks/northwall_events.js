import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// North Wall's calendar, drawn from Rock Gym Pro: the same events its
// calendar widget shows, read from the widget's public iCal feed on the
// server (/__timbrr/rgp-events) and set as an agenda in the site's own type.
// Each class's sessions fold into one row under the month its next session
// falls in ("8 Mondays · no class Jan 18"); the days the gym is shut ("GYM
// CLOSED!") go in a strip over the list. A List | Month switch shows the same
// classes as a calendar; Month opens first unless the visitor last picked
// List (a cookie remembers; ?view=list in the address). A row, or a
// class in a day, opens a sheet with the class's own words, its dates and
// Book now, which opens Rock Gym Pro's own booking form in that window (a
// frame), with a way out to a new tab. The block ends with one "Add to my
// calendar" button (subscribe to the same feed).
// The plain parts are app/utils/northwall-events.js.
export default defineBlock({
 type: 'northwall_events',
 label: 'Events calendar',
 description: 'Classes and closed days from Rock Gym Pro, as a list or a month, booked right on the page',
 category: 'dynamic',
 icon: 'events',
 owner: 'North Wall',
 loads: ['rock_gym_pro', 'google_calendar'],
 keywords: ['events', 'calendar', 'classes', 'clubs', 'schedule', 'rock gym pro', 'rgp', 'ical', 'closed', 'holidays'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  calendar: z.string().max(2000).default(''),
  closures: z.boolean().default(true),
  ahead: z.enum(['1', '3', '6']).default('3'),
  book_label: z.string().max(40).default(''),
  subscribe: z.boolean().default(true),
  subscribe_label: z.string().max(40).default(''),
  empty: z.string().max(200).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  {
   key: 'calendar',
   label: 'Rock Gym Pro calendar',
   widget: 'code',
   placeholder: 'https://app.rockgympro.com/b/widget/?a=calendar&widget_guid=…',
   help: 'Paste the calendar widget’s address, its iCal link or its embed code. Only Rock Gym Pro addresses are read. What you change in Rock Gym Pro shows here within 15 minutes.',
  },
  { key: 'closures', label: 'Show the days we’re closed', widget: 'switch', help: 'Events called “Gym closed” in Rock Gym Pro, in a strip over the list.' },
  {
   key: 'ahead',
   label: 'How far ahead',
   widget: 'buttons',
   options: [
    { label: '1 month', value: '1' },
    { label: '3 months', value: '3' },
    { label: '6 months', value: '6' },
   ],
   help: 'A class shows once its next session is this close, with all its dates.',
  },
  { key: 'book_label', label: 'Book button', widget: 'text', inline: true, placeholder: 'Book now', help: 'In the sheet a class opens. It opens that class’s Rock Gym Pro booking form over the page.' },
  { key: 'subscribe', label: '“Add to my calendar” button', widget: 'switch', help: 'Lets people follow the calendar in Apple Calendar, Google Calendar or Outlook.' },
  { key: 'subscribe_label', label: 'Its words', widget: 'text', inline: true, placeholder: 'Add to my calendar', when: { subscribe: true } },
  { key: 'empty', label: 'When nothing is on', widget: 'text', inline: true, placeholder: 'Nothing on the calendar right now.' },
 ],
 defaults: {
  tagline: 'From our booking calendar',
  headline: '',
  calendar: '',
  closures: true,
  ahead: '3',
  book_label: '',
  subscribe: true,
  subscribe_label: '',
  empty: '',
 },
 wys: { tagline: [], headline: [] },
});
