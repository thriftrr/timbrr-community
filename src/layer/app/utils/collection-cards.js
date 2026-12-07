// What a card, a slide or a row draws of one entry when its block says which
// field goes where (docs/README.md § Collections, "Cards from a collection"):
// a picture across the top, a small line over the title, the title, a few
// words under it and a link to the entry's own page. The studio's set-up for
// a collection's block, and Carousel and Cards "From a collection", write the
// same five keys:
//
//   map_picture   a picture field's key ('' for none)
//   map_small     the small line's field ('' for none)
//   map_title     the title's field ('' or 'title': the entry's own title)
//   map_text      the words under it ('' for none)
//   map_link      the link's words, "See the program" ('' for no link)
//
// A Collection list with none of them set draws exactly as before. No Nuxt in
// here, so scripts/check-collection-cards.mjs reads it too.
import { findField } from './collection-rows.js';

export const CARD_KEYS = ['map_picture', 'map_small', 'map_title', 'map_text', 'map_link'];

// Whether a block says what its cards show.
export const cardMapped = (data) => CARD_KEYS.some((key) => String(data?.[key] ?? '').trim() !== '');

// The fields a card draws, as keys. A field is named by its key (what the
// studio writes) or, typed by hand, its name. `title` stands for the entry's
// own title.
export function cardKeys(data, fields) {
 const named = (name) => {
  const text = String(name ?? '').trim();
  if (!text) return '';
  if (text === 'title') return 'title';
  return findField(fields ?? [], text)?.key ?? text;
 };
 return {
  picture: named(data?.map_picture),
  small: named(data?.map_small),
  title: named(data?.map_title) || 'title',
  text: named(data?.map_text),
  link: String(data?.map_link ?? '').trim(),
 };
}

// The keys a list must ask for so each entry carries them, beside what `show` names.
export const cardShowKeys = (keys) => [...new Set([keys.picture, keys.small, keys.title, keys.text].filter((key) => key && key !== 'title'))];

// A source with the card's fields asked for too (at most the 12 a list carries).
export const withCardShow = (source, keys) => ({ ...source, show: [...new Set([...(source?.show ?? []), ...cardShowKeys(keys)])].slice(0, 12) });

// A picture field sends the whole picture or only its address.
const pictureOf = (value) => {
 const image = typeof value === 'string' ? { src: value, alt: '' } : value;
 return image && typeof image.src === 'string' && image.src ? image : null;
};

// One entry as a card: { picture (an image value or null), small, title, text
// (fields as the entry carries them, or null), path }. A field the entry
// leaves empty is null, so nothing is drawn for it.
export function entryCard(entry, keys) {
 const of = (key) => {
  if (!key) return null;
  const field = (entry?.fields ?? []).find((one) => one.key === key);
  if (!field) return null;
  const value = field.value;
  const empty = value == null || value === '' || (Array.isArray(value) && !value.length) || (field.kind === 'image' && !pictureOf(value));
  return empty ? null : field;
 };
 const titleField = keys.title === 'title' ? null : of(keys.title);
 return {
  picture: of(keys.picture)?.kind === 'image' ? pictureOf(of(keys.picture).value) : null,
  small: of(keys.small),
  title: titleField ? String(titleField.text ?? titleField.value ?? '') : String(entry?.title ?? ''),
  text: of(keys.text),
  path: String(entry?.path ?? ''),
 };
}

// A field as plain words, for a slide's text: what the studio sent as its
// words, or the value itself when it is words already.
export function fieldWords(field) {
 if (!field) return '';
 if (typeof field.text === 'string') return field.text;
 if (['string', 'number'].includes(typeof field.value)) return String(field.value);
 if (Array.isArray(field.value)) return field.value.filter((one) => ['string', 'number'].includes(typeof one)).join(', ');
 return '';
}
