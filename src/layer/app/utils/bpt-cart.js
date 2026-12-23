// Bar Pool Tables' cart: the table (and the extras) a visitor wants, kept in
// their browser, and the orders they've sent. There is no checkout and no
// payment: bpt_cart posts the lines to the site's order form (Randy gets the
// form's email), saves the order here, and bpt_order draws it. Randy calls
// the buyer, quotes delivery and takes a deposit by phone.
//
// The approach is MILK's bag (app/utils/milk-bag.js), under bpt names. What
// differs: a table is one of a kind (always one, never twice), an extra is
// one per order, and a price is set, included, or Randy's to quote ('ask').
//
// Everything is safe on the server: reads come back empty and writes do
// nothing, so a block can call any of it while it renders. The browser's
// copy is read once the page is mounted (bptCartUse), so the server's empty
// cart and the first draw in the browser agree.
//
// Window events, each a CustomEvent:
//   bpt:cart:changed  { lines, count, subtotal, added? }  after every change
//   bpt:cart:open     {}  asks the header's drawer to open (bptCartAdd sends it)
import { getCurrentInstance, onMounted, reactive, readonly } from 'vue';

export const BPT_CART_KEY = 'bpt:cart:v1';
export const BPT_ORDERS_KEY = 'bpt:orders:v1';
export const BPT_ORDERS_KEPT = 10;
export const BPT_CART_MODES = ['set', 'included', 'ask'];
const MODE_TEXT = { included: 'Included', ask: 'Price from Randy' };

const browser = () => typeof window !== 'undefined' && typeof localStorage !== 'undefined';

function load(key, fallback) {
 if (!browser()) return fallback;
 try {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : fallback;
 } catch {
  return fallback;
 }
}

function keep(key, value) {
 if (!browser()) return false;
 try {
  localStorage.setItem(key, JSON.stringify(value));
  return true;
 } catch {
  return false; // private mode or full: the cart lives as long as the page
 }
}

function send(name, detail = {}) {
 if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return;
 window.dispatchEvent(new CustomEvent(name, { detail }));
}

const text = (value, max = 200) => String(value ?? '').trim().slice(0, max);
const TOKEN = /[{}]/; // a {token} nobody filled

// ── Money ──

// '$1,700' → 1700, '+ $50' → 50, '1700' → 1700. null for anything that is
// not one price: '', 'Free', 'Ask Randy', '$0'.
export function bptCartPrice(value) {
 if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
 const found = /^\+?\s*\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?$/.exec(String(value ?? '').trim());
 if (!found) return null;
 const n = Number(found[1].replace(/,/g, '') + (found[2] ?? ''));
 return Number.isFinite(n) && n > 0 ? n : null;
}

