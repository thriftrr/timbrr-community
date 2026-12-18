// MILK (LUCI): the site's collections read into what the milk_* blocks draw.
// The collections and their field keys are a fixed contract (Micah's site:
// wear, art, events, beats, releases, services, rates, faq), so the blocks
// read entries by key, with no field-naming step. Plain functions, no Vue:
// scripts/check-milk-collections.mjs checks them.
//
// An entry comes from the studio as { id, title, slug, path, fields: [{ key,
// kind, value, text, rows? }] }; a field left empty isn't there at all.
import { MILK_ART_KINDS, MILK_ART_TONES } from './milk-art.js';

// ── The fields each kind of block asks for, most needed first. The studio
// sends at most twelve per list; the site asks again for the rest
// (useMilkEntries), the canvas has the first twelve.
export const MILK_PRODUCT_CARD_KEYS = ['pictures', 'state', 'price', 'price_label', 'note', 'kind', 'category', 'art_kind', 'art_tone', 'art_print', 'sizes', 'order', 'after_label', 'after_to', 'art_caption', 'ship_size'];
export const MILK_PRODUCT_ITEM_KEYS = ['pictures', 'state', 'price', 'price_label', 'kind', 'category', 'sizes', 'specs', 'story', 'color', 'fit_short', 'tags', 'art_kind', 'art_tone', 'art_print', 'art_caption', 'story_small', 'note', 'order', 'ship_size'];
export const MILK_EVENT_KEYS = ['starts', 'ends', 'when', 'where', 'flyer', 'summary', 'featured', 'tags', 'facts', 'tickets', 'link_label', 'about', 'art_kind', 'art_caption'];
export const MILK_BEAT_KEYS = ['bpm', 'key', 'tags', 'length', 'audio', 'audio_url', 'price', 'out', 'release', 'order'];
export const MILK_RELEASE_KEYS = ['kind', 'artist', 'byline', 'cover', 'released', 'date_line', 'price_min', 'price_default', 'meta', 'art_kind', 'art_tone', 'art_caption', 'link', 'order'];
// Where a release's beats come from when its block names nowhere else.
export const MILK_BEATS_SOURCE = { collection: 'beats', sort: 'order', dir: 'asc', limit: 50, show: MILK_BEAT_KEYS.slice(0, 12) };
export const MILK_SERVICE_KEYS = ['text', 'from', 'typical', 'need', 'order'];
export const MILK_RATE_KEYS = ['price', 'unit', 'text', 'policy', 'featured', 'order'];
export const MILK_FAQ_KEYS = ['answer', 'topic', 'order'];

export function milkSourceDefault(collection, keys, { sort = 'order', dir = 'asc', limit = 50 } = {}) {
 return { collection, sort, dir, limit, show: keys.slice(0, 12) };
}

export const MILK_FROM_OPTIONS = [
 { label: 'Typed here', value: 'typed' },
 { label: 'A collection', value: 'collection' },
];

// ── Reading an entry ──
const fieldOf = (entry, key) => (entry?.fields ?? []).find((field) => field.key === key);
const choice = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? String(value.value ?? value.label ?? '') : String(value ?? ''));
const cell = (field) => {
 if (!field) return '';
 if (field.kind === 'number' || field.kind === 'range') return typeof field.value === 'number' ? field.value : Number.parseFloat(field.value) || 0;
 if (field.kind === 'switch') return field.value === true;
 if (['select', 'radio', 'buttons'].includes(field.kind)) return choice(field.value);
 if (field.kind === 'html') return field.value;
 return String(field.text ?? field.value ?? '').trim();
};

