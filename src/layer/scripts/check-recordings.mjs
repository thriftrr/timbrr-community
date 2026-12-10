// Checks the site's session recording parts with no build, server or studio
// (docs/recordings.md): the relay's decisions (server/utils/recordings.js)
// and the browser's settings and skip list (app/utils/recordings.js).
//   node layer/scripts/check-recordings.mjs
import { deepEqual, equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lib = await import('../server/utils/recordings.js');
const { recordingSettings, recordingSkipped, recordingStart, recordingConsoleLine, recordingHref } = await import('../app/utils/recordings.js');

// ── The relay ──
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const HEADERS = { host: 'example.test', origin: 'https://example.test', 'user-agent': UA };
async function relay({ id = '', input = {}, relay = 'secret', site = 'acme', api = 'https://studio.test', length, body = '{"path":"/","w":1280,"h":800}', answer = { status: 200, text: '{"id":"rec_0123456789","flushMs":10000,"maxMs":1800000}' } } = {}) {
 const calls = [];
 let read = false;
 const fetcher = async (url, init) => {
  calls.push({ url, init });
  if (answer === 'down') throw new Error('unreachable');
  return { status: answer.status, text: async () => answer.text };
 };
 const got = await lib.relayRecording({ id, api, site, relay, input: { preview: false, draft: false, headers: HEADERS, cf: { country: 'nz' }, ...input }, visitor: '203.0.113.9', length, readBody: async () => ((read = true), body), fetcher });
 return { ...got, calls, read };
}

const plain = await relay();
equal(plain.status, 200);
equal(plain.body, '{"id":"rec_0123456789","flushMs":10000,"maxMs":1800000}', "the studio's answer comes back as it is");
equal(plain.calls.length, 1);
equal(plain.calls[0].url, 'https://studio.test/api/public/sites/acme/recordings');
const sent = plain.calls[0].init.headers;
deepEqual([sent['x-timbrr-relay'], sent['x-timbrr-visitor'], sent['x-timbrr-country'], sent['x-timbrr-agent']], ['secret', '203.0.113.9', 'NZ', UA]);
equal((await relay({ input: { headers: { ...HEADERS, 'user-agent': `${UA}${'x'.repeat(400)}` } } })).calls[0].init.headers['x-timbrr-agent'].length, 300, 'the user agent is cut to 300');
equal((await relay({ input: { cf: {} } })).calls[0].init.headers['x-timbrr-country'], '', 'no country is empty');
equal((await relay({ input: { cf: { country: 'XX' } } })).calls[0].init.headers['x-timbrr-country'], '', 'an unknown country is empty');

const piece = await relay({ id: 'rec_0123456789', body: '{"seq":0,"path":"/","events":[]}', answer: { status: 204, text: '' } });
equal(piece.calls[0].url, 'https://studio.test/api/public/sites/acme/recordings/rec_0123456789');
equal(piece.status, 204);
equal(piece.body, null);
equal((await relay({ id: 'rec_0123456789', answer: { status: 409, text: '{"statusCode":409}' } })).status, 409, "the studio's refusal comes back");

for (const [what, extra] of [
 ['a dev or staging address', { input: { preview: true } }],
 ["the site's own team", { input: { draft: true } }],
 ['DNT', { input: { headers: { ...HEADERS, dnt: '1' } } }],
 ['GPC', { input: { headers: { ...HEADERS, 'sec-gpc': '1' } } }],
 ['a bot', { input: { headers: { ...HEADERS, 'user-agent': 'Googlebot/2.1' } } }],
 ['a verified bot', { input: { cf: { verifiedBotCategory: 'Search Engine Crawler' } } }],
 ['no user agent', { input: { headers: { host: 'example.test' } } }],
 ['another origin', { input: { headers: { ...HEADERS, origin: 'https://evil.test' } } }],
 ['no site', { site: '' }],
 ['no relay secret', { relay: '' }],
]) {
 const got = await relay(extra);
 equal(got.status, 204, `${what}: 204`);
 equal(got.body, null, `${what}: no body`);
 equal(got.calls.length, 0, `${what}: nothing relayed`);
 ok(!got.read, `${what}: the body isn't even read`);
}

for (const bad of ['short', 'has space1234', '../../../../x', 'a'.repeat(65), 'rec_01234567/x']) {
 const got = await relay({ id: bad });
 equal(got.status, 404, `id ${JSON.stringify(bad)}: 404`);
 equal(got.calls.length, 0);
}
ok(lib.REC_ID.test('a'.repeat(64)) && lib.REC_ID.test('Ab_-1234'));

equal((await relay({ length: '2049' })).status, 413, 'a start over 2 KB said is refused');
equal((await relay({ body: 'x'.repeat(2049) })).status, 413, 'a start over 2 KB read is refused');
equal((await relay({ body: 'x'.repeat(2048) })).status, 200, 'a start of 2 KB goes');
equal((await relay({ id: 'rec_0123456789', length: String(1024 * 1024 + 1) })).status, 413, 'a piece over 1 MB said is refused');
equal((await relay({ id: 'rec_0123456789', body: new Uint8Array(1024 * 1024 + 1) })).status, 413, 'a piece over 1 MB read is refused');
equal((await relay({ id: 'rec_0123456789', body: new Uint8Array(1024 * 1024) })).status, 200, 'a piece of 1 MB goes');
equal((await relay({ body: '' })).status, 400, 'an empty body is not understood');

const down = await relay({ answer: 'down' });
equal(down.status, 503, 'a studio that is down is a 503');
equal((await relay({ api: '' })).status, 503, 'no studio address is a 503');

const route = readFileSync(new URL('../server/utils/recording-route.js', import.meta.url), 'utf8');
ok(/'Cache-Control': 'no-store'/.test(route) && /'X-Robots-Tag': 'noindex'/.test(route), 'no-store and noindex');
ok(!/setCookie|set-cookie/i.test(route), 'never sets a cookie');

// ── The browser's settings ──
for (const off of [undefined, null, 'on', [], { on: false }, { on: 'true' }, { on: true, maskText: 'yes' }, { on: true, skip: '/members*' }, { on: true, skip: ['members'] }, { on: true, skip: [3] }, { on: true, skip: ['/x'.repeat(200)] }]) {
 equal(recordingSettings(off), null, `${JSON.stringify(off)} is off`);
}
deepEqual(recordingSettings({ on: true }), { on: true, maskText: false, skip: [] });
deepEqual(recordingSettings({ on: true, maskText: true, skip: ['/members*', '/thanks'], extra: 1 }), { on: true, maskText: true, skip: ['/members*', '/thanks'] });

const skip = ['/members*', '/thanks', '/'];
for (const path of ['/members', '/members/', '/members/profile', '/membership', '/thanks', '/thanks/', '/thanks?x=1', '/']) ok(recordingSkipped(path, skip), `${path} is skipped`);
for (const path of ['/about', '/thanks/more', '/member', '/Thanks']) ok(!recordingSkipped(path, skip), `${path} is recorded`);
ok(recordingSkipped('/shop', ['/shop/*']), "'/shop/*' covers /shop itself");
ok(!recordingSkipped('/about', []), 'no skip list records everything');

deepEqual(recordingStart({ id: 'rec_0123456789', flushMs: 5000, maxMs: 600000 }), { id: 'rec_0123456789', flushMs: 5000, maxMs: 600000 });
deepEqual(recordingStart({ id: 'rec_0123456789' }), { id: 'rec_0123456789', flushMs: 10000, maxMs: 1800000 }, 'the defaults');
deepEqual(recordingStart({ id: 'rec_0123456789', flushMs: 'x', maxMs: -1 }), { id: 'rec_0123456789', flushMs: 10000, maxMs: 1800000 });
equal(recordingStart({ id: 'bad id' }), null);
equal(recordingStart(null), null);

deepEqual(recordingConsoleLine('warn', ['Oops', { secret: 'x' }, [1], new TypeError('bad'), 3, null]), { level: 'warn', text: 'Oops [object] [list] TypeError: bad 3 null' }, 'objects are never serialized');
equal(recordingConsoleLine('log', ['x'.repeat(900)]).text.length, 500, 'cut to 500');
equal(recordingConsoleLine('log', ['x']).level, 'error');
equal(recordingHref('https://example.test/join?email=a@b.test#x'), 'https://example.test/join', 'no query or hash in the Meta href');
equal(recordingHref('nonsense'), '');

// ── The wiring ──
const recorder = readFileSync(new URL('../app/recordings/record.js', import.meta.url), 'utf8');
for (const option of ['maskAllInputs: true', "maskTextSelector: settings.maskText ? '*' : undefined", "blockClass: 'rr-block'", 'data-tb-private', "input: 'last'", 'checkoutEveryNms: 5 * 60_000', 'recordCanvas: false', 'collectFonts: false', 'inlineImages: false']) ok(recorder.includes(option), `rrweb gets ${option}`);
ok(/import\('rrweb'\)/.test(recorder), 'rrweb is its own chunk');
const plugin = readFileSync(new URL('../app/plugins/recordings.client.js', import.meta.url), 'utf8');
ok(!/import\('rrweb'\)|from 'rrweb'/.test(plugin), 'the plugin never loads rrweb itself');
ok(/doNotTrack === '1'/.test(plugin) && /globalPrivacyControl === true/.test(plugin) && /window !== window\.top/.test(plugin), 'DNT, GPC and frames stop it');
for (const file of ['../app/components/TbSiteChat.vue', '../app/components/TbMembersPage.vue']) ok(/data-tb-private/.test(readFileSync(new URL(file, import.meta.url), 'utf8')), `${file} is private`);
const pageJs = readFileSync(new URL('../app/composables/page.js', import.meta.url), 'utf8');
ok(/preview\.value \|\| source \? null : recordingSettings/.test(pageJs), 'never on a preview or a preview link');

console.log('ok  recordings: relay decisions, settings, skip list, rrweb options');
