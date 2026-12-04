import { z } from 'zod';
import { collectionSourceSchema, defineBlock, headlineField } from '../schema/define.js';

// One North Wall program's dates and prices, read from its entry in the
// `programs` collection: the sessions still to come (ended ones drop off by
// themselves; when every one has ended it says new dates are coming), the
// price table, a "Run with" line for a partner, and the program's one button
// (its Button label and link; none when they're empty). It goes in the
// Program page template, where `program` is the token {slug} and the studio
// fills in each entry's own; on any other page, type a program's slug.
// Fields read by key: sessions, prices, partner, cta_label, cta_link
// (app/utils/northwall-programs.js).
export default defineBlock({
 type: 'northwall_program_schedule',
 label: 'Program dates & prices',
 description: 'A program’s upcoming sessions, its prices and its one button, from the Programs collection',
 category: 'dynamic',
 icon: 'calendar',
 owner: 'North Wall',
 keywords: ['program', 'sessions', 'dates', 'schedule', 'prices', 'pricing', 'register', 'collection', 'entry'],
 schema: z.object({
  headline: z.string().max(160).default(''),
  program: z.string().max(200).default('{slug}'),
  source: collectionSourceSchema,
  sessions_label: z.string().max(40).default('Sessions'),
  prices_label: z.string().max(40).default('Prices'),
  partner_label: z.string().max(40).default('Run with'),
 }),
 fields: [
  headlineField,
  { key: 'program', label: 'Program', widget: 'text', inline: false, placeholder: '{slug}', help: 'In the Program page template keep {slug}. Elsewhere, type a program’s slug, like bouldering-league.' },
  { key: 'source', label: 'Programs from', widget: 'collection', help: 'The Programs collection.' },
  { key: 'sessions_label', label: 'Sessions heading', widget: 'text', inline: true },
  { key: 'prices_label', label: 'Prices heading', widget: 'text', inline: true },
  { key: 'partner_label', label: 'Partner line starts', widget: 'text', inline: true, placeholder: 'Run with' },
 ],
 defaults: {
  headline: '',
  program: '{slug}',
  source: { collection: 'programs', sort: 'sort', dir: 'asc', limit: 50 },
  sessions_label: 'Sessions',
  prices_label: 'Prices',
  partner_label: 'Run with',
 },
});
