// Checks the plain parts of North Wall's Explore tiles block
// (northwall_explore, app/utils/northwall-explore.js):
//   node layer/scripts/check-northwall-explore.mjs
// Fields found by name, entries read into tiles (picture, summary, link and
// its words, facts), typed tiles with the paths the canvas types into, and
// the block's own defaults.
import assert from 'node:assert/strict';
import { NWX_LINK_WORDS, nwxColumns, nwxLook, nwxEntryTiles, nwxFacts, nwxFieldKeys, nwxKeys, nwxTypedTiles } from '../app/utils/northwall-explore.js';
import block from '../blocks/northwall_explore.js';

// North Wall's Programs collection, as the studio names its fields.
const fields = [
 { key: 'featured_image', label: 'Featured Image', kind: 'image' },
 { key: 'gallery_image', label: 'Second image', kind: 'image' },
 { key: 'summary', label: 'Summary', kind: 'text' },
 { key: 'cta_label', label: 'Button Label', kind: 'text' },
 { key: 'cta_link', label: 'Button Link', kind: 'link' },
 { key: 'facts', label: 'Facts', kind: 'items' },
];

const field = (key, value, more = {}) => ({ key, label: fields.find((one) => one.key === key)?.label ?? key, kind: fields.find((one) => one.key === key)?.kind ?? 'text', value, text: typeof value === 'string' ? value : '', ...more });
const entry = (id, title, list, path = `/programs/${id}`) => ({ id, title, path, fields: list });

