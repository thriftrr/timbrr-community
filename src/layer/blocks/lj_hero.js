import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, button, buttonsField, buttonsShape, edgeField, edgeShape, iconField, iconShape, photo, photoShape, text } from '../schema/lj.js';

// The opener: a big photo of the water with the words over it, held to the
// site's measure (never running edge to edge), a soft shade behind them, two
// buttons, a row of "good to know" chips and a handwritten caption on the
// photo. "Split" sets the words beside a framed photo instead. A water line
// can run along its foot into the next section.
const chip = (icon, label) => ({ icon, label });

export default defineBlock({
 type: 'lj_hero',
 label: 'Lake Julian hero',
 description: 'The opener: a big photo with the headline, buttons and good-to-know chips held to the page',
 category: 'common',
 icon: 'hero',
 owner: OWNER,
 keywords: ['hero', 'opener', 'home', 'banner', 'photo', 'headline', 'lake julian'],
 without: WITHOUT,
 schema: z.object({
  layout: z.enum(['photo', 'split']).default('photo'),
  height: z.enum(['tall', 'medium']).default('tall'),
  eyebrow: text(80),
  title: text(80),
  emphasis: text(80),
  lead: text(320),
  buttons: buttonsShape,
  chips: z.array(z.object({ icon: iconShape('check'), label: text(40) })).max(4).default([]),
  photo: photoShape,
  caption: text(90),
  edge: edgeShape,
 }),
 fields: [
  { key: 'layout', label: 'Layout', widget: 'buttons', options: [{ label: 'Over the photo', value: 'photo' }, { label: 'Beside the photo', value: 'split' }] },
  { key: 'height', label: 'Height', widget: 'buttons', options: [{ label: 'Tall', value: 'tall' }, { label: 'Medium', value: 'medium' }], when: { layout: 'photo' } },
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
  { key: 'title', label: 'Headline, first line', widget: 'text', inline: true },
  { key: 'emphasis', label: 'Headline, italic line', widget: 'text', inline: true, help: 'The second line, in italic.' },
  { key: 'lead', label: 'Intro', widget: 'textarea', inline: true },
  buttonsField(),
  { key: 'chips', label: 'Good to know', widget: 'items', itemLabel: 'label', max: 4, subfields: [iconField(), { key: 'label', label: 'Words', widget: 'text', inline: true }] },
  { key: 'photo', label: 'Photo', widget: 'image' },
  { key: 'caption', label: 'Handwritten caption', widget: 'text', inline: true, help: 'A line in the corner of the photo. Optional.' },
  edgeField,
 ],
 defaults: {
  layout: 'photo',
  height: 'tall',
  eyebrow: 'Cary, Illinois · Family-run since 1937',
  title: 'Spring-fed waters.',
  emphasis: 'Timeless memories.',
  lead: 'No license. No rush. Just you, the water, and the catch of the day, the way families have fished here for nearly ninety years.',
  buttons: [button('Plan your visit', '/contact'), button('Read our story', '/our-story', 'outline')],
  chips: [chip('license', 'No license needed'), chip('pole', 'Rental poles & bait'), chip('scale', 'Pay by the pound')],
  photo: photo('', 'Families fishing along the shady bank of the main pond'),
  caption: 'The main pond, decades ago',
  edge: 'none',
 },
 wys: { eyebrow: [], title: [], emphasis: [], lead: [], 'chips.*.label': [], caption: [] },
});
