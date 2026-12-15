// Lists, cards and forms that follow the visitor's location (docs/locations.md
// § Filtered lists and § Forms, TIM-100). Plain functions with no imports, so
// a Collection list, Cards or a form can use them without pulling the
// location runtime's code (or anything else) into a one-location site's
// pages, and scripts/check-location-lists.mjs runs them as they are.

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const KEY = /^[a-z][a-z0-9_]{0,39}$/;

// How a list's `source.location` follows a location: 'one' (a fixed
// location, filtered on the server), 'visitor' (the one the visitor chose,
// filled in after load) or '' (every entry: no location, 'all', or a 'one'
// with no location named).
export function locationFollow(source) {
 const location = source && typeof source === 'object' ? source.location : null;
 if (!location || typeof location !== 'object') return '';
 if (location.source === 'visitor') return 'visitor';
 if (location.source === 'one' && SLUG.test(String(location.slug ?? ''))) return 'one';
 return '';
}

// What a list adds to the site's /__timbrr/collections for its location:
// { loc, lf? }, or {} for none. 'one' always sends its own location;
// 'visitor' only once the browser knows theirs (`chosen`, a slug), so the
// server's copy (what crawlers and everyone see first) is every entry.
export function locationListParams(source, chosen = '') {
 const follow = locationFollow(source);
 const loc = follow === 'one' ? source.location.slug : follow === 'visitor' && SLUG.test(String(chosen ?? '')) ? chosen : '';
 if (!loc) return {};
 const field = String(source.location.field ?? '');
 return KEY.test(field) ? { loc, lf: field } : { loc };
}

// "gyms", "stores", "branches": the visitor word, more than one (the bar's
// own rule, app/locations/words.js, copied so this pulls in nothing).
export function locationPluralWord(word) {
 const one = String(word ?? '').trim() || 'location';
 if (/(s|x|z|ch|sh)$/i.test(one)) return `${one}es`;
 if (/[^aeiou]y$/i.test(one)) return `${one.slice(0, -1)}ies`;
 return `${one}s`;
}

// The line a visitor's-choice list shows above its entries (Doop
// O_3wWT4Wt6, "Evanston and every-gym events · See all gyms"):
//  nobody chosen        { text: 'Every gym', action: 'choose', label: 'Choose yours' }
//  chosen, following    { text: 'Evanston and every-gym events', action: 'all', label: 'See all gyms' }
//  chosen, seeing all   { text: 'Every gym', action: 'only', label: 'Only Evanston' }
// `name` is the chosen location's name ('' for nobody), `noun` the
// collection's name ("Events"), `all` whether this list was switched to every entry.
export function locationFollowLine({ word = 'location', name = '', noun = '', all = false } = {}) {
 const one = String(word ?? '').trim() || 'location';
 const every = `Every ${one}`;
 if (!name) return { text: every, action: 'choose', label: 'Choose yours' };
 if (all) return { text: every, action: 'only', label: `Only ${name}` };
 const what = String(noun ?? '').trim().toLowerCase() || 'entries';
 return { text: `${name} and every-${one} ${what}`, action: 'all', label: `See all ${locationPluralWord(one)}` };
}

// A form's Location field (type 'location'): the option to preselect for
// the visitor's chosen location (its slug), as the answer a select sends
// (the option's words), or '' when none matches.
export function formLocationAnswer(field, slug) {
 if (!slug || !Array.isArray(field?.options)) return '';
 return field.options.find((option) => option && option.s === slug)?.l ?? '';
}

// Whether a form field is a Location field with locations to pick from: one
// with none (a one-location site, or the add-on off) isn't drawn.
export const formLocationShown = (field) => field?.type !== 'location' || (Array.isArray(field.options) && field.options.length > 0);
