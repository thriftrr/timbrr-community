import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField, taglineField } from '../schema/define.js';

// North Wall's programs, as a timetable you scan down (`look` rows) or a grid
// of cards 3 or 4 across (`look` cards, `columns`; deals go last as a band).
// In rows: one ruled row per
// program (a picture, its ages, its name and a sentence, when it runs with the
// next session under it, and one price line), the whole row a link to the
// program's page. Chips over the list narrow it to who's climbing (Kids,
// Teens, Adults: the collection's Audience values, each with a count); they
// are plain links (?who=kids), so they work with scripts off. An entry marked
// "It's a deal" draws as a slim band with no link, among the rows.
//
// It reads the `programs` collection's own fields by key (app/utils/
// northwall-programs.js): featured_image, summary, audience, ages_from,
// ages_to, when, price_line, is_deal, sessions and sort. Empty ones draw
// nothing, so a program with no price shows no price.
export default defineBlock({
 type: 'northwall_program_index',
 label: 'Program index',
 description: 'Every program as a row with ages, when and price, narrowed by who’s climbing',
 category: 'dynamic',
 icon: 'list',
 owner: 'North Wall',
 keywords: ['programs', 'classes', 'clubs', 'camps', 'timetable', 'schedule', 'list', 'filter', 'audience', 'kids', 'collection'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  source: collectionSourceSchema,
  chips: z.boolean().default(true),
  all_label: z.string().max(30).default('All'),
  counts: z.boolean().default(true),
  empty: z.string().max(160).default(''),
  look: z.enum(['rows', 'cards']).default('rows'),
  columns: z.enum(['3', '4']).default('3'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'source', label: 'Programs from', widget: 'collection', help: 'The Programs collection, in its Order. Up to 50.' },
  { key: 'chips', label: 'Who’s climbing chips', widget: 'switch', help: 'Buttons over the list that narrow it by the Audience field.' },
  { key: 'all_label', label: 'First chip', widget: 'text', inline: true, placeholder: 'All', when: { chips: true } },
  { key: 'counts', label: 'Show counts on the chips', widget: 'switch', when: { chips: true } },
  { key: 'empty', label: 'When a chip leaves nothing', widget: 'text', inline: true, placeholder: 'Nothing for this group right now.' },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Rows', value: 'rows' },
    { label: 'Cards', value: 'cards' },
   ],
   help: 'Rows: one program a line. Cards: a grid, picture on top.',
  },
  {
   key: 'columns',
   label: 'Cards across',
   widget: 'buttons',
   options: [
    { label: '3', value: '3' },
    { label: '4', value: '4' },
   ],
   help: 'On a wide screen; fewer on smaller ones, one on a phone.',
   when: { look: 'cards' },
  },
 ],
 defaults: {
  tagline: 'Clubs, camps, classes & more',
  headline: 'Who’s climbing?',
  source: { collection: 'programs', sort: 'sort', dir: 'asc', limit: 50 },
  chips: true,
  all_label: 'All',
  counts: true,
  empty: 'Nothing for this group right now.',
  look: 'rows',
  columns: '3',
 },
});
