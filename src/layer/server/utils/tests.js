// A/B tests, the site Worker's side (docs/analytics.md § A/B tests; the
// studio's docs/ab-tests.md is the contract, its docs/adr/0025-ab-testing.md
// the decisions). Nothing here touches Nuxt or h3, so it runs as it is in the
// checks, the studio's too.
//
// A test is two versions of one block, A (now) and B (new). The studio's page
// read with &tests=1 sends both, each marked `test: { id, arm }`; the epoch
// read (with the relay secret) names the running tests, `[{ id, key, split }]`.
// Which version a visitor sees comes from the test's key and the same request
// signals the daily visitor hash uses, so the same device and network keep the
// same version for the whole test, with nothing stored on the device. The key
// is deleted when the test ends, and then nobody can work out who saw which.

import { isBot, sha256Hex } from './analytics.js';

export const MAX_TESTS = 3; // running tests a site may have, and exp blobs a data point carries
const KEY = /^[0-9a-f]{64}$/;
const TEST_ID = /^[A-Za-z0-9_-]{1,64}$/;

// The running tests the studio named, only well-formed ones: an id, a
// 64-hex key and a split (percent who see B) of 1 to 99. Sorted by id, so the
// data point's blobs always hold the same test in the same place.
export function runningTests(list) {
 if (!Array.isArray(list)) return [];
 return list
  .filter((test) => test && TEST_ID.test(test.id ?? '') && KEY.test(test.key ?? '') && Number.isInteger(test.split) && test.split >= 1 && test.split <= 99)
  .map(({ id, key, split }) => ({ id, key, split }))
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// One visitor's version of one test, 'a' or 'b':
//   SHA-256(key + "\0" + ip + "\0" + userAgent), its first 32 bits mod 100 < split → 'b'.
// No address, no user agent, a bot (by user agent, or Cloudflare's verified-bot
// category) or a test with no key or split: always 'a'.
export async function testArm({ key, ip, userAgent, split, verifiedBot }) {
 if (!ip || typeof key !== 'string' || !KEY.test(key) || !Number.isInteger(split) || split < 1 || split > 99) return 'a';
 if (isBot(userAgent, verifiedBot)) return 'a';
 const hash = await sha256Hex(`${key}\u0000${ip}\u0000${userAgent}`, 8);
 return parseInt(hash, 16) % 100 < split ? 'b' : 'a';
}

// Who this request is, for tests, from what the routes read off it (the
// same headers, lowercase names, and IP as hitInput): Sec-GPC: 1 and DNT: 1
// opt the visitor out, and they always see A.
export const testVisitor = ({ headers = {}, ip = '', cf } = {}) => ({
 ip: headers['sec-gpc'] === '1' || headers.dnt === '1' ? '' : String(ip ?? ''),
 userAgent: String(headers['user-agent'] ?? ''),
 verifiedBot: cf?.verifiedBotCategory,
});

// The visitor's version of each running test, { [id]: 'a' | 'b' }.
export async function testArms(running, visitor) {
 const arms = {};
 for (const test of runningTests(running)) arms[test.id] = await testArm({ ...visitor, key: test.key, split: test.split });
 return arms;
}

// The blobs a data point carries for the running tests: `<id>=<arm>` for
// each, in id order, at most MAX_TESTS, '' for the rest.
export async function testBlobs(running, visitor) {
 const tests = runningTests(running).slice(0, MAX_TESTS);
 const arms = await testArms(tests, visitor);
 return Array.from({ length: MAX_TESTS }, (_, at) => (tests[at] ? `${tests[at].id}=${arms[tests[at].id]}` : ''));
}

// A block's test, as { id, arm }, or null. The studio sends `test: { id, arm }`;
// a bare id (the stored shape) is read as that test with the block's testArm.
function testOf(block) {
 const test = block?.test;
 if (!test) return null;
 const id = typeof test === 'string' ? test : test.id;
 const arm = (typeof test === 'object' ? test.arm : block.testArm) === 'b' ? 'b' : 'a';
 return typeof id === 'string' && id ? { id, arm } : null;
}

// The studio's page answer ({ site, page }) with only this visitor's version
// of each tested block: a block whose test is running stays when its arm is
// the visitor's (armOf(test) → 'a' | 'b'), one whose test isn't in `running`
// keeps A only, and every block loses its test marks before it goes out.
// Blocks with no test are untouched. { data, tested }: tested says the page
// had a test block, so its answer depends on the visitor and is never shared.
export function applyTests(data, running, armOf) {
 const blocks = data?.page?.blocks;
 if (!Array.isArray(blocks) || !blocks.some((block) => block?.test)) return { data, tested: false };
 const ids = new Set(runningTests(running).map((test) => test.id));
 const kept = [];
 for (const block of blocks) {
  if (!block?.test) {
   kept.push(block);
   continue;
  }
  const test = testOf(block);
  const shown = test && ids.has(test.id) ? (armOf(test) === 'b' ? 'b' : 'a') : 'a';
  if ((test?.arm ?? 'a') !== shown) continue;
  const { test: _test, testArm: _arm, testOf: _of, ...rest } = block;
  kept.push(rest);
 }
 return { data: { ...data, page: { ...data.page, blocks: kept } }, tested: true };
}
