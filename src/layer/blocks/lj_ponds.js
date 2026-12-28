import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, edgeField, edgeShape, head, headFields, headShape, headWys, link, photo, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// The ponds: one card each, a photo with a paper catch tag tied to its corner
// ("Most popular · Walk-up"), the pond's name, a few words, and its specs as
// dotted rows (fish, average size, how to fish it), with a link along the foot.
const spec = (label, value) => ({ label, value });
const pond = (tag, title, body, specs, image, to, more = 'See the ponds') => ({ tag, title, body: richText(body), specs, photo: image, more, to });

export default defineBlock({
 type: 'lj_ponds',
 label: 'Lake Julian ponds',
 description: 'One card per pond: photo, catch tag, words and dotted spec rows',
 category: 'common',
 icon: 'cards',
 owner: OWNER,
 keywords: ['ponds', 'cards', 'lake', 'water', 'fishing', 'specs', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  items: z
   .array(
    z.object({
     tag: text(40),
     title: text(60),
     body: richTextSchema.default(richText('')),
     specs: z.array(z.object({ label: text(30), value: text(40) })).max(4).default([]),
     photo: photoShape,
     more: text(40),
     to: link(''),
    }),
   )
   .max(4)
   .default([]),
  tone: toneShape('soft'),
  edge: edgeShape,
 }),
 fields: [
  ...headFields,
  {
   key: 'items',
   label: 'Ponds',
   widget: 'items',
   itemLabel: 'title',
   max: 4,
   subfields: [
    { key: 'photo', label: 'Photo', widget: 'image' },
    { key: 'tag', label: 'Tag on the photo', widget: 'text', inline: true },
    { key: 'title', label: 'Name', widget: 'text', inline: true },
    { key: 'body', label: 'Words', widget: 'html', inline: true },
    { key: 'specs', label: 'Specs', widget: 'items', itemLabel: 'label', max: 4, subfields: [{ key: 'label', label: 'Label', widget: 'text', inline: true }, { key: 'value', label: 'Value', widget: 'text', inline: true }] },
    { key: 'more', label: 'Link words', widget: 'text', inline: true },
    { key: 'to', label: 'Link', widget: 'text', link: true },
   ],
  },
  toneField,
  edgeField,
 ],
 defaults: {
  ...head('Fishing & Ponds', 'Pick', 'your water.', 'Crystal-clear springs feed every pond on the farm. Stocked, clear and ready.'),
  items: [
   pond('Most popular · Walk-up', 'Main Catching Pond', 'Fully stocked with farm-raised trout. Ideal for families and first-timers.', [spec('Fish', 'Rainbow trout'), spec('Average', '¾ lb, some trophies'), spec('Booking', 'Just walk up')], photo('', 'Families fishing around the main catching pond'), '/ponds'),
   pond('Members · Trophy fish', 'The Big Lake', 'Deeper, colder spring-fed water. Fewer fish, bigger stories. Shore fishing only.', [spec('Fish', 'Trout, catfish, bass'), spec('Size', 'Trophy'), spec('Booking', 'Members')], photo('', 'An angler holding up two largemouth bass'), '/ponds'),
   pond('By reservation · 10+', 'Private Group Pond', 'Your own stretch of water for parties, scout troops, company outings and field trips.', [spec('Group size', '10 or more'), spec('Booking', 'Ahead of time')], photo('', 'A big family group fishing together'), '/groups', 'Plan a group visit'),
  ],
  tone: 'soft',
  edge: 'none',
 },
 wys: { ...headWys, 'items.*.tag': [], 'items.*.title': [], 'items.*.body': ['bold', 'italic', 'link'], 'items.*.specs.*.label': [], 'items.*.specs.*.value': [], 'items.*.more': [] },
});
