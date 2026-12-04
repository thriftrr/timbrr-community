// The plain parts of North Wall's Explore tiles block (northwall_explore):
// which of a collection's fields hold a tile's parts, and the tiles
// themselves, from entries or from rows typed into the block. No Nuxt in
// here, so scripts/check-northwall-explore.mjs reads it too. An address is
// handed on as it's kept: the component puts it through safeHref().

const norm = (text) => String(text ?? '').trim().toLowerCase();
const words = (value) => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '');

// A field by what an owner types: its name as the editor shows it, or its key.
const named = (fields, name) => {
 const wanted = norm(name);
 return wanted ? (fields ?? []).find((field) => norm(field.label) === wanted || field.key === wanted) : undefined;
};

// What the link says when the entry has no words for it.
export const NWX_LINK_WORDS = 'Learn more';

// The fields a tile is read from, as keys. A name that matches nothing reads
// nothing; Picture left empty is the first image field. `fields` is the
// collection's own list, or what entries carry when that hasn't come.
export function nwxKeys(read, fields) {
 const list = fields ?? [];
 const r = read ?? {};
 const key = (name) => named(list, name)?.key ?? '';
 return {
  picture: key(r.picture) || (words(r.picture) ? '' : (list.find((field) => field.kind === 'image')?.key ?? '')),
  summary: key(r.summary),
  link: key(r.link),
  link_label: key(r.link_label),
  facts: key(r.facts),
 };
}

// The keys to ask the studio for, beside whatever the source already shows.
export const nwxFieldKeys = (keys) => [...new Set(Object.values(keys).filter(Boolean))];

// A field's words: a list's first value by its name, anything else by its text.
function fieldWords(field) {
 if (!field) return '';
 if (Array.isArray(field.value)) {
  const first = field.value.find((one) => one !== null && one !== undefined && one !== '');
  if (first === undefined) return '';
  return words(typeof first === 'object' ? (first.title ?? first.name ?? '') : String(first));
 }
 return words(field.text ?? field.value);
}

// A picture as { src, alt, … }, whether the field sends the whole picture or
// its address alone.
function fieldImage(field) {
 const value = field?.value;
 if (typeof value === 'string') return { src: value.trim(), alt: '' };
 if (value && typeof value === 'object' && !Array.isArray(value)) return { ...value, src: words(value.src ?? value.url), alt: words(value.alt) };
 return { src: '', alt: '' };
}

// Where a field points: a Link field's address or { url }, a Page link's { path }.
function fieldAddress(field) {
 const value = Array.isArray(field?.value) ? field.value[0] : field?.value;
 if (value && typeof value === 'object') return words(value.url ?? value.path ?? value.href);
 return words(value) || words(field?.text);
}

// A Link field's new-tab choice: true or false when someone chose, undefined
// otherwise, so the default rule applies (app/utils/new-tab.js).
function fieldNewTab(field) {
 const value = Array.isArray(field?.value) ? field.value[0] : field?.value;
 return value && typeof value === 'object' && typeof value.newTab === 'boolean' ? value.newTab : undefined;
}

// One row of a repeater as { label, value }: its subfields named Label (or
// Name, Title, Fact) and Value (or Amount, Detail, Number), else its first
// two with words.
const LABELS = ['label', 'name', 'title', 'fact'];
const VALUES = ['value', 'amount', 'detail', 'number'];
function factOf(pairs) {
 const filled = pairs.filter(([, said]) => said);
 const pick = (names) => filled.find(([key]) => names.includes(norm(key)));
 const label = pick(LABELS) ?? filled.find(([key]) => !VALUES.includes(norm(key)));
 const value = pick(VALUES) ?? filled.find((pair) => pair !== label);
 return { label: label?.[1] ?? '', value: (value !== label && value?.[1]) || '' };
}

// A repeater field as facts, six at most. The studio sends each row's fields
// by kind (`rows`) or the rows as they're kept (`value`); a field of plain
// lines reads as a label a line.
export function nwxFacts(field, max = 6) {
 if (!field) return [];
 let facts = [];
 if (Array.isArray(field.rows)) {
  facts = field.rows.map((row) => factOf((Array.isArray(row) ? row : []).map((sub) => [sub?.key ?? '', fieldWords(sub)])));
 } else if (Array.isArray(field.value)) {
  facts = field.value.map((row) => (row && typeof row === 'object' ? factOf(Object.entries(row).map(([key, value]) => [key, words(value)])) : { label: words(row), value: '' }));
 } else {
  facts = fieldWords(field)
   .split('\n')
   .map((line) => ({ label: line.trim(), value: '' }));
 }
 return facts.filter((fact) => fact.label).slice(0, max);
}

// Entries as tiles, in the order the picker sorts them:
// { id, title, summary, image, to, newTab, link_label, facts }. The link is
// the field's address (with its new-tab choice), or the entry's own page; its
// words the field's, or "Learn more". An entry with no title and no picture is left out.
export function nwxEntryTiles(entries, keys) {
 const tiles = [];
 for (const entry of entries ?? []) {
  const fields = entry?.fields ?? [];
  const at = (key) => (key ? fields.find((field) => field.key === key) : undefined);
  const own = fieldAddress(at(keys.link));
  const to = own || words(entry?.path);
  const tile = {
   id: entry?.id,
   title: words(entry?.title),
   summary: fieldWords(at(keys.summary)),
   image: fieldImage(at(keys.picture)),
   to,
   newTab: own ? fieldNewTab(at(keys.link)) : undefined,
   link_label: to ? fieldWords(at(keys.link_label)) || NWX_LINK_WORDS : '',
   facts: nwxFacts(at(keys.facts)),
  };
  if (tile.title || tile.image.src) tiles.push(tile);
 }
 return tiles;
}

// Tiles typed into the block, with where each one's parts live in the data
// (`at`, for TbText and TbImage). A tile with nothing in it and a fact with
// no words drop out, except while `keep(path)` says one is being typed into
// on the canvas.
export function nwxTypedTiles(items, keep = () => false) {
 return (items ?? [])
  .map((item, index) => {
   const at = `items.${index}`;
   return {
    at,
    title: words(item?.title),
    summary: words(item?.summary),
    image: { ...(item?.image ?? {}), src: words(item?.image?.src), alt: words(item?.image?.alt) },
    to: words(item?.to),
    newTab: item?.to_new_tab,
    link_label: words(item?.link_label),
    facts: (item?.facts ?? [])
     .map((fact, f) => ({ label: words(fact?.label), value: words(fact?.value), at: `${at}.facts.${f}` }))
     .filter((fact) => fact.label || fact.value || keep(fact.at)),
   };
  })
  .filter((tile) => tile.title || tile.summary || tile.image.src || tile.link_label || tile.facts.length || keep(tile.at));
}

// How many across: two, three or four, three when it's anything else.
// The look, by its key; an unknown one draws as Columns.
export const NWX_LOOKS = ['columns', 'rows', 'alternate', 'index', 'strip'];
export const nwxLook = (look) => (NWX_LOOKS.includes(look) ? look : 'columns');

export const nwxColumns = (columns) => ([2, 3, 4].includes(Number(columns)) ? Number(columns) : 3);
