// Checks A/B tests on the site's side (docs/analytics.md § A/B tests, the
// studio's docs/ab-tests.md) with no build, server or studio: which version a
// visitor gets and that it sticks, the split, bots and opted-out browsers on A,
// the page route keeping only the visitor's version (and never sharing that
// answer), the epoch read keeping the running tests, and the hit route tagging
// each data point with the same versions. fetch, caches.default and the
// runtime config are stand-ins; the page route runs for real through h3.
//   node layer/scripts/check-tests.mjs
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { deepEqual, equal, ok } from 'node:assert/strict';

// '#imports' is Nuxt's; here it's the runtime config the check sets. '#timbrr/blocks' is the build's (no blocks here: the page route sends them on unfilled).
registerHooks({ resolve: (name, context, next) => (name === '#imports' ? { url: 'data:text/javascript,export const useRuntimeConfig = () => globalThis.__timbrrConfig;', shortCircuit: true } : name === '#timbrr/blocks' ? { url: 'data:text/javascript,export const definitions = [];', shortCircuit: true } : next(name, context)) });

const { createApp, createRouter, fetchWithEvent, getProxyRequestHeaders, defineEventHandler, toWebHandler } = await import('h3');
const tests = await import('../server/utils/tests.js');
const lib = await import('../server/utils/analytics.js');
const studio = await import('../server/utils/studio.js');
const pageRoute = (await import('../server/routes/__timbrr/page.js')).default;

const KEY1 = '1'.repeat(64);
const KEY2 = 'ab'.repeat(32);
const KEY3 = 'c0'.repeat(32);
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const ip = (n) => `198.51.${(n >> 8) & 255}.${n & 255}`;

// ── The version: the contract's formula, the same every time ──
const byHand = (key, address, agent, split) => (parseInt(createHash('sha256').update(`${key}\0${address}\0${agent}`).digest('hex').slice(0, 8), 16) % 100 < split ? 'b' : 'a');
for (let n = 0; n < 200; n++) equal(await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 }), byHand(KEY1, ip(n), UA, 50), `visitor ${n}: sha256(key \\0 ip \\0 ua), first 32 bits mod 100 < split`);
for (let n = 0; n < 50; n++) {
 const once = await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 });
 equal(await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 }), once, 'the same visitor gets the same version');
}

// ── The split, over many made-up visitors ──
async function share(key, split, count = 20_000) {
 let b = 0;
 for (let n = 0; n < count; n++) if ((await tests.testArm({ key, ip: ip(n), userAgent: `${UA} ${n % 7}`, split })) === 'b') b++;
 return b / count;
}
const half = await share(KEY1, 50);
ok(Math.abs(half - 0.5) < 0.02, `a 50 split shows B to about half (${half})`);
const fifth = await share(KEY2, 20);
ok(Math.abs(fifth - 0.2) < 0.02, `a 20 split shows B to about one in five (${fifth})`);
// Two tests' keys draw independently: being in B for one says nothing about the other.
let both = 0;
for (let n = 0; n < 4000; n++) if ((await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 })) === 'b' && (await tests.testArm({ key: KEY3, ip: ip(n), userAgent: UA, split: 50 })) === 'b') both++;
ok(Math.abs(both / 4000 - 0.25) < 0.03, `two tests draw apart (${both / 4000} in B for both)`);

