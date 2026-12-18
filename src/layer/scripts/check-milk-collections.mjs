// Checks MILK's collection reading (app/utils/milk-collections.js) and that
// the collection-aware milk_* blocks still read their typed data as before:
//   node layer/scripts/check-milk-collections.mjs
// Entries are in the studio's shape (shownField): { key, kind, value, text, rows? }.
import assert from 'node:assert/strict';
import {
 MILK_PRODUCT_CARD_KEYS,
 MILK_PRODUCT_ITEM_KEYS,
 milkBeatRow,
 milkBeatsOn,
 milkCurrentEntry,
 milkCurrentSlug,
 milkEventFeature,
 milkEventRow,
 milkEventsWhen,
 milkFaqItem,
 milkFill,
 milkProductCard,
 milkProductCards,
 milkProductItem,
 milkRateCard,
 milkReleaseCard,
 milkReleaseTape,
 milkServiceTile,
 milkToday,
 milkWhenLine,
} from '../app/utils/milk-collections.js';
import flyers from '../blocks/milk_flyers.js';
import item from '../blocks/milk_item.js';
import events from '../blocks/milk_events.js';
import tracks from '../blocks/milk_tracks.js';
import tape from '../blocks/milk_tape.js';
import cards from '../blocks/milk_cards.js';
import services from '../blocks/milk_services.js';
import rates from '../blocks/milk_rates.js';
import faq from '../blocks/milk_faq.js';

const f = (key, kind, value, text = typeof value === 'string' ? value : '') => ({ key, label: key, kind, value, text });
const rows = (key, list) => ({ key, label: key, kind: 'items', value: list, text: '', rows: list.map((row) => Object.entries(row).map(([k, v]) => f(k, typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'switch' : 'text', v, String(v)))) });
const doc = (words) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: words }] }] });

const hoodie = {
 id: 'w1',
 title: 'LUCI hoodie',
 slug: 'luci-hoodie',
 path: '/wear/luci-hoodie',
 fields: [
  f('category', 'select', 'Tees & hoodies'),
  f('kind', 'select', 'hoodie'),
  f('state', 'select', 'available'),
  f('price', 'number', 65, '$65'),
  f('note', 'text', 'Heavyweight black · S–2XL'),
  { key: 'pictures', kind: 'gallery', value: [{ src: 'https://media.timbrr.app/a.webp', alt: 'Front' }, { src: 'https://media.timbrr.app/b.webp', alt: 'Back' }], text: '2 pictures' },
  rows('sizes', [
   { label: 'S', price: 0, out: false },
   { label: 'M', price: 0, out: true },
  ]),
  rows('specs', [{ label: 'Fit', value: 'Roomy' }]),
  f('story', 'html', doc('Why LUCI.')),
  f('color', 'text', 'Black'),
  f('art_kind', 'select', 'hoodie'),
  f('art_print', 'text', 'LUCI'),
 ],
};
const jacket = { id: 'w2', title: 'Bleach-drip work jacket', slug: 'bleach-drip-work-jacket', path: '/wear/bleach-drip-work-jacket', fields: [f('category', 'select', 'One-offs'), f('kind', 'select', 'oneoff'), f('state', 'select', 'oneofone'), f('price', 'number', 140), f('fit_short', 'text', 'fits L')] };
const tee = { id: 'w3', title: 'Fuck You tee', slug: 'fuck-you-tee', path: '/wear/fuck-you-tee', fields: [f('category', 'select', 'Tees & hoodies'), f('kind', 'select', 'tee'), f('state', 'select', 'new'), f('price', 'number', 30)] };
const print = { id: 'a1', title: 'Static saint (print)', slug: 'static-saint-print', path: '/art/static-saint-print', fields: [f('category', 'select', 'Prints'), f('kind', 'select', 'print'), rows('sizes', [{ label: '11×14', price: 35, out: false }, { label: '18×24', price: 60, out: false }])] };

