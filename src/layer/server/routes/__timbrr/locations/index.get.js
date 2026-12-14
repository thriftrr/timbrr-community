import { defineEventHandler, setResponseHeaders, setResponseStatus } from 'h3';
import { fetchPublished } from '../../../utils/studio.js';
import { locationsReply } from '../../../utils/locations.js';

// GET /__timbrr/locations: the site's locations, the visitors' word for one
// and whether to suggest the nearest (server/utils/locations.js,
// docs/locations.md). A page carries the same list in `site.locations`; this
// is for anything that needs it without a page.
export default defineEventHandler(async (event) => {
 const reply = locationsReply(await fetchPublished(event, 'locations'), { preview: Boolean(event.context.timbrrPreview) });
 setResponseHeaders(event, reply.headers);
 setResponseStatus(event, reply.status);
 return reply.body;
});