// ── Always A: bots, no address, opted-out browsers, a malformed test ──
const sureB = await (async () => {
 for (let n = 0; ; n++) if ((await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 })) === 'b') return ip(n);
})();
for (const [what, input] of [
 ['a bot by user agent', { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }],
 ["Cloudflare's verified bot", { verifiedBot: 'Search Engine Crawler' }],
 ['no user agent', { userAgent: '' }],
 ['no address', { ip: '' }],
 ['a key that is not 64 hex', { key: 'short' }],
 ['a split of 0', { split: 0 }],
 ['a split that is not a whole number', { split: '50' }],
]) equal(await tests.testArm({ key: KEY1, ip: sureB, userAgent: UA, split: 99, ...input }), 'a', `${what}: A`);
equal(await tests.testArm({ key: KEY1, ip: sureB, userAgent: UA, split: 50 }), 'b', 'the same visitor as a person is in B');
const HEADERS = { host: 'example.test', origin: 'https://example.test', 'user-agent': UA };
for (const [what, headers] of [
 ['Sec-GPC: 1', { ...HEADERS, 'sec-gpc': '1' }],
 ['DNT: 1', { ...HEADERS, dnt: '1' }],
]) equal(await tests.testArm({ key: KEY1, split: 50, ...tests.testVisitor({ headers, ip: sureB }) }), 'a', `${what}: A`);
equal(await tests.testArm({ key: KEY1, split: 50, ...tests.testVisitor({ headers: { ...HEADERS, dnt: '0', 'sec-gpc': '0' }, ip: sureB }) }), 'b', 'DNT: 0 and Sec-GPC: 0 draw as usual');

// ── The running list: well-formed only, sorted by id ──
deepEqual(
 tests.runningTests([{ id: 'exp_b', key: KEY2, split: 20, extra: 1 }, { id: 'exp_a', key: KEY1, split: 50 }, { id: 'bad id!', key: KEY1, split: 50 }, { id: 'exp_c', key: 'nope', split: 50 }, null]),
 [{ id: 'exp_a', key: KEY1, split: 50 }, { id: 'exp_b', key: KEY2, split: 20 }],
);
deepEqual(tests.runningTests(undefined), []);

// ── applyTests: keep the visitor's version, drop the other, strip the marks ──
const A = (id, test, data = {}) => ({ id, type: 'hero', data, test: { id: test, arm: 'a' } });
const B = (id, test, of, data = {}) => ({ id, type: 'hero', data, test: { id: test, arm: 'b' }, testArm: 'b', testOf: of });
const answer = (blocks) => ({ site: { name: 'North Wall' }, page: { path: '/', id: 'p1', blocks } });
const tested = answer([{ id: 'intro', type: 'text', data: { t: 'hi' } }, A('hero-2', 'exp_a', { h: 'A' }), B('hero-2b', 'exp_a', 'hero-2', { h: 'B' }), A('cta', 'exp_gone'), B('ctab', 'exp_gone', 'cta'), { id: 'end', type: 'text', data: {} }]);
const RUNNING = [{ id: 'exp_a', key: KEY1, split: 50 }];
const inB = tests.applyTests(tested, RUNNING, () => 'b');
ok(inB.tested, 'a page with a test block says so');
deepEqual(inB.data.page.blocks.map((block) => block.id), ['intro', 'hero-2b', 'cta', 'end'], "B's visitor: B of a running test, A of one that isn't running");
ok(inB.data.page.blocks.every((block) => !('test' in block) && !('testArm' in block) && !('testOf' in block)), 'no test marks go out');
deepEqual(inB.data.page.blocks[1], { id: 'hero-2b', type: 'hero', data: { h: 'B' } }, 'the kept block is otherwise untouched');
const inA = tests.applyTests(tested, RUNNING, () => 'a');
deepEqual(inA.data.page.blocks.map((block) => block.id), ['intro', 'hero-2', 'cta', 'end'], "A's visitor: A everywhere");
deepEqual(tests.applyTests(tested, [], () => 'b').data.page.blocks.map((block) => block.id), ['intro', 'hero-2', 'cta', 'end'], 'no running tests: A only, whatever the arm function says');
equal(tested.page.blocks.length, 6, 'the answer passed in is not changed (it may be a shared copy)');
// The stored shape (test as a bare id, B marked testArm) reads the same.
deepEqual(tests.applyTests(answer([{ id: 'h', type: 'hero', test: 'exp_a' }, { id: 'hb', type: 'hero', test: 'exp_a', testArm: 'b', testOf: 'h', hidden: true }]), RUNNING, () => 'b').data.page.blocks, [{ id: 'hb', type: 'hero', hidden: true }]);
// An old page, with no test marks, is the very same answer.
const old = answer([{ id: 'intro', type: 'text', data: {} }]);
const untouched = tests.applyTests(old, RUNNING, () => 'b');
ok(untouched.data === old && untouched.tested === false, 'a page with no test block is returned as it came, not tested');
ok(tests.applyTests({ site: {}, page: {} }, RUNNING, () => 'b').tested === false, 'a page with no blocks is not tested');

