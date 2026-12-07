// Checks the cards a collection's own block, and Carousel and Cards "From a
// collection", draw of each entry (docs/README.md § Collections, "Cards from a
// collection"):
//   node layer/scripts/check-collection-cards.mjs
// Which field goes where, what a list asks for, a card's parts, and that every
// Carousel, Cards and Collection list kept before these keys existed reads and
// draws as it did.
import assert from 'node:assert/strict';
import { CARD_KEYS, cardKeys, cardMapped, cardShowKeys, entryCard, fieldWords, withCardShow } from '../app/utils/collection-cards.js';
import { fieldApplies } from '../app/utils/when.js';
import carousel from '../blocks/carousel.js';
import cards from '../blocks/cards.js';
import collectionList from '../blocks/collection_list.js';

const fields = [
 { key: 'photo', label: 'Picture', kind: 'image' },
 { key: 'ages', label: 'Ages', kind: 'text' },
 { key: 'summary', label: 'Summary', kind: 'textarea' },
];
const entry = {
 id: 'e1',
 title: 'Youth Climbing Club',
 path: '/programs/youth',
 fields: [
  { key: 'photo', label: 'Picture', kind: 'image', value: { src: '/m/youth.jpg', alt: 'Kids on the wall' } },
  { key: 'ages', label: 'Ages', kind: 'text', value: 'Ages 7–17', text: 'Ages 7–17' },
  { key: 'summary', label: 'Summary', kind: 'textarea', value: '', text: '' },
 ],
};
const applies = (block, key, data) => fieldApplies(block.fields.find((field) => field.key === key).when, { ...block.defaults, ...data });

