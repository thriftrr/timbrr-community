import { z } from 'zod';
import { defineBlock, richText, richTextSchema } from '../schema/define.js';
import { OWNER, WITHOUT, head, headFields, headShape, headWys, link, photoShape, seasonDefaults, seasonField, seasonShape, statusDefaults, statusField, statusShape, text, toneField, toneShape } from '../schema/lj.js';

// Plan your visit: a card with today's status (Open now, Off-season…), the
// week's hours drawn from the season with today marked, the season's dates,
// the address with a directions link, the phone, and a note on finding the
// gate; beside it a map of the farm (or a photo).
export default defineBlock({
 type: 'lj_visit',
 label: 'Lake Julian visit',
 description: 'Live open-now status, the week’s hours, season dates, address, phone and a map',
 category: 'dynamic',
 icon: 'visit',
 owner: OWNER,
 keywords: ['visit', 'hours', 'open now', 'map', 'directions', 'address', 'contact', 'season', 'lake julian'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  season: seasonShape,
  status: statusShape,
  season_label: text(80),
  address: text(160, '65 S Northwest Hwy, Cary, IL 60013'),
  directions_to: link('https://www.google.com/maps/dir/?api=1&destination=Lake+Julian+Trout+Farm,+65+S+Northwest+Hwy,+Cary,+IL+60013'),
  phone_label: text(30, '847-639-3734'),
  phone_to: link('tel:+18476393734'),
  note: richTextSchema.default(richText('')),
  side: z.enum(['map', 'photo']).default('map'),
  map_query: text(200, 'Lake Julian Trout Farm, 65 S Northwest Hwy, Cary, IL 60013'),
  photo: photoShape,
  tone: toneShape('soft'),
 }),
 fields: [
  ...headFields,
  seasonField,
  statusField,
  { key: 'season_label', label: 'Season line', widget: 'text', inline: true, help: 'Empty: worked out from the season’s dates (“Season: April 3 – September 26”).' },
  { key: 'address', label: 'Address', widget: 'text', inline: true },
  { key: 'directions_to', label: 'Directions link', widget: 'text', link: true },
  { key: 'phone_label', label: 'Phone', widget: 'text', inline: true },
  { key: 'phone_to', label: 'Phone link', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18476393734' },
  { key: 'note', label: 'Finding us', widget: 'html', inline: true },
  { key: 'side', label: 'Beside the card', widget: 'buttons', options: [{ label: 'Map', value: 'map' }, { label: 'Photo', value: 'photo' }] },
  { key: 'map_query', label: 'Map shows', widget: 'text', when: { side: 'map' }, help: 'What you’d type into Google Maps.' },
  { key: 'photo', label: 'Photo', widget: 'image', when: { side: 'photo' } },
  toneField,
 ],
 defaults: {
  ...head('Plan your visit', 'Just off Route 14', 'in Cary.'),
  season: seasonDefaults,
  status: statusDefaults,
  season_label: 'Season: first weekend in April to late September',
  address: '65 S Northwest Hwy, Cary, IL 60013',
  directions_to: 'https://www.google.com/maps/dir/?api=1&destination=Lake+Julian+Trout+Farm,+65+S+Northwest+Hwy,+Cary,+IL+60013',
  phone_label: '847-639-3734',
  phone_to: 'tel:+18476393734',
  note: richText('From the south: the first stoplight after the Fox River bridge. From the north: the last stoplight in Cary.'),
  side: 'map',
  map_query: 'Lake Julian Trout Farm, 65 S Northwest Hwy, Cary, IL 60013',
  photo: { src: '', alt: '' },
  tone: 'soft',
 },
 wys: { ...headWys, season_label: [], address: [], phone_label: [], note: ['bold', 'italic', 'link'] },
});
