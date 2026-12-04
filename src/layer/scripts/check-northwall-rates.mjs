// Checks the plain parts of the Card look of North Wall's grouped price list
// (northwall_price_groups, app/utils/northwall-rates.js):
//   node layer/scripts/check-northwall-rates.mjs
// The stepper looks each count's price up from the rows (it never adds a base
// price), the add-on is per person, and the words read right.
import assert from 'node:assert/strict';
import { nwAmount, nwCount, nwCounterSteps, nwCounterTotal, nwCurrency, nwMoney } from '../app/utils/northwall-rates.js';
import block from '../blocks/northwall_price_groups.js';

const eft = [
 { name: '1 climber', price: '$59', people: 1 },
 { name: '2 climbers', price: '$89', people: 2 },
 { name: '3 climbers', price: '$109', people: 3 },
 { name: '4 climbers', price: '$129', people: 4 },
 { name: '5 climbers', price: '$149', people: 5 },
];

const cases = {
 'amounts and signs read from typed prices': () => {
  assert.equal(nwAmount('$1,089.50'), 1089.5);
  assert.equal(nwAmount('+$20'), 20);
  assert.ok(Number.isNaN(nwAmount('Call us')));
  assert.equal(nwCurrency('$59'), '$');
  assert.equal(nwCurrency('59'), '');
  assert.equal(nwMoney(249), '$249');
  assert.equal(nwMoney(12.5, '£'), '£12.50');
 },
 'each count is its own row, looked up, not added': () => {
  const { steps } = nwCounterSteps(eft);
  assert.deepEqual(steps.map((step) => [step.people, step.amount]), [[1, 59], [2, 89], [3, 109], [4, 129], [5, 149]]);
  assert.equal(nwCounterTotal(steps, 2).amount, 89);
  assert.equal(nwCounterTotal(steps, 6), null);
 },
 'the add-on is per person, and only when ticked': () => {
  const { steps } = nwCounterSteps(eft);
  assert.deepEqual(nwCounterTotal(steps, 2, 20, true), { amount: 129, base: 89, extra: 40, sign: '$' });
  assert.equal(nwCounterTotal(steps, 5, 20, true).amount, 249);
  assert.equal(nwCounterTotal(steps, 5, 20, false).amount, 149);
 },
 'rows out of order sort; a repeated count keeps the first; People 0 lists': () => {
  const { steps, listed } = nwCounterSteps([eft[2], eft[0], { name: 'again', price: '$1', people: 1 }, { name: 'Gear', price: '+$20', people: 0 }, { name: 'Call', price: 'Ask', people: 4 }]);
  assert.deepEqual(steps.map((step) => [step.people, step.index]), [[1, 1], [3, 0]]);
  assert.deepEqual(listed.map(({ row }) => row.name), ['Gear']);
 },
 'counts read naturally': () => {
  assert.equal(nwCount(1, 'climber'), '1 climber');
  assert.equal(nwCount(3, 'climber'), '3 climbers');
  assert.equal(nwCount(1, 'climbers'), '1 climber');
  assert.equal(nwCount(2, 'person'), '2 people');
 },
 'saved blocks keep drawing the list look; People arrive as numbers': () => {
  const old = block.schema.parse({ groups: [{ name: 'Day passes', prices: [{ name: 'Adults', price: '$17' }] }] });
  assert.equal(old.look, 'list');
  assert.equal(old.groups[0].counter, false);
  assert.equal(old.groups[0].prices[0].people, 0);
  assert.equal(block.schema.parse({ groups: [{ prices: [{ people: '3' }] }] }).groups[0].prices[0].people, 3);
  assert.equal(block.schema.safeParse({ buttons: [{}, {}] }).success, false);
 },
};

let failed = 0;
for (const [name, run] of Object.entries(cases)) {
 try {
  run();
  console.log(`ok  ${name}`);
 } catch (error) {
  failed++;
  console.log(`FAIL ${name}\n     ${error.message}`);
 }
}
process.exit(failed ? 1 : 0);
