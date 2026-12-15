import { defineEventHandler, getQuery, setResponseHeaders, setResponseStatus } from 'h3';
import { fetchPublished } from '../../utils/studio.js';

// /__timbrr/collections?collection=events&…: a list of this site's published
// entries, exactly as the studio's public read API sends it (docs/README.md
// § Collections), kept a minute at the edge. The Collection list block asks for it.
// Only the parameters the studio reads are passed on, each cut to a sane
// length. No such collection, or no site set up here, is a 404; the studio
// failing a 502. On a dev or staging address it's every entry's working
// copy, never cached.
//
// `f` (a fixed filter, field:op:value) comes up to five times; `c.<field>` is
// a visitor's answer to one of the list's choices, up to three; `rk` says
// which entries are related, `facets` which fields to count answers for and
// `meta=1` asks for the collection's fields too (useCollection). `loc` (a
// location's slug) and `lf` (the Location field) keep the entries at that
// location and the ones set to none (docs/locations.md § Filtered lists).
const PARAMS = ['collection', 'sort', 'dir', 'limit', 'p', 'fr', 'fo', 'fv', 'show', 'bs', 'br', 'rel', 'rk', 'facets', 'meta', 'loc', 'lf'];
const CHOICE = /^c\.[a-z][a-z0-9_]{0,39}$/;

export default defineEventHandler(async (event) => {
 const asked = getQuery(event);
 const query = new URLSearchParams();
 for (const key of PARAMS) if (typeof asked[key] === 'string' && asked[key]) query.set(key, asked[key].slice(0, 400));
 for (const one of [asked.f ?? []].flat().slice(0, 5)) if (typeof one === 'string' && one) query.append('f', one.slice(0, 400));
 for (const key of Object.keys(asked).filter((key) => CHOICE.test(key)).sort().slice(0, 3)) if (typeof asked[key] === 'string' && asked[key]) query.set(key, asked[key].slice(0, 200));
 const answer = query.get('collection') ? await fetchPublished(event, `collections?${query}`) : { status: 404 };
 const status = answer.status === 200 ? 200 : answer.status === 404 || answer.status === 401 ? answer.status : 502;
 setResponseHeaders(event, {
  'Cache-Control': status === 502 || event.context.timbrrPreview ? 'no-store' : 'public, max-age=60',
  'X-Robots-Tag': 'noindex',
 });
 if (status === 200) return answer.data;
 setResponseStatus(event, status);
 return status === 404 ? { statusCode: 404, message: "That list doesn't exist." } : { statusCode: status, message: status === 401 ? 'Sign in to see this site.' : "Couldn't get this list from the studio. Try again in a minute." };
});