const cases = {
 'fields are found by name or key, in any case': () => {
  const keys = nwxKeys({ picture: 'second IMAGE', summary: ' summary ', link: 'cta_link', link_label: 'Button Label', facts: 'Facts' }, fields);
  assert.deepEqual(keys, { picture: 'gallery_image', summary: 'summary', link: 'cta_link', link_label: 'cta_label', facts: 'facts' });
 },
 'the defaults read the Programs collection: first image, Summary, Button Link, Button Label, no facts': () => {
  const keys = nwxKeys(block.schema.parse({}).read, fields);
  assert.deepEqual(keys, { picture: 'featured_image', summary: 'summary', link: 'cta_link', link_label: 'cta_label', facts: '' });
 },
 'Picture left empty is the first image field; a name that matches nothing reads nothing': () => {
  assert.equal(nwxKeys({ picture: '' }, fields).picture, 'featured_image');
  assert.deepEqual(nwxKeys({ picture: 'Poster', summary: 'Blurb' }, fields), { picture: '', summary: '', link: '', link_label: '', facts: '' });
 },
 'only the fields a tile reads are asked for': () => {
  assert.deepEqual(nwxFieldKeys({ picture: 'featured_image', summary: 'summary', link: '', link_label: 'cta_label', facts: '' }), ['featured_image', 'summary', 'cta_label']);
 },
 'entries read into tiles, in the picker’s order': () => {
  const keys = nwxKeys({ picture: '', summary: 'Summary', link: 'Button Link', link_label: 'Button Label', facts: 'Facts' }, fields);
  const tiles = nwxEntryTiles(
   [
    entry('ycc', 'Youth Climbing Club', [
     field('featured_image', { src: 'https://example.com/ycc.jpg', alt: 'Kids climbing', width: 1200, height: 900 }),
     field('summary', 'A weekly club.'),
     field('cta_label', 'Sign up'),
     field('cta_link', 'https://example.com/sign-up'),
    ]),
    entry('camps', 'Summer Camps', [field('featured_image', 'https://example.com/camps.jpg'), field('cta_link', { url: '/camps', label: 'Camps' })]),
    entry('league', 'Bouldering League', []),
    entry('x', '', []),
   ],
   keys,
  );
  assert.deepEqual(tiles.map((tile) => tile.title), ['Youth Climbing Club', 'Summer Camps', 'Bouldering League']);
  assert.deepEqual([tiles[0].summary, tiles[0].to, tiles[0].link_label], ['A weekly club.', 'https://example.com/sign-up', 'Sign up']);
  assert.deepEqual(tiles[0].image, { src: 'https://example.com/ycc.jpg', alt: 'Kids climbing', width: 1200, height: 900 });
  // A picture sent as its address alone, a link sent as { url }, no words for it.
  assert.deepEqual([tiles[1].image, tiles[1].to, tiles[1].link_label], [{ src: 'https://example.com/camps.jpg', alt: '' }, '/camps', NWX_LINK_WORDS]);
  // No link field: the entry's own page.
  assert.deepEqual([tiles[2].to, tiles[2].link_label, tiles[2].image.src], ['/programs/league', NWX_LINK_WORDS, '']);
 },
 'an entry with no page and no link has no link words': () => {
  const [tile] = nwxEntryTiles([entry('a', 'Open Climb', [field('cta_label', 'Come by')], '')], nwxKeys(block.schema.parse({}).read, fields));
  assert.deepEqual([tile.to, tile.link_label], ['', '']);
 },
 'a repeater reads as facts: by its subfields’ names, else its first two; six at most': () => {
  const text = (key, value) => ({ key, label: key, kind: 'text', value, text: value });
  const rows = nwxFacts({ kind: 'items', rows: [[text('label', 'Bouldering room'), text('value', '1,300 ft²')], [text('area', 'Workout + training'), text('size', '1,600 ft²')], [text('label', ''), text('value', '9')], [text('label', 'Punch Pass')]] });
  assert.deepEqual(rows, [
   { label: 'Bouldering room', value: '1,300 ft²' },
   { label: 'Workout + training', value: '1,600 ft²' },
   { label: 'Punch Pass', value: '' },
  ]);
  const kept = nwxFacts({ kind: 'items', value: [{ value: '600 ft²', label: 'Top-rope room' }, 'Summer Camps', { label: '' }] });
  assert.deepEqual(kept, [
   { label: 'Top-rope room', value: '600 ft²' },
   { label: 'Summer Camps', value: '' },
  ]);
  assert.deepEqual(nwxFacts({ kind: 'textarea', value: 'One\n\nTwo', text: 'One\n\nTwo' }).map((fact) => fact.label), ['One', 'Two']);
  assert.equal(nwxFacts({ kind: 'items', value: Array.from({ length: 9 }, (_, index) => `Fact ${index}`) }).length, 6);
  assert.deepEqual(nwxFacts(undefined), []);
 },
 'typed tiles keep the paths the canvas types into; empty ones drop out on the site': () => {
  const typed = [
   { image: { src: '', alt: '' }, title: 'Our Gym', summary: '', facts: [{ label: 'Bouldering room', value: '1,300 ft²' }, { label: '', value: '' }], link_label: 'Tour the gym', to: ' /our-gym ' },
   { image: { src: '', alt: '' }, title: '', summary: '', facts: [], link_label: '', to: '' },
   { image: { src: 'https://example.com/a.jpg', alt: 'A wall', focal: { x: 0.2, y: 0.4 } }, title: '', summary: '', facts: [], link_label: '', to: '' },
  ];
  const site = nwxTypedTiles(typed);
  assert.deepEqual(site.map((tile) => tile.at), ['items.0', 'items.2']);
  assert.deepEqual(site[0].facts.map((fact) => fact.at), ['items.0.facts.0']);
  assert.equal(site[0].to, '/our-gym');
  assert.deepEqual(site[1].image.focal, { x: 0.2, y: 0.4 });
  const canvas = nwxTypedTiles(typed, () => true);
  assert.equal(canvas.length, 3);
  assert.deepEqual(canvas[0].facts.map((fact) => fact.at), ['items.0.facts.0', 'items.0.facts.1']);
 },
 'two, three or four across, three otherwise': () => {
  assert.deepEqual(['2', '3', '4', '5', '', undefined].map(nwxColumns), [2, 3, 4, 3, 3, 3]);
 },
 'five looks, Columns otherwise': () => {
  assert.deepEqual(['rows', 'alternate', 'index', 'strip', 'cards', undefined].map(nwxLook), ['rows', 'alternate', 'index', 'strip', 'columns', 'columns']);
 },
 'the block’s defaults draw three tiles on a new block': () => {
  const data = block.schema.parse(block.defaults);
  assert.equal(data.from, 'typed');
  assert.equal(data.columns, '3');
  assert.equal(data.look, 'columns');
  const tiles = nwxTypedTiles(data.items);
  assert.deepEqual(tiles.map((tile) => `${tile.title} → ${tile.to}`), ['Our Gym → /our-gym', 'Memberships → /memberships', 'Programs → /programs']);
  assert.ok(tiles.every((tile) => tile.image.src && tile.image.alt && tile.summary && tile.link_label && tile.facts.length === 3));
  assert.deepEqual(tiles[0].facts.map((fact) => fact.value), ['1,300 ft²', '600 ft²', '1,600 ft²']);
  assert.ok(tiles[1].facts.every((fact) => !fact.value));
 },
};

let failed = false;
for (const [name, run] of Object.entries(cases)) {
 try {
  const said = await run();
  console.log(`  ✓ ${name}${said ? ` (${said})` : ''}`);
 } catch (error) {
  failed = true;
  console.log(`  ✗ ${name}\n    ${error.message.split('\n').join('\n    ')}`);
 }
}
console.log(failed ? 'check-northwall-explore: FAILED' : 'check-northwall-explore: ok');
process.exit(failed ? 1 : 0);
