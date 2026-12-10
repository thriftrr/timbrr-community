import { getHeader, getHeaders, getRequestIP, readRawBody, setResponseHeaders, setResponseStatus } from 'h3';
import { useRuntimeConfig } from '#imports';
import { hitInput } from './analytics.js';
import { PREVIEW_COOKIE, studioApi } from './preview.js';
import { relayRecording } from './recordings.js';
import { visitorAddress } from './visitor.js';

// The /__timbrr/rec routes: what h3 reads off the request, handed to
// relayRecording (server/utils/recordings.js), which decides. `id` is '' for
// a start; `forget` is true for /__timbrr/rec/<id>/forget. Never sets a
// cookie.
export async function recordingRoute(event, id, { forget = false } = {}) {
 setResponseHeaders(event, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
 const config = useRuntimeConfig(event);
 const { status, body } = await relayRecording({
  id,
  forget,
  api: studioApi(event),
  site: String(config.public.site ?? '').trim(),
  relay: String(config.timbrr?.relaySecret ?? ''),
  input: hitInput({ headers: getHeaders(event), context: event.context, previewCookie: PREVIEW_COOKIE, fallbackIp: getRequestIP(event) ?? '' }),
  visitor: visitorAddress(event),
  length: getHeader(event, 'content-length'),
  readBody: () => readRawBody(event, false),
 });
 setResponseStatus(event, status);
 if (body === null) return null;
 setResponseHeaders(event, { 'Content-Type': 'application/json; charset=utf-8' });
 return body;
}
