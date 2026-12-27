import { z } from 'zod';
import { collectionSourceSchema, defineBlock } from '../schema/define.js';
import { WITHOUT, headFields, headShape, headWys, photoShape, text, toneField, toneShape } from '../schema/orchard.js';

// The people who lead (Doop "Person" molecule, "Meet our team"): a section
// head, then everyone in order. People with a photo are portrait cards, four
// across; people without one are rows of a name and a role underneath, so
// nobody gets a grey box. They come from the Team collection, or are typed
// here (until the site has Collections on).
export default defineBlock({
 type: 'orchard_people',
 label: 'Orchard team',
 description: 'The team: portrait cards, then names and roles, from the Team collection or typed here',
 category: 'dynamic',
 icon: 'team',
 owner: 'The Orchard Church',
 keywords: ['team', 'staff', 'leadership', 'pastors', 'elders', 'people'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  ...headShape,
  tone: toneShape,
  from: z.enum(['collection', 'own']).default('collection'),
  source: collectionSourceSchema,
  role_field: z.string().max(40).default('role'),
  people: z.array(z.object({ photo: photoShape, name: text(80), role: text(80), to: z.string().max(2000).default('') })).max(30).default([]),
 }),
 fields: [
  ...headFields,
  toneField,
  { key: 'from', label: 'People come from', widget: 'buttons', options: [{ label: 'The Team collection', value: 'collection' }, { label: 'Typed here', value: 'own' }] },
  { key: 'source', label: 'People from', widget: 'collection', when: { from: 'collection' } },
  { key: 'role_field', label: 'Role from the field', widget: 'text', help: 'The key of the field with their role.', when: { from: 'collection' } },
  { key: 'people', label: 'People', widget: 'items', itemLabel: 'name', max: 30, when: { from: 'own' }, subfields: [
   { key: 'photo', label: 'Photo (optional)', widget: 'image' },
   { key: 'name', label: 'Name', widget: 'text', inline: true },
   { key: 'role', label: 'Role', widget: 'text', inline: true },
   { key: 'to', label: 'Link (optional)', widget: 'text', link: true },
  ] },
 ],
 defaults: {
  eyebrow: 'Leadership',
  title: 'Meet our',
  emphasis: 'team',
  lead: 'We’re truly thankful for the gifted servants who give of themselves at The Orchard.',
  tone: 'ground',
  from: 'collection',
  source: { collection: 'team', sort: 'order', dir: 'asc', limit: 24 },
  role_field: 'role',
  people: [],
 },
 wys: { ...headWys, 'people.name': [], 'people.role': [] },
});
