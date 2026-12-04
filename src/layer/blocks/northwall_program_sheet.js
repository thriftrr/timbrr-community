import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';

// One North Wall program as the live site draws it: a light-grey sheet with a
// dark offset shadow on a North Wall blue band, under the ridge. The
// program's own story (its Page builder field, `body`) runs down the left,
// left-aligned; a blue fact card sits on the right and stays in view while
// you read: the price line big, then any price rows, ages (or who it's for),
// when, the next session, who it's run with, and the program's one button.
// A program with more than one session to come lists them, dated, over the
// story. Anything an entry leaves empty draws nothing: no price, no
// sessions, no button.
//
// It goes in the Program page template after the Video hero and the ridge,
// with `program` the token {slug} (the studio fills in each entry's own).
// The template's story slot then names another Page builder field (the
// sheet draws `body` itself), so the story isn't drawn twice. Fields read by
// key: app/utils/northwall-programs.js. It takes the place of
// northwall_program_schedule on program pages.
export default defineBlock({
 type: 'northwall_program_sheet',
 label: 'Program sheet',
 description: 'A program’s story on the North Wall sheet, with a fact card: price, ages, when, next session and its button',
 category: 'dynamic',
 icon: 'layout',
 owner: 'North Wall',
 keywords: ['program', 'sheet', 'fact card', 'sessions', 'prices', 'register', 'story', 'collection', 'entry', 'template'],
 schema: z.object({
  program: z.string().max(200).default('{slug}'),
  source: collectionSourceSchema,
  ages_label: z.string().max(30).default('Ages'),
  who_label: z.string().max(30).default('Who'),
  when_label: z.string().max(30).default('When'),
  next_label: z.string().max(30).default('Next session'),
  sessions_label: z.string().max(30).default('Sessions'),
  partner_label: z.string().max(30).default('Run with'),
 }),
 fields: [
  { key: 'program', label: 'Program', widget: 'text', placeholder: '{slug}', help: 'In the Program page template keep {slug}. Elsewhere, type a program’s slug, like bouldering-league.' },
  { key: 'source', label: 'Programs from', widget: 'collection', help: 'The Programs collection.' },
  { key: 'ages_label', label: 'Ages label', widget: 'text', inline: true },
  { key: 'who_label', label: 'Who label', widget: 'text', inline: true, help: 'Shown instead of Ages when a program has no ages.' },
  { key: 'when_label', label: 'When label', widget: 'text', inline: true },
  { key: 'next_label', label: 'Next session label', widget: 'text', inline: true },
  { key: 'sessions_label', label: 'Sessions heading', widget: 'text', inline: true },
  { key: 'partner_label', label: 'Partner label', widget: 'text', inline: true },
 ],
 defaults: {
  program: '{slug}',
  source: { collection: 'programs', sort: 'sort', dir: 'asc', limit: 50 },
  ages_label: 'Ages',
  who_label: 'Who',
  when_label: 'When',
  next_label: 'Next session',
  sessions_label: 'Sessions',
  partner_label: 'Run with',
  background: 'page',
  spacing: 'tight',
 },
});
