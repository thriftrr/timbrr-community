import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Jon Knoll: the hyper page. A whole page in one block, Jon's own site
// (jonknoll.dev). Stillness first: brutalist paper, black, a strict grid
// and a lot of nothing, with one small Memphis accent per section. One 4D
// object, a tesseract drawn with three.js, sits fixed beside the words; the
// page's scroll IS one clean rotation through the fourth dimension (in the
// YW or ZW plane, edges always straight), so it turns only while you move
// and stops when you stop. A still 24px frame holds it all.
//
// One block per page, alone: it fixes its frame and the object to the
// window. On the studio's canvas the frame and the object stay in the
// block instead, so the words can be typed into.
const text = (max, value) => z.string().max(max).default(value);

export default defineBlock({
 type: 'jk_hyper',
 label: 'Hyper page (Jon Knoll)',
 description: 'The whole page: a greeting, the blog, three projects and a short bio, beside one 4D object that turns as you scroll',
 category: 'common',
 icon: 'hero',
 owner: 'Jon Knoll',
 // Its own faces (Black Ops One, Instrument Serif, Space Mono) come from Google Fonts.
 loads: ['google_fonts'],
 keywords: ['jon knoll', 'memphis', 'brutalist', 'three', '4d', 'tesseract', 'portfolio', 'personal'],
 // Its own ground, room and lines: every section is a full window.
 without: ['background', 'look_text', 'look_width', 'look_align', 'above', 'below', 'divider'],
 schema: z.object({
  frame_left: text(60, 'Jon Knoll'),
  frame_right: text(60, 'Web developer · Est. 2016'),
  turn: z.enum(['yw', 'zw']).default('yw'),
  hero_label: text(60, '01 · Hello'),
  hero_hello: text(10, 'Hello'),
  hero_name: text(60, "I'm Jon Knoll."),
  hero_lede: text(160, 'I build things for the web. Some of them behave.'),
  hero_hint: text(60, 'Scroll ↓  the object turns with you'),
  blog_label: text(60, '02 · The blog'),
  blog_line1: text(30, 'I write'),
  blog_line2: text(30, 'things'),
  blog_line3: text(30, 'down.'),
  blog_note: text(240, 'Notes, mistakes, and things I figured out the hard way. Latest: “WebRTC in production: the parts the demos skip.”'),
  blog_button: text(40, 'Read the blog →'),
  blog_to: text(2000, '/blog'),
  work_label: text(60, '03 · Selected work'),
  work_title: text(30, 'Work.'),
  items: z
   .array(
    z.object({
     kicker: text(40, ''),
     title: text(40, ''),
     line: text(120, ''),
     to: text(2000, ''),
    }),
   )
   .max(3)
   .default([]),
  work_link: text(20, 'Look →'),
  bio_label: text(60, '04 · About'),
  bio_title: text(30, 'About me.'),
  bio_p1: text(400, 'A self-taught developer from the Midwest. Ten years building for the web: sites on tight deadlines, interactive work at a studio, leading a team of eight.'),
  bio_p2: text(200, 'Currently a Senior Full Stack Engineer at Blank Metal.'),
  bio_tags: z.array(z.string().max(30)).max(8).default([]),
  bio_button: text(40, 'Say hello →'),
  bio_to: text(2000, ''),
  links: z
   .array(z.object({ label: text(30, ''), to: text(2000, '') }))
   .max(3)
   .default([]),
  portrait_label: text(30, 'Portrait soon'),
  foot_left: text(80, '© 2026 Jon Knoll'),
  foot_right: text(80, 'Built by hand · no raster images'),
 }),
 fields: [
  { key: 'frame_left', label: 'Frame, top left', widget: 'text' },
  { key: 'frame_right', label: 'Frame, top right', widget: 'text' },
  { key: 'turn', label: 'The object turns through', widget: 'select', options: [{ label: 'YW: its top and bottom pass through each other', value: 'yw' }, { label: 'ZW: its front and back pass through each other', value: 'zw' }] },
  { section: '01 · Hello', key: 'hero_label', label: 'Label', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_hello', label: 'Greeting', widget: 'text', help: 'The giant word. A pink square follows it.' },
  { section: '01 · Hello', key: 'hero_name', label: 'Name line', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_lede', label: 'Line', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_hint', label: 'Scroll hint', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_label', label: 'Label', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line1', label: 'Headline, line 1', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line2', label: 'Headline, line 2 (yellow bar)', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line3', label: 'Headline, line 3', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_note', label: 'Note', widget: 'textarea', inline: true },
  { section: '02 · The blog', key: 'blog_button', label: 'Button', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/blog' },
  { section: '03 · Selected work', key: 'work_label', label: 'Label', widget: 'text', inline: true },
  { section: '03 · Selected work', key: 'work_title', label: 'Headline', widget: 'text', inline: true },
  {
   section: '03 · Selected work',
   key: 'items',
   label: 'Projects',
   widget: 'items',
   itemLabel: 'title',
   max: 3,
   subfields: [
    { key: 'kicker', label: 'Kicker', widget: 'text', inline: true, placeholder: 'Docs · at Mess' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'line', label: 'One line', widget: 'text', inline: true },
    { key: 'to', label: 'Links to', widget: 'text', link: true },
   ],
  },
  { section: '03 · Selected work', key: 'work_link', label: 'Link words', widget: 'text' },
  { section: '04 · About', key: 'bio_label', label: 'Label', widget: 'text', inline: true },
  { section: '04 · About', key: 'bio_title', label: 'Headline', widget: 'text', inline: true },
  { section: '04 · About', key: 'bio_p1', label: 'First paragraph', widget: 'textarea', inline: true },
  { section: '04 · About', key: 'bio_p2', label: 'Second paragraph', widget: 'text', inline: true },
  { section: '04 · About', key: 'bio_tags', label: 'Tools', widget: 'tags', max: 8 },
  { section: '04 · About', key: 'bio_button', label: 'Button', widget: 'text', inline: true },
  { section: '04 · About', key: 'bio_to', label: 'Button goes to', widget: 'text', link: true, placeholder: 'mailto:…' },
  {
   section: '04 · About',
   key: 'links',
   label: 'Small links',
   widget: 'items',
   itemLabel: 'label',
   max: 3,
   subfields: [
    { key: 'label', label: 'Words', widget: 'text' },
    { key: 'to', label: 'Goes to', widget: 'text', link: true },
   ],
  },
  { section: '04 · About', key: 'portrait_label', label: 'Portrait box', widget: 'text' },
  { section: '04 · About', key: 'foot_left', label: 'Small print, left', widget: 'text' },
  { section: '04 · About', key: 'foot_right', label: 'Small print, right', widget: 'text' },
 ],
 defaults: {
  items: [
   { kicker: 'Docs · at Mess', title: 'Streamlit Docs', line: 'Developer-focused, performance-tuned.', to: '' },
   { kicker: 'Worldbuilding · at Mess', title: 'Shroomfolk', line: 'NFT worldbuilding meets front-end polish.', to: '' },
   { kicker: 'Community · High Impact', title: 'North Wall', line: 'Building for a community that climbs.', to: '' },
  ],
  bio_tags: ['TypeScript', 'React Native', 'WebRTC', 'Three.js', 'Nuxt'],
  links: [
   { label: 'LinkedIn', to: '' },
   { label: 'GitHub', to: '' },
  ],
 },
});
