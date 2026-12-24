import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3';
import { fontFilePath } from '../../../utils/inline-head.js';

// /__timbrr/fonts/s/<family>/v<n>/<file>.woff2: a Google Fonts file from this
// site's own address (server/utils/inline-head.js points the inlined
// @font-face rules here), so a page's fonts come over the connection it came
// on. Google's file names change with their contents, so each is kept a year,
// at the edge and by the browser.
const TYPES = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' };
export default defineEventHandler(async (event) => {
 const path = fontFilePath(String(getRouterParam(event, 'path') ?? ''));
 if (!path) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
 const res = await fetch(`https://fonts.gstatic.com/${path}`, { cf: { cacheEverything: true, cacheTtl: 31_536_000 }, signal: AbortSignal.timeout(8000) }).catch(() => null);
 if (!res?.ok) throw createError({ statusCode: res?.status === 404 ? 404 : 502, statusMessage: 'Font unavailable' });
 setResponseHeaders(event, {
  'content-type': TYPES[path.split('.').pop()],
  'cache-control': 'public, max-age=31536000, immutable',
  'access-control-allow-origin': '*',
 });
 return new Uint8Array(await res.arrayBuffer());
});