// ── Cards ──
const card = milkProductCard(hoodie);
assert.equal(card.name, 'LUCI hoodie');
assert.equal(card.price, '$65');
assert.equal(card.to, '/wear/luci-hoodie');
assert.equal(card.product_id, 'luci-hoodie');
assert.equal(card.image.src, 'https://media.timbrr.app/a.webp');
assert.deepEqual(card.filter, ['hoodie', 'hoodies', 'Tees & hoodies']);
assert.deepEqual(card.sizes, [
 { label: 'S', price: 0, out: false },
 { label: 'M', price: 0, out: true },
]);
assert.equal(card.art_print, 'LUCI');
assert.equal(milkProductCard(print).price, 'from $35');
assert.equal(milkProductCard({ title: 'X', fields: [f('state', 'select', 'bogus')] }).state, 'available');
// A product page's "more": the others, in its category, up to max.
assert.deepEqual(
 milkProductCards([hoodie, jacket, tee], { current: 'luci-hoodie', match: 'category' }).map((one) => one.name),
 ['Fuck You tee'],
);
assert.equal(milkProductCards([hoodie, jacket, tee], { current: 'luci-hoodie' }).length, 2);
assert.equal(milkProductCards([hoodie, jacket, tee], { max: 1 }).length, 1);
assert.equal(milkProductCards([hoodie, jacket, tee], { current: '{slug}' }).length, 3, 'an unfilled token leaves nothing out');

// ── The current entry ──
assert.equal(milkCurrentSlug('{slug}'), '');
assert.equal(milkCurrentSlug(' Luci-Hoodie '), 'luci-hoodie');
assert.equal(milkCurrentEntry([hoodie, jacket], 'bleach-drip-work-jacket'), jacket);
assert.equal(milkCurrentEntry([hoodie, jacket], 'nope'), null);
assert.equal(milkCurrentEntry([hoodie, jacket], '{slug}'), null);
assert.equal(milkCurrentEntry([hoodie, jacket], '{slug}', { canvas: true }), hoodie);

// ── A product page ──
const page = milkProductItem(hoodie, 'wear', { add_label: 'Grab one', delivery: [{ label: 'Ship', text: 'USPS' }] });
assert.equal(page.name, 'LUCI hoodie');
assert.equal(page.price, 65);
assert.equal(page.kind, 'hoodie');
assert.equal(page.one, false);
assert.equal(page.gallery.length, 2);
assert.equal(page.gallery[1].image.alt, 'Back');
assert.deepEqual(page.crumbs, [
 { label: 'Wear', to: '/wear' },
 { label: 'Tees & hoodies', to: '/wear' },
 { label: 'LUCI hoodie', to: '' },
]);
assert.equal(page.back_label, 'Back to Tees & hoodies');
assert.equal(page.add_label, 'Grab one', 'not a 1 of 1: Grab one');
assert.equal(page.short_name, 'hoodie');
assert.equal(page.delivery[0].text, 'USPS');
assert.deepEqual(page.specs, [{ label: 'Fit', value: 'Roomy' }]);
assert.equal(page.story.content[0].content[0].text, 'Why LUCI.');
const one = milkProductItem(jacket, 'wear', { add_label: 'Grab one', one_note: 'typed note', hold_text: 'typed hold' });
assert.equal(one.one, true);
assert.equal(one.add_label, 'Grab it', 'a 1 of 1 says Grab it, whatever the design typed');
assert.equal(one.short_name, 'piece');
assert.equal(one.one_note, 'typed note', 'the design’s hold note text');
assert.equal(milkProductItem(jacket, 'wear', { add_label: 'Take it', add_label_from_state: false }).add_label, 'Take it');
assert.equal(milkProductItem(jacket, 'wear', { add_label: '', add_label_from_state: false }).add_label, 'Grab it', 'empty typed words: the status still decides');
const held = milkProductItem({ title: 'Red room hoodie', fields: [f('state', 'select', 'hold'), f('kind', 'select', 'oneoff')] }, 'wear', { hold_text: 'typed hold' });
assert.equal(held.hold, true);
assert.equal(held.hold_text, 'typed hold');
assert.equal(milkProductItem(print, 'art', {}).short_name, 'print');
// One Art design: a print's own words; sold small print.
const artDesign = { small: 'Typed small', story_title: 'Why this one exists', delivery: [{ label: 'Ship', text: 'Crated' }], print_delivery: [{ label: 'Ship', text: 'Printed to order' }], print_story_title: 'Why this one’s a print', print_small: '', sold_small: 'Sold. It stays up.' };
const asPrint = milkProductItem(print, 'art', artDesign);
assert.equal(asPrint.delivery[0].text, 'Printed to order');
assert.equal(asPrint.story_title, 'Why this one’s a print');
assert.equal(asPrint.small, 'Typed small', 'empty print_small: the small print');
const asOriginal = milkProductItem({ title: 'Saint', fields: [f('kind', 'select', 'original')] }, 'art', artDesign);
assert.equal(asOriginal.delivery[0].text, 'Crated');
assert.equal(asOriginal.story_title, 'Why this one exists');
assert.equal(milkProductItem({ title: 'Gone', fields: [f('kind', 'select', 'original'), f('state', 'select', 'sold')] }, 'art', artDesign).small, 'Sold. It stays up.');
assert.equal(milkProductItem(print, 'art', { ...artDesign, print_small: 'Print small' }).small, 'Print small');
assert.equal(item.schema.parse({}).sold_small, 'Sold. It stays up so you can see what I make.');
assert.equal(milkProductItem({ title: 'Saint', fields: [f('kind', 'select', 'original')] }, 'art', {}).short_name, 'painting');
assert.deepEqual(one.tags, [{ text: '1 of 1', tone: 'brand' }]);
assert.equal(one.back_to, '/wear/one-offs');
assert.equal(one.gallery.length, 1, 'no photos: one stand-in');
assert.equal(milkProductItem(print, 'art', {}).crumbs[1].to, '/art/prints');
assert.equal(milkProductItem({ title: 'Sold one', fields: [f('state', 'select', 'sold'), f('kind', 'select', 'original')] }, 'art', {}).sold, true);

