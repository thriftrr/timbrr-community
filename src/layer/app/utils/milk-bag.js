// MILK's bag (LUCI's shop, docs/README.md § Community): what a visitor wants
// to buy, kept in their browser, and the orders they've sent. There's no
// checkout: milk_bag posts the lines to the Order request form, saves the
// order here, and milk_ticket draws it with a Venmo link to pay.
//
// Everything is safe on the server: reads come back empty and writes do
// nothing, so a block can call any of it while it renders. The browser's
// copy is read once the page is mounted (useMilkBag), so the server's empty
// bag and the first draw in the browser agree.
//
// Window events, each a CustomEvent:
//   milk:bag:changed  { lines, count, subtotal, added? }  after every change
//   milk:bag:open     {}  asks the drawer to open (addToBag sends it)
import { getCurrentInstance, onMounted, reactive, readonly } from 'vue';

export const MILK_BAG_KEY = 'milk:bag:v1';
export const MILK_ORDERS_KEY = 'milk:orders:v1';
export const MILK_ORDERS_KEPT = 10;
export const MILK_QTY_MAX = 20;
export const MILK_HOLD_HOURS = 48;
export const MILK_KINDS = ['tee', 'hoodie', 'oneoff', 'original', 'print', 'sticker', 'beat', 'tape', 'other'];
// How big a thing is to ship (a product's Ship size). Empty or unknown: by its
// kind, so a bag kept before ship sizes existed still adds up sensibly.
export const MILK_SHIP_SIZES = ['small', 'medium', 'large', 'none'];
const SHIP_BY_KIND = { sticker: 'small', tee: 'small', print: 'small', hoodie: 'medium', oneoff: 'medium', original: 'large', other: 'medium', beat: 'none', tape: 'none' };
export const milkShipSize = (kind, given, digital = false) => (digital ? 'none' : MILK_SHIP_SIZES.includes(given) ? given : (SHIP_BY_KIND[kind] ?? 'medium'));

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
  return false; // private mode or full: the bag lives as long as the page
 }
}

function send(name, detail = {}) {
 if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return;
 window.dispatchEvent(new CustomEvent(name, { detail }));
}

const text = (value, max = 200) => String(value ?? '').trim().slice(0, max);
const slug = (value) =>
 text(value)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

// A line as the store keeps it, or null when it can't be one (no id or name,
// no price). One of a kind is always qty 1; beats and tapes are digital.
export function milkLine(input) {
 if (!input || typeof input !== 'object') return null;
 const id = text(input.id, 80);
 const name = text(input.name, 120);
 const price = Number(input.price);
 if (!id || !name || !Number.isFinite(price) || price < 0) return null;
 const option = text(input.option, 120);
 const kind = MILK_KINDS.includes(input.kind) ? input.kind : 'other';
 const one = Boolean(input.one) || kind === 'oneoff' || kind === 'original';
 const qty = one ? 1 : Math.min(MILK_QTY_MAX, Math.max(1, Math.floor(Number(input.qty) || 1)));
 const thumb = input.thumb && typeof input.thumb.src === 'string' && input.thumb.src ? { src: input.thumb.src, alt: text(input.thumb.alt) } : null;
 const art = input.art && typeof input.art === 'object' ? { kind: text(input.art.kind, 20), tone: text(input.art.tone, 20), print: text(input.art.print, 40) } : null;
 return {
  key: text(input.key, 200) || [id, ...option.split(/\s*·\s*/).map(slug).filter(Boolean)].join('|'),
  id,
  name,
  option,
  qty,
  price: Math.round(price * 100) / 100,
  kind,
  one,
  digital: input.digital == null ? kind === 'beat' || kind === 'tape' : Boolean(input.digital),
  thumb,
  art,
  to: text(input.to, 300),
  ship: milkShipSize(kind, input.ship, input.digital == null ? kind === 'beat' || kind === 'tape' : Boolean(input.digital)),
  // A short name for the hold words ("The jacket goes on hold…"), when it has one.
  ...(text(input.short, 40) ? { short: text(input.short, 40) } : {}),
 };
}

// What the words call a line's piece: its short name, else its name.
export const milkShortName = (line) => line?.short || line?.name || '';

const clean = (lines) => {
 const seen = new Set();
 return (Array.isArray(lines) ? lines : []).map(milkLine).filter((line) => line && !seen.has(line.key) && seen.add(line.key));
};

