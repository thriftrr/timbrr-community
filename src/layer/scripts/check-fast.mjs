// Checks what makes a site fast (docs/serving.md), with no build, no server
// and no studio: the page cache (what's kept, the nonce swap, the stale copy's
// redraw), the head put inline, and the blocks filled on the server.
//   node layer/scripts/check-fast.mjs
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { equal, ok, deepEqual } from 'node:assert/strict';

const blocksDir = new URL('../blocks/', import.meta.url);
const defs = `import hero from ${JSON.stringify(new URL('hero.js', blocksDir).href)}; import container from ${JSON.stringify(new URL('container.js', blocksDir).href)}; export const definitions = [{ def: hero }, { def: container }];`;
registerHooks({
 resolve: (name, context, next) => {
  if (name === '#imports') return { url: 'data:text/javascript,export const useRuntimeConfig = (e) => e.config;', shortCircuit: true };
  if (name === '#timbrr/blocks') return { url: `data:text/javascript,${encodeURIComponent(defs)}`, shortCircuit: true };
  return next(name, context);
 },
});

const { inlineHead, preconnectImages, lowerScriptPreloads, fontFilePath, googleFontsCss } = await import('../server/utils/inline-head.js');
const { cacheablePage, pageKeys, servePageFromCache, keepRenderedPage } = await import('../server/utils/page-cache.js');
const { liveBlocks } = await import('../server/utils/live-blocks.js');

