import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// "Your location" (docs/locations.md § The blocks, TIM-99): the location the
// visitor chose, up front, on a site with two or more locations. Its photo,
// name, open now, address, phone, the week, what's there, and Directions and
// its page. Nobody chosen yet (what the server draws for everyone, and what
// search engines read): a calm "Pick your {word}" with Choose and the soft
// nearest suggestion. The chosen state fills in after load in room kept for
// it from the start, on phones too, so nothing moves (CLS 0).
//
// Its words can say `{word}` ("Your {word}" → "Your gym"): the site's word
// for one of its locations, which the owner sets once.
const SHOW = ['photo', 'hours', 'amenities'];

export default defineBlock({
 type: 'your_location',
 label: 'Your location',
 description: 'The location each visitor picked: hours, address, directions',
 category: 'dynamic',
 icon: 'your_location',
 needs: 'locations',
 loads: ['google_maps'],
 keywords: ['my location', 'my store', 'my gym', 'nearest', 'branch', 'locations', 'hours', 'spotlight'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  prompt_title: z.string().max(120).default(''),
  prompt_body: z.string().max(240).default(''),
  show: z.array(z.enum(SHOW)).max(SHOW.length).default(SHOW),
 }),
 fields: [
  { key: 'tagline', label: 'Tagline', widget: 'text', placeholder: 'Your {word}', help: '{word} is what your visitors call one of your locations.' },
  { key: 'headline', label: 'Headline before they pick', widget: 'text', placeholder: 'Find your {word}', help: 'Once they pick, the headline is the location’s name.' },
  { key: 'prompt_title', label: 'Prompt', widget: 'text', section: 'Before they pick', placeholder: 'Pick your {word} to see it here' },
  { key: 'prompt_body', label: 'Prompt text', widget: 'textarea', section: 'Before they pick' },
  {
   key: 'show',
   label: 'Show',
   widget: 'checks',
   section: 'What it shows',
   tab: 'content',
   options: [
    { label: 'Photo', value: 'photo', help: 'From the location in Settings › Locations.' },
    { label: 'Hours', value: 'hours' },
    { label: 'What’s there', value: 'amenities' },
   ],
  },
 ],
 defaults: {
  tagline: 'Your {word}',
  headline: 'Find your {word}',
  prompt_title: 'Pick your {word} to see it here',
  prompt_body: 'Its hours today, what’s on this week and how to get there.',
  show: SHOW,
 },
});
