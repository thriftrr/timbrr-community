import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, text, toneField, toneShape } from '../schema/orchard.js';

// The weekly bulletins (from the old site's Calendar/Bulletins page): a
// section head, this week's bulletin large, and the ones before it as a tidy
// list, newest first, each opening its PDF. From the Bulletins collection (a
// date and a file each), or typed here: the newest goes first in the list.
export default defineBlock({
 type: 'orchard_bulletins',
 label: 'Orchard bulletins',
 description: 'This week’s bulletin and the ones before it, from the Bulletins collection or typed here',
 category: 'dynamic',
 icon: 'list',
 owner: 'The Orchard Church',
 keywords: ['bulletin', 'newsletter', 'pdf', 'weekly', 'files'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  tone: toneShape,
  from: z.enum(['collection', 'own']).default('collection'),
  source: collectionSourceSchema,
  items: z.array(z.object({ label: text(60), to: z.string().max(2000).default('') })).max(30).default([]),
  open_label: text(40),
  empty: text(160),
 }),
 fields: [
  ...headFields,
  toneField,
  { key: 'from', label: 'Bulletins come from', widget: 'buttons', options: [{ label: 'The Bulletins collection', value: 'collection' }, { label: 'Typed here', value: 'own' }] },
  { key: 'source', label: 'Bulletins from', widget: 'collection', when: { from: 'collection' } },
  { key: 'items', label: 'Bulletins, newest first', widget: 'items', itemLabel: 'label', max: 30, when: { from: 'own' }, subfields: [
   { key: 'label', label: 'Date', widget: 'text', inline: true, placeholder: 'December 20, 2026' },
   { key: 'to', label: 'The PDF', widget: 'text', link: true, help: 'A PDF from Media, or its address.' },
  ] },
  { key: 'open_label', label: 'Open link words', widget: 'text', inline: true },
  { key: 'empty', label: 'When there are none', widget: 'text', inline: true },
 ],
 defaults: {
  eyebrow: 'Bulletins',
  title: 'This week',
  emphasis: 'at The Orchard',
  lead: 'Announcements, prayer needs and what’s coming up, as handed out on Sunday.',
  tone: 'surface',
  from: 'collection',
  source: { collection: 'bulletins', sort: 'date', dir: 'desc', limit: 13 },
  items: [],
  open_label: 'Open the bulletin',
  empty: 'The latest bulletin will be here on Sunday.',
 },
 wys: { ...headWys, open_label: [], empty: [], 'items.label': [] },
});
