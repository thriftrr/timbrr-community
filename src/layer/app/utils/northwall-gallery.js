// The plain parts of North Wall's photo gallery (northwall_gallery, and
// northwall_mosaic when its photos come from a collection): an entry of the
// `gallery` collection read into one photo, the order photos show in, the
// area chips and a visitor's pick. No Vue, so
// scripts/check-northwall-gallery.mjs can check them.
//
// The fields are the collection's own keys (studio: Collections › Gallery):
// photo (a picture), caption, description (a few sentences, shown when the
// photo is opened large), area (a sorting dimension: Bouldering,
// Auto-belay, …), lead (a switch: "show this one first"), credit. An entry
// with no picture is left out; an empty caption draws nothing.

// The fields the gallery blocks draw. A list that names none gets each
// entry's first three fields only (the studio's shownEntries), so the
// blocks ask for theirs.
export const NW_GALLERY_FIELDS = ['photo', 'caption', 'description', 'area', 'lead', 'credit'];

const fieldOf = (entry, key) => (entry?.fields ?? []).find((field) => field.key === key);
const textOf = (entry, key) => String(fieldOf(entry, key)?.text ?? fieldOf(entry, key)?.value ?? '').trim();

// "Bouldering" → "bouldering", for a value that came without its slug.
export function nwSlug(text) {
 return String(text ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');
}

// One entry read into a photo, or null when it has no picture.
export function nwPhoto(entry, index = 0) {
 const picture = fieldOf(entry, 'photo')?.value ?? (entry?.fields ?? []).find((field) => field.kind === 'image')?.value ?? null;
 if (!picture?.src) return null;
 const area = fieldOf(entry, 'area');
 const values = Array.isArray(area?.value) ? area.value : area?.value ? [area.value] : [];
 const all = values
  .map((value) => (typeof value === 'object' && value ? { slug: value.slug || nwSlug(value.name), name: String(value.name ?? value.slug ?? '') } : { slug: nwSlug(value), name: String(value) }))
  .filter((value) => value.slug && value.name);
 const first = all[0];
 const lead = fieldOf(entry, 'lead')?.value;
 const caption = textOf(entry, 'caption');
 return {
  id: String(entry?.id ?? `p${index}`),
  image: picture,
  caption,
  // The picture's own alt text (never the caption: a caption isn't a description).
  alt: String(picture.alt ?? '').trim(),
  description: textOf(entry, 'description'),
  area: first ?? null,
  // Every area it's in, by slug and by its name's slug (a renamed value keeps its old slug).
  areas: [...new Set(all.flatMap((value) => [value.slug, nwSlug(value.name)]))],
  credit: textOf(entry, 'credit'),
  lead: lead === true || lead === 'true',
  // Where it came in the list (the collection's own order: newest first).
  at: index,
 };
}

// Entries into photos, lead photos first (in their own order), then the rest
// as the list gave them; an entry that comes twice is kept once.
export function nwPhotos(entries) {
 const seen = new Set();
 const photos = (entries ?? [])
  .map((entry, index) => nwPhoto(entry, index))
  .filter((photo) => photo && !seen.has(photo.id) && seen.add(photo.id));
 return [...photos.filter((photo) => photo.lead), ...photos.filter((photo) => !photo.lead)];
}

// The area chips: every area a photo has, in `order` (the dimension's own
// order, by slug) and then as first seen, each with how many photos it holds.
export function nwAreas(photos, order = []) {
 const seen = new Map();
 for (const photo of photos) {
  if (!photo.area) continue;
  const was = seen.get(photo.area.slug);
  seen.set(photo.area.slug, { slug: photo.area.slug, name: photo.area.name, count: (was?.count ?? 0) + 1, first: was?.first ?? seen.size });
 }
 const rank = (one) => {
  const at = order.indexOf(one.slug);
  return at === -1 ? order.length + one.first : at;
 };
 return [...seen.values()].sort((a, b) => rank(a) - rank(b)).map(({ slug, name, count }) => ({ slug, name, count }));
}

// The area chips from the site's facets for the Area field ([{ value: the
// value's id, label, count }]), in `order` then as given; none with no photos.
export function nwFacetAreas(facets, order = []) {
 const list = (Array.isArray(facets) ? facets : [])
  .map((one, at) => ({ id: String(one?.value ?? ''), slug: nwSlug(one?.label), name: String(one?.label ?? ''), count: Number(one?.count) || 0, at }))
  .filter((one) => one.id && one.slug && one.count > 0);
 const rank = (one) => {
  const i = order.indexOf(one.slug);
  return i === -1 ? order.length + one.at : i;
 };
 return list.sort((a, b) => rank(a) - rank(b)).map(({ id, slug, name, count }) => ({ id, slug, name, count }));
}

// The photos a visitor's pick leaves (`area` a slug, '' for all).
export function nwInArea(photos, area) {
 return area ? photos.filter((photo) => (photo.areas ?? [photo.area?.slug]).includes(area)) : photos;
}

// A button label with {count} filled in: "See all {count} photos" → "See all 22 photos".
// With no count known, "{count} " and " {count}" drop out.
export function nwCountLabel(label, count) {
 const text = String(label ?? '');
 if (!text.includes('{count}')) return text;
 if (Number.isFinite(count) && count > 0) return text.replaceAll('{count}', String(count));
 return text.replace(/\s*\{count\}\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

// The next photo in a lightbox, wrapping round: step is 1 or -1.
export function nwStep(at, step, length) {
 if (!length) return 0;
 return (((at + step) % length) + length) % length;
}