export function milkText(entry, key) {
 const field = fieldOf(entry, key);
 if (!field) return '';
 if (['select', 'radio', 'buttons'].includes(field.kind)) return choice(field.value);
 return String(field.text ?? field.value ?? '').trim();
}
export function milkNumber(entry, key) {
 const value = fieldOf(entry, key)?.value;
 const n = typeof value === 'number' ? value : Number.parseFloat(value);
 return Number.isFinite(n) ? n : 0;
}
export const milkSwitch = (entry, key) => fieldOf(entry, key)?.value === true;
export const milkRich = (entry, key) => fieldOf(entry, key)?.value ?? null;
const imageOf = (value) => (value && typeof value === 'object' && typeof value.src === 'string' ? { src: value.src, alt: String(value.alt ?? '') } : { src: '', alt: '' });
export const milkImage = (entry, key) => imageOf(fieldOf(entry, key)?.value);
export function milkGallery(entry, key) {
 const value = fieldOf(entry, key)?.value;
 return (Array.isArray(value) ? value : []).map(imageOf).filter((image) => image.src);
}
// A repeater's rows as plain objects: { label: 'S', price: 35, out: false }.
export function milkRows(entry, key) {
 const field = fieldOf(entry, key);
 if (Array.isArray(field?.rows)) return field.rows.map((row) => Object.fromEntries((row ?? []).map((one) => [one.key, cell(one)])));
 if (Array.isArray(field?.value)) return field.value.filter((row) => row && typeof row === 'object');
 return [];
}
// A tags field's words.
export function milkTags(entry, key) {
 const value = fieldOf(entry, key)?.value;
 if (Array.isArray(value)) return value.map((one) => choice(one).trim()).filter(Boolean);
 return String(value ?? '')
  .split(',')
  .map((one) => one.trim())
  .filter(Boolean);
}
// A file or link field's address.
export function milkAddress(entry, key) {
 const value = fieldOf(entry, key)?.value;
 if (value && typeof value === 'object') return String(value.url ?? value.src ?? '');
 return String(value ?? '');
}
// A relation's entries: [{ title, path }].
export function milkRelated(entry, key) {
 const value = fieldOf(entry, key)?.value;
 return (Array.isArray(value) ? value : value ? [value] : []).filter((one) => one && typeof one === 'object');
}

