// The plain parts of North Wall's Prices & visit block (northwall_prices_visit):
// which of a collection's fields hold a price's parts, and the prices put in
// their groups, from entries or from rows typed into the block. No Nuxt in
// here, so scripts/check-northwall-prices.mjs reads it too.

const norm = (text) => String(text ?? '').trim().toLowerCase();
const words = (value) => (typeof value === 'string' ? value.trim() : '');

// A field by what an owner types: its name as the editor shows it, or its key.
const named = (fields, name) => {
 const wanted = norm(name);
 return wanted ? (fields ?? []).find((field) => norm(field.label) === wanted || field.key === wanted) : undefined;
};

// The fields a price is read from, as keys. A name that matches nothing reads
// nothing; Group and Show large left empty are the first field of their kind
// (a dimension, a checkbox). `fields` is the collection's own list, or what
// entries carry when that hasn't come.
export function nwPriceKeys(read, fields) {
 const list = fields ?? [];
 const r = read ?? {};
 const key = (name) => named(list, name)?.key ?? '';
 return {
  price: key(r.price),
  period: key(r.period),
  detail: key(r.detail),
  group: key(r.group) || (words(r.group) ? '' : (list.find((field) => field.kind === 'dimensionValues')?.key ?? '')),
  large: key(r.large) || (words(r.large) ? '' : (list.find((field) => field.kind === 'checkbox')?.key ?? '')),
  badge: key(r.badge),
 };
}

// The keys to ask the studio for, beside whatever the source already shows.
export const nwPriceFieldKeys = (keys) => [...new Set(Object.values(keys).filter(Boolean))];

// A field's words: a dimension's first value by its name, anything else by its text.
function fieldWords(field) {
 if (!field) return '';
 if (Array.isArray(field.value)) {
  const first = field.value.find((one) => one !== null && one !== undefined && one !== '');
  if (first === undefined) return '';
  return words(typeof first === 'object' ? (first.title ?? first.name ?? '') : String(first));
 }
 return words(field.text ?? (typeof field.value === 'string' ? field.value : ''));
}

const isOn = (field) => field?.value === true || field?.value === 'true' || field?.value === 1 || norm(field?.text) === 'yes';

// Entries as groups, in the order each group's first price comes (the order
// the picker sorts them in). A price with no group goes in the unnamed group,
// which always shows first. A row: { name, price, period, detail, large, badge }.
export function nwEntryGroups(entries, keys) {
 const groups = new Map();
 for (const entry of entries ?? []) {
  const fields = entry?.fields ?? [];
  const at = (key) => (key ? fields.find((field) => field.key === key) : undefined);
  const name = fieldWords(at(keys.group));
  const row = {
   id: entry.id,
   name: words(entry.title),
   price: fieldWords(at(keys.price)),
   period: fieldWords(at(keys.period)),
   detail: fieldWords(at(keys.detail)),
   large: isOn(at(keys.large)),
   badge: fieldWords(at(keys.badge)),
  };
  if (!row.name && !row.price) continue;
  if (!groups.has(name)) groups.set(name, { name, rows: [] });
  groups.get(name).rows.push(row);
 }
 const list = [...groups.values()];
 return [...list.filter((group) => !group.name), ...list.filter((group) => group.name)];
}

// Rows typed into the block, with where each one's words live in the data
// (`at`, for TbText). Empty groups and empty rows drop out, except while
// `keep(path)` says one is being typed into on the canvas.
export function nwTypedGroups(groups, keep = () => false) {
 return (groups ?? [])
  .map((group, g) => ({
   name: words(group?.name),
   at: `groups.${g}`,
   rows: (group?.prices ?? [])
    .map((row, index) => ({
     name: words(row?.name),
     price: words(row?.price),
     period: words(row?.period),
     detail: words(row?.detail),
     large: row?.large === true,
     badge: words(row?.badge),
     at: `groups.${g}.prices.${index}`,
    }))
    .filter((row) => row.name || row.price || keep(row.at)),
  }))
  .filter((group) => group.rows.length || keep(group.at));
}

// Each group's rows split into the small ones, drawn as tiles or list rows,
// and the large ones, drawn across the width under them.
export const nwSplitLarge = (rows) => ({ small: rows.filter((row) => !row.large), large: rows.filter((row) => row.large) });

// ── The visit map ──
// A picture of the map around the gym: OpenStreetMap's tiles with a pin, as
// the collection Map field draws them (TbFieldMap.vue), no map script.

// How far out the map sits, by the name the inspector shows.
export const NW_MAP_ZOOM = { street: 15, town: 13, area: 12 };

// Where the pin goes, from what an owner pastes: "42.2184, -88.3155" (what
// Google Maps copies on a right-click), or a Google Maps address with
// "@42.2184,-88.3155" in it. Anything else is no pin.
export function nwMapPin(text) {
 const found = words(text).match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
 if (!found) return null;
 const lat = Number(found[1]);
 const lng = Number(found[2]);
 return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

const TILE = 256;

// The tiles around a pin: `cols` × `rows` of them (odd numbers), the pin's
// tile in the middle. Each says which tile it is (z/x/y) and where its top
// left corner sits from the pin, in pixels, so the pin can sit at the
// middle of the map whatever its size. Five across and three down cover at
// least 512px either side of the pin and 256px above and below it.
export function nwMapTiles(pin, zoom, cols = 5, rows = 3) {
 const count = 2 ** zoom;
 const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((pin.lat * Math.PI) / 180)));
 const x = ((pin.lng + 180) / 360) * TILE * count;
 const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * TILE * count;
 const cx = Math.floor(x / TILE);
 const cy = Math.floor(y / TILE);
 const out = [];
 for (let dy = -(rows >> 1); dy <= rows >> 1; dy++) {
  for (let dx = -(cols >> 1); dx <= cols >> 1; dx++) {
   const ty = cy + dy;
   if (ty < 0 || ty >= count) continue;
   out.push({ key: `${dx},${dy}`, z: zoom, x: (((cx + dx) % count) + count) % count, y: ty, left: Math.round((cx + dx) * TILE - x), top: Math.round(ty * TILE - y) });
  }
 }
 return out;
}
