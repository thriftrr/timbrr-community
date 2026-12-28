import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, iconField, iconShape, text, toneField, toneShape } from '../schema/lj.js';

// At a glance: three to five facts on one card, each an icon, a big word or
// number and what it means ("1937 · Founded by Julian Dvorak"). "Tuck under
// the block above" lifts the card up over the hero's foot so it floats
// between the two.
const fact = (icon, value, label) => ({ icon, value, label });

export default defineBlock({
 type: 'lj_facts',
 label: 'Lake Julian facts',
 description: 'At a glance: a card of three to five facts, each with an icon',
 category: 'common',
 icon: 'stats',
 owner: OWNER,
 keywords: ['facts', 'stats', 'numbers', 'at a glance', 'strip', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  items: z.array(z.object({ icon: iconShape('check'), value: text(30), label: text(80) })).max(5).default([]),
  tuck: z.boolean().default(true),
  tone: toneShape('paper'),
 }),
 fields: [
  { key: 'items', label: 'Facts', widget: 'items', itemLabel: 'value', max: 5, subfields: [iconField(), { key: 'value', label: 'Big words', widget: 'text', inline: true }, { key: 'label', label: 'What it means', widget: 'text', inline: true }] },
  { key: 'tuck', label: 'Tuck under the block above', widget: 'switch', help: 'The card rises over the foot of the block above it.' },
  toneField,
 ],
 defaults: {
  items: [fact('calendar', '1937', 'Founded by Julian Dvorak'), fact('license', 'No license', 'Private, spring-fed water'), fact('scale', 'Per pound', 'Pay only for what you keep'), fact('clock', 'Thu–Sun', '8 AM – 4 PM in season')],
  tuck: true,
  tone: 'paper',
 },
 wys: { 'items.*.value': [], 'items.*.label': [] },
});
