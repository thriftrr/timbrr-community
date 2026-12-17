// Checks lists, cards and forms that follow a location, with no build,
// server or studio (docs/locations.md § Filtered lists and § Forms, TIM-100):
//   node layer/scripts/check-location-lists.mjs
// - A list's `source.location`: optional with no default, so a list saved
//   without it parses exactly as before (no `location` key at all); 'one'
//   always asks for its location, 'visitor' only once the browser knows the
//   visitor's, 'all' and none never; `lf` names the Location field.
// - /__timbrr/collections passes `loc` and `lf` on to the studio.
// - useEntries follows the visitor through the runtime's event only (it
//   imports nothing of the runtime), and the blocks mark their room only
//   while following.
// - The line a visitor's-choice list shows, in each state.
// - Forms: a Location field is drawn only with locations to pick from, and
//   is filled in with the visitor's chosen one, as the answer a select sends.
// The proof that one-location sites' pages are byte for byte the same is a
// build of main and of this branch, served side by side (docs/locations.md).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const layer = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(layer, path), 'utf8');
const ok = (what) => console.log(`  ok  ${what}`);
const L = await import('../app/utils/location-lists.js');
const C = await import('../app/composables/collections.js');
const { collectionSourceSchema } = await import('../schema/define.js');

console.log('The source');
{
 const before = { collection: 'events', sort: 'starts', dir: 'asc', limit: 6, filters: [{ field: 'starts', op: 'gte', value: 'today' }] };
 const parsed = collectionSourceSchema.parse(before);
 assert.equal('location' in parsed, false);
 assert.equal('location' in collectionSourceSchema.parse({}), false);
 ok('a list saved without a location parses with no location key (as before)');
 assert.deepEqual(collectionSourceSchema.parse({ ...before, location: { source: 'visitor' } }).location, { source: 'visitor', slug: '', field: '' });
 assert.deepEqual(collectionSourceSchema.parse({ ...before, location: { source: 'one', slug: 'denver', field: 'gym' } }).location, { source: 'one', slug: 'denver', field: 'gym' });
 assert.throws(() => collectionSourceSchema.parse({ ...before, location: { source: 'nearest' } }));
 ok('visitor, one (slug, field); nothing else');
}

console.log('What a list asks for');
{
 const base = { collection: 'events', sort: 'starts', dir: 'asc', limit: 6 };
 const plain = C.collectionQuery(base);
 assert.equal('loc' in plain, false);
 assert.equal('lf' in plain, false);
 assert.deepEqual(C.collectionQuery(base, { loc: 'evanston' }), plain);
 ok('no location: no loc, whatever the visitor chose');
 assert.deepEqual(C.collectionQuery({ ...base, location: { source: 'all' } }, { loc: 'evanston' }), plain);
 ok("'all': every entry");
 const one = C.collectionQuery({ ...base, location: { source: 'one', slug: 'denver', field: 'gym' } });
 assert.equal(one.loc, 'denver');
 assert.equal(one.lf, 'gym');
 assert.deepEqual(C.collectionQuery({ ...base, location: { source: 'one', slug: 'denver', field: 'gym' } }, { loc: 'evanston' }), one);
 assert.equal('lf' in C.collectionQuery({ ...base, location: { source: 'one', slug: 'denver' } }), false);
 assert.equal('loc' in C.collectionQuery({ ...base, location: { source: 'one', slug: '' } }), false);
 ok("'one': its own location always (lf when named), never the visitor's");
 const visitor = { ...base, location: { source: 'visitor', field: 'gym' } };
 assert.deepEqual(C.collectionQuery(visitor), plain);
 assert.deepEqual(C.collectionQuery(visitor, { loc: 'evanston' }), { ...plain, loc: 'evanston', lf: 'gym' });
 assert.equal('loc' in C.collectionQuery(visitor, { loc: 'Not A Slug!' }), false);
 ok("'visitor': every entry until the browser knows theirs, then theirs");
 assert.equal(L.locationFollow(visitor), 'visitor');
 assert.equal(L.locationFollow(base), '');
 assert.equal(L.locationFollow({ location: { source: 'one' } }), '');
 ok('locationFollow');
}

