import { z } from 'zod';
import { buttonSchema, defineBlock } from '../schema/define.js';
import { OWNER, WITHOUT, button, iconField, iconShape, link, photoShape, text, toneField, toneShape } from '../schema/lj.js';

// One or two invitation panels side by side: "Bring the whole crew" on
// spring water, "Forgot the worms? We didn't." in trout, each with a short
// list of what's on offer as icon chips and a button. One panel spreads the
// width with a tilted photo beside it.
const chip = (icon, label) => ({ icon, label });
const panel = (look, eyebrow, title, emphasis, body, chips, buttons) => ({ look, eyebrow, title, emphasis, body, chips, buttons, photo: { src: '', alt: '' } });

export default defineBlock({
 type: 'lj_panels',
 label: 'Lake Julian invitation panels',
 description: 'One or two big panels, each with a heading, icon chips and a button',
 category: 'cta',
 icon: 'cta',
 owner: OWNER,
 keywords: ['cta', 'call to action', 'panels', 'groups', 'bait shop', 'band', 'invitation', 'lake julian'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({
  panels: z
   .array(
    z.object({
     look: z.enum(['spring', 'trout', 'paper']).default('spring'),
     eyebrow: text(60),
     title: text(80),
     emphasis: text(60),
     body: text(320),
     chips: z.array(z.object({ icon: iconShape('check'), label: text(40) })).max(6).default([]),
     buttons: z.array(buttonSchema).max(2).default([]),
     photo: photoShape,
    }),
   )
   .min(1)
   .max(2)
   .default([]),
  tone: toneShape('paper'),
 }),
 fields: [
  {
   key: 'panels',
   label: 'Panels',
   widget: 'items',
   itemLabel: 'title',
   max: 2,
   subfields: [
    { key: 'look', label: 'Look', widget: 'buttons', options: [{ label: 'Spring water', value: 'spring' }, { label: 'Trout', value: 'trout' }, { label: 'Paper', value: 'paper' }] },
    { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'emphasis', label: 'Title, italic ending', widget: 'text', inline: true },
    { key: 'body', label: 'Words', widget: 'textarea', inline: true },
    { key: 'chips', label: 'Chips', widget: 'items', itemLabel: 'label', max: 6, subfields: [iconField(), { key: 'label', label: 'Words', widget: 'text', inline: true }] },
    { key: 'buttons', label: 'Buttons', widget: 'items', itemLabel: 'label', max: 2, subfields: [{ key: 'label', label: 'Label', widget: 'text', inline: true }, { key: 'to', label: 'Link', widget: 'text', link: true }, { key: 'style', label: 'Style', widget: 'buttons', options: [{ label: 'Main', value: 'solid' }, { label: 'Outline', value: 'outline' }, { label: 'Text link', value: 'text' }] }] },
    { key: 'photo', label: 'Photo', widget: 'image', help: 'Shown only when there is one panel.' },
   ],
  },
  toneField,
 ],
 defaults: {
  panels: [
   panel('spring', 'Groups & field trips', 'Bring the', 'whole crew.', 'Birthday parties, scout troops, school field trips, church groups and company outings have been coming here for generations. Book the private group pond for 10 or more.', [chip('cake', 'Birthday parties'), chip('bus', 'Field trips'), chip('people', 'Scouts & churches'), chip('star', 'Company outings')], [button('Plan a group visit', '/groups')]),
   panel('trout', 'The bait shop', 'Forgot the worms?', 'We didn’t.', 'Live bait, tackle, rental poles and cane poles for the little ones, right by the water. Come empty-handed; leave with supper.', [chip('worm', 'Live bait'), chip('hook', 'Tackle'), chip('pole', 'Rental poles')], [button('What’s in the shop', '/ponds', 'outline')]),
  ],
  tone: 'paper',
 },
 wys: { 'panels.*.eyebrow': [], 'panels.*.title': [], 'panels.*.emphasis': [], 'panels.*.body': [], 'panels.*.chips.*.label': [] },
});