// 1700 → '$1,700', 12.5 → '$12.50'.
export function bptCartMoney(amount) {
 const n = Number(amount);
 if (!Number.isFinite(n)) return '';
 const whole = Math.round(n * 100) % 100 === 0;
 return `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

// ── A line ──

// A line as the store keeps it, or null when it can't be one: no id, no
// name, an id or a name still holding a { or } (a token nobody filled), or a
// set price that isn't a positive number.
export function bptCartLine(input) {
 if (!input || typeof input !== 'object') return null;
 const id = text(input.id, 80);
 const name = text(input.name, 160);
 if (!id || !name || TOKEN.test(id) || TOKEN.test(name)) return null;
 const priceMode = BPT_CART_MODES.includes(input.priceMode) ? input.priceMode : 'set';
 const price = priceMode === 'set' ? bptCartPrice(input.price) : 0;
 if (priceMode === 'set' && price === null) return null;
 const said = text(input.priceText, 40);
 const thumb = input.thumb && typeof input.thumb.src === 'string' && input.thumb.src ? { src: text(input.thumb.src, 2000), alt: text(input.thumb.alt) } : null;
 const detail = text(input.detail, 200);
 const to = text(input.to, 300);
 return {
  key: text(input.key, 200) || id,
  id,
  kind: input.kind === 'extra' ? 'extra' : 'table',
  name,
  detail: TOKEN.test(detail) ? '' : detail,
  priceMode,
  price,
  priceText: said && !TOKEN.test(said) ? said : priceMode === 'set' ? bptCartMoney(price) : MODE_TEXT[priceMode],
  thumb,
  to: TOKEN.test(to) ? '' : to,
  forTable: text(input.forTable, 80),
 };
}

// One line per id: a table is never in twice, an extra is one per order.
const clean = (lines) => {
 const seen = new Set();
 return (Array.isArray(lines) ? lines : []).map(bptCartLine).filter((line) => line && !seen.has(line.id) && seen.add(line.id));
};

export const bptCartSubtotal = (lines = []) => Math.round(lines.reduce((sum, line) => sum + (line?.priceMode === 'set' ? Number(line.price) || 0 : 0), 0) * 100) / 100;
const tablesIn = (lines = []) => lines.filter((line) => line.kind === 'table').length;

// ── The reactive copy (one per browser tab) ──

const state = reactive({ lines: [], count: 0, tables: 0, subtotal: 0, hasAsk: false, ready: false });
let listening = false;

function set(lines) {
 state.lines = lines;
 state.count = lines.length;
 state.tables = tablesIn(lines);
 state.subtotal = bptCartSubtotal(lines);
 state.hasAsk = lines.some((line) => line.priceMode === 'ask');
}

const detailOf = (lines) => ({ lines, count: lines.length, subtotal: bptCartSubtotal(lines) });

function listen() {
 if (listening || typeof window === 'undefined') return;
 listening = true;
 window.addEventListener('bpt:cart:changed', (event) => Array.isArray(event.detail?.lines) && set(clean(event.detail.lines)));
 // Another tab changed it (or cleared the browser's storage).
 window.addEventListener('storage', (event) => {
  if (event.key !== BPT_CART_KEY && event.key !== null) return;
  const lines = bptCartRead();
  set(lines);
  send('bpt:cart:changed', detailOf(lines));
 });
}

// The cart as a reactive object: cart.lines, cart.count, cart.tables (how
// many lines are tables), cart.subtotal (the set prices added up), cart.hasAsk
// (a line Randy has to price), cart.ready (false until it has been read in
// the browser). Read-only: change it with the functions below. Read them off
// the object, don't destructure. Empty on the server and until the component
// mounts.
export function bptCartUse() {
 if (typeof window !== 'undefined') {
  listen();
  const sync = () => {
   set(bptCartRead());
   state.ready = true;
  };
  if (getCurrentInstance()) onMounted(sync);
  else sync();
 }
 return readonly(state);
}

// ── Reading and changing it ──

export function bptCartRead() {
 const saved = load(BPT_CART_KEY, null);
 return saved && saved.v === 1 ? clean(saved.lines) : [];
}

function write(lines, added) {
 // On the server the shared state stays empty: it's every request's.
 if (!browser()) return lines;
 keep(BPT_CART_KEY, { v: 1, lines, at: new Date().toISOString() });
 set(lines);
 const detail = detailOf(lines);
 if (added) detail.added = added;
 send('bpt:cart:changed', detail);
 return lines;
}

// Asks the header's drawer to open.
export function bptCartOpen() {
 send('bpt:cart:open', {});
}

// Puts a line in. true when the cart holds it afterwards, false when it
// isn't a line (bptCartLine). A table already there changes nothing (and the
// drawer still opens); an extra already there takes the new words and price.
export function bptCartAdd(input, { open = true } = {}) {
 const line = bptCartLine(input);
 if (!line) return false;
 const lines = bptCartRead();
 const at = lines.findIndex((other) => other.id === line.id);
 if (at === -1) write([...lines, line], line);
 else if (line.kind === 'extra' && lines[at].kind === 'extra') {
  const next = { ...line, key: lines[at].key };
  if (JSON.stringify(next) !== JSON.stringify(lines[at])) write(lines.map((other, index) => (index === at ? next : other)));
 }
 if (open) bptCartOpen();
 return true;
}

// Takes a line out, by its key (or its id). Extras go beside a table: when
// the last table leaves, the extras leave with it.
export function bptCartRemove(key) {
 const wanted = text(key, 200);
 const lines = bptCartRead();
 const at = lines.findIndex((line) => line.key === wanted);
 const gone = at === -1 ? lines.findIndex((line) => line.id === wanted) : at;
 if (gone === -1) return;
 let left = lines.filter((line, index) => index !== gone);
 if (lines[gone].kind === 'table' && !tablesIn(left)) left = [];
 write(left);
}

// Whether a table or an extra with this id is in the cart.
export const bptCartHas = (id) => {
 const wanted = text(id, 80);
 return Boolean(wanted) && bptCartRead().some((line) => line.id === wanted);
};

export function bptCartClear() {
 write([]);
}

// ── Words for the email ──

// One line each: '8′ Valley Light Oak · Table 042524D · $1,700'.
export const bptCartText = (lines = []) => (Array.isArray(lines) ? lines : []).map((line) => [line?.name, line?.detail, line?.priceText].map((part) => text(part)).filter(Boolean).join(' · ')).filter(Boolean).join('\n');

const listed = (words) => (words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

// '$1,750 plus delivery (quoted by Randy); Simonis 860HR cloth upgrade priced
// on request'. Nothing with a set price: 'Price and delivery quoted by Randy'.
export function bptCartTotalText(lines = []) {
 const all = Array.isArray(lines) ? lines.filter(Boolean) : [];
 if (!all.length) return '';
 const sum = bptCartSubtotal(all);
 const asks = all.filter((line) => line.priceMode === 'ask').map((line) => text(line.name)).filter(Boolean);
 const head = sum > 0 ? `${bptCartMoney(sum)} plus delivery (quoted by Randy)` : 'Price and delivery quoted by Randy';
 return (asks.length ? `${head}; ${listed(asks)} priced on request` : head).slice(0, 500);
}

// The cart on the studio's canvas, where the visitor's own is empty: one
// table and two extras, in the store's shape.
export function bptCartSample() {
 return [
  { key: '042524D', id: '042524D', kind: 'table', name: '8′ Valley Light Oak', detail: 'Table 042524D', priceMode: 'set', price: 1700, priceText: '$1,700', thumb: null, to: '', forTable: '' },
  { key: 'package', id: 'package', kind: 'extra', name: 'Ready-to-Play Package', detail: '', priceMode: 'included', price: 0, priceText: 'Included with a deposit today', thumb: null, to: '', forTable: '042524D' },
  { key: 'stairs', id: 'stairs', kind: 'extra', name: 'Basement delivery', detail: '', priceMode: 'set', price: 50, priceText: '+ $50', thumb: null, to: '', forTable: '042524D' },
 ];
}

// ── Orders ──

// No 0/O or 1/I, so a number read over the phone can't be misheard.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const BPT_ORDER_PATTERN = /^[A-Z]{2,8}-[2-9A-HJ-NP-Z]{4}$/;

function randomIndex(random) {
 if (random) return Math.floor(random() * 32) % 32;
 const bytes = new Uint8Array(1);
 globalThis.crypto.getRandomValues(bytes);
 return bytes[0] % 32;
}

function orders() {
 const saved = load(BPT_ORDERS_KEY, []);
 return Array.isArray(saved) ? saved.filter((order) => order && typeof order.number === 'string') : [];
}

// 'BPT-' + 4 characters: two from the minute it's made and two random, so
// two orders in a row read differently. One already saved in this browser is
// never given again. A prefix that isn't two to eight letters is 'BPT'.
export function bptOrderNumber(prefix = 'BPT', { now = Date.now(), random } = {}) {
 const letters = String(prefix ?? '').trim().toUpperCase();
 const lead = /^[A-Z]{2,8}$/.test(letters) ? letters : 'BPT';
 const taken = new Set(orders().map((order) => order.number));
 const minute = Math.floor(now / 60000) % 1024;
 const head = ALPHABET[minute >> 5] + ALPHABET[minute & 31];
 for (let tries = 0; ; tries += 1) {
  const number = `${lead}-${head}${ALPHABET[randomIndex(random)]}${ALPHABET[randomIndex(random)]}`;
  if (!taken.has(number) || tries > 50) return number;
 }
}

// Saved newest first; the same number again replaces it. The last 10 kept.
export function bptOrderSave(order) {
 if (!order || typeof order.number !== 'string' || !order.number) return null;
 const saved = { ...order, lines: clean(order.lines), at: order.at ?? new Date().toISOString() };
 keep(BPT_ORDERS_KEY, [saved, ...orders().filter((other) => other.number !== saved.number)].slice(0, BPT_ORDERS_KEPT));
 return saved;
}

export const bptOrderRead = (number) => {
 const wanted = String(number ?? '').trim().toUpperCase();
 return (wanted && orders().find((order) => order.number === wanted)) || null;
};
export const bptOrderLast = () => orders()[0] ?? null;

// ── The order form ──
// bpt_cart draws its own fields and posts the site's order form. The studio
// sends a form's fields without their keys (publicFormDoc), so each answer
// finds its field as MILK's do (app/utils/milk-form-post.js): by the field's
// own key when one is sent, by the key the studio would give its label
// ("Delivery city" → delivery_city), then by what it asks (its type, its
// label, its choices). Each field answers one key, the surest pair first.
const FORM_HINTS = {
 order_number: { also: ['order_no', 'order_ref', 'order_id'], types: ['text', 'hidden'], label: /\border\b.*(number|\bno\b|#|\bid\b|\bref)/i },
 your_name: { also: ['name', 'full_name'], types: ['name', 'text'], sure: 'name', label: /\bname\b/i, not: /\b(user ?name|table|order|business)\b/i },
 phone: { also: ['your_phone', 'phone_number', 'mobile', 'cell'], types: ['phone', 'text'], sure: 'phone', label: /\b(phone|mobile|cell)\b/i },
 email: { also: ['your_email', 'email_address'], types: ['email'], sure: 'email', label: /e-?mail/i },
 delivery_city: { also: ['city', 'delivery_city_and_state', 'city_and_state', 'delivery_town', 'town'], types: ['text'], label: /\b(city|town)\b/i },
 where_is_it_going: { also: ['where_it_is_going', 'where_is_the_table_going', 'going_to', 'floor', 'stairs'], types: ['radio', 'select'], label: /\bwhere\b|\b(floor|stairs|basement)\b/i, options: /basement|stairs|ground|garage/i },
 order: { also: ['cart', 'items', 'your_order', 'the_order'], types: ['textarea', 'text', 'hidden'], label: /\b(order|cart|items?)\b/i, not: /number|\bno\b|#|\b(id|ref|total|amount)\b/i },
 total: { also: ['order_total'], types: ['text', 'hidden'], label: /\b(total|amount)\b/i },
 notes: { also: ['note', 'anything_else', 'message', 'comments'], types: ['textarea', 'text'], label: /\bnotes?\b|anything else|message|comments?/i },
};

// The studio's key for a label (formFieldKey in the studio's forms.js).
export function bptCartLabelKey(label) {
 return String(label ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^[^a-z]+/, '')
  .slice(0, 40)
  .replace(/_+$/, '');
}

const optionLabel = (option) => String(option?.l ?? option?.label ?? option ?? '').trim();

function hintScore(key, hint, field) {
 const label = String(field.label ?? '').trim();
 if (!hint.types.includes(field.type) || hint.not?.test(label)) return 0;
 const own = bptCartLabelKey(label);
 if (own === key) return 10;
 if (hint.also.includes(own)) return 9;
 const named = hint.label.test(label);
 const offers = hint.options ? (field.options ?? []).some((option) => hint.options.test(optionLabel(option))) : false;
 if (named) return offers ? 4 : 3;
 if (offers) return 3;
 return hint.sure === field.type ? 2 : 0; // a Name, Phone or Email field is enough on its own
}

// { order_number: field, your_name: field, … } for the fields the form has.
export function bptCartFormFields(form) {
 const fields = (form?.fields ?? []).filter((field) => field?.id && field.type !== 'page');
 const out = {};
 const taken = new Set();
 for (const field of fields) {
  if (field.key && FORM_HINTS[field.key] && !out[field.key]) {
   out[field.key] = field;
   taken.add(field.id);
  }
 }
 const pairs = [];
 fields.forEach((field, index) => {
  if (taken.has(field.id)) return;
  for (const [key, hint] of Object.entries(FORM_HINTS)) {
   const score = out[key] ? 0 : hintScore(key, hint, field);
   if (score) pairs.push({ key, field, score, index });
  }
 });
 pairs.sort((a, b) => b.score - a.score || a.index - b.index);
 for (const { key, field } of pairs) {
  if (out[key] || taken.has(field.id)) continue;
  out[key] = field;
  taken.add(field.id);
 }
 return out;
}

// The form's own choice for where the table goes ('ground' or 'basement'),
// or '' when it offers none that fits. `shown` is the cart's own label.
export function bptCartPlaceOption(field, place, shown = '') {
 const options = (field?.options ?? []).map(optionLabel).filter(Boolean);
 const same = options.find((label) => label.toLowerCase() === text(shown).toLowerCase());
 if (same) return same;
 const down = (label) => /\b(basement|stairs|down|lower level)\b/i.test(label) && !/\bno stairs\b/i.test(label);
 if (place === 'basement') return options.find(down) ?? '';
 if (place !== 'ground') return '';
 // Its own word for the ground floor, or, of two choices, the one that isn't the basement.
 return options.find((label) => /\b(ground|garage|main|first|street)\b|\bno stairs\b/i.test(label)) ?? (options.length === 2 && options.some(down) ? options.find((label) => !down(label)) : '') ?? '';
}

// { key: words } → { fieldId: words }, cut to what the studio takes (a short
// answer 500 characters, a long one 5,000). `place` is 'ground' or
// 'basement', `placeLabel` the cart's words for it. A form with no question
// for it (or no choice that fits) gets it at the top of the notes, or of the
// order, so Randy still reads it.
export function bptCartAnswers(form, values = {}, { place = '', placeLabel = '' } = {}) {
 const fields = bptCartFormFields(form);
 const words = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, String(value ?? '').trim()]));
 const answers = {};
 let placed = !place;
 if (place && fields.where_is_it_going) {
  const option = bptCartPlaceOption(fields.where_is_it_going, place, placeLabel);
  if (option) {
   answers[fields.where_is_it_going.id] = option;
   placed = true;
  }
 }
 if (!placed) {
  const line = `Going to: ${placeLabel || place}`;
  const key = fields.notes ? 'notes' : 'order';
  words[key] = words[key] ? `${line}\n${words[key]}` : line;
 }
 for (const [key, field] of Object.entries(fields)) {
  if (key === 'where_is_it_going' || !words[key]) continue;
  answers[field.id] = words[key].slice(0, field.type === 'textarea' ? 5000 : 500);
 }
 return answers;
}
