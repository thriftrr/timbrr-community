// node layer/scripts/check-prices.mjs — the Timbrr prices block's arithmetic
// (app/utils/timbrr-prices.js). The prices themselves are never in this repo:
// the block reads them from the studio (GET /api/public/prices). What has to
// hold here is that the receipt is the bill: pricesBestMix must pick what the
// studio's bestMix picks.
//
// 1. Against an exhaustive search, on a made-up catalog (numbers chosen to make
//    packs, overlaps and Everything compete), every set of add-ons.
// 2. With the studio beside this repo (STUDIO=/path/to/timbrr, or ../timbrr),
//    against the studio's own bestMix on its real catalog, every one of the
//    2^n sets: the same total, one by one, and the same lines in the same order.
// 3. readPricesCatalog keeps what's drawn and drops what doesn't fit.
// Exit code 1 when anything failed.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PRICE_PRESETS, pricesBestMix, pricesEverything, pricesPresetKeys, pricesUsd, readPricesCatalog } from '../app/utils/timbrr-prices.js';

let failed = 0;
const ok = (good, what) => {
 if (good) console.log(`ok  ${what}`);
 else {
  failed++;
  console.log(`✘   ${what}`);
 }
};

// Every way to cover the set with single add-ons and whole packs, each add-on
// once, then Everything (the studio's naiveBestCents, over any catalog).
function naive(keys, catalog) {
 const price = Object.fromEntries(catalog.addons.map((one) => [one.key, one.cents]));
 const memo = new Map();
 const cover = (left) => {
  if (!left.length) return 0;
  const id = left.join(',');
  if (memo.has(id)) return memo.get(id);
  const [first, ...rest] = left;
  let best = price[first] + cover(rest);
  for (const pack of catalog.packs) {
   if (!pack.addons.includes(first) || !pack.addons.every((key) => left.includes(key))) continue;
   best = Math.min(best, pack.cents + cover(left.filter((key) => !pack.addons.includes(key))));
  }
  memo.set(id, best);
  return best;
 };
 const set = [...new Set(keys)].sort();
 const cents = cover(set);
 return set.length && catalog.everything ? Math.min(cents, catalog.everything.cents) : cents;
}

const subsets = (keys) => Array.from({ length: 1 << keys.length }, (_, mask) => keys.filter((_, i) => mask & (1 << i)));

// ── 1. A made-up catalog, exhaustively ──
const made = readPricesCatalog({
 year: 2030,
 lockedUntil: 'Jan 1, 2031',
 base: 1000,
 addons: [
  { key: 'a', name: 'A', cents: 500 },
  { key: 'b', name: 'B', cents: 700 },
  { key: 'c', name: 'C', cents: 900 },
  { key: 'd', name: 'D', cents: 300 },
  { key: 'e', name: 'E', cents: 1100, soon: true },
  { key: 'f', name: 'F', cents: 400 },
  { key: 'g', name: 'G', cents: 600 },
 ],
 packs: [
  { key: 'ab', name: 'AB', cents: 1000, addons: ['a', 'b'] },
  { key: 'bc', name: 'BC', cents: 1300, addons: ['b', 'c'] },
  { key: 'acd', name: 'ACD', cents: 1350, addons: ['a', 'c', 'd'] },
  { key: 'fg', name: 'FG', cents: 1000, addons: ['f', 'g'] },
  { key: 'efg', name: 'EFG', cents: 1700, addons: ['e', 'f', 'g'] },
 ],
 everything: { name: 'Everything', cents: 3000 },
});
let wrong = 0;
for (const keys of subsets(made.addons.map((one) => one.key))) {
 const mix = pricesBestMix(keys, made);
 const covered = mix.items.flatMap((item) => item.covers);
 if (mix.cents !== naive(keys, made) || new Set(covered).size !== covered.length || covered.length !== keys.length) wrong++;
}
ok(wrong === 0, `the made-up catalog: every one of ${1 << made.addons.length} sets is the cheapest, nothing billed twice or left out (${wrong} wrong)`);
ok(pricesBestMix([], made).cents === 0 && pricesBestMix([], made).items.length === 0, 'nothing ticked is nothing on the bill');
ok(pricesBestMix(['a', 'b', 'c', 'd', 'e', 'f', 'g'], made).items[0]?.kind === 'everything', 'every add-on ticked bills Everything when it is cheaper');
ok(pricesBestMix(['a', 'zz'], made).cents === 500, 'an unknown key is left out');
ok(pricesPresetKeys('none', made).length === 0, '"Just the site" ticks nothing');
ok(pricesUsd(2000) === '$20' && pricesUsd(1250) === '$12.50' && pricesUsd(0) === '$0', 'dollars are written like the studio writes them');
const sums = pricesEverything(made);
ok(sums.all === 1000 + 4500 && sums.with === 4000 && sums.saves === 1500, 'Everything is weighed against every add-on one by one, the base on both sides');