export const bagCount = (lines = []) => lines.reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
export const bagSubtotal = (lines = []) => Math.round(lines.reduce((sum, line) => sum + (Number(line.price) || 0) * (Number(line.qty) || 0), 0) * 100) / 100;
// Nothing to ship: every line is a beat or a tape (and there is a line).
export const bagDigitalOnly = (lines = []) => lines.length > 0 && lines.every((line) => line.digital);
// Something to ship or pick up: any line that isn't a beat or a tape.
export const bagHasGoods = (lines = []) => lines.some((line) => !line.digital);

// ── Shipping by boxes ──
// Each thing counts points by its ship size (small 1, medium 3, large 6); the
// bag's points pick the smallest box they fit (small up to 1 point, $10;
// medium up to 3, $20; large up to 6, $50). More than the large box holds:
// large boxes until what's left fits one box, then the smallest that fits it
// (8 points: large + medium, $70). Every number is the bag block's to change.
export const MILK_BOX_DEFAULTS = { points_small: 1, points_medium: 3, points_large: 6, small_fits: 1, small_price: 10, medium_fits: 3, medium_price: 20, large_fits: 6, large_price: 50 };
const num = (value, fallback) => (Number.isFinite(Number(value)) && Number(value) >= 0 && value !== '' && value != null ? Number(value) : fallback);
export function milkBoxRules(boxes = {}) {
 const b = { ...MILK_BOX_DEFAULTS, ...(boxes && typeof boxes === 'object' ? boxes : {}) };
 const points = { small: num(b.points_small, 1), medium: num(b.points_medium, 3), large: num(b.points_large, 6), none: 0 };
 const tiers = ['small', 'medium', 'large']
  .map((size) => ({ size, fits: num(b[`${size}_fits`], MILK_BOX_DEFAULTS[`${size}_fits`]), price: num(b[`${size}_price`], MILK_BOX_DEFAULTS[`${size}_price`]) }))
  .filter((tier) => tier.fits > 0)
  .sort((a, b2) => a.fits - b2.fits);
 return { points, tiers };
}
export const bagShipPoints = (lines = [], boxes = {}) => {
 const { points } = milkBoxRules(boxes);
 return lines.reduce((sum, line) => sum + (line.digital ? 0 : (points[line.ship] ?? points.medium)) * (Number(line.qty) || 0), 0);
};
// The cheapest boxes that hold the bag (Jon, 17 Dec: "cheapest combination that fits"). A thing goes
// in a box its own size or bigger (a large original never rides in two mediums), and a box holds up to
// its points. Ties go to fewer boxes; biggest box first. null when the bag is too big to search (the
// greedy rule below takes over) or a size has no box of its own size or bigger.
function cheapestBoxes(lines, boxes) {
 const { points, tiers } = milkBoxRules(boxes);
 const order = ['small', 'medium', 'large'];
 const count = { small: 0, medium: 0, large: 0 };
 for (const line of lines) {
  if (line.digital) continue;
  const size = order.includes(line.ship) ? line.ship : (line.ship === 'none' ? null : 'medium');
  if (size && points[size] > 0) count[size] += Number(line.qty) || 0;
 }
 if (count.small + count.medium + count.large > 40) return null;
 const holds = tiers.map((tier) => ({ tier, rank: order.indexOf(tier.size) }));
 for (const size of order) if (count[size] && !holds.some((h) => h.rank >= order.indexOf(size))) return null;
 const memo = new Map();
 const solve = (l, m, sm) => {
  if (!l && !m && !sm) return { price: 0, boxes: [] };
  const key = `${l},${m},${sm}`;
  if (memo.has(key)) return memo.get(key);
  let best = null;
  for (const { tier, rank } of holds) {
   // Every fullest fill: so many large, so many medium, then as many small as still fit.
   for (let a = rank >= 2 ? Math.min(l, Math.floor(tier.fits / points.large + 1e-9)) : 0; a >= 0; a--) {
    const roomA = tier.fits - a * points.large;
    for (let b = rank >= 1 ? Math.min(m, Math.floor(roomA / points.medium + 1e-9)) : 0; b >= 0; b--) {
     const c = Math.min(sm, Math.floor((roomA - b * points.medium) / points.small + 1e-9));
     if (a + b + c === 0) continue;
     const rest = solve(l - a, m - b, sm - c);
     if (!rest) continue;
     const price = rest.price + tier.price;
     const n = rest.boxes.length + 1;
     if (!best || price < best.price - 1e-9 || (Math.abs(price - best.price) < 1e-9 && n < best.boxes.length)) best = { price, boxes: [tier, ...rest.boxes] };
    }
   }
  }
  memo.set(key, best);
  return best;
 };
 const found = solve(count.large, count.medium, count.small);
 return found ? [...found.boxes].sort((x, y) => y.fits - x.fits) : null;
}
// { points, boxes: ['large', 'medium'], price } for the bag's physical things.
export function bagBoxes(lines = [], boxes = {}) {
 const { tiers } = milkBoxRules(boxes);
 let left = bagShipPoints(lines, boxes);
 const points = left;
 const picked = [];
 if (left <= 0 || !tiers.length) return { points, boxes: picked, price: 0 };
 const packed = cheapestBoxes(lines, boxes);
 if (packed) return { points, boxes: packed.map((tier) => tier.size), price: Math.round(packed.reduce((sum, tier) => sum + tier.price, 0) * 100) / 100 };
 const biggest = tiers[tiers.length - 1];
 while (left > biggest.fits && picked.length < 50) {
  picked.push(biggest);
  left -= biggest.fits;
 }
 if (left > 0) picked.push(tiers.find((tier) => tier.fits >= left) ?? biggest);
 return { points, boxes: picked.map((tier) => tier.size), price: Math.round(picked.reduce((sum, tier) => sum + tier.price, 0) * 100) / 100 };
}
// 'medium box', 'large + medium box', '2 large boxes'.
export function milkBoxWords(sizes = [], names = {}) {
 const name = (size) => String(names?.[size] ?? size).trim() || size;
 if (!sizes.length) return '';
 if (sizes.length > 1 && sizes.every((size) => size === sizes[0])) return `${sizes.length} ${name(sizes[0])} boxes`;
 return `${sizes.map(name).join(' + ')} box`;
}