// ── The head inline ──
const head = [
 '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
 '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bitter:wght@600&amp;display=swap">',
 '<link rel="stylesheet" href="/_nuxt/entry.abc.css" crossorigin><link rel="stylesheet" href="/_nuxt/entry.abc.css" crossorigin>',
 '<link rel="stylesheet" href="https://other.example/x.css"><link rel="stylesheet" href="/_nuxt/missing.css">',
 '<link rel="modulepreload" as="script" crossorigin href="/_nuxt/a.js">',
];
const asked = [];
const out = (
 await inlineHead(head, {
  readAsset: async (href) => (asked.push(href), href === '/_nuxt/missing.css' ? null : `.a{color:red}</style><script>x</script>`),
  readGoogle: async (href) => (asked.push(href), '@font-face{src:url(/__timbrr/fonts/s/bitter/v1/a.woff2)}'),
 })
).join('');
ok(!out.includes('rel="preconnect"'), 'the preconnects to Google go');
ok(out.includes('<style data-href="https://fonts.googleapis.com/css2?family=Bitter:wght@600&amp;display=swap">@font-face'), 'Google Fonts inline, & read as it is');
equal(asked.filter((href) => href === '/_nuxt/entry.abc.css').length, 1, 'one stylesheet read once');
equal(out.match(/data-href="\/_nuxt\/entry\.abc\.css"/g).length, 1, 'and inlined once');
ok(out.includes('.a{color:red}<\\/style><script>'), "a stylesheet can't close its <style>");
ok(out.includes('href="https://other.example/x.css"') && out.includes('href="/_nuxt/missing.css"'), 'what isn’t ours, or can’t be read, stays a link');
equal(lowerScriptPreloads(['<link rel="modulepreload" as="script" href="/a.js">'])[0], '<link rel="modulepreload" fetchpriority="low" as="script" href="/a.js">');
deepEqual(preconnectImages(['x'], '<img src="https://media.timbrr.app/a/b.webp"><img src="https://media.timbrr.app/c.webp"><img src="/local.png">'), ['<link rel="preconnect" href="https://media.timbrr.app">', 'x']);
deepEqual(preconnectImages(['x'], '<img src="/only-local.png">'), ['x']);
equal(fontFilePath('s/bitter/v42/rax8HiqOu8IVPmn7coxpPDk.woff2'), 's/bitter/v42/rax8HiqOu8IVPmn7coxpPDk.woff2');
for (const bad of ['../secret', 's/bitter/v42/../../x.woff2', 'l/font?kit=1', 's/Bitter/v1/a.woff2', 's/bitter/v1/a.svg']) equal(fontFilePath(bad), null, bad);
// Google's stylesheet with every file pointed here, kept at the edge.
const store = new Map();
const edge = { match: async (url) => (store.has(url) ? new Response(store.get(url)) : undefined), put: async (url, res) => store.set(url, await res.text()) };
let googleCalls = 0;
const google = async (url, init) => (googleCalls++, ok(/Chrome\//.test(init.headers['user-agent'])), new Response('@font-face{src:url(https://fonts.gstatic.com/s/bitter/v1/a.woff2)}'));
equal(await googleFontsCss('https://fonts.googleapis.com/css2?family=Bitter', { cache: edge, fetcher: google }), '@font-face{src:url(/__timbrr/fonts/s/bitter/v1/a.woff2)}');
await googleFontsCss('https://fonts.googleapis.com/css2?family=Bitter', { cache: edge, fetcher: google });
equal(googleCalls, 1, 'asked once, then kept');
equal(await googleFontsCss('https://fonts.googleapis.com/css2?family=X', { cache: edge, fetcher: async () => new Response('', { status: 500 }) }), null);

// ── The page cache ──
const API = 'http://studio.test';
let nowMs = Date.now();
Date.now = () => nowMs;
const kept = new Map();
globalThis.caches = {
 default: {
  async match(url) {
   const hit = kept.get(url);
   return hit && hit.until > nowMs ? new Response(hit.body, { headers: hit.headers }) : undefined;
  },
  async put(url, res) {
   const age = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control'))?.[1] ?? 0);
   kept.set(url, { body: await res.text(), headers: Object.fromEntries(res.headers), until: nowMs + age * 1000 });
  },
 },
};
let studioCalls = 0;
globalThis.fetch = async (url) => {
 studioCalls++;
 if (String(url).endsWith('/epoch')) return Response.json({ epoch: 7 });
 return new Response('', { status: 404 });
};
function event(url, { cookie = '', method = 'GET', policy = '', headers = {} } = {}) {
 const later = [];
 const resHeaders = {};
 const target = new URL(url);
 const e = {
  method,
  path: target.pathname + target.search,
  node: {
   req: { method, url: target.pathname + target.search, headers: { host: target.host, ...(cookie ? { cookie } : {}), ...headers }, connection: {} },
   res: { setHeader: (name, value) => (resHeaders[name.toLowerCase()] = value), getHeader: (name) => resHeaders[name.toLowerCase()], removeHeader: () => {} },
  },
  context: { timbrrKeepable: true },
  config: { public: { site: 'north', studioOrigin: 'https://timbrr.app' }, timbrr: { api: API, previewDomain: 'timbrr.app', scriptPolicy: policy }, app: { buildId: 'b1' } },
  waitUntil: (promise) => later.push(promise),
  fetch: async (path, init) => (redraws.push({ path, init }), new Response('drawn')),
 };
 e.later = later;
 e.resHeaders = resHeaders;
 return e;
}
const redraws = [];

ok(cacheablePage(event('https://north.example/about')), 'a plain page is kept');
ok(cacheablePage(event('https://north.example/about?utm_source=mail&gclid=1')), 'so is one from an ad or an email');
for (const [url, opts, why] of [
 ['https://north.example/about?gift=abc', {}, 'a gift link'],
 ['https://north.example/search?q=cake', {}, 'a search'],
 ['https://north.example/__timbrr/page', {}, 'the page read'],
 ['https://north.example/_nuxt/a.js', {}, 'a script'],
 ['https://north.example/sitemap.xml', {}, 'a file'],
 ['https://north.example/about', { cookie: 'tb_member=abcdefghijklmnopqrstuvwxyz' }, 'a member'],
 ['https://north.example/about', { cookie: 'tb_gift=abc' }, 'a gift'],
 ['https://north.example/about', { method: 'POST' }, 'a POST'],
 ['https://north.dev.timbrr.app/about', {}, 'a dev address'],
]) equal(cacheablePage(event(url, opts)), null, why);
deepEqual(pageKeys({ site: 'north', host: 'north.example', path: '/a' }, 7, 'b1'), { fresh: 'https://page-cache.invalid/b1/north/north.example/a?epoch=7', kept: 'https://page-cache.invalid/b1/north/north.example/a' });
equal(cacheablePage(event('https://north.example/a')).site, 'north', 'the site is in the key: a domain that moves never shows the old site');

// Drawn once, kept twice (the minute's, the week's), answered from the edge after.
const first = event('https://north.example/about', { policy: 'enforce' });
equal(await servePageFromCache(first), undefined, 'nothing kept yet: drawn');
first.context.cspNonce = 'DRAWN';
keepRenderedPage(first, { statusCode: 200, body: '<html><script nonce="DRAWN">a</script></html>', headers: { 'content-type': 'text/html;charset=utf-8' } });
await Promise.all(first.later);
equal(kept.size >= 2, true);
const second = event('https://north.example/about', { policy: 'enforce' });
const html = await servePageFromCache(second);
ok(second.context.cspNonce && second.context.cspNonce !== 'DRAWN', 'a nonce of its own');
equal(html, `<html><script nonce="${second.context.cspNonce}">a</script></html>`);
ok(String(second.resHeaders['content-security-policy']).includes(`'nonce-${second.context.cspNonce}'`), 'and its policy names it');
equal(second.resHeaders['x-timbrr-cache'], 'hit');
ok(second.resHeaders['strict-transport-security'], "the site's headers, as on a drawn page");

// A page kept without a nonce isn't served where the policy needs one.
const plain = event('https://north.example/plain');
await servePageFromCache(plain);
keepRenderedPage(plain, { statusCode: 200, body: '<html><script>a</script></html>', headers: { 'content-type': 'text/html' } });
await Promise.all(plain.later);
ok(await servePageFromCache(event('https://north.example/plain')), 'served without a policy');
equal(await servePageFromCache(event('https://north.example/plain', { policy: 'enforce' })), undefined, 'drawn where one is enforced');

// Not kept: a route that didn't say so (a booking, a payment), one visitor's page, a 404, a cookie set, a private answer.
for (const [why, mark, response] of [
 ['a route that didn’t opt in', (e) => (e.context.timbrrKeepable = false), { statusCode: 200, body: '<html>' }],
 ['one visitor’s', (e) => (e.context.timbrrPrivate = true), { statusCode: 200, body: '<html>' }],
 ['a 404', () => {}, { statusCode: 404, body: '<html>' }],
 ['a cookie set', (e) => e.node.res.setHeader('set-cookie', 'x=1'), { statusCode: 200, body: '<html>' }],
 ['no-store', (e) => e.node.res.setHeader('cache-control', 'private, no-store'), { statusCode: 200, body: '<html>' }],
]) {
 const e = event('https://north.example/never');
 await servePageFromCache(e);
 mark(e);
 keepRenderedPage(e, { ...response, headers: { 'content-type': 'text/html' } });
 await Promise.all(e.later);
 ok(![...kept.keys()].some((url) => url.includes('/never')), why);
}

// A minute on (the marketing site, whose pages carry a nonce): the week's copy at once, and one redraw after the response.
nowMs += 61_000;
redraws.length = 0;
const stale = event('https://north.example/about', { policy: 'enforce' });
ok(await servePageFromCache(stale));
equal(stale.resHeaders['x-timbrr-cache'], 'stale');
await Promise.all(stale.later);
equal(redraws.length, 1);
equal(redraws[0].path, '/about');
equal(redraws[0].init.headers['x-timbrr-render'], '1');
// That redraw (from this isolate) skips the lookup, so it's drawn and kept.
const redraw = event('https://north.example/about', { policy: 'enforce', headers: Object.fromEntries(Object.entries(redraws[0].init.headers).map(([k, v]) => [k.toLowerCase(), v])) });
equal(await servePageFromCache(redraw), undefined);
ok(redraw.context.timbrrPageCache, 'and kept by the render hook');
// Someone else's x-timbrr-render is just a visitor.
const forged = event('https://north.example/about', { policy: 'enforce', headers: { 'x-timbrr-render': '1' } });
ok(await servePageFromCache(forged));

// ── Blocks filled on the server ──
const answer = {
 site: { nav: [{ label: 'Menu', to: '/menu' }] },
 page: {
  blocks: [
   { id: 'h', type: 'hero', data: { tagline: 'Hi' } },
   { id: 's', type: 'container', data: { columns: [[{ id: 'in', type: 'hero', data: {} }]] } },
   { id: 'u', type: 'nobody_knows', data: { a: 1 } },
  ],
  frame: { header: null, footer: false },
 },
};
const filled = liveBlocks(answer);
const [hero, section, unknown] = filled.page.blocks;
equal(hero.filled, true);
equal(hero.data.tagline, 'Hi');
ok(Object.keys(hero.data).length > 1, 'with its defaults');
equal(section.filled, true);
equal(section.data.columns?.[0]?.[0]?.filled, true, 'a block inside a block too');
deepEqual(unknown, answer.page.blocks[2], 'one it doesn’t know goes on as it was');
equal(filled.page.frame.header.filled, true, 'the header, from the site’s menu');
equal(filled.page.frame.header.menu[0].label, 'Menu');
equal(filled.page.frame.footer, false, 'no footer stays none');
equal(answer.page.blocks[0].filled, undefined, 'the answer it was given is left alone');

console.log('check-fast: ok');
