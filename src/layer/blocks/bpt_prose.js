import { z } from 'zod';
import { defineBlock, headlineField, taglineField } from '../schema/define.js';

// Bar Pool Tables: a few paragraphs of plain words, set from the page's left
// line like every other bpt block: the About page's story. An optional
// section head (sights, a small line, a heading with its italic phrase), then
// the words at a readable measure. A blank line starts a paragraph.
export default defineBlock({
 type: 'bpt_prose',
 label: 'Story',
 description: 'A few paragraphs of plain words, set from the left at a readable measure',
 category: 'content',
 icon: 'text',
 owner: 'Bar Pool Tables',
 inside: true,
 keywords: ['story', 'prose', 'paragraphs', 'text', 'words', 'about', 'bar pool tables'],
 without: ['look_text', 'look_align'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(120).default(''),
  // The headline's last phrase, set in the italic. Empty: the headline alone.
  headline_em: z.string().max(120).default(''),
  body: z.string().max(4000).default(''),
  more_label: z.string().max(60).default(''),
  more_to: z.string().max(2000).default(''),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'headline_em', label: 'Headline, in italic', widget: 'text', inline: true, help: 'The headline’s last phrase, set in the italic. Leave it empty for none.' },
  { key: 'body', label: 'Words', widget: 'textarea', inline: true, ai: 'generate', help: 'A blank line starts a new paragraph.' },
  { key: 'more_label', label: 'Link at the end', widget: 'text', inline: true, placeholder: 'Read the reviews' },
  { key: 'more_to', label: 'Where it goes', widget: 'text', link: true, placeholder: '/reviews' },
 ],
 defaults: {
  tagline: '',
  headline: '',
  headline_em: '',
  body: 'We take coin-operated bar tables apart in our shop and rebuild them with new cloth, rails and locks. Then our crew delivers them and sets them up.\n\nThey are real Valley, Dynamo and Great American tables. One customer called the Valley tables bulletproof.\n\nRandy answers the phone and works out the deal. Sam, Antonio, Simeon and Wesley are the names customers mention most.',
  more_label: '',
  more_to: '',
 },
 wys: { tagline: [], headline: [], headline_em: [], body: [], more_label: [] },
});
