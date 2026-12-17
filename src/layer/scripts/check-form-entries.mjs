// Checks From a collection questions on the site (TIM-121; the studio's
// docs/forms.md), with no build, server or studio:
//   node layer/scripts/check-form-entries.mjs
// - Required and empty messages read as Pick one / Pick several, as the
//   studio's copy says them.
// - Drawn only with choices to pick from; drawn as a dropdown, pick one or pick several.
// - A link's ?param= picks the entry by its words, slug or id.
// - Kept in this browser like a select (or checkboxes), and a table selling
//   isn't a changed form.
// - TbForm: cards through TbFormEntryOption, the dropdown leaves gone
//   choices out, a 422's `gone` strikes them and clears only those picks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const layer = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(layer, path), 'utf8');
const ok = (what) => console.log(`  ok  ${what}`);
const F = await import('../app/utils/forms.js');
const K = await import('../app/utils/form-keep.js');

const options = [
 { l: 'Valley Light Oak 8′', v: 0, e: 'e1', s: 'valley-light-oak-8', c: { img: null, title: 'Valley Light Oak 8′', line: '$1,700', meta: 'Table 042524D' } },
 { l: 'Great American 8′', v: 0, e: 'e2', s: 'great-american-8' },
 { l: 'Not sure yet', v: 0, x: true },
];
const one = { id: 't', type: 'entries', label: 'Which table?', look: 'radio', required: true, options };
const many = { ...one, id: 'm', look: 'checkbox' };
const drop = { ...one, id: 'd', look: 'select' };
const doc = { advanced: true, fields: [one, many, drop] };

console.log('Answers');
{
 assert.equal(F.formFieldError(doc, one, {}, '2026-12-17'), 'Pick one to continue.');
 assert.equal(F.formFieldError(doc, drop, {}, '2026-12-17'), 'Pick one to continue.');
 assert.equal(F.formFieldError(doc, many, { m: [] }, '2026-12-17'), 'Pick at least one.');
 assert.equal(F.formFieldError(doc, one, { t: 'Great American 8′' }, '2026-12-17'), '');
 ok('empty and required: Pick one / Pick at least one, as the studio says');
 assert.equal(F.formEntriesMany(many), true);
 assert.equal(F.formEntriesMany(one), false);
 assert.deepEqual([one, many, drop, { type: 'entries' }, { type: 'radio' }].map(F.formChoiceKind), ['radio', 'checkbox', 'select', 'select', 'radio']);
 ok('drawn as pick one, pick several or a dropdown');
 assert.equal(F.formEntryShown(one), true);
 assert.equal(F.formEntryShown({ ...one, options: [] }), false);
 assert.equal(F.formEntryShown({ type: 'entries' }), false);
 assert.equal(F.formEntryShown({ type: 'select', options: [] }), true);
 ok('with nothing to pick from it isn’t drawn');
}

console.log('From the link');
{
 assert.equal(F.formEntryAnswer(one, 'great-american-8'), 'Great American 8′');
 assert.equal(F.formEntryAnswer(one, 'GREAT-AMERICAN-8'), 'Great American 8′');
 assert.equal(F.formEntryAnswer(one, 'e1'), 'Valley Light Oak 8′');
 assert.equal(F.formEntryAnswer(one, 'valley light oak 8′'), 'Valley Light Oak 8′');
 assert.deepEqual(F.formEntryAnswer(many, 'e2'), ['Great American 8′']);
 assert.equal(F.formEntryAnswer(one, 'sold-table'), undefined);
 assert.equal(F.formEntryAnswer(one, ''), undefined);
 ok('?param= picks by words, slug or id; anything else picks nothing');
}

console.log('Kept in this browser');
{
 const form = { id: 'f', fields: [one, many] };
 assert.deepEqual(K.keepable(form, { t: 'Great American 8′', m: ['Not sure yet', 'Gone one'] }), { t: 'Great American 8′', m: ['Not sure yet'] });
 assert.equal(K.keepable(form, { t: 'Gone one' }).t, undefined);
 const sold = { id: 'f', fields: [{ ...one, options: options.slice(1) }, many] };
 assert.equal(K.keepFingerprint(form), K.keepFingerprint(sold));
 ok('kept like a select or checkboxes; an entry selling isn’t a changed form');
}

console.log('TbForm');
{
 const form = read('app/components/TbForm.vue');
 assert.match(form, /<TbFormEntryOption/);
 assert.match(form, /formLocationShown\(field\) && formEntryShown\(field\) && formFieldVisible/);
 assert.match(form, /markGone\(answer\.gone\)/);
 assert.match(form, /field\.type === 'entries' \? dropdownOptions\(field\) : field\.options/);
 assert.match(form, /formEntryAnswer\(field, value\.slice\(0, 200\)\)/);
 assert.match(form, /tb-form__field--alert/);
 const card = read('app/components/TbFormEntryOption.vue');
 assert.match(card, /:type="kind"/);
 assert.match(card, /is-gone/);
 assert.doesNotMatch(`${form}\n${card}`, /border-left:\s*\d/, 'never a one-sided stripe');
 ok('cards, gone choices struck and left out of the dropdown, the link, the alert round the field');
}

console.log('All From a collection checks pass.');
