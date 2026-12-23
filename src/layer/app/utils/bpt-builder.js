// Bar Pool Tables: "Order a table" (blocks/bpt_builder.js). The buyer picks a
// size, a maker, a finish, a cloth and the coin box from what Randy has sold,
// and the block sends it to the site's order form, one answer per question.
// Each answer finds its question by the question's own words (its label), so
// the form can be built in the studio with plain questions: Size, Maker,
// Finish, Cloth, Coin box, Ready-to-Play Package, Phone, Name, Delivery city
// and state, Anything else? The sending itself is milkPostForm's
// (app/utils/milk-form-post.js): the signed ticket, the trap, the Human check
// and the field errors.

// What the block keeps each answer under, in the order Randy reads them.
export const BPT_BUILDER_KEYS = ['size', 'maker', 'finish', 'cloth', 'coin', 'package', 'phone', 'name', 'city', 'notes'];

// The questions' words the block asks the form for, unless the block is told others.
export const BPT_BUILDER_LABELS = {
 size: 'Size',
 maker: 'Maker',
 finish: 'Finish',
 cloth: 'Cloth',
 coin: 'Coin box',
 package: 'Ready-to-Play Package',
 phone: 'Phone',
 name: 'Name',
 city: 'Delivery city and state',
 notes: 'Anything else?',
};

const words = (value) => String(value ?? '').trim();

// Words as one key to compare: lower case, any foot mark (' ’ ′ `) the same,
// one space, no full stops or question marks at the ends.
export function bptBuilderNorm(value) {
 return words(value)
  .toLowerCase()
  .normalize('NFKC')
  .replace(/\+/g, ' ')
  .replace(/[’'`′]/g, '′')
  .replace(/\s+/g, ' ')
  .replace(/^[\s.?!:]+|[\s.?!:]+$/g, '');
}

// The index of the item whose `key` words a link asked for (?size=7′), or -1.
// Exact words first, then an item that starts with them ("7" → "7′").
export function bptBuilderPick(items = [], wanted, key = 'label') {
 const want = bptBuilderNorm(Array.isArray(wanted) ? wanted[0] : wanted);
 if (!want) return -1;
 const list = Array.isArray(items) ? items : [];
 const exact = list.findIndex((item) => bptBuilderNorm(item?.[key]) === want);
 if (exact >= 0) return exact;
 return list.findIndex((item) => {
  const has = bptBuilderNorm(item?.[key]);
  return has && has.startsWith(want) && !/^[0-9a-z]/i.test(has.slice(want.length));
 });
}

// The form's field for each of the block's keys, found by its label.
export function bptBuilderFields(form, labels = {}) {
 const fields = (form?.fields ?? []).filter((field) => field?.id && field.type !== 'page');
 const out = {};
 for (const key of BPT_BUILDER_KEYS) {
  const want = bptBuilderNorm(words(labels[key]) || BPT_BUILDER_LABELS[key]);
  const field = fields.find((entry) => bptBuilderNorm(entry.label) === want && !Object.values(out).includes(entry));
  if (field) out[key] = field;
 }
 return out;
}

// The order in a few lines, for the form's notes when it has no question for
// some of the picks, so Randy still reads them.
export function bptBuilderLines(values = {}, labels = {}, keys = ['size', 'maker', 'finish', 'cloth', 'coin', 'package']) {
 return keys
  .filter((key) => words(values[key]))
  .map((key) => `${words(labels[key]) || BPT_BUILDER_LABELS[key]}: ${words(values[key])}`)
  .join('\n');
}

// { size: '7′', … } → { fieldId: words }, cut to what the studio takes (a
// short answer 500 characters, a long one 5,000). A choice field gets the
// option with the same words. Picks the form has no question for go at the
// top of Anything else (or, without it, are left out).
export function bptBuilderAnswers(form, values = {}, labels = {}) {
 const fields = bptBuilderFields(form, labels);
 const said = Object.fromEntries(BPT_BUILDER_KEYS.map((key) => [key, words(values[key])]));
 const homeless = ['size', 'maker', 'finish', 'cloth', 'coin', 'package'].filter((key) => said[key] && !fields[key]);
 if (homeless.length && fields.notes) said.notes = [bptBuilderLines(said, labels, homeless), said.notes].filter(Boolean).join('\n\n');
 const answers = {};
 for (const [key, field] of Object.entries(fields)) {
  const value = said[key];
  if (!value) continue;
  if (['radio', 'select'].includes(field.type)) {
   const option = (field.options ?? []).map((entry) => words(entry?.l ?? entry?.label ?? entry)).find((label) => bptBuilderNorm(label) === bptBuilderNorm(value));
   if (option) answers[field.id] = option;
   continue;
  }
  if (field.type === 'checkbox') {
   const option = (field.options ?? []).map((entry) => words(entry?.l ?? entry?.label ?? entry)).find((label) => bptBuilderNorm(label) === bptBuilderNorm(value));
   if (option) answers[field.id] = [option];
   continue;
  }
  answers[field.id] = value.slice(0, field.type === 'textarea' ? 5000 : 500);
 }
 return answers;
}

// The words for one price line: "The last {size} tables Randy sold went for {text}."
export function bptBuilderPriceLine(template, size, text) {
 if (!words(size) || !words(text)) return '';
 return words(template).replace(/\{size\}/g, words(size)).replace(/\{text\}/g, words(text));
}
