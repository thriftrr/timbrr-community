import { getQuery, readRawBody, setResponseHeaders, setResponseStatus } from 'h3';
import { previewToken, studioApi } from './preview.js';
import { sameOrigin } from './comments.js';
import { liveRoute } from './live-routes.js';

// Live edit and the preview bar's steps on a dev or staging address (the
// studio's docs/preview-edit.md, TIM-81): passed on to the studio with the
// visitor's own pass from the HttpOnly cookie, which page code never sees.
// The studio decides everything (the person, their role, the address, the
// version, the site's rules); this only refuses what's plainly wrong before
// it travels: any other host (404, so a live site has none of it), a path
// that isn't one of these, a write from another origin, a body too big.
const WAIT = 8000;
const BODY_MAX = 2 * 1024 * 1024;

const answer = (event, status, message) => {
 setResponseStatus(event, status);
 return { statusCode: status, message };
};

export async function relayLive(event, sub = '') {
 setResponseHeaders(event, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
 const preview = event.context.timbrrPreview;
 const route = preview && liveRoute(sub);
 if (!route) return answer(event, 404, 'Not found.');
 const method = event.method;
 if (!route.methods.includes(method)) return answer(event, 405, 'Not allowed.');
 if (method !== 'GET' && !sameOrigin(event)) return answer(event, 403, 'Cross-origin request refused.');
 const token = previewToken(event);
 if (!token) return answer(event, 401, 'Sign in to see this site.');
 let body;
 if (method !== 'GET') {
  body = await readRawBody(event, false);
  if (body && body.length > BODY_MAX) return answer(event, 413, 'That change is too big to save here. Make it in the builder.');
 }
 const query = route.query ? `?${new URLSearchParams({ path: String(getQuery(event).path ?? '/') })}` : '';
 try {
  const res = await fetch(`${studioApi(event)}/api/preview/sites/${encodeURIComponent(preview.slug)}/${route.path}${query}`, {
   method,
   headers: {
    accept: 'application/json',
    authorization: `Bearer ${token}`,
    ...(body ? { 'content-type': 'application/json', 'content-length': String(body.length) } : {}),
   },
   body: body ?? undefined,
   signal: AbortSignal.timeout(route.path === 'step' ? WAIT * 3 : WAIT),
  });
  setResponseStatus(event, res.status);
  setResponseHeaders(event, { 'Content-Type': res.headers.get('content-type') ?? 'application/json', ...(res.headers.get('retry-after') ? { 'Retry-After': res.headers.get('retry-after') } : {}) });
  return await res.text();
 } catch (error) {
  console.error(`[timbrr] Couldn't pass a live edit request for ${preview.slug} to the studio: ${error.message}`);
  return answer(event, 502, "Couldn't reach the studio. Try again in a minute.");
 }
}
