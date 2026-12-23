// Checks Bar Pool Tables' cart store (app/utils/bpt-cart.js) with a stand-in
// browser:
//   node layer/scripts/check-bpt-cart.mjs
// Prices, what a line is, one table once, extras, the words for the email,
// order numbers, saved orders, the events the drawer listens for, the order
// form's fields found by label, and that the server side is inert.
import assert from 'node:assert/strict';
import { isReadonly } from 'vue';

const cart = await import('../app/utils/bpt-cart.js');
const {
 BPT_CART_KEY,
 BPT_ORDERS_KEY,
 BPT_ORDER_PATTERN,
 bptCartAdd,
 bptCartAnswers,
 bptCartClear,
 bptCartFormFields,
 bptCartHas,
 bptCartLabelKey,
 bptCartLine,
 bptCartMoney,
 bptCartOpen,
 bptCartPlaceOption,
 bptCartPrice,
 bptCartRead,
 bptCartRemove,
 bptCartSample,
 bptCartSubtotal,
 bptCartText,
 bptCartTotalText,
 bptCartUse,
 bptOrderLast,
 bptOrderNumber,
 bptOrderRead,
 bptOrderSave,
} = cart;

const oak = { id: '042524D', kind: 'table', name: '8′ Valley Light Oak', detail: 'Table 042524D', priceMode: 'set', price: 1700, priceText: '$1,700', thumb: { src: '/media/oak.jpg', alt: 'An oak bar table' }, to: '/tables/042524d', forTable: '' };
const dynamo = { id: '031224A', kind: 'table', name: '7′ Dynamo Black', detail: 'Table 031224A', priceMode: 'set', price: 1300, priceText: '$1,300', thumb: null, to: '', forTable: '' };
const pack = { id: 'package', kind: 'extra', name: 'Ready-to-Play Package', detail: '', priceMode: 'included', priceText: 'Included with a deposit today', forTable: '042524D' };
const simonis = { id: 'simonis', kind: 'extra', name: 'Simonis 860HR cloth upgrade', priceMode: 'ask', priceText: 'Price from Randy', forTable: '042524D' };
const stairs = { id: 'stairs', kind: 'extra', name: 'Basement delivery', priceMode: 'set', price: 50, priceText: '+ $50', forTable: '042524D' };

// Every export carries the set's name, and none is one of MILK's.
const milk = await import('../app/utils/milk-bag.js');
const names = {
 'every export is prefixed, and none clashes with the MILK bag': () => {
  for (const name of Object.keys(cart)) {
   assert.match(name, /^(bpt[A-Z]|BPT_)/, name);
   assert.equal(name in milk, false, name);
  }
  for (const name of ['bptCartUse', 'bptCartAdd', 'bptCartRemove', 'bptCartHas', 'bptCartClear', 'bptCartOpen', 'bptCartPrice', 'bptCartMoney', 'bptCartText', 'bptCartTotalText', 'bptOrderNumber', 'bptOrderSave', 'bptOrderRead', 'bptOrderLast']) assert.equal(typeof cart[name], 'function', name);
 },
};

// The server first: no window, no storage.
const server = {
 'reads are empty and writes do nothing on the server': () => {
  assert.deepEqual(bptCartRead(), []);
  assert.equal(bptOrderLast(), null);
  assert.equal(bptOrderRead('BPT-AB23'), null);
  assert.equal(bptCartAdd(oak), true, 'a good line is still a good line');
  assert.deepEqual(bptCartRead(), []);
  assert.equal(bptCartHas('042524D'), false);
  bptCartRemove('042524D');
  bptCartClear();
  bptCartOpen();
  const live = bptCartUse();
  assert.equal(live.count, 0);
  assert.equal(live.ready, false);
  assert.match(bptOrderNumber(), BPT_ORDER_PATTERN);
 },
};

// Then a stand-in browser: localStorage and window events.
function browser() {
 const store = new Map();
 globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
 };
 const target = new EventTarget();
 globalThis.window = { addEventListener: target.addEventListener.bind(target), dispatchEvent: target.dispatchEvent.bind(target) };
 return store;
}

