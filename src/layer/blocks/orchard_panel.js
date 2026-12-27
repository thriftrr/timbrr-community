import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, button, buttonsField, buttonsShape, headFields, headShape, headWys, text } from '../schema/orchard.js';

// A rounded panel that sets one thing apart (Doop "Plant more churches" on
// Home, "We'll look out for you" on Plan your visit): honey or dark leaf, a
// section head and buttons on the left, and on the right either a verse or a
// small card of lines (an address, a phone number) with a link.
export default defineBlock({
 type: 'orchard_panel',
 label: 'Orchard panel',
 description: 'A honey or dark panel: words and buttons beside a verse or a small card',
 category: 'cta',
 icon: 'cta',
 owner: 'The Orchard Church',
 keywords: ['give', 'giving', 'donate', 'missions', 'call to action', 'panel', 'address'],
 without: WITHOUT,
 schema: z.object({
  ...headShape,
  buttons: buttonsShape,
  look: z.enum(['honey', 'dark']).default('honey'),
  side: z.enum(['verse', 'card', 'none']).default('verse'),
  quote: text(400),
  ref: text(60),
  card_label: text(40),
  card_title: text(120),
  card_text: text(240),
  card_link: text(40),
  card_to: z.string().max(2000).default(''),
 }),
 fields: [
  ...headFields,
  buttonsField(),
  { key: 'look', label: 'Look', widget: 'buttons', options: [{ label: 'Highlight', value: 'honey' }, { label: 'Dark band', value: 'dark' }] },
  { key: 'side', label: 'Beside the words', widget: 'buttons', options: [{ label: 'A verse', value: 'verse' }, { label: 'A card', value: 'card' }, { label: 'Nothing', value: 'none' }] },
  { key: 'quote', label: 'Verse', widget: 'textarea', inline: true, when: { side: 'verse' } },
  { key: 'ref', label: 'Reference', widget: 'text', inline: true, when: { side: 'verse' } },
  { key: 'card_label', label: 'Card label', widget: 'text', inline: true, when: { side: 'card' } },
  { key: 'card_title', label: 'Card title', widget: 'textarea', inline: true, when: { side: 'card' } },
  { key: 'card_text', label: 'Card words', widget: 'textarea', inline: true, when: { side: 'card' } },
  { key: 'card_link', label: 'Card link words', widget: 'text', inline: true, when: { side: 'card' } },
  { key: 'card_to', label: 'Card link', widget: 'text', link: true, when: { side: 'card' } },
 ],
 defaults: {
  eyebrow: 'Here, near and far',
  title: 'Plant more churches.',
  emphasis: 'Reach the nations.',
  lead: 'Your giving supports our ministry in McHenry and our partners, missionaries and church planters, from Haiti and Brazil to West Virginia.',
  buttons: [button('Give online', '/give'), button('Our mission partners', '/missions', 'text')],
  look: 'honey',
  side: 'verse',
  quote: '“Each one must give as he has decided in his heart, not reluctantly or under compulsion, for God loves a cheerful giver.”',
  ref: '2 Corinthians 9:7',
  card_label: 'Getting here',
  card_title: '768 Ridgeview Drive\nMcHenry, IL 60050',
  card_text: 'Our offices and outreach center are at 5214 W. Elm Street.',
  card_link: 'Open in Google Maps',
  card_to: 'https://www.google.com/maps/dir/?api=1&destination=768+Ridgeview+Dr,+McHenry,+IL+60050',
 },
 wys: { ...headWys, quote: [], ref: [], card_label: [], card_title: [], card_text: [], card_link: [] },
});
