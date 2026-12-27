import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, text, toneField, toneShape } from '../schema/orchard.js';

// A verse band (Doop "Verse" molecule, the memory verse on Home): a small
// label at the left ("December memory verse") and the verse large in
// Fraunces italic with its reference.
export default defineBlock({
 type: 'orchard_verse',
 label: 'Orchard verse',
 description: 'A Bible verse, large, with its reference and a small label',
 category: 'content',
 icon: 'quote',
 owner: 'The Orchard Church',
 keywords: ['verse', 'scripture', 'quote', 'memory verse', 'bible'],
 without: WITHOUT,
 schema: z.object({ label: text(60), quote: text(600), ref: text(60), tone: toneShape.default('sage') }),
 fields: [
  { key: 'label', label: 'Label', widget: 'text', inline: true },
  { key: 'quote', label: 'Verse', widget: 'textarea', inline: true },
  { key: 'ref', label: 'Reference', widget: 'text', inline: true },
  toneField,
 ],
 defaults: {
  label: 'December memory verse',
  quote: '“For to us a child is born, to us a son is given; and the government shall be upon his shoulder, and his name shall be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.”',
  ref: 'Isaiah 9:6',
  tone: 'sage',
 },
 wys: { label: [], quote: [], ref: [] },
});