const cases = {
 'a block says what its cards show with any of the five keys': () => {
  assert.deepEqual(CARD_KEYS, ['map_picture', 'map_small', 'map_title', 'map_text', 'map_link']);
  assert.equal(cardMapped({}), false);
  assert.equal(cardMapped({ map_picture: ' ', layout: 'cards' }), false);
  assert.equal(cardMapped({ map_small: 'ages' }), true);
  assert.equal(cardMapped({ map_link: 'See the program' }), true);
 },
 'fields are named by key or by name; the title is the entry\'s own unless a field is named': () => {
  assert.deepEqual(cardKeys({ map_picture: 'photo', map_small: 'Ages', map_text: 'summary', map_link: ' See the program ' }, fields), { picture: 'photo', small: 'ages', title: 'title', text: 'summary', link: 'See the program' });
  assert.equal(cardKeys({ map_title: 'ages' }, fields).title, 'ages');
  assert.equal(cardKeys({}, []).title, 'title');
  assert.equal(cardKeys({ map_small: 'nothing' }, fields).small, 'nothing');
 },
 'a list asks for the fields its cards draw, beside its own, up to twelve': () => {
  const keys = cardKeys({ map_picture: 'photo', map_small: 'ages' }, fields);
  assert.deepEqual(cardShowKeys(keys), ['photo', 'ages']);
  assert.deepEqual(withCardShow({ collection: 'programs', show: ['cost'] }, keys).show, ['cost', 'photo', 'ages']);
  assert.equal(withCardShow({ show: Array.from({ length: 12 }, (_, at) => `f${at}`) }, keys).show.length, 12);
  assert.deepEqual(withCardShow({}, cardKeys({}, [])).show, []);
 },
 'a card: its picture, small line, title and words; an empty part is left out': () => {
  const card = entryCard(entry, cardKeys({ map_picture: 'photo', map_small: 'ages', map_text: 'summary' }, fields));
  assert.deepEqual(card.picture, { src: '/m/youth.jpg', alt: 'Kids on the wall' });
  assert.equal(card.small.key, 'ages');
  assert.equal(card.title, 'Youth Climbing Club');
  assert.equal(card.text, null);
  assert.equal(card.path, '/programs/youth');
  assert.deepEqual(entryCard({ ...entry, fields: [{ key: 'photo', kind: 'image', value: '/m/a.jpg' }] }, cardKeys({ map_picture: 'photo' }, fields)).picture, { src: '/m/a.jpg', alt: '' });
  assert.equal(entryCard({ ...entry, fields: [{ key: 'photo', kind: 'image', value: { src: '' } }] }, cardKeys({ map_picture: 'photo' }, fields)).picture, null);
  assert.equal(entryCard(entry, cardKeys({ map_picture: 'ages' }, fields)).picture, null);
  assert.equal(entryCard(entry, cardKeys({ map_title: 'ages' }, fields)).title, 'Ages 7–17');
  assert.equal(entryCard({ title: 'Bare', fields: [] }, cardKeys({}, [])).title, 'Bare');
  assert.equal(fieldWords({ value: 4, text: undefined }), '4');
  assert.equal(fieldWords({ value: ['a', 'b'] }), 'a, b');
  assert.equal(fieldWords(null), '');
 },
 'a Carousel kept before "From a collection" is its own slides, and draws as it did': () => {
  const kept = carousel.schema.parse({ items: [{ title: 'Open mic night' }] });
  assert.equal(kept.from, 'own');
  assert.equal(kept.items[0].title, 'Open mic night');
  assert.equal(cardMapped({ ...kept, map_link: '' }), false);
  assert.equal(applies(carousel, 'items', {}), true);
  assert.equal(applies(carousel, 'source', {}), false);
 },
 'a Carousel from a collection: its slides\' fields and source show, its own slides hide': () => {
  const fed = carousel.schema.parse({ from: 'collection', source: { collection: 'programs', limit: 6, sort: 'starts', dir: 'asc' }, map_picture: 'photo', map_title: '', map_link: 'See the program' });
  assert.equal(fed.source.collection, 'programs');
  assert.equal(fed.source.limit, 6);
  assert.equal(applies(carousel, 'items', { from: 'collection' }), false);
  for (const key of ['source', 'map_picture', 'map_title', 'map_small', 'map_text', 'map_link']) assert.equal(applies(carousel, key, { from: 'collection' }), true, key);
  assert.equal(carousel.fields.find((field) => field.key === 'source').widget, 'collection');
 },
 'Cards kept before "From a collection" are their own, and Cards from a collection list entries': () => {
  const kept = cards.schema.parse({ items: [{ title: 'Fair prices' }] });
  assert.equal(kept.from, 'own');
  assert.equal(applies(cards, 'items', {}), true);
  assert.equal(applies(cards, 'style', {}), true);
  assert.equal(applies(cards, 'items', { from: 'collection' }), false);
  assert.equal(applies(cards, 'style', { from: 'collection' }), false);
  assert.equal(applies(cards, 'source', { from: 'collection' }), true);
  assert.equal(cards.schema.parse({ from: 'collection', source: { collection: 'programs' } }).source.collection, 'programs');
 },
 'a Collection list kept before the card keys draws as it did; its keys aren\'t inspector fields': () => {
  const kept = collectionList.schema.parse({ layout: 'carousel', source: { collection: 'programs' } });
  assert.equal(cardMapped(kept), false);
  for (const key of CARD_KEYS) {
   assert.equal(kept[key], '');
   assert.equal(collectionList.fields.some((field) => field.key === key), false, key);
  }
  assert.equal(cardMapped(collectionList.schema.parse({ layout: 'cards', map_picture: 'photo' })), true);
  // A key no block knows is let through by the schema, and dropped: an older studio's data never breaks a block.
  assert.equal('owners' in collectionList.schema.parse({ owners: ['heading'] }), false);
 },
};

let failed = 0;
for (const [name, run] of Object.entries(cases)) {
 try {
  run();
  console.log(`  ✓ ${name}`);
 } catch (error) {
  failed += 1;
  console.log(`  ✘ ${name}\n    ${error.message}`);
 }
}
if (failed) {
 console.log(`check-collection-cards: ${failed} failed`);
 process.exit(1);
}
console.log('check-collection-cards: ok');
