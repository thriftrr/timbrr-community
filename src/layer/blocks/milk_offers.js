import { z } from 'zod';
import { defineBlock, imageSchema } from '../schema/define.js';
import { MILK_ART_KINDS, MILK_ART_TONES } from '../app/utils/milk-art.js';

// MILK (LUCI): "Three ways in", the home page's sideways scroller of big
// offer panels (Doop "Offer panel"): a picture filling each one, a counter,
// the offer in huge caps, a line and a paper "Click here" button. Square
// arrows beside the heading step through them; on a phone they're swiped,
// with a dash and dots under them.
const ART_KINDS = MILK_ART_KINDS.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }));
const ART_TONES = [
 { label: 'Dark', value: 'wall' },
 { label: 'Paper', value: 'paper' },
 { label: 'Red', value: 'red' },
];
const offer = (fields) => ({ title: '', text: '', button_label: 'Click here', to: '', image: { src: '', alt: '' }, art_kind: 'studio', art_tone: 'wall', art_caption: '', art_caption_short: '', text_phone: '', art_print: '', ...fields });

export default defineBlock({
 type: 'milk_offers',
 label: 'Offer scroller',
 description: 'Big panels side by side, one per thing on offer, each with a button',
 category: 'common',
 icon: 'carousel',
 owner: 'MILK',
 has_items: true,
 keywords: ['offers', 'services', 'carousel', 'slider', 'scroller', 'panels', 'three ways in', 'what i do'],
 schema: z.object({
  eyebrow: z.string().max(80).default(''),
  title: z.string().max(120).default(''),
  wall: z.boolean().default(false),
  offers: z
   .array(
    z.object({
     title: z.string().max(80).default(''),
     text: z.string().max(200).default(''),
     text_phone: z.string().max(200).default(''),
     button_label: z.string().max(40).default('Click here'),
     to: z.string().max(2000).default(''),
     image: imageSchema.default({ src: '', alt: '' }),
     art_kind: z.enum(MILK_ART_KINDS).default('studio'),
     art_tone: z.enum(MILK_ART_TONES).default('wall'),
     art_caption: z.string().max(120).default(''),
     art_caption_short: z.string().max(120).default(''),
     art_print: z.string().max(40).default(''),
    }),
   )
   .max(8)
   .default([]),
 }),
 fields: [
  { key: 'eyebrow', label: 'Eyebrow', widget: 'text', inline: true, placeholder: 'What I do' },
  { key: 'title', label: 'Title', widget: 'text', inline: true, placeholder: 'Three ways in' },
  {
   key: 'offers',
   label: 'Panels',
   widget: 'items',
   itemLabel: 'title',
   max: 8,
   subfields: [
    { key: 'title', label: 'Offer', widget: 'text', inline: true },
    { key: 'text', label: 'Line', widget: 'text', inline: true },
    { key: 'text_phone', label: 'Line on phones', widget: 'text', inline: true, help: 'Shorter words for small screens. Empty: the line above.' },
    { key: 'button_label', label: 'Button', widget: 'text', inline: true, placeholder: 'Click here' },
    { key: 'to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/studio' },
    { key: 'image', label: 'Picture', widget: 'image', help: 'Fills the panel. Empty: the drawn stand-in below.' },
    { key: 'art_kind', label: 'Stand-in drawing', widget: 'select', options: ART_KINDS, when: { image: { filled: false } } },
    { key: 'art_tone', label: 'Stand-in ground', widget: 'buttons', options: ART_TONES, when: { image: { filled: false } } },
    { key: 'art_caption', label: 'Stand-in caption', widget: 'text', when: { image: { filled: false } } },
    { key: 'art_caption_short', label: 'Stand-in caption on phones', widget: 'text', when: { image: { filled: false } }, help: 'Shorter words for small screens. Empty: the caption above.' },
    { key: 'art_print', label: 'Words on the garment', widget: 'text', when: { image: { filled: false } } },
   ],
  },
  { key: 'wall', label: 'Background art in the gutters', widget: 'switch', help: 'The painted side strips, on wide screens.' },
 ],
 defaults: {
  eyebrow: 'What I do',
  title: 'Three ways in',
  wall: true,
  offers: [
   offer({ title: 'Music production services', text: 'Recording, mixing, mastering, and beats made around your sound.', to: '/studio', art_kind: 'studio', art_tone: 'wall', art_caption: 'PHOTO · Micah at the desk, mid-session' }),
   offer({ title: 'Physical merchandise', text: 'Tees, hoodies, stickers, and one-off pieces painted by hand.', to: '/wear', art_kind: 'hoodie', art_tone: 'red', art_caption: 'PHOTO · hoodie on a hanger, wall behind', art_print: 'LUCI' }),
   offer({ title: 'Original artwork and prints', text: 'Paintings off the wall, and prints made to order.', to: '/art', art_kind: 'face', art_tone: 'wall', art_caption: 'PHOTO · a painting, close up' }),
  ],
 },
 wys: { eyebrow: [], title: [], 'offers.*.title': [], 'offers.*.text': [], 'offers.*.text_phone': [], 'offers.*.button_label': [] },
});
