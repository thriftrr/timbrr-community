import { getHeader, getQuery, getRequestURL, readRawBody, setResponseHeaders, setResponseStatus } from 'h3';
import { previewToken, studioApi } from './preview.js';
import { commentRoute } from './comment-routes.js';

// Comments on a dev or staging address (the studio's docs/preview-comments.md):
// the overlay's reads and writes, passed on to the studio with the visitor's
// token from the HttpOnly cookie, which page code never sees. The studio
// checks the token, the words and the limits; this only refuses what's
// plainly wrong before it travels: any other host (404), a write from another
// origin, a body too big, and a path that isn't one of the overlay's own.
const WAIT = 8000;
const JSON_MAX = 64 * 1024;
const FILE_MAX = 4 * 1024 * 1024;


const answer = (event, status, message) => {
 setResponseStatus(event, status);
 return { statusCode: status, message };
};

// A write must come from a page on this same address: the cookie rides along
// on any request the browser makes here, so another origin mustn't get to use it.
// The hostname decides, not the port: these addresses are only ever served on
// the standard ports, and a local `wrangler dev --host` names the host without
// the port the browser used.
export function sameOrigin(event) {
 const origin = getHeader(event, 'origin');
 if (!origin) return getHeader(event, 'sec-fetch-site') === 'same-origin';
 try {
  return new URL(origin).hostname === getRequestURL(event).hostname;
 } catch {
  return false;
 }
}

export async function relayComments(event, rest = '') {
 setResponseHeaders(event, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
 const preview = event.context.timbrrPreview;
 const sub = rest ? `/${rest}` : '';
 const route = preview && commentRoute(sub);
 if (!route) return answer(event, 404, 'Not found.');
 const method = event.method;
 if (!route.methods.includes(method)) return answer(event, 405, 'Not allowed.');
 if (method !== 'GET' && !sameOrigin(event)) return answer(event, 403, 'Cross-origin request refused.');
 const token = previewToken(event);
 if (!token) return answer(event, 401, 'Sign in to see this site.');
 let body;
 if (method !== 'GET' && method !== 'DELETE') {
  body = await readRawBody(event, false);
  if (body && body.length > (route.raw ? FILE_MAX : JSON_MAX)) return answer(event, 413, route.raw ? 'Pictures can be up to 4 MB.' : 'That comment is too long.');
 }
 const query = method === 'GET' && !sub ? `?${new URLSearchParams({ path: String(getQuery(event).path ?? '/') })}` : '';
 try {
  const res = await fetch(`${studioApi(event)}/api/preview/sites/${encodeURIComponent(preview.slug)}/comments${sub}${query}`, {
   method,
   headers: {
    accept: 'application/json',
    authorization: `Bearer ${token}`,
    ...(body ? { 'content-type': route.raw ? 'application/octet-stream' : 'application/json', 'content-length': String(body.length) } : {}),
   },
   body: body ?? undefined,
   signal: AbortSignal.timeout(route.raw ? WAIT * 2 : WAIT),
  });
  setResponseStatus(event, res.status);
  const type = res.headers.get('content-type') ?? 'application/json';
  setResponseHeaders(event, {
   'Content-Type': type,
   ...(res.headers.get('retry-after') ? { 'Retry-After': res.headers.get('retry-after') } : {}),
   ...(route.raw && method === 'GET' ? { 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" } : {}),
  });
  return route.raw && method === 'GET' ? new Uint8Array(await res.arrayBuffer()) : await res.text();
 } catch (error) {
  console.error(`[timbrr] Couldn't pass a comment request for ${preview.slug} to the studio: ${error.message}`);
  return answer(event, 502, "Couldn't reach the studio. Try again in a minute.");
 }
}