// Any one-of-a-kind piece: ordering it puts it on hold for 48 hours.
export const bagHasOne = (lines = []) => lines.some((line) => line.one);

// ── The reactive copy (one per browser tab) ──

const state = reactive({ lines: [], count: 0, subtotal: 0 });
let listening = false;

function set(lines) {
 state.lines = lines;
 state.count = bagCount(lines);
 state.subtotal = bagSubtotal(lines);
}

function listen() {
 if (listening || typeof window === 'undefined') return;
 listening = true;
 window.addEventListener('milk:bag:changed', (event) => Array.isArray(event.detail?.lines) && set(clean(event.detail.lines)));
 window.addEventListener('storage', (event) => {
  if (event.key !== MILK_BAG_KEY && event.key !== null) return;
  const lines = readBag();
  set(lines);
  send('milk:bag:changed', { lines, count: bagCount(lines), subtotal: bagSubtotal(lines) });
 });
}

// The bag as a reactive object: `bag.lines`, `bag.count`, `bag.subtotal`
// (read-only; change it with the functions below). Read them off the object,
// don't destructure. Empty on the server and until the component mounts.
export function useMilkBag() {
 if (typeof window !== 'undefined') {
  listen();
  const sync = () => set(readBag());
  if (getCurrentInstance()) onMounted(sync);
  else sync();
 }
 return readonly(state);
}

// ── Reading and changing it ──

export function readBag() {
 const saved = load(MILK_BAG_KEY, null);
 return saved && saved.v === 1 ? clean(saved.lines) : [];
}

function write(lines, added) {
 // On the server the shared state stays empty: it's every request's.
 if (!browser()) return lines;
 keep(MILK_BAG_KEY, { v: 1, lines, at: new Date().toISOString() });
 set(lines);
 const detail = { lines, count: bagCount(lines), subtotal: bagSubtotal(lines) };
 if (added) detail.added = added;
 send('milk:bag:changed', detail);
 return lines;
}

// Adds a line (or more of it, when its key is already in the bag: a one of a
// kind stays at 1). `replace`: a line already there is swapped for this one,
// qty and price and all (a name-your-price tape: one copy, the latest price).
// Returns the bag's lines, or null when the line isn't one.
export function addToBag(input, { open = true, replace = false } = {}) {
 const line = milkLine(input);
 if (!line) return null;
 const lines = readBag();
 const at = lines.findIndex((other) => other.key === line.key);
 let added = line;
 if (at === -1) lines.push(line);
 else {
  const qty = lines[at].one ? 1 : replace ? line.qty : Math.min(MILK_QTY_MAX, lines[at].qty + line.qty);
  lines[at] = added = { ...lines[at], ...line, qty };
 }
 write(lines, added);
 if (open) send('milk:bag:open', {});
 return lines;
}