// ── The studio, the edge and the Worker, stood in for ──
const API = 'https://studio.test';
const calls = [];
let epochTests = [{ id: 'exp_b', key: KEY2, split: 20 }, { id: 'exp_a', key: KEY1, split: 50 }];
let pageBlocks = tested.page.blocks;
globalThis.fetch = async (url, init = {}) => {
 const address = String(url);
 calls.push({ url: address, headers: init.headers ?? {} });
 const { pathname, searchParams } = new URL(address);
 if (pathname.endsWith('/epoch')) return Response.json({ epoch: 7, analytics: { on: true, events: ['view'], id: 'site_1' }, ...(init.headers?.['x-timbrr-relay'] || pathname.includes('/careless/') ? { tests: epochTests } : {}) });
 if (pathname.endsWith('/page')) {
  // The studio's rule: with &tests=1 both versions, marked; without, A only and no marks.
  const withTests = searchParams.get('tests') === '1';
  const blocks = withTests ? pageBlocks : pageBlocks.filter((block) => block.test?.arm !== 'b').map(({ test, testArm, testOf, ...rest }) => rest);
  return Response.json(answer(blocks));
 }
 if (pathname.includes('/api/preview/')) return Response.json(answer([{ id: 'draft', type: 'text' }]));
 return new Response('', { status: 404 });
};
const edge = new Map();
globalThis.caches = {
 default: {
  match: async (url) => (edge.has(url) ? new Response(edge.get(url)) : undefined),
  put: async (url, res) => edge.set(url, await res.text()),
 },
};
const BINDING = { TIMBRR_HITS: { writeDataPoint() {} } };
const configFor = (site, relaySecret = 'check-secret') => ({ public: { site }, timbrr: { api: API, relaySecret } });

// The page route, served by h3 as Nitro serves it.
const router = createRouter().use('/__timbrr/page', pageRoute);
const app = createApp().use(router);
const web = toWebHandler(app);
async function page({ site, env = BINDING, relaySecret, headers = {}, context = {}, path = '/' }) {
 globalThis.__timbrrConfig = configFor(site, relaySecret);
 calls.length = 0;
 const res = await web(new Request(`http://example.test/__timbrr/page?path=${encodeURIComponent(path)}`, { headers: { 'user-agent': UA, ...headers } }), { cloudflare: { env, request: { cf: {} } }, ...context });
 return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json(), asked: calls.map((call) => call.url) };
}
const ids = (got) => got.body.page.blocks.map((block) => block.id);

