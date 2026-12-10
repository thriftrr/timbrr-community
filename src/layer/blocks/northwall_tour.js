import { z } from 'zod';
import { buttonSchema, buttonsField, defineBlock, headlineField, imageSchema, richText, richTextSchema, taglineField } from '../schema/define.js';

// North Wall's "See inside": a video of the gym beside a few words and one
// button (the virtual tour). The video is a YouTube or Vimeo link, played in
// the service's own frame, or a video file. On the site its poster shows
// first with a play button, and the frame only opens when it's pressed, so
// nothing loads from YouTube until a visitor asks for it. The look (`look`)
// only moves those parts:
//  beside  the video with the gym's hard offset frame, the words beside it
//          (the default); `side` puts the video left or right
//  cinema  the words and the button over the video, wide under them
//  chapters  the words across the top, the video beside a numbered list of
//          its chapters; pressing one plays the video from that moment, and
//          the chapter playing is marked as it goes. A chapter is words and
//          a time only, never a link off the page.
const chapter = z.object({
 time: z.string().max(8).default(''),
 title: z.string().max(80).default('New chapter'),
 note: z.string().max(120).default(''),
});

export default defineBlock({
 type: 'northwall_tour',
 label: 'Video & tour',
 description: 'A video of the place beside a few words and one button, or a list of its chapters',
 category: 'common',
 icon: 'media',
 owner: 'North Wall',
 keywords: ['video', 'tour', 'virtual tour', 'see inside', 'youtube', 'vimeo', 'street view', 'look around', 'our gym', 'chapters', 'first visit', 'walkthrough'],
 loads: ['youtube', 'vimeo'],
 schema: z.object({
  tagline: z.string().max(80).default(''),
  headline: z.string().max(160).default(''),
  intro: richTextSchema.default(richText('')),
  embed_url: z.string().max(2000).default(''),
  video_url: z.string().max(2000).default(''),
  image: imageSchema.default({ src: '', alt: '' }),
  video_title: z.string().max(80).default(''),
  length: z.string().max(8).default(''),
  chapters: z.array(chapter).max(12).default([]),
  buttons: z.array(buttonSchema).max(1).default([]),
  look: z.enum(['beside', 'cinema', 'chapters']).default('beside'),
  side: z.enum(['left', 'right']).default('left'),
 }),
 fields: [
  taglineField,
  headlineField,
  { key: 'intro', label: 'Intro', widget: 'html', inline: true, help: 'A line or two. Leave it empty for none.' },
  { key: 'embed_url', label: 'Video link', widget: 'text', format: 'url', placeholder: 'https://youtu.be/…', help: 'A YouTube or Vimeo link. Or leave it empty and pick a video file below.' },
  { key: 'video_url', label: 'Video file', widget: 'text', media: 'video', when: { embed_url: '' }, placeholder: 'https://…/clip.mp4', help: 'A video from Media, or a link to an .mp4 or .webm file.' },
  { key: 'image', label: 'Poster', widget: 'image', help: 'Shown with a play button until the video is pressed. Without one, a YouTube or Vimeo frame shows straight away.' },
  { key: 'video_title', label: 'Video title', widget: 'text', inline: true, placeholder: 'North at a glance', help: 'A small label on the poster, and the play button’s and player’s name for screen readers.' },
  { key: 'length', label: 'Length', widget: 'text', inline: true, placeholder: '2:15', help: 'How long the video runs, shown in a corner of the poster. Leave it empty for none.' },
  {
   key: 'chapters',
   label: 'Chapters',
   widget: 'items',
   itemLabel: 'title',
   max: 12,
   when: { look: 'chapters' },
   help: 'The parts of the video, in order. Pressing one plays the video from its time.',
   subfields: [
    { key: 'time', label: 'Starts at', widget: 'text', placeholder: '1:04', help: 'Minutes and seconds into the video, like 1:04.' },
    { key: 'title', label: 'Title', widget: 'text', inline: true },
    { key: 'note', label: 'Note', widget: 'text', inline: true, help: 'Optional. A short line under the title.' },
   ],
  },
  { ...buttonsField, label: 'Button', max: 1 },
  {
   key: 'look',
   label: 'Look',
   widget: 'buttons',
   options: [
    { label: 'Beside', value: 'beside' },
    { label: 'Cinema', value: 'cinema' },
    { label: 'Chapters', value: 'chapters' },
   ],
   help: 'Cinema puts the video wide under the words; it reads best on the Dark background. Chapters puts a list of the video’s parts beside it.',
  },
  {
   key: 'side',
   label: 'Video on the',
   widget: 'buttons',
   when: { look: 'beside' },
   options: [
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
   ],
  },
 ],
 defaults: {
  tagline: 'See inside',
  headline: 'Walk the walls before you visit.',
  intro: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Watch ' }, { type: 'text', text: 'North at a glance', marks: [{ type: 'italic' }] }, { type: 'text', text: ', or open Google Street View and move through the gym at your own pace.' }] }] },
  embed_url: 'https://www.youtube.com/watch?v=pg9pQnLS79I',
  video_url: '',
  image: { src: 'https://climbnorthwall.com/wp-content/uploads/2022/06/IMG_5544-scaled.jpg', alt: 'A climber on the bouldering wall at North Wall' },
  video_title: 'North at a glance',
  length: '',
  chapters: [],
  buttons: [{ label: 'Take the virtual tour', to: 'https://maps.app.goo.gl/iE1rZCLY5mBWBJwN9', style: 'solid', icon: 'arrow' }],
  look: 'beside',
  side: 'left',
 },
 wys: { tagline: [], headline: [], intro: ['bold', 'italic', 'link', 'clear'], video_title: [], length: [], 'chapters.*.title': [], 'chapters.*.note': [] },
});
