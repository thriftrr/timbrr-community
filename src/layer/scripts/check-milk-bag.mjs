// Checks MILK's bag store (app/utils/milk-bag.js) with a stand-in browser:
//   node layer/scripts/check-milk-bag.mjs
// Money, totals, one-of-a-kind rules, order numbers, saved orders, the Venmo
// link, the events the drawer listens for, that the server side is inert, and
// how a form send (milk-form-post.js) places a 422 and says what went wrong.
import assert from 'node:assert/strict';

const bag = await import('../app/utils/milk-bag.js');
const {
 MILK_BAG_KEY,
 MILK_ORDERS_KEY,
 MILK_ORDER_PATTERN,
 addToBag,
 bagCount,
 bagDigitalOnly,
 bagHasOne,
 bagLinesText,
 bagSubtotal,
 clearBag,
 holdUntil,
 lastOrder,
 milkLine,
 milkMoney,
 newOrderNumber,
 readBag,
 readOrder,
 removeLine,
 saveOrder,
 setQty,
 useMilkBag,
 venmoLink,
} = bag;

const hoodie = { id: 'luci-hoodie', name: 'LUCI Hoodie', option: 'Black · Size L', price: 65, kind: 'hoodie' };
const jacket = { id: 'bleach-drip-work-jacket', name: 'Bleach-drip work jacket', option: '1 of 1 · fits L', price: 140, kind: 'oneoff', one: true };
const beat = { id: 'cold-water', name: 'Cold water', option: 'Lease (WAV + MP3)', price: 40, kind: 'beat' };