// ── Events ──
const show = (slug, starts, extra = []) => ({ id: slug, title: slug, slug, path: `/news/${slug}`, fields: [f('starts', 'datetime', starts), ...extra] });
const list = [show('old', '2026-11-02T20:00'), show('soon', '2027-01-17T21:00', [f('featured', 'switch', true), f('where', 'text', 'The Hall'), f('tickets', 'link', 'https://tix.example/a'), f('link_label', 'text', 'RSVP')]), show('later', '2027-02-01'), show('today', '2026-12-16T19:30')];
assert.deepEqual(
 milkEventsWhen(list, '2026-12-16').map((one) => one.slug),
 ['today', 'soon', 'later'],
);
assert.deepEqual(
 milkEventsWhen(list, '2026-12-16', true).map((one) => one.slug),
 ['old'],
);
assert.equal(milkWhenLine('2027-01-17', '21:00'), 'Sun · Jan 17 · 9pm');
assert.equal(milkWhenLine('2026-12-16', '19:30'), 'Wed · Dec 16 · 7:30pm');
const row = milkEventRow(list[1], { action: 'Details' });
assert.deepEqual(row, { date: 'Sun · Jan 17 · 9pm', title: 'soon', where: 'The Hall', where_phone: '', action: 'RSVP', to: '/news/soon' });
const feature = milkEventFeature(list[1], { calendar_label: 'Add to calendar', directions_label: 'Directions', art_kind: 'face' });
assert.equal(feature.on, true);
assert.equal(feature.date, '2027-01-17');
assert.equal(feature.start, '21:00');
assert.equal(feature.calendar_label, 'Add to calendar');
assert.equal(feature.directions_to, 'https://tix.example/a');
assert.equal(feature.directions_label, 'RSVP');
assert.deepEqual(feature.facts, [{ label: 'Where', value: 'The Hall' }]);
assert.match(milkToday('America/Chicago', new Date('2026-12-17T03:00:00Z')), /^2026-12-16$/);

