// Checks a `quiet` visit to a dev or staging address with no build, no server
// and no studio:
//   node layer/scripts/check-preview-quiet.mjs
// The studio's access check (GET /api/preview/sites/:slug/access) answers
// { ok, quiet, link }. `quiet: true` (a guest on a try or outreach preview,
// or the one-time pass that takes its screenshots), or a `link.readOnly`,
// means the site is drawn alone: no preview note, so no comments pill, no
// comment overlay and no Edit, which all start from the marked note
// (app/plugins/review.client.js). A studio that sends no `quiet` changes
// nothing.
import { registerHooks } from 'node:module';
import { equal, ok } from 'node:assert/strict';

registerHooks({ resolve: (name, context, next) => (name === '#imports' ? { url: 'data:text/javascript,export const useRuntimeConfig = (e) => e.config;', shortCircuit: true } : next(name, context)) });

const { previewAllowed, previewQuiet } = await import('../server/utils/preview.js');

// The banner plugin is a Nitro plugin: catch its render:html hook.
let render;
globalThis.defineNitroPlugin = (setup) => setup;
const { default: plugin } = await import('../server/plugins/preview-banner.js');
plugin({ hooks: { hook: (name, fn) => name === 'render:html' && (render = fn) } });
ok(render, 'the plugin hooks render:html');

const API = 'http://studio.test';
let reply;
globalThis.fetch = async (url, init) => {
 equal(String(url), `${API}/api/preview/sites/north/access`);
 equal(init.headers.authorization, 'Bearer tok');
 return Response.json(reply);
};

// A page on the address, after the access check, as the middleware leaves it.
async function visit(body, path = '/about') {
 reply = body;
 const event = { path, context: { timbrrPreview: { slug: 'north', kind: 'dev', host: 'north.dev.timbrr.app' } }, config: { timbrr: { api: API } } };
 equal(await previewAllowed(event, 'north', 'tok'), true, 'a 200 lets the visitor in, quiet or not');
 const html = { bodyAppend: [] };
 await render(html, { event });
 return { html: html.bodyAppend.join(''), context: event.context };
}

const LINK = { path: '/', expiresAt: '2026-12-31T00:00:00.000Z' };

// Not quiet, and no `quiet` at all (an older studio): the note and its comments, as before.
for (const [name, body] of [
 ['quiet: false', { ok: true, quiet: false }],
 ['no quiet (older studio)', { ok: true }],
 ['quiet: "yes" (not a boolean)', { ok: true, quiet: 'yes' }],
]) {
 const { html, context } = await visit(body);
 equal(context.timbrrPreviewQuiet, undefined, `${name}: not quiet`);
 ok(html.includes('id="timbrr-preview"') && html.includes('data-review="1"') && html.includes('Preview, not live'), `${name}: the note, marked for comments`);
}
{
 const { html } = await visit({ ok: true, link: LINK });
 ok(html.includes('Preview of a draft · link works until Dec 31') && html.includes('data-review="1"'), 'a preview link: its note, as before');
}
{
 const { html } = await visit({ ok: true, link: { ...LINK, readOnly: false } });
 ok(html.includes('link works until') && html.includes('data-review="1"'), 'readOnly: false changes nothing');
}
{
 const { html } = await visit({ ok: true }, '/__timbrr/canvas');
 ok(html.includes('id="timbrr-preview"') && !html.includes('data-review'), "the layer's own pages: the note, without comments, as before");
}

// Quiet: nothing drawn over the site at all.
for (const [name, body] of [
 ['quiet: true', { ok: true, quiet: true }],
 ['quiet with a link', { ok: true, quiet: true, link: LINK }],
 ['a read-only link', { ok: true, link: { ...LINK, readOnly: true } }],
 ['a read-only link from a studio that sends no quiet', { ok: true, quiet: false, link: { ...LINK, readOnly: true } }],
]) {
 const { html, context } = await visit(body);
 equal(context.timbrrPreviewQuiet, true, `${name}: quiet`);
 equal(html, '', `${name}: no note, no pill, no comments, no Edit`);
}

equal(previewQuiet(null), false);
equal(previewQuiet({}), false);
equal(previewQuiet({ link: null }), false);

// Off a preview the plugin draws nothing, quiet or not.
{
 const html = { bodyAppend: [] };
 await render(html, { event: { path: '/', context: {} } });
 equal(html.bodyAppend.length, 0, 'no note off a preview');
}

console.log('check-preview-quiet: quiet → no note, pill or comments; not quiet or no quiet → unchanged');
