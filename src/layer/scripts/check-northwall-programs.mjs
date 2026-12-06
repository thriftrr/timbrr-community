// Checks the plain parts of North Wall's programs (northwall_program_index,
// northwall_program_schedule; app/utils/northwall-programs.js):
//   node layer/scripts/check-northwall-programs.mjs
// Ages read right, ended sessions drop off, the next-session line, an entry
// read from the studio's shape, and the audience chips and pick.
import assert from 'node:assert/strict';
import { NW_INDEX_FIELDS, NW_SHEET_FIELDS, NW_SCHEDULE_FIELDS, nwSource, nwWho, nwSameWords, nwWhenParts, nwAges, nwAudiences, nwNextLine, nwPicked, nwProgram, nwShortDate, nwUpcoming } from '../app/utils/northwall-programs.js';
import index from '../blocks/northwall_program_index.js';
import schedule from '../blocks/northwall_program_schedule.js';
import sheet from '../blocks/northwall_program_sheet.js';

const today = '2026-12-04';
const club = [
 { name: 'Fall', starts: '2026-09-14', ends: '2026-11-02' },
 { name: 'Winter', starts: '2027-01-11', ends: '2027-03-01' },
 { name: 'Spring', starts: '2027-04-05', ends: '2027-05-24' },
];
const f = (key, kind, value, text = String(value)) => ({ key, label: key, kind, value, text });
const entry = {
 id: 'e1',
 title: 'Bouldering League',
 slug: 'bouldering-league',
 path: '/programs/bouldering-league',
 fields: [
  { key: 'featured_image', kind: 'image', value: { src: 'https://media.timbrr.app/x/master.webp', alt: 'League night' } },
  f('summary', 'html', 'Teams of two or three.'),
  { key: 'audience', kind: 'dimensionValues', value: [{ id: 't', name: 'Teens', slug: 'teens' }, { id: 'a', name: 'Adults', slug: 'adults' }], text: 'Teens, Adults' },
  f('ages_from', 'number', 14),
  f('when', 'text', 'Fridays · 6:30–8 pm'),
  f('price_line', 'text', '$30 a season'),
  f('is_deal', 'switch', false, 'No'),
  { key: 'sessions', kind: 'items', value: [], text: '', rows: [[f('name', 'text', 'Winter league'), f('starts', 'date', '2027-01-22'), f('ends', 'date', '2027-03-12')]] },
  { key: 'prices', kind: 'items', value: [], text: '', rows: [[f('label', 'text', 'Season'), f('amount', 'text', '$30')]] },
  { key: 'partner', kind: 'group', value: {}, text: '', fields: [f('name', 'text', 'Friends of the wall')] },
  f('cta_label', 'text', 'Register online'),
  f('cta_link', 'link', 'https://climbnorthwall.com/program-catalog/'),
  f('sort', 'number', 60),
 ],
};