// ── 3. readPricesCatalog ──
ok(readPricesCatalog(null) === null && readPricesCatalog({}) === null && readPricesCatalog({ base: 2000, addons: [], packs: [] }) === null, 'no catalog is null, not an empty price list');
const odd = readPricesCatalog({ base: 2000, addons: [{ key: 'x', name: 'X', cents: 100 }, { key: 'Bad Key', name: 'Y', cents: 5 }, { key: 'z', name: 'Z', cents: -1 }], packs: [{ key: 'p', name: 'P', cents: 50, addons: ['x', 'nope'] }], everything: { cents: 'free' } });
ok(odd?.addons.length === 1 && odd.packs.length === 0 && odd.everything === null, 'add-ons, packs and Everything that don\'t fit are dropped');

// ── 2. The studio's own bestMix, on its real catalog ──
const root = resolve(import.meta.dirname, '../../..');
const studio = process.env.STUDIO ? resolve(process.env.STUDIO) : join(dirname(root), 'timbrr');
const file = join(studio, 'src/app/shared/utils/addons.js');
if (!existsSync(file)) console.log(`  - skipped the studio half: no ${file}. Set STUDIO=/path/to/timbrr.`);
else {
 const S = await import(pathToFileURL(file).href);
 // What GET /api/public/prices sends, built the way that route builds it.
 const real = readPricesCatalog({
  year: S.PRICES_YEAR,
  lockedUntil: S.PRICES_LOCKED_TEXT,
  base: S.ADDON_BASE_CENTS,
  addons: S.ADDON_KEYS.map((key) => ({ key, name: S.ADDONS[key].name, cents: S.ADDONS[key].cents, soon: S.ADDON_SOON.includes(key) })),
  packs: S.ADDON_PACK_KEYS.map((key) => ({ key, name: S.ADDON_PACKS[key].name, cents: S.ADDON_PACKS[key].cents, addons: S.ADDON_PACKS[key].addons })),
  everything: { name: S.ADDON_EVERYTHING.name, cents: S.ADDON_EVERYTHING.cents },
 });
 ok(real?.addons.length === S.ADDON_KEYS.length && real.packs.length === S.ADDON_PACK_KEYS.length && real.everything, `the studio's catalog reads whole (${S.ADDON_KEYS.length} add-ons, ${S.ADDON_PACK_KEYS.length} packs, Everything)`);
 let differ = 0;
 let first = '';
 for (const keys of subsets(S.ADDON_KEYS)) {
  const theirs = S.bestMix(keys);
  const ours = pricesBestMix(keys, real);
  const same =
   theirs.cents === ours.cents &&
   theirs.oneByOne === ours.oneByOne &&
   theirs.items.length === ours.items.length &&
   theirs.items.every((item, i) => item.kind === ours.items[i].kind && item.key === ours.items[i].key && item.cents === ours.items[i].cents);
  if (!same) {
   differ++;
   first ||= keys.join('+');
  }
 }
 ok(differ === 0, `the receipt is the studio's bill on every one of ${1 << S.ADDON_KEYS.length} sets of add-ons${differ ? ` (${differ} differ, first ${first})` : ''}`);
 for (const [key, preset] of Object.entries(PRICE_PRESETS)) {
  if (!preset.pack) continue;
  ok(Boolean(S.ADDON_PACKS[preset.pack]), `the quick pick "${preset.label}" names a pack the studio has (${preset.pack})`);
  const keys = pricesPresetKeys(key, real);
  const mix = pricesBestMix(keys, real);
  ok(mix.items.length === 1 && mix.items[0].kind === 'pack' && mix.items[0].key === preset.pack, `"${preset.label}" bills as the ${S.ADDON_PACKS[preset.pack].name} pack (${pricesUsd(S.ADDON_BASE_CENTS + mix.cents)} a month)`);
 }
}

console.log(failed ? `\n✘ check-prices: ${failed} failed` : '\n✔ check-prices');
process.exit(failed ? 1 : 0);
