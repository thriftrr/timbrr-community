// The plain parts of Bar Pool Tables' table list (bpt_table_list): an entry of
// the `tables` collection read into one card, the cards sorted into the
// block's groups, and the source the block asks the site with. No Vue, so
// they can be run under node.
//
// Nothing here knows the collection's field keys: the block says which field
// is the photo, the price, the one to group by, the status, the table number
// and the note (its `read` group).

const KEY = /^[a-z][a-z0-9_]{0,39}$/;

// The parts of `read`, and the field each one means when the block names none.
export const BPT_TL_READ = { photo: 'photo', price: 'price', group: 'size', status: 'availability', number: 'table_number', note: '' };

// Words made comparable: case, spacing and the look of a quote mark don't
// count, so 7' typed on a keyboard matches 7′ kept by the collection.
export function bptTlNorm(text) {
 return String(text ?? '')
  .normalize('NFKC')
  .replace(/[′’‘ʹ]/g, "'")
  .replace(/[″”“ʺ]/g, '"')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();
}

// "6½′" → "6-1-2", "Seven foot" → "seven-foot": what an id may hold.
export function bptTlAnchor(text) {
 return String(text ?? '')
  .replace(/(\d)(?=[¼-¾⅐-⅞])/g, '$1-')
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/⁄/g, '-')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 60);
}

// The block's `read` with every part a plain trimmed string.
export function bptTlRead(read) {
 const r = read && typeof read === 'object' ? read : {};
 return Object.fromEntries(Object.keys(BPT_TL_READ).map((part) => [part, String(r[part] ?? '').trim()]));
}

// A block's `source` asking for the fields it reads (a list that names none
// gets each entry's first three fields only), and keeping any it names itself.
export function bptTlSource(source, read) {
 const s = source && typeof source === 'object' ? source : {};
 const keys = Object.values(bptTlRead(read)).filter((key) => KEY.test(key));
 return { ...s, show: [...new Set([...keys, ...(Array.isArray(s.show) ? s.show : [])])].slice(0, 12) };
}

// An entry's field by its key; a name typed with capitals or as the field's
// label ("Table number") is found too.
export function bptTlField(entry, key) {
 const wanted = String(key ?? '').trim();
 if (!wanted) return null;
 const fields = Array.isArray(entry?.fields) ? entry.fields : [];
 return fields.find((field) => field?.key === wanted) ?? fields.find((field) => bptTlNorm(field?.key) === bptTlNorm(wanted) || bptTlNorm(field?.label) === bptTlNorm(wanted)) ?? null;
}

// Every way a field's value can be said: its text, and for a list of values
// (a sorting dimension, a relation, checks) each one's name, title, label
// and slug.
export function bptTlValues(field) {
 if (!field) return [];
 const out = [];
 const add = (one) => {
  const text = String(one ?? '').trim();
  if (text) out.push(text);
 };
 for (const one of [field.value].flat()) {
  if (one && typeof one === 'object') for (const part of ['name', 'title', 'label', 'value', 'slug']) add(typeof one[part] === 'object' ? '' : one[part]);
  else if (typeof one === 'string' || typeof one === 'number') add(one);
 }
 add(field.text);
 return [...new Set(out)];
}

// A field's words: its text, or the first way its value can be said.
export function bptTlText(field) {
 const text = String(field?.text ?? '').trim();
 return text || (bptTlValues(field)[0] ?? '');
}

// A picture field's value as { src, alt, … }, or null with no picture.
function picture(field) {
 const value = field?.value;
 if (typeof value === 'string') return value.trim() ? { src: value.trim(), alt: '' } : null;
 return value && typeof value === 'object' && !Array.isArray(value) && String(value.src ?? '').trim() ? value : null;
}