const cases = {
 'ages read as a range, an open top or nothing': () => {
  assert.equal(nwAges(7, 12), 'Ages 7–12');
  assert.equal(nwAges(14, null), 'Ages 14+');
  assert.equal(nwAges(null, 6), 'Up to age 6');
  assert.equal(nwAges(null, null), '');
  assert.equal(nwAges(12, 7), 'Ages 7–12');
 },
 'short dates': () => {
  assert.equal(nwShortDate('2027-01-11'), 'Jan 11');
  assert.equal(nwShortDate('2027-01-11T00:00:00Z', { year: true }), 'Jan 11, 2027');
  assert.equal(nwShortDate(''), '');
 },
 'ended sessions drop off; undated ones stay last': () => {
  const left = nwUpcoming([...club, { name: 'Based on demand' }], today);
  assert.deepEqual(left.map((s) => s.name), ['Winter', 'Spring', 'Based on demand']);
 },
 'the next-session line': () => {
  assert.equal(nwNextLine(club, today), 'Winter starts Jan 11');
  assert.equal(nwNextLine(club, '2027-02-01'), 'Winter runs to Mar 1');
  assert.equal(nwNextLine([{ name: 'Session 1', starts: '2026-06-15', ends: '2026-06-19' }], today), 'New dates coming soon');
  assert.equal(nwNextLine([], today), '');
 },
 'an entry from the studio reads into what the rows draw': () => {
  const p = nwProgram(entry, today);
  assert.equal(p.ages, 'Ages 14+');
  assert.equal(p.when, 'Fridays · 6:30–8 pm');
  assert.equal(p.price, '$30 a season');
  assert.equal(p.next, 'Winter league starts Jan 22');
  assert.equal(p.deal, false);
  assert.deepEqual(p.audience.map((a) => a.slug), ['teens', 'adults']);
  assert.deepEqual(p.prices, [{ label: 'Season', amount: '$30' }]);
  assert.equal(p.partner.name, 'Friends of the wall');
  assert.equal(p.cta.label, 'Register online');
  assert.equal(p.image.src, 'https://media.timbrr.app/x/master.webp');
 },
 'an empty entry draws nothing, not "undefined"': () => {
  const p = nwProgram({ id: 'x', title: 'Yoga', fields: [] }, today);
  assert.equal(p.ages, '');
  assert.equal(p.price, '');
  assert.equal(p.next, '');
  assert.equal(p.image, null);
  assert.deepEqual(p.prices, []);
 },
 'chips count each audience, in the order asked; a pick narrows and sorts': () => {
  const a = { ...nwProgram(entry, today), sort: 60 };
  const b = { ...nwProgram({ id: 'k', title: 'Club', fields: [{ key: 'audience', kind: 'dimensionValues', value: [{ name: 'Kids', slug: 'kids' }, { name: 'Teens', slug: 'teens' }] }, f('sort', 'number', 10)] }, today) };
  assert.deepEqual(nwAudiences([a, b], ['kids', 'teens', 'adults']).map((x) => `${x.slug}:${x.count}`), ['kids:1', 'teens:2', 'adults:1']);
  assert.deepEqual(nwPicked([a, b], '').map((p) => p.title), ['Club', 'Bouldering League']);
  assert.deepEqual(nwPicked([a, b], 'adults').map((p) => p.title), ['Bouldering League']);
 },
 'a line that repeats When is spotted; a when line splits at its joins': () => {
  assert.ok(nwSameWords('Teens Mon · Kids Tue or Fri · 4:30–6 pm', 'teens mon - kids tue or fri 4:30-6pm'));
  assert.ok(!nwSameWords('Teens Mon · Kids Tue · 4:30–6 pm', 'Teens Mon · Kids Tue or Fri · 4:30–6 pm'));
  assert.ok(!nwSameWords('', ''));
  assert.deepEqual(nwWhenParts('Fridays · 6:30–8 pm'), ['Fridays', '6:30–8 pm']);
 },
 'who reads as a line; the story is the entry\'s own visible blocks': () => {
  assert.equal(nwWho(['Teens', 'Adults']), 'Teens & adults');
  assert.equal(nwWho(['Kids', 'Teens', 'Adults']), 'Kids, teens & adults');
  assert.equal(nwWho(['Adults']), 'Adults');
  const p = nwProgram({ id: 'y', title: 'Yoga', fields: [{ key: 'body', kind: 'blocks', value: [{ id: 'a', type: 'copy', data: {} }, { id: 'b', type: 'copy', hidden: true, data: {} }, null] }] }, today);
  assert.deepEqual(p.story.map((b) => b.id), ['a']);
  assert.equal(sheet.schema.parse(sheet.defaults).program, '{slug}');
 },
 'each block asks for the fields it draws, within the studio\'s twelve': () => {
  // With no `show`, the studio sends only an entry\'s first three fields.
  for (const keys of [NW_INDEX_FIELDS, NW_SHEET_FIELDS, NW_SCHEDULE_FIELDS]) assert.ok(keys.length <= 12);
  assert.ok(NW_SHEET_FIELDS.includes('body') && NW_SHEET_FIELDS.includes('cta_link'));
  const s = nwSource({ collection: 'programs', show: ['sort'] }, NW_SHEET_FIELDS);
  assert.equal(s.collection, 'programs');
  assert.ok(s.show.includes('body') && s.show.length <= 12);
  assert.deepEqual(nwSource(undefined, ['when']).show, ['when']);
 },
 'the blocks start from the Programs collection in its Order': () => {
  const i = index.schema.parse(index.defaults);
  assert.equal(i.source.collection, 'programs');
  assert.equal(i.source.sort, 'sort');
  assert.equal(i.source.dir, 'asc');
  const s = schedule.schema.parse(schedule.defaults);
  assert.equal(s.program, '{slug}');
 },
};

let failed = 0;
for (const [name, run] of Object.entries(cases)) {
 try {
  run();
  console.log(`ok  ${name}`);
 } catch (error) {
  failed += 1;
  console.log(`FAIL ${name}\n     ${error.message}`);
 }
}
if (failed) {
 console.log(`\n${failed} failed`);
 process.exit(1);
}
console.log('\nall good');
