// Timbrr's own prices, for the Timbrr prices block on timbrr.app
// (blocks/timbrr_prices.js). No price is ever typed here or by the owner: the
// catalog comes from the studio's GET /api/public/prices (through
// /__timbrr/prices), which reads shared/utils/addons.js in the studio, the file
// Stripe's prices are made from. What lives here is only the arithmetic: the
// studio's bestMix over that catalog, so the receipt is the bill the studio
// would send. scripts/check-prices.mjs checks it against an exhaustive search
// and, with the studio beside this repo, against the studio's own bestMix.

// The presets the picker can offer, in the tray's order: each ticks one of
// the catalog's packs (whatever it holds that year), or nothing.
export const PRICE_PRESETS = {
 cafe: { label: 'A café or restaurant', pack: 'cafe' },
 classes: { label: 'Classes', pack: 'classes' },
 shop: { label: 'A shop', pack: 'shop' },
 members: { label: 'A members’ club', pack: 'members' },
 none: { label: 'Just the site', pack: null },
};
export const PRICE_PRESET_KEYS = Object.keys(PRICE_PRESETS);

// The four ways the block can draw the catalog.
export const PRICE_VIEWS = ['picker', 'packs', 'everything', 'addons'];

// Dollars from cents, the way the studio's Add-ons page writes them: $12,
// $12.50. US dollars only, like the catalog.
export function pricesUsd(cents) {
 const value = Number(cents) || 0;
 return `$${value % 100 ? (value / 100).toFixed(2) : value / 100}`;
}

const KEY = /^[a-z][a-z0-9_]{0,39}$/;
const cents = (value) => Number.isInteger(value) && value >= 0 && value < 1_000_000;
const text = (value, max = 300) => (typeof value === 'string' ? value.slice(0, max) : '');

// The studio's answer, checked and cut to what's drawn, or null when it isn't
// a catalog: { year, lockedUntil, base, addons: [{ key, name, cents, soon,
// blurb }], packs: [{ key, name, cents, addons, blurb }], everything: { name,
// cents, blurb } }. A pack naming an add-on the list doesn't have is dropped.
export function readPricesCatalog(raw) {
 if (!raw || typeof raw !== 'object' || !cents(raw.base) || !Array.isArray(raw.addons) || !Array.isArray(raw.packs)) return null;
 const addons = raw.addons.filter((one) => one && KEY.test(one.key) && cents(one.cents) && typeof one.name === 'string').map((one) => ({ key: one.key, name: text(one.name, 60), cents: one.cents, soon: one.soon === true, blurb: text(one.blurb) }));
 if (!addons.length) return null;
 const known = new Set(addons.map((one) => one.key));
 const packs = raw.packs
  .filter((one) => one && KEY.test(one.key) && cents(one.cents) && typeof one.name === 'string' && Array.isArray(one.addons) && one.addons.length && one.addons.every((key) => known.has(key)))
  .map((one) => ({ key: one.key, name: text(one.name, 60), cents: one.cents, addons: [...new Set(one.addons)], blurb: text(one.blurb) }));
 const every = raw.everything && cents(raw.everything.cents) ? { name: text(raw.everything.name, 60) || 'Everything', cents: raw.everything.cents, blurb: text(raw.everything.blurb, 600) } : null;
 return {
  year: Number.isInteger(raw.year) ? raw.year : null,
  lockedUntil: text(raw.lockedUntil, 40),
  base: raw.base,
  addons,
  packs,
  everything: every,
 };
}

// The cheapest bill for a set of add-on keys, exactly as the studio's
// bestMix (shared/utils/addons.js): packs whose add-ons are all on and don't
// share one, the rest one by one, or Everything when that's no dearer; ties
// go to fewer lines. { items: [{ kind, key, name, cents, covers, oneByOne }],
// cents, oneByOne, saves }. Unknown keys are left out.
export function pricesBestMix(keys, catalog) {
 const price = Object.fromEntries(catalog.addons.map((one) => [one.key, one]));
 const on = [...new Set(keys)].filter((key) => price[key]);
 const set = new Set(on);
 const sum = (list) => list.reduce((total, key) => total + price[key].cents, 0);
 const oneByOne = sum(on);
 const fits = catalog.packs.filter((pack) => pack.addons.every((key) => set.has(key)));
 let best = { packs: [], cents: oneByOne, lines: on.length };
 for (let mask = 1; mask < 1 << fits.length; mask++) {
  const packs = fits.filter((_, i) => mask & (1 << i));
  const covered = packs.flatMap((pack) => pack.addons);
  if (new Set(covered).size !== covered.length) continue;
  const total = packs.reduce((all, pack) => all + pack.cents, 0) + sum(on.filter((key) => !covered.includes(key)));
  const lines = packs.length + on.length - covered.length;
  if (total < best.cents || (total === best.cents && lines < best.lines)) best = { packs, cents: total, lines };
 }
 if (on.length && catalog.everything && catalog.everything.cents <= best.cents) {
  const covers = catalog.addons.filter((one) => set.has(one.key)).map((one) => one.key);
  return { items: [{ kind: 'everything', key: 'everything', name: catalog.everything.name, cents: catalog.everything.cents, covers, oneByOne }], cents: catalog.everything.cents, oneByOne, saves: oneByOne - catalog.everything.cents };
 }
 const covered = new Set(best.packs.flatMap((pack) => pack.addons));
 const items = [
  ...best.packs.map((pack) => ({ kind: 'pack', key: pack.key, name: pack.name, cents: pack.cents, covers: [...pack.addons], oneByOne: sum(pack.addons) })),
  ...catalog.addons.filter((one) => set.has(one.key) && !covered.has(one.key)).map((one) => ({ kind: 'addon', key: one.key, name: one.name, cents: one.cents, covers: [one.key], oneByOne: one.cents })),
 ];
 return { items, cents: best.cents, oneByOne, saves: oneByOne - best.cents };
}

// What a preset ticks: its pack's add-ons that can be turned on today.
export function pricesPresetKeys(preset, catalog) {
 const pack = PRICE_PRESETS[preset]?.pack;
 const found = pack ? catalog.packs.find((one) => one.key === pack) : null;
 const soon = new Set(catalog.addons.filter((one) => one.soon).map((one) => one.key));
 return found ? found.addons.filter((key) => !soon.has(key)) : [];
}

// The add-ons, cheapest first and Coming soon last (the "Or turn on just one"
// list), keeping the catalog's order among equals.
export function pricesAddonsByPrice(catalog) {
 return catalog.addons.map((one, index) => ({ one, index })).sort((a, b) => Number(a.one.soon) - Number(b.one.soon) || a.one.cents - b.one.cents || a.index - b.index).map(({ one }) => one);
}

// What every add-on comes to one by one, the base included, against
// Everything with the base: { all, with, saves }.
export function pricesEverything(catalog) {
 const all = catalog.base + catalog.addons.reduce((total, one) => total + one.cents, 0);
 const withIt = catalog.base + (catalog.everything?.cents ?? 0);
 return { all, with: withIt, saves: all - withIt };
}
