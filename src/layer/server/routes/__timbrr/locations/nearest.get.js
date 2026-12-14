import { defineEventHandler, setResponseHeaders, setResponseStatus } from 'h3';
import { fetchPublished } from '../../../utils/studio.js';
import { nearestReply } from '../../../utils/locations.js';

// GET /__timbrr/locations/nearest: the nearest location to where the edge
// guesses this visitor is (Cloudflare's request.cf latitude and longitude),
// for the soft "Nearest: …" hint. Never cached, never sets anything
// (server/utils/locations.js, docs/locations.md).
export default defineEventHandler(async (event) => {
 const reply = nearestReply(await fetchPublished(event, 'locations'), event.context.cloudflare?.request?.cf);
 setResponseHeaders(event, reply.headers);
 setResponseStatus(event, reply.status);
 return reply.body;
});