const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);
const money = (n) => {
 if (!(n > 0)) return '';
 const whole = Math.round(n * 100) % 100 === 0;
 return `$${n.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
};

// A slug token still in place ('{slug}' on a canvas preview with no entry),
// or nothing: no current entry.
export function milkCurrentSlug(value) {
 const slug = String(value ?? '')
  .trim()
  .toLowerCase();
 return !slug || /[{}]/.test(slug) ? '' : slug;
}
// The entry `current` names; on the canvas, with the token unfilled, the first.
export function milkCurrentEntry(entries, current, { canvas = false } = {}) {
 const slug = milkCurrentSlug(current);
 const list = Array.isArray(entries) ? entries : [];
 if (slug) return list.find((entry) => entry.slug === slug) ?? null;
 return canvas ? (list[0] ?? null) : null;
}

// ── Products (wear, art) ──
const STATES = ['available', 'new', 'oneofone', 'hold', 'sold'];
// A product's Ship size (the bag's box shipping); empty: by its kind.
const SHIP_SIZES = ['small', 'medium', 'large', 'none'];
const TONES = ['brand', 'line', 'ink', 'paper'];
// What the bag and the hold words call one ("The piece is a 1 of 1").
const SHORT = { tee: 'tee', hoodie: 'hoodie', original: 'painting', print: 'print', sticker: 'sticker', oneoff: 'piece', other: 'piece' };
const STATE_TAG = { new: { text: 'New', tone: 'brand' }, oneofone: { text: '1 of 1', tone: 'brand' }, hold: { text: 'On hold', tone: 'ink' }, sold: { text: 'Sold', tone: 'ink' } };

// Where a product's list lives, by its collection and category: the
// breadcrumb and the back link on its page.
export const MILK_CATEGORY_PAGES = {
 wear: { label: 'Wear', to: '/wear', categories: { 'Tees & hoodies': '/wear', 'One-offs': '/wear/one-offs', Stickers: '/wear/stickers' } },
 art: { label: 'Art', to: '/art', categories: { Originals: '/art/originals', Prints: '/art/prints' } },
};

function productArt(entry) {
 return {
  art_kind: pick(milkText(entry, 'art_kind'), MILK_ART_KINDS, 'tee'),
  art_tone: pick(milkText(entry, 'art_tone'), MILK_ART_TONES, 'paper'),
  art_print: milkText(entry, 'art_print').slice(0, 40),
  art_caption: milkText(entry, 'art_caption').slice(0, 120),
 };
}
function productSizes(entry) {
 return milkRows(entry, 'sizes')
  .map((row) => ({ label: String(row.label ?? '').slice(0, 20), price: Number(row.price) > 0 ? Number(row.price) : 0, out: row.out === true }))
  .filter((size) => size.label);
}
function productPrice(entry) {
 const label = milkText(entry, 'price_label');
 if (label) return label;
 const sized = productSizes(entry).filter((size) => size.price > 0);
 if (sized.length > 1) return `from ${money(Math.min(...sized.map((size) => size.price)))}`;
 return money(milkNumber(entry, 'price'));
}

// One flyer card (milk_flyers `cards[]`) from a wear or art entry.
export function milkProductCard(entry) {
 const kind = milkText(entry, 'kind');
 const category = milkText(entry, 'category');
 return {
  image: milkGallery(entry, 'pictures')[0] ?? { src: '', alt: '' },
  ...productArt(entry),
  art_caption_short: '',
  state: pick(milkText(entry, 'state'), STATES, 'available'),
  name: String(entry?.title ?? ''),
  note: milkText(entry, 'note'),
  price: productPrice(entry),
  to: String(entry?.path ?? ''),
  tilt: 'auto',
  filter: [kind, kind && `${kind}s`, category].filter(Boolean),
  sizes: productSizes(entry).slice(0, 4),
  sizes_note: '',
  after_label: milkText(entry, 'after_label'),
  after_to: milkText(entry, 'after_to'),
  ship_size: pick(milkText(entry, 'ship_size'), SHIP_SIZES, ''),
  product_id: String(entry?.slug ?? ''),
 };
}

// The cards a flyer wall shows: every entry, or (with `current`, on a
// product's page) the others, those in its category when `match` says so.
export function milkProductCards(entries, { current = '', match = 'none', max = 0 } = {}) {
 const list = Array.isArray(entries) ? entries : [];
 const slug = milkCurrentSlug(current);
 const self = slug ? list.find((entry) => entry.slug === slug) : null;
 let keep = slug ? list.filter((entry) => entry.slug !== slug) : list;
 if (self && match === 'category') {
  const category = milkText(self, 'category');
  if (category) keep = keep.filter((entry) => milkText(entry, 'category') === category);
 }
 const cards = keep.map(milkProductCard);
 return max > 0 ? cards.slice(0, max) : cards;
}

// A product's page (milk_item's data) from its entry, over the block's own
// words (the buttons, the delivery rows, the hold note stay the block's).
export function milkProductItem(entry, collection, data = {}) {
 const kind = pick(milkText(entry, 'kind'), ['oneoff', 'tee', 'hoodie', 'original', 'print', 'sticker', 'other'], 'other');
 const state = pick(milkText(entry, 'state'), STATES, 'available');
 const category = milkText(entry, 'category');
 const name = String(entry?.title ?? '');
 const art = productArt(entry);
 const photos = milkGallery(entry, 'pictures');
 const gallery = (photos.length ? photos : [{ src: '', alt: '' }]).map((image, index) => ({ image, ...art, art_caption: index ? '' : art.art_caption }));
 const typedTags = milkRows(entry, 'tags')
  .map((row) => ({ text: String(row.text ?? '').slice(0, 30), tone: pick(row.tone, TONES, 'line') }))
  .filter((tag) => tag.text);
 const tags = typedTags.length ? typedTags : STATE_TAG[state] ? [STATE_TAG[state]] : [];
 const one = state === 'oneofone' || kind === 'oneoff' || kind === 'original';
 const place = MILK_CATEGORY_PAGES[collection] ?? { label: '', to: '', categories: {} };
 const categoryTo = place.categories[category] ?? place.to;
 const crumbs = [place.label && { label: place.label, to: place.to }, category && { label: category, to: categoryTo }, { label: name, to: '' }].filter(Boolean);
 const story = milkRich(entry, 'story');
 return {
  ...data,
  product_id: String(entry?.slug ?? ''),
  crumbs,
  gallery,
  tags,
  name,
  short_name: SHORT[kind] || 'piece',
  // The button says what the state says (Grab it for a 1 of 1, Grab one
  // otherwise), unless the design turns that off and types its own.
  // A print’s own words when the design has them (print_*), and the
  // sold small print while it’s sold.
  ...(kind === 'print' && Array.isArray(data.print_delivery) && data.print_delivery.some((row) => String(row?.text ?? '').trim()) ? { delivery: data.print_delivery } : {}),
  ...(kind === 'print' && String(data.print_story_title ?? '').trim() ? { story_title: data.print_story_title } : {}),
  small: state === 'sold' && String(data.sold_small ?? '').trim() ? data.sold_small : kind === 'print' && String(data.print_small ?? '').trim() ? data.print_small : data.small,
  add_label: data.add_label_from_state === false && String(data.add_label ?? '').trim() ? data.add_label : one ? 'Grab it' : 'Grab one',
  price: milkNumber(entry, 'price'),
  price_label: milkText(entry, 'price_label'),
  kind,
  one,
  sold: state === 'sold',
  hold: state === 'hold',
  fit_short: milkText(entry, 'fit_short'),
  color: milkText(entry, 'color'),
  specs: milkRows(entry, 'specs')
   .map((row) => ({ label: String(row.label ?? ''), value: String(row.value ?? '') }))
   .filter((row) => row.label || row.value),
  sizes: productSizes(entry),
  ship_size: pick(milkText(entry, 'ship_size'), SHIP_SIZES, ''),
  story: story && typeof story === 'object' ? story : { type: 'doc', content: [{ type: 'paragraph' }] },
  story_small: milkText(entry, 'story_small'),
  back_label: category ? `Back to ${category}` : place.label ? `Back to ${place.label}` : data.back_label,
  back_to: categoryTo || data.back_to,
 };
}

// ── Events ──
const pad = (n) => String(n).padStart(2, '0');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2027-01-17T21:00' → { day: '2027-01-17', time: '21:00' }.
export function milkWhen(value) {
 const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(value ?? ''));
 return match ? { day: `${match[1]}-${match[2]}-${match[3]}`, time: match[4] ? `${match[4]}:${match[5]}` : '' } : { day: '', time: '' };
}
// "Sat · Jan 17 · 9pm"
export function milkWhenLine(day, time) {
 if (!day) return '';
 const [y, m, d] = day.split('-').map(Number);
 const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
 let clock = '';
 if (time) {
  const [h, min] = time.split(':').map(Number);
  clock = `${h % 12 || 12}${min ? `:${pad(min)}` : ''}${h < 12 ? 'am' : 'pm'}`;
 }
 return [weekday, `${MONTHS[m - 1]} ${d}`, clock].filter(Boolean).join(' · ');
}
// Today in a timezone, as '2026-12-16'.
export function milkToday(timeZone = 'America/Chicago', now = new Date()) {
 try {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
 } catch {
  return now.toISOString().slice(0, 10);
 }
}

export function milkEventDay(entry) {
 return milkWhen(fieldOf(entry, 'starts')?.value).day;
}
// Upcoming (today and after, soonest first) or past (newest first).
export function milkEventsWhen(entries, today, past = false) {
 const list = (Array.isArray(entries) ? entries : []).filter((entry) => milkEventDay(entry));
 const keep = list.filter((entry) => (past ? milkEventDay(entry) < today : milkEventDay(entry) >= today));
 return keep.sort((a, b) => (past ? -1 : 1) * String(fieldOf(a, 'starts')?.value ?? '').localeCompare(String(fieldOf(b, 'starts')?.value ?? '')));
}
// A row of milk_events `items[]`.
export function milkEventRow(entry, { action = '' } = {}) {
 const { day, time } = milkWhen(fieldOf(entry, 'starts')?.value);
 return {
  date: milkText(entry, 'when') || milkWhenLine(day, time),
  title: String(entry?.title ?? ''),
  where: milkText(entry, 'where'),
  where_phone: '',
  action: milkText(entry, 'link_label') || action,
  to: String(entry?.path ?? ''),
 };
}
// milk_events `feature` from an entry, over the block's own feature words.
export function milkEventFeature(entry, feature = {}) {
 const { day, time } = milkWhen(fieldOf(entry, 'starts')?.value);
 const ends = milkWhen(`2000-01-01T${milkText(entry, 'ends')}`).time;
 const kinds = ['painting', 'tee', 'hoodie', 'face', 'studio', 'cover', 'portrait', 'waves', 'record', 'bars', 'jacket'];
 return {
  ...feature,
  on: true,
  image: milkImage(entry, 'flyer'),
  art_kind: pick(milkText(entry, 'art_kind'), kinds, feature.art_kind || 'face'),
  art_caption: milkText(entry, 'art_caption') || feature.art_caption || '',
  tags: milkRows(entry, 'tags')
   .map((row) => ({ text: String(row.text ?? '').slice(0, 30), tone: row.tone === 'ink' ? 'ink' : 'brand' }))
   .filter((tag) => tag.text)
   .slice(0, 4),
  when: milkText(entry, 'when') || milkWhenLine(day, time),
  date: day,
  start: time,
  end: ends,
  title: String(entry?.title ?? ''),
  text: milkText(entry, 'summary').slice(0, 500),
  facts: [
   ...(milkText(entry, 'where') ? [{ label: 'Where', value: milkText(entry, 'where') }] : []),
   ...milkRows(entry, 'facts')
    .map((row) => ({ label: String(row.label ?? ''), value: String(row.value ?? '') }))
    .filter((row) => row.label || row.value),
  ].slice(0, 5),
  // The event's tickets or RSVP link takes the second button.
  directions_to: milkAddress(entry, 'tickets') || feature.directions_to || '',
  directions_label: (milkAddress(entry, 'tickets') && milkText(entry, 'link_label')) || feature.directions_label || '',
  to: String(entry?.path ?? ''),
 };
}

// ── Beats and releases ──
export function milkBeatRow(entry) {
 return {
  title: String(entry?.title ?? ''),
  bpm: (milkText(entry, 'bpm') || (milkNumber(entry, 'bpm') ? String(milkNumber(entry, 'bpm')) : '')).slice(0, 10),
  key: milkText(entry, 'key').slice(0, 30),
  tags: milkTags(entry, 'tags').slice(0, 4),
  length: milkText(entry, 'length').slice(0, 12),
  src: milkAddress(entry, 'audio') || milkAddress(entry, 'audio_url'),
  price: Math.round(milkNumber(entry, 'price')) || 40,
  out: milkSwitch(entry, 'out'),
  product_id: String(entry?.slug ?? ''),
 };
}
// The beats on a release (its slug), by their Release field.
export function milkBeatsOn(entries, release) {
 const slug = milkCurrentSlug(release);
 const list = Array.isArray(entries) ? entries : [];
 if (!slug) return list;
 return list.filter((entry) => milkRelated(entry, 'release').some((one) => String(one.path ?? '').replace(/\/+$/, '').endsWith(`/${slug}`) || one.slug === slug));
}
export function milkReleaseCard(entry) {
 return {
  sketch: 'release',
  image: milkImage(entry, 'cover'),
  art_kind: pick(milkText(entry, 'art_kind'), ['cover', 'record', 'painting', 'waves', 'bars', 'face', 'studio', 'portrait'], 'cover'),
  art_tone: pick(milkText(entry, 'art_tone'), ['wall', 'paper', 'red'], 'wall'),
  label: '',
  title: String(entry?.title ?? ''),
  text: '',
  meta: milkText(entry, 'meta'),
  to: String(entry?.path ?? ''),
 };
}
// milk_tape's data from a release, over the block's own words.
// What a release is called over its title, by its Type.
export const MILK_RELEASE_KINDS = { tape: 'Beat tape', ep: 'EP', single: 'Single', feature: 'Feature' };
// "Out Jan 30, 2026", from Out on.
export function milkOutLine(value) {
 const { day } = milkWhen(value);
 if (!day) return '';
 const [y, m, d] = day.split('-').map(Number);
 return `Out ${MONTHS[m - 1]} ${d}, ${y}`;
}
// milk_tape's data from a release. Everything about this release comes from
// the entry and `beats` (its beats in order: the now-playing bar is the first,
// [n] counts them); only the block's generic words (buttons, labels, Share,
// the back link) stay the block's. With no least price it isn't sold here:
// `sell` false hides the price and the pick-your-price panel. With no beats,
// `now_hidden` hides the bar.
export function milkReleaseTape(entry, data = {}, beats = []) {
 const min = Math.round(milkNumber(entry, 'price_min'));
 const suggested = Math.round(milkNumber(entry, 'price_default'));
 const title = String(entry?.title ?? '');
 const n = beats.length;
 const first = beats[0] ? milkBeatRow(beats[0]) : null;
 const fill = (words) => milkFill(words, { n, title });
 return {
  ...data,
  eyebrow: MILK_RELEASE_KINDS[milkText(entry, 'kind')] ?? 'Release',
  title,
  artist: milkText(entry, 'artist') || data.artist || '',
  byline: milkText(entry, 'byline'),
  cover: milkImage(entry, 'cover'),
  art_kind: pick(milkText(entry, 'art_kind'), ['cover', 'record', 'painting', 'waves', 'bars', 'face', 'studio', 'portrait'], 'cover'),
  art_caption: milkText(entry, 'art_caption') || (title ? `Cover · ${title}` : ''),
  date_line: milkText(entry, 'date_line') || milkOutLine(fieldOf(entry, 'released')?.value),
  tags: [],
  now: first ? { title: first.title, meta: [`Track 1 of ${n}`, title].filter(Boolean).join(' · '), src: first.src, elapsed: '0:00', length: first.length } : { title: '', meta: '', src: '', elapsed: '0:00', length: '' },
  now_hidden: !first,
  sell: min > 0,
  price_min: min,
  price_default: Math.max(min, suggested),
  price_label: min ? `$${min}` : '',
  panel_text: fill(data.panel_text),
  panel_small: fill(data.panel_small),
  small: fill(data.small),
  tape_to: String(entry?.path ?? '') || data.tape_to,
  link_to: String(entry?.path ?? '') || data.link_to,
  product_id: String(entry?.slug ?? '') || data.product_id,
 };
}

// ── Studio ──
export const milkServiceTile = (entry) => ({
 title: String(entry?.title ?? '').slice(0, 40),
 text: milkText(entry, 'text').slice(0, 200),
 from: milkText(entry, 'from').slice(0, 24),
 typical: milkNumber(entry, 'typical') ? String(Math.round(milkNumber(entry, 'typical'))) : '',
 need: (milkText(entry, 'need') || String(entry?.title ?? '')).slice(0, 60),
});
export const milkRateCard = (entry) => ({
 service: String(entry?.title ?? '').slice(0, 60),
 price: milkText(entry, 'price').slice(0, 20),
 unit: milkText(entry, 'unit').slice(0, 40),
 text: milkText(entry, 'text').slice(0, 400),
 policy: milkText(entry, 'policy').slice(0, 80),
 featured: milkSwitch(entry, 'featured'),
});
export const milkFaqItem = (entry) => {
 const answer = milkRich(entry, 'answer');
 return { q: String(entry?.title ?? ''), a: answer && typeof answer === 'object' ? answer : { type: 'doc', content: [{ type: 'paragraph' }] } };
};

// ── Placeholders in MILK words. A collection's pages fill {tokens} and drop
// the ones that name nothing, so MILK's own placeholders are written in
// square brackets ([n], [name], [order]); the old curly ones still work where
// the studio leaves them.
export function milkFill(words, values) {
 let out = String(words ?? '');
 for (const [key, value] of Object.entries(values)) out = out.replaceAll(`{${key}}`, String(value)).replaceAll(`[${key}]`, String(value));
 return out;
}
