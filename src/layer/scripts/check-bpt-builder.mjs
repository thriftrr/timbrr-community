// Checks Bar Pool Tables' "Order a table" helpers (app/utils/bpt-builder.js):
//   node layer/scripts/check-bpt-builder.mjs
// Picks from a link by their words, answers finding their questions by label,
// picks with no question going into Anything else, choice fields, the price line.
import assert from 'node:assert/strict';

const { BPT_BUILDER_LABELS, bptBuilderAnswers, bptBuilderFields, bptBuilderNorm, bptBuilderPick, bptBuilderPriceLine } = await import('../app/utils/bpt-builder.js');

// Words compare whatever foot mark or case a link used.
assert.equal(bptBuilderNorm("7' "), '7′');
assert.equal(bptBuilderNorm('Light OAK'), 'light oak');
const sizes = [{ label: '6½′' }, { label: '7′' }, { label: '8′' }, { label: 'Not sure yet' }];
assert.equal(bptBuilderPick(sizes, '7′'), 1);
assert.equal(bptBuilderPick(sizes, "7'"), 1);
assert.equal(bptBuilderPick(sizes, '7'), 1, 'the start of the words');
assert.equal(bptBuilderPick(sizes, '6½'), 0);
assert.equal(bptBuilderPick(sizes, '9'), -1);
assert.equal(bptBuilderPick(sizes, ''), -1);
assert.equal(bptBuilderPick(sizes, ['8′', '7′']), 2, 'the first of a repeated query');
assert.equal(bptBuilderPick([{ name: 'Light Oak' }, { name: 'Light Walnut' }], 'light walnut', 'name'), 1);
assert.equal(bptBuilderPick([{ name: 'Oak' }, { name: 'Oaky' }], 'Oak', 'name'), 0);
assert.equal(bptBuilderPick([{ name: 'Light Oak' }], 'Light', 'name'), 0, 'whole words only at the start');
assert.equal(bptBuilderPick([{ name: 'Lighthouse' }], 'Light', 'name'), -1);

// The order form, as the studio sends it: plain questions, no keys.
const form = {
 id: 'f1',
 fields: Object.entries(BPT_BUILDER_LABELS).map(([key, label], index) => ({ id: `q${index}`, label, type: key === 'notes' ? 'textarea' : key === 'phone' ? 'phone' : 'text' })),
};
const fields = bptBuilderFields(form, {});
assert.deepEqual(Object.keys(fields), Object.keys(BPT_BUILDER_LABELS));
const answers = bptBuilderAnswers(form, { size: '7′', maker: 'Valley', finish: 'Light Oak', cloth: 'Blue', coin: 'Free play', package: 'Added to my order', phone: '(555) 555-0123', name: 'Alex Carter', city: 'Raleigh, NC', notes: '  Stairs  ' }, {});
assert.deepEqual(answers, { q0: '7′', q1: 'Valley', q2: 'Light Oak', q3: 'Blue', q4: 'Free play', q5: 'Added to my order', q6: '(555) 555-0123', q7: 'Alex Carter', q8: 'Raleigh, NC', q9: 'Stairs' });
// Labels match without their question mark or case.
assert.ok(bptBuilderFields({ fields: [{ id: 'x', label: 'anything else', type: 'textarea' }] }, {}).notes);
// Renamed questions follow the block's labels.
assert.equal(bptBuilderFields({ fields: [{ id: 'z', label: 'Table size', type: 'text' }] }, { size: 'Table size' }).size.id, 'z');

// A form with only the contact questions: the picks go at the top of Anything else.
const small = { id: 'f2', fields: [{ id: 'p', label: 'Phone', type: 'phone' }, { id: 'n', label: 'Anything else?', type: 'textarea' }] };
const put = bptBuilderAnswers(small, { size: '8′', finish: 'White', phone: '555 555 0123', notes: 'Call after 5' }, {});
assert.equal(put.p, '555 555 0123');
assert.equal(put.n, 'Size: 8′\nFinish: White\n\nCall after 5');
// Nothing picked, nothing said: no answer.
assert.deepEqual(bptBuilderAnswers(small, {}, {}), {});

// A Pick one question gets its own option's words.
const choice = { id: 'f3', fields: [{ id: 's', label: 'Size', type: 'radio', options: [{ l: '6½′' }, { l: '7′' }] }, { id: 'c', label: 'Cloth', type: 'select', options: [{ l: 'Blue' }] }] };
assert.deepEqual(bptBuilderAnswers(choice, { size: "7'", cloth: 'Red' }, {}), { s: '7′' }, 'no option that fits: left out');

// Long answers are cut to what the studio takes.
assert.equal(bptBuilderAnswers(form, { name: 'x'.repeat(900) }, {}).q7.length, 500);

// The price line.
assert.equal(bptBuilderPriceLine('The last {size} tables Randy sold went for {text}.', '7′', '$1,600 to $2,000'), 'The last 7′ tables Randy sold went for $1,600 to $2,000.');
assert.equal(bptBuilderPriceLine('x', '', '$1'), '');

console.log('ok  bpt-builder: picks by words, answers by label, notes fallback, choices, price line');
