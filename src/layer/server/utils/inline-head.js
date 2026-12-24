// What a page needs before it can paint, put in the page itself
// (docs/serving.md, "Nothing in the way of the first paint"): the site's own
// stylesheets inline, and Google Fonts served from the site's own address
// with their @font-face rules inline. So the first paint waits on no other
// file and no other server; the font files come from this origin, over the
// connection the page came on, kept a year by the browser.
//
// Runs on the drawn HTML (server/plugins/inline-head.js), so the page cache
// keeps the result and it costs nothing per visit.

export const FONT_PATH = '/__timbrr/fonts/';
const GOOGLE_CSS = /^https:\/\/fonts\.googleapis\.com\/css2\?[^"'<>\s]{1,2000}$/;
const OWN_CSS = /^\/_nuxt\/[A-Za-z0-9._-]{1,120}\.css$/;
const LINK = /<link\b[^>]*>/gi;
const KEEP_CSS = 86_400; // seconds a Google Fonts stylesheet is kept at the edge
// Google sends woff2 with unicode-range subsets only to a browser it knows does them.
const MODERN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function attrs(tag) {
 const out = {};
 for (const match of tag.matchAll(/([a-z-]+)="([^"]*)"/gi)) out[match[1].toLowerCase()] = match[2];
 return out;
}

// The head's chunks with each stylesheet link swapped for its rules, and the
// preconnects to Google Fonts dropped (nothing goes there any more). A link
// whose rules can't be read stays as it was.
export async function inlineHead(chunks, { readAsset, readGoogle }) {
 const seen = new Set();
 const out = [];
 for (const chunk of chunks) {
  let html = chunk;
  for (const tag of chunk.match(LINK) ?? []) {
   const a = attrs(tag);
   const rel = String(a.rel ?? '').toLowerCase();
   const href = String(a.href ?? '').replaceAll('&amp;', '&');
   let swap;
   if (rel === 'preconnect' && /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/?$/.test(href)) swap = '';
   else if (rel === 'stylesheet' && (OWN_CSS.test(href) || GOOGLE_CSS.test(href))) {
    if (seen.has(href)) swap = '';
    else {
     const css = OWN_CSS.test(href) ? await readAsset(href) : await readGoogle(href);
     if (typeof css === 'string') {
      seen.add(href);
      swap = `<style data-href="${href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">${css.replaceAll('</style', '<\\/style')}</style>`;
     }
    }
   }
   if (swap !== undefined) html = html.replace(tag, swap);
  }
  out.push(html);
 }
 return out;
}

// A Google Fonts stylesheet with every font file pointed at this site's own
// address (the fonts route), or null when Google can't be asked.
export async function googleFontsCss(href, { cache = globalThis.caches?.default, fetcher = fetch } = {}) {
 const key = `https://fonts-css.invalid/${encodeURIComponent(href)}`;
 try {
  const kept = cache ? await cache.match(key).catch(() => undefined) : undefined;
  if (kept) return await kept.text();
  const res = await fetcher(href, { headers: { 'user-agent': MODERN, accept: 'text/css' }, signal: AbortSignal.timeout(3000) });
  if (!res.ok) return null;
  const css = (await res.text()).replace(/https:\/\/fonts\.gstatic\.com\//g, FONT_PATH);
  if (cache) await cache.put(key, new Response(css, { headers: { 'content-type': 'text/css', 'cache-control': `public, max-age=${KEEP_CSS}` } })).catch(() => {});
  return css;
 } catch {
  return null;
 }
}

// A font file's path under FONT_PATH as Google names it (s/<family>/v<n>/<file>.woff2), or null.
export function fontFilePath(path) {
 return /^s\/[a-z0-9]{1,60}\/v\d{1,4}\/[A-Za-z0-9_-]{1,200}\.(?:woff2|woff|ttf)$/.test(path) ? path : null;
}

// The page's images come from another origin (the media library's,
// media.timbrr.app): connect to it at once, before the first <img> is even
// read, so the hero image doesn't wait for a new connection. At most two.
export function preconnectImages(head, body) {
 const origins = [];
 for (const match of String(body).matchAll(/<img\b[^>]*\bsrc="(https:\/\/[a-z0-9.-]+)\//gi)) {
  if (!origins.includes(match[1])) origins.push(match[1]);
  if (origins.length === 2) break;
 }
 return origins.length ? [origins.map((origin) => `<link rel="preconnect" href="${origin}">`).join(''), ...head] : head;
}

// The scripts Nuxt preloads go after the page's images: the page is drawn by
// its server, so its script only makes it interactive, and the hero image is
// what the visitor is waiting to see.
export function lowerScriptPreloads(chunks) {
 return chunks.map((chunk) => chunk.replace(/<link rel="modulepreload"(?![^>]*fetchpriority)/g, '<link rel="modulepreload" fetchpriority="low"'));
}
