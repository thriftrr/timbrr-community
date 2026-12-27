import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, photoShape, text } from '../schema/orchard.js';

// The closing invitation (Doop, the end of Home): the tree mark, a centred
// title with its italic ending, a line, two buttons.
export default defineBlock({
 type: 'orchard_cta',
 label: 'Orchard invitation',
 description: 'A centred closing invitation under the tree mark, with two buttons',
 category: 'cta',
 icon: 'cta',
 owner: 'The Orchard Church',
 keywords: ['call to action', 'invitation', 'closing', 'visit', 'cta'],
 without: WITHOUT,
 schema: z.object({ title: text(80), emphasis: text(40), lead: text(300), buttons: buttonsShape, mark: z.boolean().default(true), mark_image: photoShape }),
 fields: [
  { key: 'title', label: 'Title', widget: 'text', inline: true },
  { key: 'emphasis', label: 'Title, italic ending', widget: 'text', inline: true },
  { key: 'lead', label: 'Line', widget: 'textarea', inline: true },
  buttonsField(),
  { key: 'mark', label: 'Mark above', widget: 'switch' },
  { key: 'mark_image', label: 'Mark', widget: 'image', when: { mark: true }, help: 'The tree mark, small, above the title.' },
 ],
 defaults: {
  title: 'We’d love to see you',
  emphasis: 'this Sunday',
  lead: '10 am at 768 Ridgeview Drive, McHenry. A warm welcome, relevant messages, uplifting music and safe, fun kids’ programs.',
  buttons: [button('Plan your visit', '/visit'), button('Get directions', 'https://www.google.com/maps/dir/?api=1&destination=768+Ridgeview+Dr,+McHenry,+IL+60050', 'outline')],
  mark: true,
  mark_image: { src: '', alt: '' },
 },
 wys: { title: [], emphasis: [], lead: [] },
});