// A visitor in B of exp_a, and one in A.
const visitorB = sureB;
const visitorA = await (async () => {
 for (let n = 0; ; n++) if ((await tests.testArm({ key: KEY1, ip: ip(n), userAgent: UA, split: 50 })) === 'a') return ip(n);
})();
let got = await page({ site: 'north', headers: { 'cf-connecting-ip': visitorB } });
ok(got.asked.some((url) => url === `${API}/api/public/sites/north/page?path=%2F&tests=1`), 'a Worker that counts asks for the page with &tests=1', got.asked);
deepEqual(ids(got), ['intro', 'hero-2b', 'cta', 'end'], "B's visitor gets B of the running test, A of the one that isn't running");
equal(got.cache, 'private, max-age=60', 'a page with a test block is private');
ok(!JSON.stringify(got.body).includes('"test'), 'no test marks reach the browser');
ok(!JSON.stringify(got.body).includes(KEY1) && !JSON.stringify(got.body).includes(KEY2), 'no key reaches the browser');
ok([...edge.keys()].some((url) => url.endsWith('&tests=1&epoch=7')) && [...edge.keys()].includes(`${API}/api/public/sites/north/page?path=%2F&tests=1`), 'the edge keeps the copy under the address with &tests=1', [...edge.keys()]);
got = await page({ site: 'north', headers: { 'cf-connecting-ip': visitorA } });
deepEqual(ids(got), ['intro', 'hero-2', 'cta', 'end'], "A's visitor gets A");
got = await page({ site: 'north', headers: { 'cf-connecting-ip': visitorB, 'user-agent': 'Googlebot/2.1' } });
deepEqual(ids(got), ['intro', 'hero-2', 'cta', 'end'], 'a bot gets A');
got = await page({ site: 'north', headers: { 'cf-connecting-ip': visitorB, 'sec-gpc': '1' } });
deepEqual(ids(got), ['intro', 'hero-2', 'cta', 'end'], 'Sec-GPC: 1 gets A');
got = await page({ site: 'north', headers: { 'cf-connecting-ip': visitorB, dnt: '1' } });
deepEqual(ids(got), ['intro', 'hero-2', 'cta', 'end'], 'DNT: 1 gets A');

// A Worker that can't count never asks for tests and serves the page as before.
got = await page({ site: 'north-plain', env: {}, headers: { 'cf-connecting-ip': visitorB } });
ok(got.asked.every((url) => !url.includes('tests=1')), 'no binding: no &tests=1', got.asked);
deepEqual(ids(got), ['intro', 'hero-2', 'cta', 'end']);
equal(got.cache, 'public, max-age=60', 'and the page is shared as before');
got = await page({ site: 'north-nosecret', relaySecret: '', headers: { 'cf-connecting-ip': visitorB } });
ok(got.asked.every((url) => !url.includes('tests=1')), 'no relay secret: no &tests=1');

// An old page with no test marks: public as before, the same blocks.
pageBlocks = [{ id: 'intro', type: 'text', data: { t: 'hi' } }];
got = await page({ site: 'north-old', headers: { 'cf-connecting-ip': visitorB } });
deepEqual(got.body.page.blocks, [{ id: 'intro', type: 'text', data: { t: 'hi' } }]);
equal(got.cache, 'public, max-age=60', 'a page with no test block is still public');
pageBlocks = tested.page.blocks;

// A dev or staging address reads the draft, with no &tests=1 and nothing applied.
got = await page({ site: 'north', context: { timbrrPreview: { slug: 'north', kind: 'dev' } }, headers: { 'cf-connecting-ip': visitorB } });
ok(got.asked.length && got.asked.every((url) => url.includes('/api/preview/') && !url.includes('tests=1')), 'a draft read never asks for tests', got.asked);
equal(got.cache, 'private, no-store');

// ── The epoch read keeps the tests only with the relay secret, off the studio's address ──
calls.length = 0;
deepEqual(await studio.siteTests(API, 'epoch-relay', 'check-secret'), [{ id: 'exp_a', key: KEY1, split: 50 }, { id: 'exp_b', key: KEY2, split: 20 }], 'siteTests: the running tests, sorted by id');
deepEqual(await studio.siteTests(API, 'careless', ''), [], 'no relay secret: no tests, whatever the answer holds');
ok([...edge.entries()].some(([url, body]) => url.startsWith('https://epoch.invalid/') && body.includes(KEY1)), 'the edge copy of a relay read is under a made-up address');
ok(![...edge.entries()].some(([url, body]) => url.startsWith(API) && body.includes(KEY1)), 'no copy holding a key is kept under the studio\'s own address');

// ── The SSR question: the page's server render asks /__timbrr/page through
// Nitro's event.$fetch (h3's fetchWithEvent), which must pass on the
// visitor's address and user agent, or the first load and the hits disagree.
let seen = null;
const ssr = createApp()
 .use('/inner', defineEventHandler((event) => (seen = getProxyRequestHeaders(event)) && 'ok'))
 .use('/outer', defineEventHandler((event) => fetchWithEvent(event, '/inner', {}, { fetch: (url, init) => toWebHandler(ssr)(new Request(`http://example.test${url}`, init)) }).then((res) => res.text())));
