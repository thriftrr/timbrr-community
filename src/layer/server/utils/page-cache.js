import { getCookie, getRequestURL, setResponseHeader } from 'h3';
import { useRuntimeConfig } from '#imports';
import { GIFT_COOKIE, MEMBER_COOKIE } from './members.js';
import { HOSTED_HOST_HEADER, hostedHost, hostedMode } from './hosted.js';
import { PREVIEW_COOKIE, fromHere, internalHeaders, previewTarget } from './preview.js';
import { currentEpoch } from './studio.js';
import securityHeaders from '../../modules/runtime/canvas-headers.js';

// The page cache (docs/serving.md, "The page cache"): a published page's
// whole HTML, kept at the edge (caches.default, in the data center that drew
// it), so most visits are answered without drawing anything or asking the
// studio. Two copies, like the page reads under it (server/utils/studio.js):
// a minute's copy keyed by the site's epoch, and a week's copy behind it,
// served at once while the page is drawn again after the response. A deploy
// starts over: the build id is in every key.
//
// Only what is the same for every visitor is kept: a GET with no query
// string, no member, gift or preview cookie, on the live site (never a dev or
// staging address), answered 200 with HTML and no cookie set, and nothing
// the page read marked as one visitor's (an A/B test, members-only content:
// `x-timbrr-private` from /__timbrr/page, noted by app/composables/page.js).
// A 404 is drawn each time, so the studio hears about each miss.
//
// The marketing site's script policy names a nonce per response
// (canvas-headers.js): a kept page carries the nonce it was drawn with, and
// each answer swaps in this response's own. The kept nonce was random when
// drawn, so nothing in the page's content could have known it.

const FRESH = 60; // seconds the epoch's copy is served as it is
const KEEP = 7 * 86_400; // seconds the copy behind it stands, served while a fresh one is drawn
export const RENDER_HEADER = 'x-timbrr-render';
const REDRAW_AFTER = 50; // ms after a stale answer before its page is drawn again
const NOT_PAGES = /^\/(?:__timbrr|_nuxt|_ipx|api|_payload)(?:\/|$)/i;

// A query string of nothing but campaign tags (an ad's or an email's link)
// draws the same page, so it's answered from the same copy; anything else in
// it (?gift=, ?q=, ?as=) is drawn each time.
const TRACKING = /^(?:utm_[a-z]+|gclid|gbraid|wbraid|fbclid|msclkid|mc_cid|mc_eid|_ga|_gl|ttclid|li_fat_id)$/i;
function onlyTracking(params) {
 for (const name of params.keys()) if (!TRACKING.test(name)) return false;
 return true;
}

// { site, host, path } when this request's page may come from the cache, else null.
export function cacheablePage(event) {
 const method = event.method ?? event.node?.req?.method;
 if (method !== 'GET' && method !== 'HEAD') return null;
 const url = getRequestURL(event);
 if (!onlyTracking(url.searchParams) || NOT_PAGES.test(url.pathname) || /\.[a-z0-9]{1,8}$/i.test(url.pathname) || url.pathname.length > 512) return null;
 if (!String(useRuntimeConfig(event).public?.site ?? '').trim()) return null;
 if (previewTarget(event)) return null;
 for (const name of [MEMBER_COOKIE, GIFT_COOKIE, PREVIEW_COOKIE]) if (getCookie(event, name)) return null;
 const host = hostedMode(event) ? hostedHost(event) : url.hostname.toLowerCase();
 return { site: String(useRuntimeConfig(event).public.site).trim(), host, path: url.pathname };
}

// The site is in the key beside the host: a domain moved to another site
// never answers with the one it had.
export function pageKeys({ site, host, path }, epoch, build) {
 const base = `https://page-cache.invalid/${encodeURIComponent(build || 'dev')}/${encodeURIComponent(site || '-')}/${encodeURIComponent(host)}${path}`;
 return { fresh: `${base}?epoch=${epoch}`, kept: base };
}

const buildOf = (event) => String(useRuntimeConfig(event).app?.buildId ?? '');

