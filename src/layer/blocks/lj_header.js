import { z } from 'zod';
import { defineBlock, imageSchema, navItemSchema } from '../schema/define.js';
import { OWNER, link, seasonDefaults, seasonField, seasonShape, statusDefaults, statusField, statusShape, text } from '../schema/lj.js';

// Lake Julian Trout Farm: the site's header. Saved once in the Library and
// placed first on every page (the page's own header switched off).
//
// On top, the announcement bar on spring water: a live "Open now · until
// 4 PM" / "Off-season · reopening April 3 · 96 days to go" worked out in
// Central time from the season, then the family's own message, then a link
// to hours and directions. Under it the bar: the round trout badge and the
// farm's name, the pages, a Call button with the number and the trout
// "Plan your visit" pill. The announcement scrolls away; the bar stays.
//
// On phones: badge and name, a Call pill and the menu button. The menu is a
// full-screen sheet of spring water: the pages as big rows, today's status,
// and Call and Plan your visit pinned at the bottom.
const page = (label, to) => ({ label, kind: 'page', to });

export default defineBlock({
 type: 'lj_header',
 label: 'Lake Julian header',
 description: 'Announcement bar with live open-now status, the menu, a Call button and Plan your visit',
 category: 'layout',
 icon: 'site_header',
 owner: OWNER,
 keywords: ['header', 'menu', 'navigation', 'nav', 'logo', 'announcement', 'banner', 'call', 'phone', 'open now', 'hours', 'lake julian'],
 without: ['divider'],
 schema: z.object({
  announce: z.boolean().default(true),
  live: z.boolean().default(true),
  message: text(160, 'Spring-fed trout fishing since 1937. No license needed.'),
  message_to: link(''),
  info_label: text(40, 'Hours & directions'),
  info_to: link('/contact'),
  season: seasonShape,
  status: statusShape,
  logo: imageSchema.default({ src: '', alt: '' }),
  logo_to: link('/'),
  name: text(40, 'Lake Julian'),
  sub: text(60, 'Trout Farm · Cary, IL'),
  nav: z.array(navItemSchema).max(7).default([]),
  phone_label: text(30, '847-639-3734'),
  phone_short: text(20, 'Call'),
  phone_to: link('tel:+18476393734'),
  cta_label: text(30, 'Plan your visit'),
  cta_to: link('/contact'),
  sticky: z.boolean().default(true),
 }),
 fields: [
  { key: 'announce', label: 'Announcement bar', widget: 'switch', section: 'Announcement', tab: 'content', help: 'The thin spring-water bar over the header.' },
  { key: 'live', label: 'Say if we’re open now', widget: 'switch', section: 'Announcement', tab: 'content', when: { announce: true }, help: 'Starts the bar with a dot and today’s status, from Season and hours.' },
  { key: 'message', label: 'Message', widget: 'text', inline: true, section: 'Announcement', when: { announce: true }, help: 'Opening day, a holiday closing, a fishing derby. Hidden on small phones when the status is on.' },
  { key: 'message_to', label: 'Message links to', widget: 'text', link: true, section: 'Announcement', when: { announce: true }, placeholder: 'Optional' },
  { key: 'info_label', label: 'Link at the end', widget: 'text', inline: true, section: 'Announcement', when: { announce: true } },
  { key: 'info_to', label: 'It goes to', widget: 'text', link: true, section: 'Announcement', when: { announce: true }, placeholder: '/contact' },
  { ...seasonField, when: { live: true } },
  { ...statusField, when: { live: true } },
  { key: 'logo', label: 'Badge', widget: 'image', help: 'The round trout badge, drawn 52px. Empty: the site’s logo.' },
  { key: 'logo_to', label: 'Badge goes to', widget: 'text', link: true, placeholder: '/' },
  { key: 'name', label: 'Name', widget: 'text', inline: true },
  { key: 'sub', label: 'Under the name', widget: 'text', inline: true },
  { key: 'nav', label: 'Pages', widget: 'nav', max: 7, help: 'In the bar on wide screens and as the big rows of the phone menu. One level.' },
  { key: 'phone_label', label: 'Call button', widget: 'text', inline: true, help: 'The number, as people say it. On phones the button says the short word instead.' },
  { key: 'phone_short', label: 'Call button on phones', widget: 'text', inline: true },
  { key: 'phone_to', label: 'Phone link', widget: 'text', link: true, format: 'url', placeholder: 'tel:+18476393734', help: 'tel: and the number with its country code, no spaces.' },
  { key: 'cta_label', label: 'Main button', widget: 'text', inline: true },
  { key: 'cta_to', label: 'Main button goes to', widget: 'text', link: true, placeholder: '/contact' },
  { key: 'sticky', label: 'Stick to the top', widget: 'switch', help: 'The bar stays at the top as the page scrolls; the announcement scrolls away.' },
 ],
 defaults: {
  announce: true,
  live: true,
  message: 'Spring-fed trout fishing since 1937. No license needed.',
  message_to: '',
  info_label: 'Hours & directions',
  info_to: '/contact',
  season: seasonDefaults,
  status: statusDefaults,
  logo: { src: '', alt: '' },
  logo_to: '/',
  name: 'Lake Julian',
  sub: 'Trout Farm · Cary, IL',
  nav: [page('Fishing & Ponds', '/ponds'), page('Our Story', '/our-story'), page('Groups', '/groups'), page('Quick Answers', '/faq'), page('Visit', '/contact')],
  phone_label: '847-639-3734',
  phone_short: 'Call',
  phone_to: 'tel:+18476393734',
  cta_label: 'Plan your visit',
  cta_to: '/contact',
  sticky: true,
 },
 wys: { message: [], info_label: [], name: [], sub: [], 'nav.*.label': [], phone_label: [], phone_short: [], cta_label: [] },
});