const events = [];
const cases = {
 'a price is read from the words': () => {
  assert.equal(bptCartPrice('$1,700'), 1700);
  assert.equal(bptCartPrice('+ $50'), 50);
  assert.equal(bptCartPrice('+$50'), 50);
  assert.equal(bptCartPrice('1700'), 1700);
  assert.equal(bptCartPrice(' $1,299.50 '), 1299.5);
  assert.equal(bptCartPrice(1750), 1750);
  for (const none of ['', 'Free', 'Ask Randy', 'Included', '$0', '0', '$1,70', 'call', null, undefined, NaN, -5, '$1,700 delivered']) assert.equal(bptCartPrice(none), null, String(none));
 },
 'money reads like the price tags': () => {
  assert.equal(bptCartMoney(1700), '$1,700');
  assert.equal(bptCartMoney(50), '$50');
  assert.equal(bptCartMoney(12.5), '$12.50');
  assert.equal(bptCartMoney(0), '$0');
  assert.equal(bptCartMoney('x'), '');
 },
 'a line is cleaned and shaped': () => {
  const line = bptCartLine(oak);
  assert.deepEqual(Object.keys(line), ['key', 'id', 'kind', 'name', 'detail', 'priceMode', 'price', 'priceText', 'thumb', 'to', 'forTable']);
  assert.equal(line.key, '042524D');
  assert.equal(line.kind, 'table');
  assert.equal(line.price, 1700);
  assert.deepEqual(line.thumb, { src: '/media/oak.jpg', alt: 'An oak bar table' });
  assert.equal(bptCartLine({ ...oak, key: 'mine' }).key, 'mine');
  assert.equal(bptCartLine({ ...oak, priceText: '' }).priceText, '$1,700');
  const included = bptCartLine({ ...pack, price: 99, priceText: '' });
  assert.equal(included.price, 0, 'only a set price is a number');
  assert.equal(included.priceText, 'Included');
  assert.equal(included.thumb, null);
  assert.equal(included.to, '');
  assert.equal(bptCartLine({ ...simonis, priceText: '' }).priceText, 'Price from Randy');
  assert.equal(bptCartLine({ ...oak, detail: 'Table {table_number}' }).detail, '', 'an unfilled token is never shown');
 },
 'what is not a line': () => {
  for (const bad of [null, 'x', {}, { ...oak, id: '' }, { ...oak, name: ' ' }, { ...oak, id: '{table_number}' }, { ...oak, name: '{title}' }, { ...oak, name: 'Oak }' }, { ...oak, price: 0 }, { ...oak, price: -1 }, { ...oak, price: 'Ask Randy' }, { ...oak, price: undefined }, { ...stairs, price: NaN }]) {
   assert.equal(bptCartLine(bad), null);
   assert.equal(bptCartAdd(bad), false);
  }
  assert.deepEqual(bptCartRead(), []);
 },
 'adding a table keeps it, tells the page and opens the drawer': () => {
  window.addEventListener('bpt:cart:changed', (event) => events.push(['changed', event.detail]));
  window.addEventListener('bpt:cart:open', () => events.push(['open']));
  assert.equal(bptCartAdd(oak), true);
  assert.equal(bptCartRead().length, 1);
  assert.equal(bptCartHas('042524D'), true);
  assert.equal(bptCartHas('nope'), false);
  assert.equal(bptCartHas(''), false);
  assert.deepEqual(events.map(([name]) => name), ['changed', 'open']);
  assert.equal(events[0][1].count, 1);
  assert.equal(events[0][1].subtotal, 1700);
  assert.equal(events[0][1].added.id, '042524D');
  assert.equal(events[0][1].lines.length, 1);
  const kept = JSON.parse(localStorage.getItem(BPT_CART_KEY));
  assert.equal(kept.v, 1);
  assert.equal(kept.lines[0].id, '042524D');
  assert.equal(typeof kept.at, 'string');
 },
 'a table already in the cart changes nothing, and still opens the drawer': () => {
  events.length = 0;
  assert.equal(bptCartAdd({ ...oak, key: 'another-key', price: 1, priceText: '$1' }), true);
  assert.equal(bptCartRead().length, 1);
  assert.equal(bptCartRead()[0].price, 1700);
  assert.deepEqual(events.map(([name]) => name), ['open']);
  events.length = 0;
  bptCartAdd(oak, { open: false });
  assert.deepEqual(events, []);
 },
 'extras: one each, by id': () => {
  events.length = 0;
  assert.equal(bptCartAdd(pack, { open: false }), true);
  assert.equal(bptCartAdd(simonis, { open: false }), true);
  assert.equal(bptCartAdd(stairs, { open: false }), true);
  assert.equal(bptCartAdd(stairs, { open: false }), true);
  assert.deepEqual(bptCartRead().map((line) => line.id), ['042524D', 'package', 'simonis', 'stairs']);
  assert.deepEqual(events.map(([name]) => name), ['changed', 'changed', 'changed'], 'the same extra again says nothing');
  assert.equal(bptCartSubtotal(bptCartRead()), 1750);
  bptCartAdd({ ...stairs, price: 75, priceText: '+ $75' }, { open: false });
  assert.equal(bptCartRead().length, 4);
  assert.equal(bptCartSubtotal(bptCartRead()), 1775, 'an extra takes its latest price');
  bptCartAdd(stairs, { open: false });
 },
 'the reactive cart follows the store': () => {
  const live = bptCartUse();
  assert.equal(live.ready, true);
  assert.equal(live.count, 4);
  assert.equal(live.tables, 1);
  assert.equal(live.subtotal, 1750);
  assert.equal(live.hasAsk, true);
  bptCartRemove('simonis');
  assert.equal(live.count, 3);
  assert.equal(live.hasAsk, false);
  assert.equal(isReadonly(live), true);
  window.dispatchEvent(new CustomEvent('bpt:cart:changed', { detail: { lines: [] } }));
  assert.equal(live.count, 0);
  window.dispatchEvent(new CustomEvent('bpt:cart:changed', { detail: { lines: bptCartRead() } }));
  assert.equal(live.count, 3);
  // Another tab empties it.
  localStorage.removeItem(BPT_CART_KEY);
  const storage = new Event('storage');
  storage.key = BPT_CART_KEY;
  window.dispatchEvent(storage);
  assert.equal(live.count, 0);
  assert.equal(live.tables, 0);
 },
 'removing: by key or id, and the extras leave with the last table': () => {
  bptCartAdd({ ...oak, key: 'oak-key' }, { open: false });
  bptCartAdd(dynamo, { open: false });
  bptCartAdd(pack, { open: false });
  bptCartRemove('nope');
  assert.equal(bptCartRead().length, 3);
  bptCartRemove('oak-key');
  assert.deepEqual(bptCartRead().map((line) => line.id), ['031224A', 'package'], 'a table left: the extras stay');
  bptCartRemove('package');
  bptCartAdd(pack, { open: false });
  bptCartRemove('031224A');
  assert.deepEqual(bptCartRead(), [], 'no table left: nothing to go beside');
  bptCartAdd(oak, { open: false });
  bptCartClear();
  assert.deepEqual(bptCartRead(), []);
 },
 'what is kept is read back with care': () => {
  localStorage.setItem(BPT_CART_KEY, '{nope');
  assert.deepEqual(bptCartRead(), []);
  localStorage.setItem(BPT_CART_KEY, JSON.stringify({ v: 2, lines: [oak] }));
  assert.deepEqual(bptCartRead(), []);
  localStorage.setItem(BPT_CART_KEY, JSON.stringify({ v: 1, lines: [oak, { id: 'bad' }, oak, { ...oak, key: 'again' }] }));
  assert.equal(bptCartRead().length, 1, 'bad and repeated lines dropped');
  bptCartClear();
 },
 'the order, as the email says it': () => {
  const lines = [oak, pack, simonis, stairs].map(bptCartLine);
  assert.equal(bptCartText(lines), '8′ Valley Light Oak · Table 042524D · $1,700\nReady-to-Play Package · Included with a deposit today\nSimonis 860HR cloth upgrade · Price from Randy\nBasement delivery · + $50');
  assert.equal(bptCartText([]), '');
  assert.equal(bptCartText(null), '');
  assert.equal(bptCartTotalText(lines), '$1,750 plus delivery (quoted by Randy); Simonis 860HR cloth upgrade priced on request');
  assert.equal(bptCartTotalText([oak, pack].map(bptCartLine)), '$1,700 plus delivery (quoted by Randy)');
  assert.equal(bptCartTotalText([simonis].map(bptCartLine)), 'Price and delivery quoted by Randy; Simonis 860HR cloth upgrade priced on request');
  assert.equal(bptCartTotalText([]), '');
  assert.equal(bptCartText(bptCartSample()).split('\n').length, 3);
  assert.deepEqual(bptCartSample().map(bptCartLine), bptCartSample(), 'the canvas sample is in the store’s shape');
 },
 'order numbers: BPT-XXXX, no 0/O/1/I, never one already saved': () => {
  for (let i = 0; i < 300; i += 1) {
   const number = bptOrderNumber();
   assert.match(number, BPT_ORDER_PATTERN);
   assert.match(number, /^BPT-/);
   assert.doesNotMatch(number.slice(4), /[01OI]/);
  }
  assert.match(bptOrderNumber('RANDY'), /^RANDY-/);
  assert.match(bptOrderNumber('bpt'), /^BPT-/);
  assert.match(bptOrderNumber('<b>'), /^BPT-/, 'a prefix that is not letters is BPT');
  assert.match(bptOrderNumber(''), /^BPT-/);
  const fixed = { now: Date.UTC(2026, 11, 23, 12, 0), random: () => 0 };
  const first = bptOrderNumber('BPT', fixed);
  bptOrderSave({ number: first, lines: [] });
  let calls = 0;
  const second = bptOrderNumber('BPT', { ...fixed, random: () => (calls++ < 2 ? 0 : 0.5) });
  assert.notEqual(second, first);
  assert.equal(second.slice(0, 6), first.slice(0, 6), 'same minute, same first two');
  localStorage.removeItem(BPT_ORDERS_KEY);
 },
 'orders: saved newest first, read back by number, the last 10 kept': () => {
  for (let i = 0; i < 12; i += 1) bptOrderSave({ number: `BPT-AA${'23456789ABCD'[i]}2`, at: '2026-12-23T12:00:00.000Z', lines: [oak, { id: 'bad' }], subtotal: 1700, phone: '(555) 555-0123' });
  assert.equal(JSON.parse(localStorage.getItem(BPT_ORDERS_KEY)).length, 10);
  assert.equal(bptOrderLast().number, 'BPT-AAD2');
  assert.equal(bptOrderRead('bpt-aac2 ').phone, '(555) 555-0123');
  assert.equal(bptOrderRead('BPT-AAC2').lines.length, 1, 'only real lines are kept');
  assert.equal(bptOrderRead('BPT-AA22'), null, 'the oldest fell off');
  assert.equal(bptOrderRead(''), null);
  bptOrderSave({ number: 'BPT-AAC2', subtotal: 1 });
  assert.equal(bptOrderLast().subtotal, 1);
  assert.equal(typeof bptOrderLast().at, 'string');
  assert.equal(bptOrderSave({}), null);
  assert.equal(bptOrderSave(null), null);
  localStorage.setItem(BPT_ORDERS_KEY, '"nope"');
  assert.equal(bptOrderLast(), null);
  localStorage.removeItem(BPT_ORDERS_KEY);
 },
};