// The server first: no window, no storage.
const server = {
 'reads are empty and writes do nothing on the server': () => {
  assert.deepEqual(readBag(), []);
  assert.equal(lastOrder(), null);
  assert.ok(Array.isArray(addToBag(hoodie)));
  assert.deepEqual(readBag(), []);
  assert.equal(useMilkBag().count, 0);
  assert.match(newOrderNumber(), MILK_ORDER_PATTERN);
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
 'money reads like the design': () => {
  assert.equal(milkMoney(65), '$65');
  assert.equal(milkMoney(1250), '$1,250');
  assert.equal(milkMoney(12.5), '$12.50');
  assert.equal(milkMoney(0), '$0');
  assert.equal(milkMoney('x'), '');
 },
 'a line is cleaned, keyed and typed': () => {
  const line = milkLine({ ...hoodie, qty: '2' });
  assert.equal(line.key, 'luci-hoodie|black|size-l');
  assert.equal(line.qty, 2);
  assert.equal(line.digital, false);
  assert.equal(line.one, false);
  assert.equal(milkLine(beat).digital, true);
  assert.equal(milkLine({ ...jacket, one: false }).one, true, 'a one-off is one of a kind whatever it says');
  assert.equal(milkLine({ ...jacket, qty: 3 }).qty, 1);
  assert.equal(milkLine({ id: 'x', name: 'X' }), null, 'no price, no line');
  assert.equal(milkLine({ ...hoodie, key: 'luci-hoodie|black|L' }).key, 'luci-hoodie|black|L');
  assert.equal(milkLine({ ...hoodie, kind: 'boat' }).kind, 'other');
 },
 'adding: same key adds qty, a one of a kind stays at 1, events go out': () => {
  window.addEventListener('milk:bag:changed', (event) => events.push(['changed', event.detail]));
  window.addEventListener('milk:bag:open', () => events.push(['open']));
  addToBag(hoodie);
  addToBag(hoodie, { open: false });
  addToBag(jacket);
  addToBag(jacket);
  const lines = readBag();
  assert.equal(lines.length, 2);
  assert.equal(lines[0].qty, 2);
  assert.equal(lines[1].qty, 1);
  assert.equal(events.filter(([name]) => name === 'open').length, 3);
  const last = events.filter(([name]) => name === 'changed').at(-1)[1];
  assert.equal(last.count, 3);
  assert.equal(last.subtotal, 270);
  assert.equal(last.added.key, milkLine(jacket).key);
  assert.equal(JSON.parse(localStorage.getItem(MILK_BAG_KEY)).v, 1);
 },
 'replace: adding again swaps the line (one copy, the latest price)': () => {
  const tape = { id: 'tape-x', name: 'Tape', option: 'Digital tape', price: 15, kind: 'tape' };
  addToBag(tape, { open: false, replace: true });
  addToBag({ ...tape, price: 20 }, { open: false, replace: true });
  const mine = readBag().filter((line) => line.id === 'tape-x');
  assert.equal(mine.length, 1);
  assert.equal(mine[0].qty, 1);
  assert.equal(mine[0].price, 20);
  removeLine(mine[0].key);
  assert.equal(readBag().length, 2);
 },
 'totals and words': () => {
  const lines = readBag();
  assert.equal(bagCount(lines), 3);
  assert.equal(bagSubtotal(lines), 270);
  assert.equal(bagHasOne(lines), true);
  assert.equal(bagDigitalOnly(lines), false);
  assert.equal(bagDigitalOnly([milkLine(beat)]), true);
  assert.equal(bagDigitalOnly([]), false);
  assert.equal(bagLinesText(lines), 'LUCI Hoodie · Black · Size L · qty 2 · $130\nBleach-drip work jacket · 1 of 1 · fits L · qty 1 · $140');
 },
 'qty: set, clamp, a one of a kind locked, 0 removes': () => {
  const [h, j] = readBag();
  setQty(h.key, 5);
  setQty(j.key, 4);
  assert.deepEqual(readBag().map((line) => line.qty), [5, 1]);
  setQty(h.key, 999);
  assert.equal(readBag()[0].qty, 20);
  setQty(h.key, 0);
  assert.equal(readBag().length, 1);
  removeLine(j.key);
  assert.deepEqual(readBag(), []);
  addToBag(beat, { open: false });
  clearBag();
  assert.deepEqual(readBag(), []);
 },
 'a broken bag in storage reads as empty': () => {
  localStorage.setItem(MILK_BAG_KEY, '{nope');
  assert.deepEqual(readBag(), []);
  localStorage.setItem(MILK_BAG_KEY, JSON.stringify({ v: 2, lines: [hoodie] }));
  assert.deepEqual(readBag(), []);
  localStorage.setItem(MILK_BAG_KEY, JSON.stringify({ v: 1, lines: [hoodie, { id: 'bad' }, hoodie] }));
  assert.equal(readBag().length, 1, 'bad and repeated lines dropped');
  clearBag();
 },
 'the reactive bag follows the store': () => {
  const live = useMilkBag();
  addToBag(hoodie, { open: false });
  assert.equal(live.count, 1);
  assert.equal(live.subtotal, 65);
  window.dispatchEvent(new CustomEvent('milk:bag:changed', { detail: { lines: [] } }));
  assert.equal(live.count, 0);
  clearBag();
 },
 'order numbers: LUCI-XXXX, no 0/O/1/I, never one already saved': () => {
  for (let i = 0; i < 300; i += 1) {
   const number = newOrderNumber();
   assert.match(number, MILK_ORDER_PATTERN);
   assert.doesNotMatch(number.slice(5), /[01OI]/);
  }
  assert.match(newOrderNumber('MILK'), /^MILK-/);
  const fixed = { now: Date.UTC(2026, 11, 16, 12, 0), random: () => 0 };
  const first = newOrderNumber('LUCI', fixed);
  saveOrder({ number: first, lines: [] });
  let calls = 0;
  const second = newOrderNumber('LUCI', { ...fixed, random: () => (calls++ < 2 ? 0 : 0.5) });
  assert.notEqual(second, first);
  assert.equal(second.slice(0, 7), first.slice(0, 7), 'same minute, same first two');
  localStorage.removeItem(MILK_ORDERS_KEY);
 },
 'orders: saved newest first, read back by number, the last 10 kept': () => {
  for (let i = 0; i < 12; i += 1) saveOrder({ number: `LUCI-AA${'23456789ABCD'[i]}2`, at: '2026-12-16T12:00:00.000Z', lines: [hoodie], subtotal: 65, shipping: 8, total: 73 });
  assert.equal(JSON.parse(localStorage.getItem(MILK_ORDERS_KEY)).length, 10);
  assert.equal(lastOrder().number, 'LUCI-AAD2');
  assert.equal(readOrder('luci-aac2').total, 73);
  assert.equal(readOrder('LUCI-AA22'), null, 'the oldest fell off');
  saveOrder({ number: 'LUCI-AAC2', total: 1 });
  assert.equal(lastOrder().total, 1);
  assert.equal(saveOrder({}), null);
  assert.equal(readOrder('LUCI-AAC2').lines.length, 0);
 },
 'a hold lasts 48 hours': () => {
  assert.equal(holdUntil('2026-12-16T12:00:00.000Z'), '2026-12-18T12:00:00.000Z');
  assert.equal(holdUntil('not a date'), null);
 },
 'the Venmo link carries who, how much and why': () => {
  assert.equal(venmoLink({ handle: '@luci-art', amount: 73, note: 'LUCI-7KQ2 · LUCI Hoodie' }), 'https://venmo.com/?txn=pay&recipients=luci-art&amount=73&note=LUCI-7KQ2%20%C2%B7%20LUCI%20Hoodie');
  assert.equal(venmoLink({ handle: 'luci', amount: 12.5, note: 'a&b=c' }), 'https://venmo.com/?txn=pay&recipients=luci&amount=12.50&note=a%26b%3Dc');
  const url = new URL(venmoLink({ handle: '@x', amount: 1250, note: 'LUCI-ABCD' }));
  assert.equal(url.searchParams.get('amount'), '1250');
  assert.equal(url.searchParams.get('note'), 'LUCI-ABCD');
 },
};

let failed = 0;
// The studio sends a form's fields without their keys (publicFormDoc), so the
// blocks that post to one (milk_bag, milk_brief, milk_signup) find them by label and type.
const { milkFormKeys, milkAnswers, placeFormErrors, formSendAnswers } = await import('../app/utils/milk-form-post.js');
const keyed = (form) => Object.fromEntries(Object.entries(milkFormKeys(form)).map(([key, field]) => [key, field.id]));
const forms = {
 'a form sent without keys still gets every answer (Order request, Hire me, Drops list)': () => {
  const order = [['order_number', 'text', 'Order number'], ['your_name', 'name', 'Name'], ['email', 'email', 'Email'], ['phone', 'phone', 'Phone (optional)'], ['delivery', 'radio', 'How do you want it?', [{ l: 'Ship it' }, { l: 'Pick up' }, { l: 'Digital' }]], ['address', 'textarea', 'Shipping address'], ['venmo', 'text', 'Venmo username'], ['notes', 'textarea', 'Notes (optional)'], ['bag', 'textarea', 'Bag'], ['total', 'text', 'Total']];
  const hire = [['needs', 'checkbox', 'What do you need?'], ['have', 'radio', 'What do you have so far?'], ['songs', 'number', 'How many songs?'], ['details', 'textarea', 'Tell me about it'], ['references', 'textarea', 'References (links)'], ['deadline', 'text', 'When do you need it by?'], ['files', 'text', 'Files (optional)'], ['your_name', 'name', 'Your name'], ['email', 'email', 'Email'], ['phone', 'phone', 'Phone']];
  for (const list of [order, hire, [['email', 'email', 'Email']]]) {
   const fields = list.map(([key, type, label, options], index) => ({ id: `f${index}`, type, label, ...(options ? { options } : {}) }));
   assert.deepEqual(keyed({ fields }), Object.fromEntries(list.map(([key], index) => [key, `f${index}`])));
  }
 },
 'a short name rides on the line for the hold words, else the name': () => {
  const jacket = milkLine({ id: 'j', name: 'Bleach-drip work jacket', short: 'jacket', price: 140, kind: 'oneoff' });
  assert.equal(bag.milkShortName(jacket), 'jacket');
  assert.equal(bag.milkShortName(milkLine({ id: 'h', name: 'LUCI Hoodie', price: 65 })), 'LUCI Hoodie');
  assert.equal('short' in milkLine({ id: 'h', name: 'LUCI Hoodie', price: 65 }), false);
 },
 'a key the studio does send wins, and each field answers once': () => {
  const form = { fields: [{ id: 'a', type: 'email', label: 'Email', key: 'work' }, { id: 'b', type: 'email', label: 'Home email' }, { id: 'c', type: 'page', label: 'Step' }] };
  assert.deepEqual(keyed(form), { work: 'a', email: 'b' });
  assert.deepEqual(milkAnswers(form, { email: 'x@y.co', work: 'w@y.co', nope: 1 }), { b: 'x@y.co', a: 'w@y.co' });
 },
 'a 422 goes on the block\'s own boxes, the rest by Send (milk_bag, bpt_cart, bpt_builder)': () => {
  const fields = { your_name: { id: 'a' }, address_line_1: { id: 'b' }, bag: { id: 'c' } };
  const KEYS = { your_name: 'name', address_line_1: 'line1', bag: null };
  assert.deepEqual(placeFormErrors({ a: 'Add your name.', b: 'Add the street.', c: 'Too long.', z: 'Gone.', y: '' }, fields, (key) => KEYS[key]), { placed: { name: 'Add your name.', line1: 'Add the street.' }, rest: ['Too long.', 'Gone.'] });
 },
};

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
run(server);
browser();
run(cases);
run(forms);
if (failed) {
 console.log(`\n${failed} failed`);
 process.exit(1);
}
// ── Ship sizes and boxes ──
{
 const { milkLine: line, bagBoxes, bagShipPoints, milkBoxWords, milkShipSize } = bag;
 const L = (kind, qty = 1, ship) => line({ id: `${kind}-${qty}-${ship ?? ''}`, name: kind, price: 10, kind, qty, ship });
 assert.equal(milkShipSize('tee'), 'small');
 assert.equal(milkShipSize('hoodie'), 'medium');
 assert.equal(milkShipSize('original'), 'large');
 assert.equal(milkShipSize('beat'), 'none');
 assert.equal(L('beat').ship, 'none');
 assert.equal(L('tee', 1, 'large').ship, 'large', 'a given ship size wins over the kind');
 assert.equal(line({ id: 'old', name: 'Old', price: 5, kind: 'other' }).ship, 'medium', 'an old line with no ship size: medium');
 const run = (lines, boxes) => { const r = bagBoxes(lines, boxes); return `${r.points}:${r.boxes.join('+')}:${r.price}`; };
 assert.equal(run([L('sticker')]), '1:small:10');
 assert.equal(run([L('tee', 2), L('hoodie')]), '5:medium+medium:40', 'cheapest that fits: 2 mediums ($40), not a large ($50)');
 assert.equal(run([L('hoodie'), L('beat')]), '3:medium:20', 'files count nothing');
 assert.equal(run([L('original'), L('tee')]), '7:large+small:60');
 assert.equal(run([L('original'), L('hoodie'), L('tee')]), '10:large+medium+small:80', 'the original fills a large; the rest go cheapest');
 assert.equal(run([L('original')]), '6:large:50', 'a large thing never goes in two mediums');
 assert.equal(run([L('tee', 4)]), '4:medium+small:30');
 assert.equal(run([L('hoodie', 2)]), '6:medium+medium:40', 'a medium thing can go in a medium box');
 assert.equal(run([L('tee', 20), L('sticker', 20), L('hoodie', 20)]).split(':')[2], '850', 'over 40 things (100 pts): the greedy rule, 17 large boxes');
 assert.equal(run([L('beat')]), '0::0');
 assert.equal(run([L('tee')], { small_price: 12 }), '1:small:12', 'the block sets the prices');
 assert.equal(bagShipPoints([L('tee', 3)]), 3);
 assert.equal(milkBoxWords(['large', 'medium']), 'large + medium box');
 assert.equal(milkBoxWords(['large', 'large']), '2 large boxes');
 assert.equal(milkBoxWords(['medium'], { medium: 'Priority medium' }), 'Priority medium box');
 console.log('ok  ship sizes, box points and boxes');
}

// ── Sending (formSendAnswers, shared by milk_bag, bpt_cart, bpt_builder, milk_brief, milk_signup) ──
// A stand-in fetch: no browser words escape, and a stalled send stops.
{
 const realFetch = globalThis.fetch;
 const realWindow = globalThis.window;
 globalThis.window = { location: { pathname: '/bag' } };
 const answerWith = (status, body) => async () => ({ status, ok: status < 300, json: async () => body });
 const form = { id: 'f1', ticket: 't' };
 const said = async (options) => {
  try {
   return await formSendAnswers({ form, answers: {}, opened: 1, ...options });
  } catch (error) {
   return error.message;
  }
 };
 globalThis.fetch = answerWith(200, { ok: true });
 assert.deepEqual(await said(), { ok: true });
 globalThis.fetch = answerWith(422, { errors: { a: 7 } });
 assert.deepEqual(await said(), { errors: { a: '7' } });
 globalThis.fetch = answerWith(413, null);
 assert.equal(await said(), 'That is too much to send in one go.');
 globalThis.fetch = answerWith(500, null);
 assert.equal(await said(), '', "a server error leaves the block's own words");
 globalThis.fetch = async () => {
  throw new TypeError('Failed to fetch');
 };
 assert.equal(await said(), '', "a dropped connection never shows the browser's words");
 globalThis.fetch = (url, init) => new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
 assert.equal(await said({ timeout: 10 }), 'That took too long. Check your connection and try again.');
 assert.equal(await said({ timeout: 10, tooLong: 'Call Randy.' }), 'Call Randy.');
 globalThis.fetch = realFetch;
 globalThis.window = realWindow;
 console.log('ok  sending: 413 words, no browser words, a stalled send stops');
}

console.log('\nmilk bag: all good');
