// Checks the plain parts of North Wall's Prices & visit block
// (northwall_prices_visit, app/utils/northwall-prices.js):
//   node layer/scripts/check-northwall-prices.mjs
// Fields found by name, prices grouped from entries in the picker's order,
// typed rows with the paths the canvas types into, and the large rows apart.
import assert from 'node:assert/strict';
import { NW_MAP_ZOOM, nwEntryGroups, nwMapPin, nwMapTiles, nwPriceFieldKeys, nwPriceKeys, nwSplitLarge, nwTypedGroups } from '../app/utils/northwall-prices.js';
import block from '../blocks/northwall_prices_visit.js';

const fields = [
 { key: 'price', label: 'Price', kind: 'text' },
 { key: 'period', label: 'Period', kind: 'text' },
 { key: 'detail', label: 'Detail', kind: 'text' },
 { key: 'price_group', label: 'Price group', kind: 'dimensionValues' },
 { key: 'large', label: 'Show large', kind: 'checkbox' },
 { key: 'badge', label: 'Badge', kind: 'text' },
 { key: 'order', label: 'Order', kind: 'number' },
];

const entry = (id, title, values) => ({ id, title, fields: Object.entries(values).map(([key, value]) => ({ key, label: key, kind: fields.find((field) => field.key === key)?.kind ?? 'text', value, text: Array.isArray(value) ? value.map((one) => one.title ?? one).join(', ') : String(value) })) });

const cases = {
 'fields are found by name or key, in any case': () => {
  const keys = nwPriceKeys({ price: ' PRICE ', period: 'period', detail: 'Detail', group: 'Price group', large: 'show large', badge: 'Badge' }, fields);
  assert.deepEqual(keys, { price: 'price', period: 'period', detail: 'detail', group: 'price_group', large: 'large', badge: 'badge' });
 },
 'the defaults read the collection set up for it': () => {
  const keys = nwPriceKeys(block.schema.parse({}).read, fields);
  assert.equal(keys.price, 'price');
  // "Group" names no field here, so it reads nothing rather than guess.
  assert.equal(keys.group, '');
  assert.equal(keys.large, 'large');
 },
 'Group and Show large left empty are the first of their kind; the rest read nothing': () => {
  const keys = nwPriceKeys({ price: '', group: '', large: '' }, fields);
  assert.deepEqual([keys.price, keys.group, keys.large], ['', 'price_group', 'large']);
 },
 'only the fields a price reads are asked for': () => {
  assert.deepEqual(nwPriceFieldKeys({ price: 'price', period: '', detail: 'detail', group: 'price_group', large: '', badge: '' }), ['price', 'detail', 'price_group']);
 },
 'entries group in the order their first price comes, ungrouped first': () => {
  const keys = nwPriceKeys({ price: 'Price', detail: 'Detail', group: 'Price group', large: 'Show large', badge: 'Badge' }, fields);
  const groups = nwEntryGroups(
   [
    entry('a', 'Adults', { price: '$17', price_group: [{ title: 'Day Passes' }] }),
    entry('s', 'Shoes', { price: '$6', price_group: [{ title: 'Day Rentals' }] }),
    entry('k', 'Kids', { price: '$13', detail: '12 and under', price_group: [{ title: 'Day Passes' }] }),
    entry('p', 'Rental Package', { price: '$11', price_group: ['Day Rentals'], large: true, badge: 'Save $2' }),
    entry('f', 'Free under 5', { price: '$0' }),
    entry('x', '', { price: '' }),
   ],
   keys,
  );
  assert.deepEqual(groups.map((group) => group.name), ['', 'Day Passes', 'Day Rentals']);
  assert.deepEqual(groups[1].rows.map((row) => row.name), ['Adults', 'Kids']);
  assert.equal(groups[1].rows[1].detail, '12 and under');
  const { small, large } = nwSplitLarge(groups[2].rows);
  assert.deepEqual([small.map((row) => row.name), large.map((row) => `${row.name} ${row.badge}`)], [['Shoes'], ['Rental Package Save $2']]);
 },
 'typed rows keep the paths the canvas types into; empty ones drop out on the site': () => {
  const typed = [
   { name: 'Day Passes', prices: [{ name: 'Adults', price: '$17' }, { name: '', price: '' }] },
   { name: '', prices: [] },
  ];
  const site = nwTypedGroups(typed);
  assert.equal(site.length, 1);
  assert.deepEqual(site[0].rows.map((row) => row.at), ['groups.0.prices.0']);
  const canvas = nwTypedGroups(typed, () => true);
  assert.equal(canvas.length, 2);
  assert.equal(canvas[0].rows.length, 2);
 },
 'the block’s defaults draw prices on a new block': () => {
  const data = block.schema.parse(block.defaults);
  assert.equal(data.from, 'typed');
  assert.ok(nwTypedGroups(data.groups).every((group) => group.rows.length));
 },
 'a map pin is read from what Google Maps copies, or its address': () => {
  assert.deepEqual(nwMapPin('42.2184, -88.3155'), { lat: 42.2184, lng: -88.3155 });
  assert.deepEqual(nwMapPin(' 42.21839,-88.31552 '), { lat: 42.21839, lng: -88.31552 });
  assert.deepEqual(nwMapPin('https://www.google.com/maps/place/North+Wall/@42.2184,-88.3155,15z'), { lat: 42.2184, lng: -88.3155 });
  for (const no of ['', '824 S. Main St', '95, 10', '42, 200', null, undefined]) assert.equal(nwMapPin(no), null, String(no));
 },
 'the map tiles sit around the pin, the pin inside the middle one': () => {
  const tiles = nwMapTiles({ lat: 42.2184, lng: -88.3155 }, NW_MAP_ZOOM.area);
  assert.equal(tiles.length, 15);
  const middle = tiles.find((tile) => tile.key === '0,0');
  assert.deepEqual([middle.z, middle.x, middle.y], [12, 1043, 1517]);
  assert.ok(middle.left <= 0 && middle.left > -256 && middle.top <= 0 && middle.top > -256);
  // Next to each other, a tile apart.
  assert.equal(tiles.find((tile) => tile.key === '1,0').left - middle.left, 256);
  assert.equal(tiles.find((tile) => tile.key === '0,1').top - middle.top, 256);
 },
 'the map wraps around the date line and stops at the top of the world': () => {
  const tiles = nwMapTiles({ lat: 84.9, lng: 179.99 }, 2);
  assert.ok(tiles.every((tile) => tile.x >= 0 && tile.x < 4 && tile.y >= 0 && tile.y < 4));
  assert.ok(tiles.length < 15);
 },
 'the map shows the area unless told otherwise': () => {
  assert.equal(block.schema.parse({}).map_zoom, 'area');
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
console.log(failed ? 'check-northwall-prices: FAILED' : 'check-northwall-prices: ok');
process.exit(failed ? 1 : 0);