// 0 (or less) takes the line out.
export function setQty(key, qty) {
 const lines = readBag();
 const at = lines.findIndex((line) => line.key === key);
 if (at === -1) return lines;
 const wanted = Math.floor(Number(qty) || 0);
 if (wanted <= 0) lines.splice(at, 1);
 else lines[at] = { ...lines[at], qty: lines[at].one ? 1 : Math.min(MILK_QTY_MAX, wanted) };
 return write(lines);
}

export const removeLine = (key) => setQty(key, 0);
export const clearBag = () => write([]);

// ── Words and links ──

// 65 → '$65', 1250 → '$1,250', 12.5 → '$12.50'.
export function milkMoney(amount) {
 const n = Number(amount);
 if (!Number.isFinite(n)) return '';
 const whole = Math.round(n * 100) % 100 === 0;
 const sign = n < 0 ? '-' : '';
 return `${sign}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

// 'LUCI Hoodie · Black · Size L · qty 1 · $65', one line per item; the price
// is the line's (price × qty).
export const bagLinesText = (lines = []) =>
 lines.map((line) => [line.name, ...String(line.option ?? '').split(/\s*·\s*/).filter(Boolean), `qty ${line.qty}`, milkMoney(line.price * line.qty)].join(' · ')).join('\n');

// Venmo's pay link: opens the app (or the site) with the amount and note
// filled in. A handle is written with or without its @.
export function venmoLink({ handle, amount, note = '' } = {}) {
 const who = text(handle, 60).replace(/^@+/, '');
 const n = Number(amount);
 const sum = Number.isFinite(n) && n > 0 ? (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2)) : '';
 return `https://venmo.com/?txn=pay&recipients=${encodeURIComponent(who)}&amount=${encodeURIComponent(sum)}&note=${encodeURIComponent(text(note, 280))}`;
}

// ── Orders ──

// No 0/O or 1/I, so a number read out loud or off a screen can't be misread.
export const MILK_ORDER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomIndex(random) {
 if (random) return Math.floor(random() * 32) % 32;
 const bytes = new Uint8Array(1);
 globalThis.crypto.getRandomValues(bytes);
 return bytes[0] % 32;
}

// 'LUCI-' + 4 characters: two from the minute it's made (they turn over every
// 17 hours or so) and two random, so two orders in a row read differently.
// One already saved in this browser is never given again.
export function newOrderNumber(prefix = 'LUCI', { now = Date.now(), random } = {}) {
 const taken = new Set(readOrders().map((order) => order.number));
 const minute = Math.floor(now / 60000) % 1024;
 const head = MILK_ORDER_ALPHABET[minute >> 5] + MILK_ORDER_ALPHABET[minute & 31];
 for (let tries = 0; ; tries += 1) {
  const number = `${prefix}-${head}${MILK_ORDER_ALPHABET[randomIndex(random)]}${MILK_ORDER_ALPHABET[randomIndex(random)]}`;
  if (!taken.has(number) || tries > 50) return number;
 }
}

export const MILK_ORDER_PATTERN = /^[A-Z]{2,8}-[2-9A-HJ-NP-Z]{4}$/;

// The time a one-of-a-kind piece is held until: 48 hours after the order.
export function holdUntil(at) {
 const start = new Date(at ?? Date.now()).getTime();
 return Number.isFinite(start) ? new Date(start + MILK_HOLD_HOURS * 3600_000).toISOString() : null;
}

export function readOrders() {
 const saved = load(MILK_ORDERS_KEY, []);
 return Array.isArray(saved) ? saved.filter((order) => order && typeof order.number === 'string') : [];
}

// Saved newest first; the same number again replaces it. The last 10 kept.
export function saveOrder(order) {
 if (!order || typeof order.number !== 'string' || !order.number) return null;
 const saved = { ...order, lines: clean(order.lines), at: order.at ?? new Date().toISOString() };
 const orders = [saved, ...readOrders().filter((other) => other.number !== saved.number)].slice(0, MILK_ORDERS_KEPT);
 keep(MILK_ORDERS_KEY, orders);
 return saved;
}

export const readOrder = (number) => readOrders().find((order) => order.number === String(number ?? '').trim().toUpperCase()) ?? null;
export const lastOrder = () => readOrders()[0] ?? null;
