// Checks the plain parts of North Wall's photo gallery (northwall_gallery,
// and northwall_mosaic from a collection; app/utils/northwall-gallery.js):
//   node layer/scripts/check-northwall-gallery.mjs
// An entry read from the studio's shape, lead photos first, the area chips
// and their counts, a pick, the {count} label and the lightbox's wrap-round.
import assert from 'node:assert/strict';
import { NW_GALLERY_FIELDS, nwAreas, nwFacetAreas, nwCountLabel, nwInArea, nwPhoto, nwPhotos, nwSlug, nwStep } from '../app/utils/northwall-gallery.js';
import gallery from '../blocks/northwall_gallery.js';
import mosaic from '../blocks/northwall_mosaic.js';

const entry = (id, { area, lead = false, caption = '', src = `https://media.timbrr.app/${id}/master.webp`, alt = `Photo ${id}` } = {}) => ({
 id,
 title: `Entry ${id}`,
 fields: [
  { key: 'photo', kind: 'image', value: src ? { src, alt, width: 1600, height: 1066 } : null, text: '' },
  { key: 'caption', kind: 'text', value: caption, text: caption },
  { key: 'area', kind: 'dimensionValues', value: area ? [{ id: `v-${area}`, name: area, slug: nwSlug(area) }] : [], text: area ?? '' },
  { key: 'lead', kind: 'switch', value: lead, text: lead ? 'Yes' : 'No' },
  { key: 'description', kind: 'textarea', value: id === 'b' ? 'Teams of two on the wall.' : '', text: id === 'b' ? 'Teams of two on the wall.' : '' },
 ],
});
const list = [
 entry('a', { area: 'Bouldering' }),
 entry('b', { area: 'Events', caption: 'League night' }),
 entry('c', { area: 'Bouldering', lead: true }),
 entry('d', { area: 'The gym', src: '' }),
 entry('e', { area: 'Outdoors' }),
 entry('f', {}),
];

const cases = {
 'the blocks ask for the fields they draw': () => {
  assert.deepEqual(NW_GALLERY_FIELDS, ['photo', 'caption', 'description', 'area', 'lead', 'credit']);
  assert.equal(gallery.schema.parse({}).auto_more, true);
  assert.equal(gallery.type, 'northwall_gallery');
  assert.equal(gallery.owner, 'North Wall');
  assert.equal(gallery.schema.parse({}).look, 'grid');
  assert.equal(gallery.schema.parse({}).first, 13);
  assert.equal('empty' in gallery.schema.parse({}), false);
 },
 'an entry reads into a photo; one with no picture is left out': () => {
  const photo = nwPhoto(list[1], 1);
  assert.equal(photo.caption, 'League night');
  assert.deepEqual(photo.area, { slug: 'events', name: 'Events' });
  assert.equal(photo.alt, 'Photo b');
  assert.equal(photo.description, 'Teams of two on the wall.');
  assert.equal(nwPhoto(list[0]).description, '');
  assert.equal(nwPhoto(list[3]), null);
 },
 'alt text never falls back to the caption': () => {
  assert.equal(nwPhoto(entry('x', { caption: 'Hi', alt: '' })).alt, '');
 },
 'lead photos first, then the list’s own order': () => {
  assert.deepEqual(nwPhotos(list).map((p) => p.id), ['c', 'a', 'b', 'e', 'f']);
 },
 'area chips: in the site’s order, then as first seen, with counts': () => {
  const areas = nwAreas(nwPhotos(list), ['bouldering', 'events']);
  assert.deepEqual(areas, [
   { slug: 'bouldering', name: 'Bouldering', count: 2 },
   { slug: 'events', name: 'Events', count: 1 },
   { slug: 'outdoors', name: 'Outdoors', count: 1 },
  ]);
 },
 'chips from the site’s facets: ordered, empty ones dropped': () => {
  const facets = [
   { value: 'id-ev', label: 'Events', count: 2 },
   { value: 'id-bo', label: 'Bouldering', count: 10 },
   { value: 'id-zz', label: 'Silks', count: 1 },
   { value: 'id-no', label: 'Outdoors', count: 0 },
  ];
  assert.deepEqual(nwFacetAreas(facets, ['bouldering', 'events']), [
   { id: 'id-bo', slug: 'bouldering', name: 'Bouldering', count: 10 },
   { id: 'id-ev', slug: 'events', name: 'Events', count: 2 },
   { id: 'id-zz', slug: 'silks', name: 'Silks', count: 1 },
  ]);
  assert.deepEqual(nwFacetAreas(undefined), []);
 },
 'a pick leaves that area; none leaves all': () => {
  const photos = nwPhotos(list);
  assert.deepEqual(nwInArea(photos, 'bouldering').map((p) => p.id), ['c', 'a']);
  assert.equal(nwInArea(photos, '').length, 5);
 },
 'a photo in two areas, or a renamed one, matches each; repeats are dropped': () => {
  const two = { id: 'm', fields: [
   { key: 'photo', kind: 'image', value: { src: 'x.webp', alt: 'x' } },
   { key: 'area', kind: 'dimensionValues', value: [{ name: 'Bouldering', slug: 'bouldering' }, { name: 'The gym', slug: 'gym' }] },
  ] };
  const [photo] = nwPhotos([two, two]);
  assert.equal(nwPhotos([two, two]).length, 1);
  assert.deepEqual(photo.areas, ['bouldering', 'gym', 'the-gym']);
  assert.equal(nwInArea([photo], 'the-gym').length, 1);
  assert.equal(nwInArea([photo], 'gym').length, 1);
  assert.equal(nwInArea([photo], 'events').length, 0);
 },
 '{count} in a label': () => {
  assert.equal(nwCountLabel('See all {count} photos', 22), 'See all 22 photos');
  assert.equal(nwCountLabel('See all {count} photos', 0), 'See all photos');
  assert.equal(nwCountLabel('View full gallery', 22), 'View full gallery');
 },
 'the lightbox wraps round': () => {
  assert.equal(nwStep(4, 1, 5), 0);
  assert.equal(nwStep(0, -1, 5), 4);
  assert.equal(nwStep(0, 1, 0), 0);
 },
 'the mosaic keeps typed-in photos unless told otherwise': () => {
  const kept = mosaic.schema.parse({ items: [{ image: { src: 'x.jpg', alt: '' } }] });
  assert.equal(kept.from, 'typed');
  assert.equal(kept.items.length, 1);
  assert.equal(mosaic.schema.parse({ from: 'collection', source: { collection: 'gallery' } }).source.collection, 'gallery');
 },
};

let failed = 0;
for (const [name, run] of Object.entries(cases)) {
 try {
  run();
  console.log(`ok   ${name}`);
 } catch (error) {
  failed += 1;
  console.log(`FAIL ${name}\n     ${error.message}`);
 }
}
if (failed) process.exit(1);
console.log(`\n${Object.keys(cases).length} checks passed.`);
