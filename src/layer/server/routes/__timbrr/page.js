import { defineEventHandler, getHeaders, getQuery, getRequestIP, setResponseHeaders, setResponseStatus } from 'h3';
import { useRuntimeConfig } from '#imports';
import { countingRelay, fetchPublished, normalizePagePath, siteTests } from '../../utils/studio.js';
import { studioApi } from '../../utils/preview.js';
import { applyTests, testArms, testVisitor } from '../../utils/tests.js';
import { askMembers, giftToken, isMemberToken, memberToken, setGiftCookie } from '../../utils/members.js';
import { shownNow } from '../../../schema/show.js';
import { liveBlocks } from '../../utils/live-blocks.js';

// /__timbrr/page?path=/about: this site's published page at that address,
// exactly as the studio's public read API sends it, { site, page }
// (docs/manifest.md § 6), kept a minute at the edge. The site's page
// (pages/[...slug].vue) asks for it, on the server for a first visit and
// from the browser as a visitor moves between pages. No page there, or no
// site set up here, is a 404; the studio failing is a 502. Either way the
// answer is { statusCode, message }, and for an old address of an entry's
// `data.redirect: { to, status }` too. On a dev or staging address it's the
// draft instead, never cached, and a 401 once the visitor's access has gone.
//
// Members (the studio's docs/members.md): the published answer only ever
// holds a locked page's teaser. When it says something is locked
// (`page.access.locked`, or `page.membersSections`) and the visitor holds a
// member cookie or a gift, the page is read again for them from the studio's
// uncached members read, and that answer is never kept. `gift` (a gift
// link's ?gift=) is spent once, then kept in a cookie for a day. `as` (Preview
// as) passes through on a dev or staging address only.
//
// Show windows (the studio's docs/scheduling.md): a block with `show` is sent
// on only while it's inside its window: its UTC instants against now, no time
// zone needed, so it appears and goes with no publish. The edge keeps
// the studio's answer a minute, never this decision, so a window opens or
// closes on the next request after its time.
//
// A/B tests (docs/analytics.md § A/B tests, the studio's docs/ab-tests.md):
// a Worker that counts reads the published page with both versions of each
// running test's block, and sends on only the visitor's version, the one the
// hit route tags their events with: worked out from the test's key, the
// visitor's address (cf-connecting-ip, as hitInput reads it) and user agent.
// Bots, Sec-GPC: 1 and DNT: 1 get A. A page with a test block is the
// visitor's own (private), never a copy shared between visitors. The page's
// server render asks this route through Nitro's event.$fetch, which passes the
// visitor's request headers (all but host, accept and the hop-by-hop ones)
// along, so the first load and the hits agree. A dev or staging address
// reads the draft, where B stays hidden, and is left alone.
export default defineEventHandler(async (event) => {
 const query = getQuery(event);
 const path = normalizePagePath(query.path);
 const preview = Boolean(event.context.timbrrPreview);
 const as = preview && /^[A-Za-z0-9_-]{1,64}$/.test(String(query.as ?? '')) ? `&as=${encodeURIComponent(query.as)}` : '';
 let answer = path ? await fetchPublished(event, `page?path=${encodeURIComponent(path)}${as}`, { tests: true }) : { status: 404 };
 let found = answer.status === 200 && Boolean(answer.data.page) && typeof answer.data.page === 'object';
 const page = found ? answer.data.page : null;
 const gated = Boolean(page?.access || page?.membersSections);
 let personal = false;
 if (found && gated && !preview) {
  let gift = giftToken(event);
  const asked = String(query.gift ?? '');
  if (page.access?.locked && isMemberToken(asked)) {
   // The cookie holds a grant the studio made for this one open, never the link's own token.
   const spent = await askMembers(event, 'gift', { method: 'POST', body: { token: asked, ...(gift ? { grant: gift } : {}) }, token: '' });
   if (spent.status === 200 && isMemberToken(spent.data?.grant)) {
    gift = spent.data.grant;
    setGiftCookie(event, gift);
   }
  }
  const token = memberToken(event);
  if (token || gift) {
   const mine = await askMembers(event, `page?path=${encodeURIComponent(path)}`, { token, gift });
   if (mine.status === 200 && mine.data?.page) {
    answer = { status: 200, data: mine.data };
    personal = true;
   }
  }
 }
 found = answer.status === 200 && Boolean(answer.data.page) && typeof answer.data.page === 'object';
 const status = found ? 200 : answer.status === 404 || answer.status === 401 ? answer.status : 502;
 setResponseHeaders(event, {
  // A page with anything members-only is never kept by the browser, so
  // signing in shows the whole page at once.
  'Cache-Control': status === 502 || preview || personal || gated ? 'private, no-store' : 'public, max-age=60',
  'X-Robots-Tag': 'noindex',
  // Whether the page's whole HTML may be kept for every visitor (server/utils/page-cache.js).
  ...(status === 502 || preview || personal || gated ? { 'X-Timbrr-Private': '1' } : {}),
 });
 if (found) {
  const data = inWindow(answer.data);
  if (preview) return data;
  const shown = await forVisitor(event, data);
  // Never public: another visitor may have the other version. (A members page is no-store already.)
  if (shown.tested && !personal && !gated) setResponseHeaders(event, { 'Cache-Control': 'private, max-age=60', 'X-Timbrr-Private': '1' });
  return liveBlocks(shown.data);
 }
 setResponseStatus(event, status);
 if (status === 401) return { statusCode: 401, message: 'Sign in to see this site.' };
 // An old address of an entry's: the page says where it lives now, and the site's page sends the visitor there.
 return status === 404
  ? { statusCode: 404, message: "That page doesn't exist.", ...(answer.redirect ? { data: { redirect: answer.redirect } } : {}) }
  : { statusCode: 502, message: "Couldn't get this page from the studio. Try again in a minute." };
});

// The answer with only this visitor's version of each tested block, and
// whether it had one ({ data, tested }). The running tests come from the
// epoch read (siteTests), which only a Worker that counts makes with the
// relay secret; with none, a tested block shows A.
async function forVisitor(event, data) {
 if (!data.page?.blocks?.some?.((block) => block?.test)) return { data, tested: false };
 const relay = countingRelay(event);
 const site = String(useRuntimeConfig(event).public.site ?? '').trim();
 const running = relay && site ? await siteTests(studioApi(event), site, relay) : [];
 const headers = getHeaders(event);
 const visitor = testVisitor({ headers, ip: headers['cf-connecting-ip'] ?? getRequestIP(event) ?? '', cf: event.context.cloudflare?.request?.cf });
 const arms = await testArms(running, visitor);
 return applyTests(data, running, (test) => arms[test.id]);
}

// The answer with only the blocks visitors see now.
function inWindow(data) {
 const blocks = data.page?.blocks;
 if (!Array.isArray(blocks) || !blocks.some((block) => block?.show)) return data;
 const now = Date.now();
 return { ...data, page: { ...data.page, blocks: blocks.filter((block) => shownNow(block, now)) } };
}
