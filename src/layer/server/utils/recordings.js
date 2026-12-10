// Session recordings, the site Worker's side (docs/recordings.md). The
// browser's recorder (app/recordings/record.js) only ever talks to the site:
// /__timbrr/rec starts a recording, /__timbrr/rec/<id> sends a piece of one
// and /__timbrr/rec/<id>/forget asks for one to be deleted (the visitor's
// "Don't record me"), and all three go on from here to the studio, which
// decides everything else (whether the site records, whether to ask the
// visitor first, the visitor's allowance, storage). This decides
// only what the analytics route decides too: a dev or staging address, the
// site's own team (the studio's draft cookie), a bot, Do Not Track, Global
// Privacy Control and another site's page are never recorded, and get a 204
// with nothing relayed. Nothing here touches Nuxt or h3, so it runs as it is
// in scripts/check-recordings.mjs.

import { notCounted } from './analytics.js';

export const REC_ID = /^[A-Za-z0-9_-]{8,64}$/;
export const REC_LIMITS = {
 start: 2 * 1024, // bytes: { path, w, h, consent }
 chunk: 1024 * 1024, // bytes: one send of events
 forget: 1024, // bytes: {}
 agent: 300, // characters of the user agent passed on
 wait: { start: 8000, chunk: 20000, forget: 8000 }, // ms the studio gets
};

// Why this request isn't recorded, or null when it may be: the same reasons
// as analytics (server/utils/analytics.js, notCounted). `input` is hitInput's.
export const notRecorded = ({ preview, site, headers = {}, draft, cf }) => notCounted({ preview, site, headers, draft, cf });

// The headers the studio gets: the relay secret (proof it's a site's
// Worker), the visitor's address as their limits count it, their country
// (two letters, '' when Cloudflare didn't say) and their user agent, cut short.
export function recordingHeaders({ relay, visitor, headers = {}, cf }) {
 const country = String(cf?.country ?? headers['cf-ipcountry'] ?? '').toUpperCase();
 return {
  accept: 'application/json',
  'content-type': 'application/json',
  'x-timbrr-relay': relay,
  'x-timbrr-visitor': visitor,
  'x-timbrr-country': /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : '',
  'x-timbrr-agent': String(headers['user-agent'] ?? '').slice(0, REC_LIMITS.agent),
 };
}

export function recordingUrl(api, site, id, forget = false) {
 return `${api}/api/public/sites/${encodeURIComponent(site)}/recordings${id ? `/${encodeURIComponent(id)}${forget ? '/forget' : ''}` : ''}`;
}

// The whole route, as plain data in and { status, body } out (body null for
// no body, else the text to send as JSON).
//   id        the recording's id for a piece or a forget, '' or undefined for a start
//   forget    true for /__timbrr/rec/<id>/forget
//   api       the studio's address;  site: config.public.site;  relay: the relay secret
//   input     hitInput()'s { preview, draft, headers, cf }
//   visitor   visitorAddress(event)
//   length    the content-length the request said, if any
//   readBody  () => the body's bytes (Uint8Array, Buffer or string), read only when it's relayed
//   fetcher   fetch
export async function relayRecording({ id, forget = false, api, site, relay, input = {}, visitor = '', length, readBody, fetcher = fetch }) {
 const chunk = id !== undefined && id !== '';
 if ((chunk || forget) && !REC_ID.test(String(id ?? ''))) return { status: 404, body: JSON.stringify({ statusCode: 404, message: "That recording doesn't exist." }) };
 if (notRecorded({ ...input, site })) return { status: 204, body: null };
 if (!relay) return { status: 204, body: null }; // a Worker with no relay secret can't prove it's one
 const kind = forget ? 'forget' : chunk ? 'chunk' : 'start';
 const most = REC_LIMITS[kind];
 const tooBig = { status: 413, body: JSON.stringify({ statusCode: 413, message: 'Too big.' }) };
 if (Number(length ?? 0) > most) return tooBig;
 const body = await readBody();
 const size = typeof body === 'string' ? new TextEncoder().encode(body).length : (body?.length ?? 0);
 if (size > most) return tooBig;
 if (!size) return { status: 400, body: JSON.stringify({ statusCode: 400, message: 'Not understood.' }) };
 if (!/^https?:\/\/[^/]/.test(api ?? '')) return { status: 503, body: JSON.stringify({ statusCode: 503, message: 'Try again later.' }) };
 try {
  const res = await fetcher(recordingUrl(api, site, chunk ? id : '', forget), {
   method: 'POST',
   headers: recordingHeaders({ relay, visitor, headers: input.headers, cf: input.cf }),
   body,
   signal: AbortSignal.timeout(REC_LIMITS.wait[kind]),
  });
  const text = await res.text();
  return { status: res.status, body: text || null };
 } catch (error) {
  console.error(`[timbrr] Couldn't send a recording for ${site} to the studio: ${error.message}`);
  return { status: 503, body: JSON.stringify({ statusCode: 503, message: 'Try again later.' }) };
 }
}