// The studio sends a form's fields without their keys (publicFormDoc), so
// bpt_cart finds them by label and type.
const ORDER_FORM = [
 ['order_number', 'text', 'Order number'],
 ['phone', 'phone', 'Phone'],
 ['your_name', 'name', 'Your name'],
 ['email', 'email', 'Email'],
 ['delivery_city', 'text', 'Delivery city'],
 ['where_is_it_going', 'radio', 'Where is it going?', [{ l: 'Ground floor or garage' }, { l: 'Basement, down stairs' }]],
 ['order', 'textarea', 'Order'],
 ['total', 'text', 'Total'],
 ['notes', 'textarea', 'Notes'],
];
const formOf = (list) => ({ id: 'form1', fields: list.map(([, type, label, options], index) => ({ id: `f${index}`, type, label, ...(options ? { options } : {}) })) });
const keyed = (form) => Object.fromEntries(Object.entries(bptCartFormFields(form)).map(([key, field]) => [key, field.id]));
const VALUES = { order_number: 'BPT-AB23', your_name: 'Pat Doe', phone: '(555) 555-0123', email: '', delivery_city: 'Elgin, IL', order: 'A table', total: '$1,700 plus delivery (quoted by Randy)', notes: 'Side door.' };
const forms = {
 'the label key is the studio’s': () => {
  assert.equal(bptCartLabelKey('Where is it going?'), 'where_is_it_going');
  assert.equal(bptCartLabelKey('Delivery city'), 'delivery_city');
  assert.equal(bptCartLabelKey(' Your name '), 'your_name');
  assert.equal(bptCartLabelKey('1. Élan'), 'elan');
 },
 'the order form, sent without keys, gets every answer': () => {
  assert.deepEqual(keyed(formOf(ORDER_FORM)), Object.fromEntries(ORDER_FORM.map(([key], index) => [key, `f${index}`])));
 },
 'other words for the same questions are found too': () => {
  const other = [
   ['order_number', 'text', 'Order #'],
   ['your_name', 'name', 'Name'],
   ['phone', 'phone', 'Best phone number'],
   ['email', 'email', 'Email (optional)'],
   ['delivery_city', 'text', 'City'],
   ['where_is_it_going', 'select', 'Any stairs?', [{ l: 'No stairs' }, { l: 'Basement' }]],
   ['order', 'textarea', 'Cart'],
   ['total', 'text', 'Order total'],
   ['notes', 'textarea', 'Anything else?'],
  ];
  assert.deepEqual(keyed(formOf(other)), Object.fromEntries(other.map(([key], index) => [key, `f${index}`])));
  assert.equal(keyed(formOf([['delivery_city', 'text', 'Delivery city and state']])).delivery_city, 'f0');
  assert.equal(keyed(formOf([['order', 'textarea', 'Items']])).order, 'f0');
  assert.deepEqual(keyed({ fields: [{ id: 'a', type: 'text', label: 'Anything', key: 'order' }, { id: 'b', type: 'page', label: 'Order' }, { id: 'c', type: 'text', label: 'Favourite colour' }] }), { order: 'a' });
  assert.deepEqual(keyed(null), {});
 },
 'answers go to field ids; the place is the form’s own choice': () => {
  const form = formOf(ORDER_FORM);
  assert.deepEqual(bptCartAnswers(form, VALUES, { place: 'basement', placeLabel: 'Basement, down stairs' }), { f0: 'BPT-AB23', f1: '(555) 555-0123', f2: 'Pat Doe', f4: 'Elgin, IL', f5: 'Basement, down stairs', f6: 'A table', f7: '$1,700 plus delivery (quoted by Randy)', f8: 'Side door.' });
  const worded = formOf([['where_is_it_going', 'radio', 'Where is it going?', [{ l: 'Main floor / garage' }, { l: 'Down the stairs' }]], ['notes', 'textarea', 'Notes']]);
  assert.equal(bptCartAnswers(worded, {}, { place: 'ground', placeLabel: 'Ground floor or garage' }).f0, 'Main floor / garage');
  assert.equal(bptCartAnswers(worded, {}, { place: 'basement', placeLabel: 'Basement, down stairs' }).f0, 'Down the stairs');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'No stairs' }, { l: 'Stairs' }] }, 'basement'), 'Stairs');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'No stairs' }, { l: 'Stairs' }] }, 'ground'), 'No stairs');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'Upstairs loft' }] }, 'basement', 'upstairs LOFT'), 'Upstairs loft');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'Street level' }, { l: 'Basement' }] }, 'ground'), 'Street level');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'Level with the drive' }, { l: 'Basement' }] }, 'ground'), 'Level with the drive');
  assert.equal(bptCartPlaceOption({ options: [{ l: 'Upstairs' }] }, 'ground'), '');
 },
 'a form with no question for the place still tells Randy': () => {
  const plain = formOf([['order', 'textarea', 'Order'], ['notes', 'textarea', 'Notes']]);
  assert.deepEqual(bptCartAnswers(plain, { order: 'A table', notes: 'Side door.' }, { place: 'basement', placeLabel: 'Basement, down stairs' }), { f0: 'A table', f1: 'Going to: Basement, down stairs\nSide door.' });
  assert.deepEqual(bptCartAnswers(formOf([['order', 'textarea', 'Order']]), { order: 'A table' }, { place: 'ground', placeLabel: 'Ground floor or garage' }), { f0: 'Going to: Ground floor or garage\nA table' });
  const odd = formOf([['where_is_it_going', 'radio', 'Where is it going?', [{ l: 'Upstairs' }]], ['notes', 'textarea', 'Notes']]);
  assert.deepEqual(bptCartAnswers(odd, {}, { place: 'basement', placeLabel: 'Basement, down stairs' }), { f1: 'Going to: Basement, down stairs' });
 },
 'answers are cut to what the studio takes': () => {
  const form = formOf([['order', 'textarea', 'Order'], ['total', 'text', 'Total']]);
  const out = bptCartAnswers(form, { order: 'x'.repeat(6000), total: 'y'.repeat(600) });
  assert.equal(out.f0.length, 5000);
  assert.equal(out.f1.length, 500);
 },
};

let failed = 0;
const run = (group) => {
 for (const [name, test] of Object.entries(group)) {
  try {
   test();
   console.log(`ok  ${name}`);
  } catch (error) {
   failed += 1;
   console.log(`✘   ${name}\n    ${error.message}`);
  }
 }
};
run(names);
run(server);
browser();
run(cases);
run(forms);
if (failed) {
 console.log(`\n${failed} failed`);
 process.exit(1);
}
console.log('\nbpt cart: all good');