// The middleware's part: answer from the cache, or note the keys so the
// render can keep what it draws. A background render (one this Worker asked
// itself for) skips the lookup and is kept.
export async function servePageFromCache(event) {
 const page = cacheablePage(event);
 const cache = globalThis.caches?.default;
 if (!page || !cache) return undefined;
 const epoch = await currentEpoch(event);
 const keys = pageKeys(page, epoch, buildOf(event));
 event.context.timbrrPageCache = keys;
 if (fromHere(event) && event.node?.req?.headers?.[RENDER_HEADER] === '1') return undefined;
 let hit = await cache.match(keys.fresh).catch(() => undefined);
 let state = 'hit';
 if (!hit) {
  hit = await cache.match(keys.kept).catch(() => undefined);
  state = 'stale';
 }
 if (!hit) return undefined;
 let html = await hit.text();
 // A kept page skips the rest of the middleware, so the site's headers (and
 // this response's nonce) are set here, as for a drawn one.
 if (!event.context.cspNonce) securityHeaders(event);
 const drawnWith = hit.headers.get('x-timbrr-nonce') ?? '';
 // Kept without a nonce where this answer needs one: its scripts would be refused, so draw it.
 if (event.context.cspNonce && !drawnWith) return undefined;
 if (drawnWith) {
  const nonce = event.context.cspNonce;
  if (!nonce) return undefined; // no policy to match: draw it instead
  html = html.replaceAll(`nonce="${drawnWith}"`, `nonce="${nonce}"`);
 }
 // The redraw waits a moment: drawing a page holds the isolate, and started
 // at once it held up this very answer (a stale copy took ~330 ms more than a
 // hit on 2026-12-24), so the visitor gets the copy first.
 if (state === 'stale') event.waitUntil?.(new Promise((done) => setTimeout(done, REDRAW_AFTER)).then(() => redraw(event, page)).catch((error) => console.error(`[timbrr] Couldn't redraw ${page.host}${page.path}: ${error.message}`)));
 setResponseHeader(event, 'content-type', 'text/html;charset=utf-8');
 setResponseHeader(event, 'x-timbrr-cache', state);
 return html;
}

// One redraw per page per isolate at a time.
const drawing = new Map();
function redraw(event, page) {
 const key = `${page.host}${page.path}`;
 if (!drawing.has(key)) {
  const headers = { [RENDER_HEADER]: '1', ...internalHeaders(HOSTED_HOST_HEADER, page.host), 'user-agent': 'timbrr-page-cache', accept: 'text/html' };
  drawing.set(key, Promise.resolve(event.fetch(page.path, { headers })).then((res) => res?.body?.cancel?.()).finally(() => drawing.delete(key)));
 }
 return drawing.get(key);
}

// The render hook's part: keep a page the middleware marked, if it's the
// same for every visitor.
export function keepRenderedPage(event, response) {
 const keys = event.context.timbrrPageCache;
 const cache = globalThis.caches?.default;
 // Only a route that says it may be kept (useKeepablePage: a published page), never one visitor's.
 if (!keys || !cache || !event.context.timbrrKeepable || event.context.timbrrPrivate || event.context.timbrrPreview) return;
 if ((response.statusCode ?? 200) !== 200 || typeof response.body !== 'string') return;
 const type = String(response.headers?.['content-type'] ?? event.node?.res?.getHeader?.('content-type') ?? 'text/html');
 if (!type.includes('text/html')) return;
 if (event.node?.res?.getHeader?.('set-cookie') || response.headers?.['set-cookie']) return;
 const control = String(event.node?.res?.getHeader?.('cache-control') ?? response.headers?.['cache-control'] ?? '');
 if (/private|no-store/i.test(control)) return;
 const headers = { 'content-type': 'text/html;charset=utf-8', 'x-timbrr-nonce': event.context.cspNonce ?? '' };
 const put = (url, seconds) => cache.put(url, new Response(response.body, { headers: { ...headers, 'cache-control': `public, max-age=${seconds}` } })).catch(() => {});
 const work = Promise.all([put(keys.fresh, FRESH), put(keys.kept, KEEP)]);
 event.waitUntil?.(work);
}
