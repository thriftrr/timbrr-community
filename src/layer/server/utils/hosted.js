import { getRequestURL } from 'h3';
import { useRuntimeConfig } from '#imports';
import { passedHost, studioApi } from './preview.js';
import { DOMAIN } from './studio.js';

// Launch domains (the studio's docs/sites.md, "Launch domain"). One Worker
// answers for every site on its own domain: the hostname names the site, and
// the studio says which one. This Worker keeps no list and decides nothing.

export const HOSTED_HOST_HEADER = 'x-timbrr-hosted-host';
const WAIT = 5000; // ms the studio gets to answer
const KEEP = 60_000; // ms an answer is remembered in this isolate
const known = new Map(); // host -> { slug, until }
const asking = new Map(); // host -> the one studio call in flight

// Whether this Worker is the shared one for launch domains.
export function hostedMode(event) {
 const flag = useRuntimeConfig(event).timbrr?.hosted;
 return flag === true || flag === 'true';
}

// The host this request came in on, or the one the middleware passed along
// in HOSTED_HOST_HEADER (passHost) for Nuxt's own requests.
export function hostedHost(event) {
 return (passedHost(event, HOSTED_HOST_HEADER) || getRequestURL(event).hostname).toLowerCase();
}

// The slug of the live site on this hostname, null when none, or undefined
// when the studio can't be asked (which serves nothing). Something that
// can't be a domain isn't asked about. One call per host at a time, and when
// the studio fails, the last answer stands.
export async function siteForHost(event, host) {
 const answer = await hostAnswer(event, host);
 return answer === undefined ? undefined : answer.slug;
}

// The studio's whole answer for a hostname: { slug } for a live site,
// { slug: null, paused } for a live site billing took off the web (the
// short-break page, the studio's docs/account.md), { slug: null, forward }
// for a site's old address after it moved (the studio's docs/sites.md,
// "Changing the address": a 301 to the same path on `forward`),
// { slug: null } for none, or undefined when the studio can't be asked.
export async function hostAnswer(event, host) {
 if (!DOMAIN.test(host)) return { slug: null };
 const hit = known.get(host);
 if (hit && hit.until > Date.now()) return hit.answer;
 if (!asking.has(host)) asking.set(host, ask(event, host).finally(() => asking.delete(host)));
 const answer = await asking.get(host);
 return answer === undefined && hit ? hit.answer : answer;
}

// The answer is also kept at the edge (caches.default, in the data center
// that asked) for as long as in the isolate, so a fresh isolate, which a
// quiet site gets on most visits, doesn't wait on the studio before drawing
// anything. A site that moves or pauses is still seen within a minute.
async function ask(event, host) {
 const url = `${studioApi(event)}/api/public/hosts/${encodeURIComponent(host)}`;
 const cache = globalThis.caches?.default;
 try {
  const kept = cache ? await cache.match(url).catch(() => undefined) : undefined;
  const res = kept ?? (await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(WAIT) }));
  if (res.status !== 200 && res.status !== 404) throw new Error(`it answered ${res.status}`);
  const text = res.status === 404 ? '{}' : await res.text();
  if (cache && !kept) await cache.put(url, new Response(text, { status: res.status, headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${KEEP / 1000}` } })).catch(() => {});
  const body = JSON.parse(text);
  const answer = { slug: body.slug ?? null, ...(body.paused && typeof body.paused === 'object' ? { paused: body.paused } : {}), ...(forwardHost(body.forward) ? { forward: body.forward.toLowerCase() } : {}) };
  if (known.size > 5000) known.clear();
  known.set(host, { answer, until: Date.now() + KEEP });
  return answer;
 } catch (error) {
  console.error(`[timbrr] Couldn't look up ${host} with the studio: ${error.message}`);
  return undefined;
 }
}

// A forward goes only to something that is a domain, never this host itself.
function forwardHost(value) {
 return typeof value === 'string' && DOMAIN.test(value.toLowerCase());
}

// Where a visitor to an old address goes: the same path and query on the
// site's address now, over https.
export function forwardLocation(forward, url) {
 const from = new URL(url, 'https://x.invalid');
 return `https://${forward}${from.pathname}${from.search}`;
}