console.log('The site passes it on');
{
 const route = read('server/routes/__timbrr/collections.js');
 const params = route.match(/const PARAMS = \[([^\]]+)\]/)[1];
 assert.match(params, /'loc'/);
 assert.match(params, /'lf'/);
 ok('/__timbrr/collections sends loc and lf to the studio');
}

console.log('Following the visitor');
{
 const entries = read('app/composables/collections.js');
 assert.doesNotMatch(entries, /from '\.\.\/locations\//);
 assert.doesNotMatch(entries, /composables\/locations/);
 assert.match(entries, /addEventListener\('timbrr:location'/);
 assert.match(entries, /removeEventListener\('timbrr:location'/);
 assert.match(entries, /window\.timbrrLocation/);
 assert.match(entries, /dataset\.loc/);
 ok('useEntries listens to the runtime, imports none of it, and gives up on a silent one');
 assert.match(L.LOCATION_FOLLOW_CSS, /:root\[data-loc\] \.tb-collection-list\[data-tb-follow='wait'\]/);
 assert.match(L.LOCATION_FOLLOW_CSS, /:root\[data-loc\] \.tb-cards\[data-tb-follow='wait'\]/);
 const page = read('app/composables/page.js');
 assert.match(page, /slugs\.value\.length && blocksFollowVisitor\(blocks\.value\) \? \[\{ key: 'timbrr-loc-follow', innerHTML: LOCATION_FOLLOW_CSS \}\] : \[\]/);
 const follows = { collection: 'events', location: { source: 'visitor' } };
 assert.equal(L.blocksFollowVisitor([{ type: 'collection_list', data: { source: follows } }]), true);
 assert.equal(L.blocksFollowVisitor([{ type: 'split', data: { columns: [{ blocks: [{ type: 'cards', data: { source: follows } }] }] } }]), true);
 assert.equal(L.blocksFollowVisitor([{ type: 'collection_list', data: { source: { collection: 'events', location: { source: 'one', slug: 'denver' } } } }]), false);
 assert.equal(L.blocksFollowVisitor([{ type: 'visit', data: { location: { source: 'visitor' } } }]), false);
 assert.equal(L.blocksFollowVisitor([{ type: 'collection_list', data: { source: { collection: 'events' } } }]), false);
 ok('the follow styles go in the head only of a page with a list that follows the visitor, on a site with two or more');
 for (const file of ['app/components/blocks/CollectionList.global.vue', 'app/components/blocks/Cards.global.vue']) {
  const code = read(file);
  assert.doesNotMatch(code, /data-tb-follow='wait'/, file);
  assert.match(code, /:data-tb-follow="followState"/, file);
  assert.match(code, /follows \? \((?:\w+\.)?waiting\.value \? 'wait' : 'done'\) : undefined/, file);
  assert.match(code, /:style="held \? \{ minHeight: held \} : undefined"/, file);
  assert.doesNotMatch(code, /from '[^']*locations\//, file);
 }
 ok('Collection list and Cards mark their room only while following, and keep it');
 const util = read('app/utils/location-lists.js');
 assert.doesNotMatch(util, /^import /m);
 ok('location-lists.js imports nothing');
}

console.log('The line over a visitor’s-choice list');
{
 assert.deepEqual(L.locationFollowLine({ word: 'gym', name: '', noun: 'Events' }), { text: 'Every gym', action: 'choose', label: 'Choose yours' });
 assert.deepEqual(L.locationFollowLine({ word: 'gym', name: 'Evanston', noun: 'Events' }), { text: 'Evanston and every-gym events', action: 'all', label: 'See all gyms' });
 assert.deepEqual(L.locationFollowLine({ word: 'gym', name: 'Evanston', noun: 'Events', all: true }), { text: 'Every gym', action: 'only', label: 'Only Evanston' });
 assert.equal(L.locationFollowLine({ name: 'Uptown', noun: '' }).text, 'Uptown and every-location entries');
 assert.equal(L.locationFollowLine({ word: 'branch', name: 'Leeds', noun: 'Classes' }).label, 'See all branches');
 assert.equal(L.locationPluralWord('pharmacy'), 'pharmacies');
 assert.equal(L.locationPluralWord('store'), 'stores');
 ok('nobody chosen, chosen, every entry; the site’s word, more than one');
 const list = read('app/components/blocks/CollectionList.global.vue');
 assert.match(list, /'timbrr:location-picker', \{ detail: \{ from: 'collection_list' \}, cancelable: true \}/);
 assert.match(list, /placeList\.value\.length >= 2/);
 ok('Choose yours asks the bar’s picker; only on a site with two or more');
}

console.log('Forms');
{
 const field = { id: 'f1', type: 'location', label: 'Which gym?', options: [{ l: 'North Wall Evanston', v: 0, s: 'evanston' }, { l: 'North Wall Denver', v: 0, s: 'denver' }] };
 assert.equal(L.formLocationAnswer(field, 'denver'), 'North Wall Denver');
 assert.equal(L.formLocationAnswer(field, 'oak-park'), '');
 assert.equal(L.formLocationAnswer(field, ''), '');
 assert.equal(L.formLocationAnswer({ type: 'location' }, 'denver'), '');
 ok('the visitor’s location as the answer a select sends (its words)');
 assert.equal(L.formLocationShown(field), true);
 assert.equal(L.formLocationShown({ type: 'location', options: [] }), false);
 assert.equal(L.formLocationShown({ type: 'location' }), false);
 assert.equal(L.formLocationShown({ type: 'select', options: [] }), true);
 ok('drawn only with locations to pick from');
 const F = await import('../app/utils/forms.js');
 assert.equal(F.formFieldError({ advanced: true }, { ...field, required: true }, {}, '2026-12-14'), 'Pick one to continue.');
 assert.equal(F.formFieldError({ advanced: true }, { ...field, required: true }, { f1: 'North Wall Denver' }, '2026-12-14'), '');
 assert.equal(F.formFieldVisible({ advanced: true }, { id: 'f2', rule: { field: 'f1', op: 'is', value: 'North Wall Denver' } }, { f1: 'North Wall Denver' }), true);
 ok('required and show-when rules read it as a select');
 const keep = await import('../app/utils/form-keep.js');
 assert.deepEqual(keep.keepable({ fields: [field] }, { f1: 'North Wall Denver' }), { f1: 'North Wall Denver' });
 assert.deepEqual(keep.keepable({ fields: [field] }, { f1: 'Somewhere else' }), {});
 ok('kept in this browser like a select');
 const form = read('app/components/TbForm.vue');
 assert.match(form, /field\.type === 'select' \|\| field\.type === 'location'/);
 assert.match(form, /formLocationShown\(field\) && (formEntryShown\(field\) && )?formFieldVisible/);
 assert.match(form, /ownPick\.has\(field\.id\)/);
 assert.match(form, /values\[field\.id\] !== undefined && !fromVisitor\[field\.id\]/);
 assert.match(form, /class="tb-form__help tb-form__from" style="min-height: 1.45em;/);
 assert.doesNotMatch(form, /\.tb-form__from \{/);
 assert.match(form, /<p v-if="field\.type === 'file' && restored[^\n]*\n\s*<p v-else-if="field\.type === 'location'"/);
 assert.doesNotMatch(form, /from '[^']*locations\//);
 ok('filled in from the runtime’s event, never over their own pick or a kept answer, in a line kept for it');
}

console.log('All location list checks pass.');
