import { z } from 'zod';
import { defineBlock, headlineField, locationSourceField, locationSourceSchema, richText, richTextSchema, taglineField } from '../schema/define.js';

// Hours, address, map and phone, read from the site's own details
// (docs/blocks.md § Visit), so they're typed once and every block agrees.
// `custom` is typed text that wins over those details, key by key, for this
// block alone. It's where a converted Hours, Location or Contact details keeps
// what it had, and `links`, `areas` and the area's words are what the old
// Contact details and Service area held that Site details has no place for.
// What a Visit can show, in the order the inspector lists them.
const PARTS = ['hours', 'open_now', 'address', 'map', 'phone'];

export default defineBlock({
 type: 'visit',
 label: 'Visit',
 description: 'Hours, address, map and phone from Settings',
 category: 'dynamic',
 // google_maps is the "Get directions" link and the drawn map's; the live
 // map (map.look street or satellite, FB-215) is google_maps_embed.
 loads: ['google_maps', 'google_maps_embed'],
 icon: 'visit',
 inside: true,
 keywords: ['open', 'opening hours', 'address', 'map', 'directions', 'phone', 'contact', 'find us', 'where'],
 presets: [
  {
   key: 'hours',
   label: 'Hours',
   description: 'When you’re open, and whether you are now',
   data: { show: ['hours', 'open_now'], tagline: 'Hours', headline: 'Come by' },
  },
  {
   key: 'location',
   label: 'Location',
   description: 'Address, map, directions',
   data: { show: ['address', 'map'], tagline: 'Find us', headline: 'Where to find us' },
  },
  {
   key: 'contact_details',
   label: 'Contact details',
   description: 'Phone and email',
   data: { show: ['phone'], tagline: 'Say hi', headline: 'Get in touch' },
  },
  {
   key: 'service_area',
   label: 'Service area',
   description: 'The places you go',
   data: {
    show: [],
    tagline: 'We come to you',
    headline: 'Where we work',
    area_body: richText('Free estimates and no trip charge anywhere in the areas below. Just outside the list? Ask. We often make the trip anyway.'),
    areas: [{ title: 'Downtown' }, { title: 'Midtown' }, { title: 'Old Town' }, { title: 'Riverside' }, { title: 'North End' }, { title: 'West Side' }, { title: 'Lakeside' }],
   },
  },
 ],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  // Which of the site's locations it shows, on a site with two or more
  // (docs/locations.md § The blocks, TIM-99): the visitor's choice (drawn on
  // the server as `before` says, every location with Choose or the primary),
  // one (`slug`), or all. None (every block saved before locations) or
  // 'site' is the site's own details, the primary, exactly as before; so is
  // every block on a one-location site. No default, so a new block's data
  // is what it always was.
  location: locationSourceSchema.optional(),
  // Which parts show. A block saved before this list existed has five
  // switches instead (show_hours…): the component reads those until the
  // studio's convert-blocks script has moved the page over, so `show` has no
  // default of its own. New blocks get all five from `defaults`.
  show: z.array(z.enum(PARTS)).max(PARTS.length).optional(),
  show_hours: z.boolean().optional(),
  show_open_now: z.boolean().optional(),
  show_address: z.boolean().optional(),
  show_map: z.boolean().optional(),
  show_phone: z.boolean().optional(),
  // Show the site's socials from Site settings (FB-209). Unset on a block
  // saved before the switch: it keeps drawing its own `links` if it has any,
  // and the site's otherwise.
  socials: z.boolean().optional(),
  // A small pin, phone and envelope before the address, number and email (FB-211).
  icons: z.boolean().default(false),
  // The map's look and zoom (FB-215): 'drawn' is the drawing in the site's
  // colours that loads nothing; street and satellite are a live Google map.
  map: z
   .object({
    look: z.enum(['drawn', 'street', 'satellite']).default('drawn'),
    zoom: z.int().min(1).max(5).default(2),
   })
   .prefault({}),
  // Which side the hours and map sit on.
  map_side: z.enum(['left', 'right']).default('right'),
  // The per-block socials from before `socials`: no longer offered, still drawn
  // on a block that has them until the switch is set.
  links: z
   .array(
    z.object({
     title: z.string().max(40).default(''),
     body: z.string().max(100).default(''),
     to: z.string().max(2000).default(''),
    }),
   )
   .max(8)
   .default([]),
  area_headline: z.string().max(160).default(''),
  area_body: richTextSchema.default(richText('')),
  areas: z
   .array(z.object({ title: z.string().max(80).default('') }))
   .max(24)
   .default([]),
  custom: z
   .object({
    phone: z.string().max(40).default(''),
    email: z.string().max(120).default(''),
    address: z.string().max(240).default(''),
    hours: z
     .array(z.object({ title: z.string().max(40).default(''), body: z.string().max(60).default('') }))
     .max(10)
     .default([]),
    note: richTextSchema.default(richText('')),
    map_url: z.string().max(2000).default(''),
   })
   .prefault({}),
 }),
 fields: [
  // The studio offers it only on a site with two or more locations, first,
  // in a fold named with the site's word for one ("Gym").
  locationSourceField,
  taglineField,
  headlineField,
  {
   key: 'show',
   label: 'Show',
   widget: 'checks',
   // `section` names the inspector fold a field goes in, and `tab` keeps a
   // choice on Content: what the block shows isn't its look (FB-212).
   section: 'What it shows',
   tab: 'content',
   options: [
    { label: 'Hours', value: 'hours' },
    { label: 'Open now', value: 'open_now', help: 'Worked out from your hours and time zone in Site settings. With neither, it just doesn’t show.' },
    { label: 'Address', value: 'address' },
    { label: 'Map', value: 'map', help: 'Pick how it looks under Map.' },
    { label: 'Phone and email', value: 'phone' },
   ],
  },
  { key: 'icons', label: 'Icons before each line', widget: 'switch', section: 'What it shows', tab: 'content' },
  // `follows: 'social'`: the studio lists the site's socials under the switch.
  { key: 'socials', label: 'Show the site’s socials', widget: 'switch', follows: 'social', section: 'Social', tab: 'content' },
  { key: 'map', label: 'Map', widget: 'map', section: 'Map' },
  {
   key: 'map_side',
   label: 'Map side',
   widget: 'buttons',
   options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
   ],
  },
  { key: 'area_headline', label: 'Service area headline', widget: 'text', inline: true, placeholder: 'Where we work', section: 'Service areas' },
  { key: 'area_body', label: 'Service area text', widget: 'html', inline: true, section: 'Service areas' },
  {
   key: 'areas',
   label: 'Service areas',
   section: 'Service areas',
   // One short name each, typed as tags; saved as rows of { title }, as
   // they always were, so the canvas still edits each one in place.
   widget: 'tags',
   of: 'title',
   max: 24,
   placeholder: 'Neighborhood or town',
  },
  {
   key: 'custom',
   label: 'From site settings',
   widget: 'group',
   section: 'From site settings',
   help: 'These come from Site settings. Override one to use your own on this block only.',
   // `follows` (docs/manifest.md § Widgets): the studio shows what Site
   // details has, read-only, with an "Override on this block" switch. Off, the
   // field is empty and the block draws the site's value; on, what's typed
   // wins. A studio that doesn't know `follows` shows the plain field.
   subfields: [
    { key: 'phone', label: 'Phone', widget: 'text', format: 'tel', follows: 'phone', when: { '^show': 'phone' } },
    { key: 'email', label: 'Email', widget: 'text', format: 'email', follows: 'email', when: { '^show': 'phone' } },
    // The map links to the address, and Open now is off for typed hours,
    // so each stays while a part that reads it is on.
    { key: 'address', label: 'Address', widget: 'textarea', follows: 'address', when: { '^show': ['address', 'map'] } },
    {
     key: 'hours',
     follows: 'hours',
     when: { '^show': ['hours', 'open_now'] },
     label: 'Hours',
     widget: 'items',
     itemLabel: 'title',
     max: 10,
     subfields: [
      { key: 'title', label: 'Days', widget: 'text', placeholder: 'Mon – Fri' },
      { key: 'body', label: 'Hours', widget: 'text', placeholder: '9:00 am – 5:00 pm' },
     ],
    },
    { key: 'note', label: 'Note', widget: 'html' },
    { key: 'map_url', label: 'Map link', widget: 'text', link: true, when: { '^show': ['address', 'map'] } },
   ],
  },
 ],
 defaults: {
  tagline: 'Visit',
  headline: 'Come see us',
  show: PARTS,
  icons: true,
  socials: true,
 },
 wys: {
  tagline: [],
  headline: [],
  'links.*.title': [],
  'links.*.body': [],
  area_headline: [],
  area_body: ['bold', 'italic', 'link'],
  'areas.*.title': [],
 },
});