// One entry read into a card. `sold` and `hold` are the status values the
// block was told mean sold and on hold; any other status is for sale, and its
// own words are the badge.
export function bptTlTable(entry, read, { sold = 'Sold', hold = 'On hold' } = {}, index = 0) {
 const r = bptTlRead(read);
 const title = String(entry?.title ?? '').trim();
 const image = picture(bptTlField(entry, r.photo)) ?? picture((entry?.fields ?? []).find((field) => field?.kind === 'image'));
 const said = bptTlText(bptTlField(entry, r.status));
 const is = (value) => Boolean(bptTlNorm(value)) && bptTlNorm(said) === bptTlNorm(value);
 const status = is(sold) ? 'sold' : is(hold) ? 'hold' : 'available';
 return {
  id: String(entry?.id ?? `t${index}`),
  title,
  path: typeof entry?.path === 'string' ? entry.path : '',
  // The photo with words for it: its own alt text, or the entry's title.
  image: image ? { ...image, alt: String(image.alt ?? '').trim() || title } : null,
  price: bptTlText(bptTlField(entry, r.price)),
  number: bptTlText(bptTlField(entry, r.number)),
  note: bptTlText(bptTlField(entry, r.note)),
  status,
  badge: said || 'Available',
  // What it can be grouped under, made comparable.
  groups: bptTlValues(bptTlField(entry, r.group)).map(bptTlNorm).filter(Boolean),
 };
}

// Entries into cards, sold ones left out.
export function bptTlTables(entries, read, values) {
 return (Array.isArray(entries) ? entries : []).map((entry, index) => bptTlTable(entry, read, values, index)).filter((table) => table.status !== 'sold');
}

// The cards sorted into the block's groups, in the block's order. A card goes
// in the first group whose value it has; one that fits none goes in a last
// group, `rest`. A group with no cards is left out. Each group says its place
// in the block's `groups` (`index`, -1 for the rest) and an id no other has.
export function bptTlGroups(tables, groups, rest = 'More tables') {
 const list = (Array.isArray(groups) ? groups : []).map((group, index) => ({ index, value: bptTlNorm(group?.value), title: String(group?.title ?? '').trim() || String(group?.value ?? '').trim(), label: String(group?.value ?? '').trim() || String(group?.title ?? '').trim(), detail: String(group?.detail ?? '').trim(), anchor: bptTlAnchor(group?.anchor) || bptTlAnchor(group?.value), tables: [] }));
 const others = { index: -1, value: '', title: rest, label: rest, detail: '', anchor: bptTlAnchor(rest), tables: [] };
 for (const table of Array.isArray(tables) ? tables : []) {
  const home = list.find((group) => group.value && table.groups.includes(group.value)) ?? others;
  home.tables.push(table);
 }
 const used = new Set();
 return [...list, others]
  .filter((group) => group.tables.length)
  .map((group, at) => {
   let anchor = group.anchor || `group-${at + 1}`;
   while (used.has(anchor)) anchor = `${anchor}-${at + 1}`;
   used.add(anchor);
   return { ...group, anchor };
  });
}

// The groups a visitor's pick leaves (`picked` is a group's anchor, '' for
// all). A pick that names no group shows them all.
export function bptTlPicked(groups, picked) {
 const one = groups.filter((group) => group.anchor === picked);
 return picked && one.length ? one : groups;
}

// Cards to draw in the studio's editor before its list has come: two for each
// of the block's groups, so the block is never empty there.
const FINISHES = [
 ['Valley Walnut', '$1,600'],
 ['Valley Light Oak', '$1,750'],
 ['Dynamo Knotted Pine', '$1,600'],
 ['Valley Orange Oak', '$1,300'],
 ['Great American', '$1,700'],
 ['Valley Light Grey', '$1,600'],
];
export function bptTlStandIns(groups) {
 const named = (Array.isArray(groups) ? groups : []).map((group) => String(group?.value ?? '').trim()).filter(Boolean);
 const values = named.length ? named : [''];
 return values.flatMap((value, g) =>
  [0, 1].map((n) => {
   const [finish, price] = FINISHES[(g * 2 + n) % FINISHES.length];
   return { id: `s${g}-${n}`, title: [value, finish].filter(Boolean).join(' '), path: '', image: null, price, number: `0${g + 1}${n + 1}524${'ABC'[n]}`, note: '', status: g === 1 && n === 1 ? 'hold' : 'available', badge: g === 1 && n === 1 ? 'On hold' : 'Available', groups: [bptTlNorm(value)].filter(Boolean) };
  }),
 );
}
