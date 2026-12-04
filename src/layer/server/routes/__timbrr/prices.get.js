import { defineEventHandler, setResponseHeaders, setResponseStatus } from 'h3';
import { readPricesCatalog } from '../../../app/utils/timbrr-prices.js';
import { studioApi } from '../../utils/preview.js';

// /__timbrr/prices: Timbrr's add-on catalog, for the Timbrr prices block
// (blocks/timbrr_prices.js), from the studio's GET /api/public/prices, which
// reads the file Stripe's prices are made from. Nothing about this site; the
// same answer for every site and the canvas. Kept an hour at the edge, and the
// last good answer stays in the isolate, so a studio that's down for a while
// leaves the prices standing. A studio that has never answered is a 502, which
// the block draws as "Prices are on their way".
const KEEP = 3600; // seconds a copy stays at the edge
const WAIT = 5000; // ms the studio gets to answer
let last = null; // { api, catalog }

async function ask(api) {
 const url = `${api}/api/public/prices`;
 const cache = globalThis.caches?.default;
 const kept = cache ? await cache.match(url).catch(() => undefined) : undefined;
 const res = kept ?? (await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(WAIT) }));
 if (!res.ok) return null;
 const text = await res.text();
 const catalog = readPricesCatalog(JSON.parse(text));
 if (catalog && cache && !kept) await cache.put(url, new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${KEEP}` } })).catch(() => {});
 return catalog;
}

export default defineEventHandler(async (event) => {
 const api = studioApi(event);
 let catalog = null;
 if (api) {
  try {
   catalog = await ask(api);
  } catch {
   catalog = null;
  }
 }
 if (catalog) last = { api, catalog };
 else if (last?.api === api) catalog = last.catalog;
 setResponseHeaders(event, { 'Cache-Control': catalog ? 'public, max-age=300' : 'no-store', 'X-Robots-Tag': 'noindex' });
 if (catalog) return catalog;
 setResponseStatus(event, 502);
 return { statusCode: 502, message: "Couldn't get Timbrr's prices from the studio. Try again in a minute." };
});