await toWebHandler(ssr)(new Request('http://example.test/outer', { headers: { 'cf-connecting-ip': visitorB, 'user-agent': UA, accept: 'text/html' } }));
ok(seen?.['cf-connecting-ip'] === visitorB && seen?.['user-agent'] === UA, "an internal sub-request carries the visitor's cf-connecting-ip and user-agent", seen);

// ── The hit route: each counted point carries the visitor's versions in blobs 18 to 20 ──
equal(lib.BLOBS.length, 20);
deepEqual(lib.BLOBS.slice(17), ['exp1', 'exp2', 'exp3'], 'blobs 18 to 20 are exp1..exp3');
const body = JSON.stringify([{ e: 'view', p: '/', g: 'p1', w: 1280 }, { e: 'seen', p: '/', g: 'p1', b: 'hero-2b' }]);
const getConfig = async () => ({ on: true, id: 'site_1', events: ['view', 'seen'], fields: [] });
async function hit(extra = {}) {
 const writes = [];
 const result = await lib.handleHit({ binding: { writeDataPoint: (p) => writes.push(p) }, site: 'north', headers: HEADERS, ip: visitorB, body, getSalt: async () => 'a'.repeat(64), getConfig, tally: true, ...extra });
 return { ...result, writes, exp: writes.map((p) => p.blobs.slice(17)) };
}
const armB = await tests.testArm({ key: KEY2, ip: visitorB, userAgent: UA, split: 20 });
let tagged = await hit({ getTests: async () => epochTests });
equal(tagged.written, 2);
deepEqual(tagged.exp, [['exp_a=b', `exp_b=${armB}`, ''], ['exp_a=b', `exp_b=${armB}`, '']], 'each point: <id>=<arm> in id order, the page route\'s versions, \'\' when fewer than three');
ok(tagged.writes.every((p) => p.blobs.length === 20 && !p.blobs.join().includes(visitorB) && !p.blobs.join().includes(KEY1)), 'no IP and no key in a data point');
tagged = await hit({ ip: visitorA, getTests: async () => epochTests });
equal(tagged.exp[0][0], 'exp_a=a', "A's visitor is tagged A");
const four = [...epochTests, { id: 'exp_c', key: KEY3, split: 50 }, { id: 'exp_0', key: KEY3, split: 50 }];
tagged = await hit({ getTests: async () => four });
deepEqual(tagged.exp[0].map((blob) => blob.split('=')[0]), ['exp_0', 'exp_a', 'exp_b'], 'at most three, the first three by id');
for (const [what, extra] of [
 ['no getTests', {}],
 ['no running tests', { getTests: async () => [] }],
]) {
 tagged = await hit(extra);
 ok(tagged.written === 2 && tagged.exp.every((blobs) => blobs.join('') === ''), `${what}: exp1..exp3 written empty`);
}
// Not counted: the skipped point is unchanged, and nothing is tagged.
tagged = await hit({ draft: true, getTests: async () => epochTests });
deepEqual(tagged.writes, [{ indexes: ['site_1'], blobs: [lib.SKIPPED, 'team'], doubles: [2, 1] }], 'a skipped point carries no tests');
tagged = await hit({ headers: { ...HEADERS, 'user-agent': 'Googlebot/2.1' }, getTests: async () => epochTests });
deepEqual(tagged.writes[0].blobs, [lib.SKIPPED, 'bot']);
// The route passes getTests from the same epoch read.
const { readFileSync } = await import('node:fs');
ok(/getTests: \(\) => \(relay \? siteTests\(/.test(readFileSync(new URL('../server/routes/__timbrr/hit.post.js', import.meta.url), 'utf8')), 'the hit route passes getTests (siteTests)');

console.log('ok  tests: versions stick and split as set, bots and opt-outs see A, the page keeps one version and stays private, hits carry exp1..exp3');