// ── Beats and releases ──
const beat = { id: 'b1', title: 'Cold water', slug: 'cold-water', fields: [f('bpm', 'number', 88, '88'), f('key', 'text', 'D minor'), { key: 'tags', kind: 'tags', value: ['Dark'], text: 'Dark' }, { key: 'audio', kind: 'file', value: { url: 'https://media.timbrr.app/c.mp3', name: 'c.mp3' }, text: 'c.mp3' }, { key: 'release', kind: 'relation', value: [{ title: 'Basement Hymns', path: '/beats/basement-hymns' }], text: 'Basement Hymns' }] };
const other = { id: 'b2', title: 'Elsewhere', slug: 'elsewhere', fields: [f('out', 'switch', true)] };
assert.deepEqual(milkBeatRow(beat), { title: 'Cold water', bpm: '88', key: 'D minor', tags: ['Dark'], length: '', src: 'https://media.timbrr.app/c.mp3', price: 40, out: false, product_id: 'cold-water' });
assert.equal(milkBeatRow(other).out, true);
assert.deepEqual(
 milkBeatsOn([beat, other], 'basement-hymns').map((one) => one.slug),
 ['cold-water'],
);
assert.equal(milkBeatsOn([beat, other], '').length, 2);
const tapeEntry = { id: 'r1', title: 'Basement Hymns', slug: 'basement-hymns', path: '/beats/basement-hymns', fields: [f('byline', 'text', '8 instrumentals'), f('price_min', 'number', 8), f('price_default', 'number', 12), f('meta', 'text', '8 beats · 2026')] };
assert.equal(milkReleaseCard(tapeEntry).to, '/beats/basement-hymns');
assert.equal(milkReleaseCard(tapeEntry).meta, '8 beats · 2026');
const tapeData = milkReleaseTape(tapeEntry, { buy_label: 'Grab the tape', artist: 'LUCI', art_caption: 'COVER · Basement Hymns', date_line: 'Out Jan 30', eyebrow: 'Beat tape', panel_text: 'All [n] beats.', now: { title: 'Let go' } }, [beat]);
assert.equal(tapeData.art_caption, 'Cover · Basement Hymns');
assert.equal(tapeData.panel_text, 'All 1 beats.');
assert.equal(tapeData.now.title, 'Cold water');
assert.equal(tapeData.now.meta, 'Track 1 of 1 · Basement Hymns');
assert.equal(tapeData.now_hidden, false);
assert.equal(tapeData.sell, true);
assert.equal(tapeData.eyebrow, 'Release', 'no Type: Release');
const ep = milkReleaseTape({ id: 'r2', title: 'Paint thinner EP', slug: 'paint-thinner-ep', path: '/beats/paint-thinner-ep', fields: [f('kind', 'select', 'ep'), f('released', 'date', '2025-04-01')] }, { art_caption: 'COVER · Basement Hymns', date_line: 'Out Jan 30, 2026 · [sample]', price_label: '$8', now: { title: 'Let go', meta: 'Track 3 of 8 · Basement Hymns' } }, []);
assert.equal(ep.eyebrow, 'EP');
assert.equal(ep.art_caption, 'Cover · Paint thinner EP');
assert.equal(ep.date_line, 'Out Apr 1, 2025');
assert.equal(ep.now_hidden, true);
assert.equal(ep.now.title, '');
assert.equal(ep.sell, false);
assert.equal(ep.price_label, '');
assert.equal(tapeData.price_label, '$8');
assert.equal(tapeData.product_id, 'basement-hymns');
assert.equal(tapeData.buy_label, 'Grab the tape');
assert.equal(tapeData.artist, 'LUCI');

// ── Studio ──
assert.deepEqual(milkServiceTile({ title: 'Mixing', fields: [f('text', 'textarea', 'Stems in.'), f('from', 'text', 'from $120'), f('typical', 'number', 120)] }), { title: 'Mixing', text: 'Stems in.', from: 'from $120', typical: '120', need: 'Mixing' });
assert.equal(milkRateCard({ title: 'Mastering', fields: [f('price', 'text', '$40'), f('featured', 'switch', true)] }).featured, true);
assert.equal(milkFaqItem({ title: 'How long?', fields: [f('answer', 'html', doc('A week.'))] }).a.content[0].content[0].text, 'A week.');

// ── Placeholders: [x], and the older {x} ──
assert.equal(milkFill('Show [n] more', { n: 3 }), 'Show 3 more');
assert.equal(milkFill('Show {n} more', { n: 3 }), 'Show 3 more');
assert.equal(milkFill('The [name] is yours. [Micah: a note]', { name: 'jacket' }), 'The jacket is yours. [Micah: a note]');

// ── The blocks: typed stays the default, and collection fields parse ──
for (const def of [flyers, item, events, tracks, tape, cards, services, rates, faq]) {
 const parsed = def.schema.parse({});
 assert.equal(parsed.from, 'typed', `${def.type} defaults to typed`);
 assert.equal(parsed.source.collection, '', `${def.type} has an empty source`);
 for (const preset of def.presets ?? []) def.schema.parse({ ...(def.defaults ?? {}), ...preset.data });
 assert.ok(
  def.fields.some((field) => field.key === 'source' && field.widget === 'collection'),
  `${def.type} has a collection field`,
 );
}
assert.ok(MILK_PRODUCT_CARD_KEYS.slice(0, 12).includes('pictures') && MILK_PRODUCT_ITEM_KEYS.slice(0, 12).includes('sizes'));
assert.equal(tracks.schema.parse({}).more_label, 'Show [n] more');
assert.equal(item.schema.parse({}).add_label_from_state, true);
// Rates by group: a fixed filter on the source goes to the studio as f=group:eq:beats.
assert.deepEqual(rates.schema.parse({ from: 'collection', source: { collection: 'rates', filters: [{ field: 'group', op: 'eq', value: 'beats' }] } }).source.filters, [{ field: 'group', op: 'eq', value: 'beats' }]);

console.log('check-milk-collections: ok');
