import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// Jon Knoll: the hyper page. A whole page in one block, Jon's own site
// (jonknoll.dev). A hijacked scroll walks four sections (hello, the blog,
// the work, about); each one rests, then melts out its own way. A 4D
// surface, drawn live with three.js, folds through the w axis, morphs
// tesseract → Klein bottle → Möbius → Clifford torus as the page moves, and
// follows from side to side. A 24px frame holds it all. Brutal type and
// slabs against Memphis confetti: two systems that shouldn't work together.
//
// One block per page, alone: it fixes its frame and its stage to the window.
// On the studio's canvas, and for anyone who asked for less motion, the
// sections simply stack and scroll; the object still turns, slowly.
const text = (max, value) => z.string().max(max).default(value);

export default defineBlock({
 type: 'jk_hyper',
 label: 'Hyper page (Jon Knoll)',
 description: 'The whole page: a greeting, the blog, three projects and a short bio, with a 4D object and a melting scroll',
 category: 'common',
 icon: 'hero',
 owner: 'Jon Knoll',
 // Its own faces (Black Ops One, Instrument Serif, Space Mono) come from Google Fonts.
 loads: ['google_fonts'],
 keywords: ['jon knoll', 'memphis', 'brutalist', 'three', '4d', 'tesseract', 'portfolio', 'personal'],
 // Its own grounds, room and lines: every section is a full window.
 without: ['background', 'look_text', 'look_width', 'look_align', 'above', 'below', 'divider'],
 schema: z.object({
  marquee: text(200, 'Jon Knoll · Web developer · Building for the web since 2016 · It folds in four dimensions · Scroll slowly'),
  hero_label: text(60, '01 · Hello'),
  hero_hello: text(10, 'Hello.'),
  hero_name: text(60, "I'm Jon Knoll."),
  hero_lede: text(120, 'I build things for the web.'),
  hero_lede_tail: text(120, 'Some of them behave.'),
  hero_slab: text(80, 'Web developer · Self-taught · Est. 2016'),
  hero_hint: text(40, 'Scroll ↓  it gets weird'),
  blog_label: text(60, '02 · The blog'),
  blog_line1: text(30, 'I write'),
  blog_line2: text(30, 'things'),
  blog_line3: text(30, 'down.'),
  blog_button: text(40, 'Read the blog →'),
  blog_to: text(2000, '/blog'),
  blog_note: text(200, 'Notes, mistakes, and things I figured out the hard way. Latest:'),
  blog_latest: text(160, '“WebRTC in production: the parts the demos skip.”'),
  blog_band: text(60, 'Notes from the workbench'),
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
  work_link: text(30, 'Take a look →'),
  bio_label: text(60, '04 · About'),
  bio_title: text(30, 'About me.'),
  bio_p1: text(400, 'A self-taught developer from the Midwest. Ten years building for the web: sites on tight deadlines, interactive work at a studio, leading a team of eight.'),
  bio_p2: text(200, 'Currently a Senior Full Stack Engineer at Blank Metal.'),
  bio_tags_label: text(30, 'Usual tools'),
  bio_tags: z.array(z.string().max(30)).max(8).default([]),
  bio_button: text(40, 'Say hello →'),
  bio_to: text(2000, ''),
  links: z
   .array(z.object({ label: text(30, ''), to: text(2000, '') }))
   .max(3)
   .default([]),
  portrait_label: text(40, 'Portrait coming soon'),
  foot_left: text(80, '© 2026 Jon Knoll'),
  foot_right: text(80, 'Built by hand · no raster images were harmed'),
  melt: z.enum(['off', 'some', 'lots']).default('lots'),
 }),
 fields: [
  { key: 'marquee', label: 'Frame ticker', widget: 'text', help: 'Runs along the top of the frame.' },
  { section: '01 · Hello', key: 'hero_label', label: 'Label', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_hello', label: 'Greeting', widget: 'text', help: 'The giant word. Each letter drops in on its own.' },
  { section: '01 · Hello', key: 'hero_name', label: 'Name line', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_lede', label: 'Line (underlined)', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_lede_tail', label: 'Line, continued', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_slab', label: 'Black slab', widget: 'text', inline: true },
  { section: '01 · Hello', key: 'hero_hint', label: 'Scroll hint', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_label', label: 'Label', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line1', label: 'Headline, line 1', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line2', label: 'Headline, line 2 (yellow)', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_line3', label: 'Headline, line 3', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_button', label: 'Button', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_to', label: 'Button goes to', widget: 'text', link: true, placeholder: '/blog' },
  { section: '02 · The blog', key: 'blog_note', label: 'Note', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_latest', label: 'Latest post', widget: 'text', inline: true },
  { section: '02 · The blog', key: 'blog_band', label: 'Stripe band', widget: 'text', help: 'Scrolls across the section on a pink and teal band.' },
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
  { section: '04 · About', key: 'bio_tags_label', label: 'Tools heading', widget: 'text' },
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
  { section: '04 · About', key: 'portrait_label', label: 'Portrait card', widget: 'text' },
  { section: '04 · About', key: 'foot_left', label: 'Small print, left', widget: 'text' },
  { section: '04 · About', key: 'foot_right', label: 'Small print, right', widget: 'text' },
  {
   key: 'melt',
   label: 'Melt between sections',
   widget: 'buttons',
   options: [
    { label: 'Off', value: 'off' },
    { label: 'Some', value: 'some' },
    { label: 'Lots', value: 'lots' },
   ],
   help: 'How hard each section distorts as it leaves. Off for anyone who asked for less motion, whatever this says.',
  },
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
