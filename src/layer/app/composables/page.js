// A published page, the way the site serves it (docs/README.md § Serving
// pages): the page at an address, from the site's own /__timbrr/page; its
// head tags (title, description, canonical address, share previews); and
// the site's brand color, set the way the studio's canvas sets it, so the
// page is exactly what the builder showed. Await it in a page's setup:
//
//   const { site, page, blocks, style } = await useTimbrrPage();
//
// The address is the route's own unless one is given (a site's own
// pages/index.vue could draw the published home page with '/'). No
// published page there is a 404, and the studio not answering a 502: both
// are thrown as fatal errors, so Nuxt shows error.vue on the server and in
// the browser alike.
//
// `source` reads the page from another of the site's own routes instead: a
// preview link's (/__timbrr/share/<token>, pages/__timbrr/preview/[token].vue)
// answers in the same shape. Then nothing follows a draft, no redirect is
// followed, and the whole answer comes back too, as `data`. `quiet` sets
// no head tags of the page's and loads no analytics (see below).
import { motionHead, pageMotion } from '../../schema/motion.js';
import { recordingSettings } from '../utils/recordings.js';
import { locationHeadScript, locationSlugs } from '../locations/head.js';
import { LOCATION_FOLLOW_CSS, blocksFollowVisitor } from '../utils/location-lists.js';
import { loadLocations } from '../locations/load.js';
import { pageBackdrop } from '../utils/backdrop.js';

// The bar's own chunk, fetched in the browser only when a header draws it
// (two or more locations). The server loads it outright below: an async
// component there would render as nothing.
const LocationBarLater = defineAsyncComponent(() => import('../components/loc/LocationBar.vue'));
// What TbSiteHeader injects, by name so it imports nothing of this.
export const LOCATION_BAR = 'timbrr-location-bar';

const HEX = /^#[0-9a-f]{6}$/i;
// A BCP 47 tag, as the studio's Settings stores it (sites.seo.language): <html lang>, WCAG 3.1.1.
const LANGUAGE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const DOMAIN = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const LOCAL = /^(?:localhost|127\.0\.0\.1|\[::1\])$/;
const LISTING_TYPE = /^[A-Z][A-Za-z]{1,40}$/;

export async function useTimbrrPage(path, { source = '', quiet = false } = {}) {
 const route = useRoute();
 const address = computed(() => toValue(path) ?? route.path);
 // /__timbrr/ is the studio's (the canvas, the manifest, the page reads),
 // never a page. Asking for one there could only ever loop back here.
 if (!source && address.value.startsWith('/__timbrr/')) throw pageError(true, address.value);
 const here = useRequestURL();
 const nuxtApp = useNuxtApp(); // navigateTo after an await needs the app it started in
 const forms = useTimbrrForms();
 const ownBlocks = useTimbrrOwnBlocks();
 // No second try: a 502 means the site's server already gave the studio
 // its chance (and its 8 seconds).
 // A gift link's ?gift= and Preview as's ?as= ride along (the studio's
 // docs/members.md); the site's server decides what each may do.
 const gift = computed(() => (typeof route.query.gift === 'string' ? route.query.gift : undefined));
 const as = computed(() => (typeof route.query.as === 'string' ? route.query.as : undefined));
 // A page read marked one visitor's (an A/B test, members-only content) keeps
 // the whole page out of the page cache (server/utils/page-cache.js).
 const ssrEvent = import.meta.server ? useRequestEvent() : null;
 const onResponse = ({ response }) => {
  if (ssrEvent && response.headers.get('x-timbrr-private')) ssrEvent.context.timbrrPrivate = true;
 };
 const fetched = source ? useFetch(source, { retry: false, onResponse }) : useFetch('/__timbrr/page', { query: { path: address, gift, as }, retry: false, onResponse });

 // The site as its header and footer draw it: { name, domain, nav, accent,
 // frame, details, search }. `frame` is the page's header and footer from
 // the Library (docs/README.md § Header and footer), null from an older
 // studio; `details` the business's phone, address and hours, null from one.
 const page = computed(() => fetched.data.value?.page ?? {});
 const blocks = computed(() => (Array.isArray(page.value.blocks) ? page.value.blocks : []));
 const site = computed(() => {
  const value = fetched.data.value?.site ?? {};
  const frame = page.value.frame;
  return {
   name: text(value.name),
   domain: text(value.domain),
   accent: text(value.accent),
   nav: Array.isArray(value.nav) ? value.nav : [],
   frame: frame && typeof frame === 'object' ? frame : null,
   // The page's background art (utils/backdrop.js), for a site's own blocks that draw it.
   backdrop: pageBackdrop(page.value.meta?.backdrop),
   details: value.details && typeof value.details === 'object' ? value.details : null,
   // What kind of business it is for search engines' structured data (utils/listing.js): { type }, a schema.org type the studio picked from the site's business type; null from an older studio.
   listing: LISTING_TYPE.test(value.listing?.type ?? '') ? { type: value.listing.type } : null,
   brand: normalizeBrand(value.brand),
   // On a dev or staging address: this branding isn't the live one yet.
   brandNotLive: value.brandNotLive === true,
   language: LANGUAGE.test(value.language ?? '') ? value.language : 'en',
   // Site search's settings (utils/search.js): off unless the studio says on.
   search: searchSettings(value.search),
   // Analytics as the studio says it (utils/how-we-count.js): /how-we-count and its footer link.
   analytics: analyticsSettings(fetched.data.value?.analytics),
   // Payments taking gifts (the studio's docs/payments.md): the Donate block draws only then.
   payments: value.payments === true,
   // Bookings on (the studio's docs/bookings.md): the Booking block draws only then.
   bookings: value.bookings === true,
   // Ordering on and Payments taking money (the studio's docs/ordering.md): the Order block draws only then.
   ordering: value.ordering === true,
   // Members on (the studio's docs/members.md): { header } says whether the header shows Sign in.
   members: value.members && typeof value.members === 'object' ? { header: value.members.header !== false } : null,
   // Languages (the studio's docs/languages.md): the header's switcher and the first-visit banner, [] for one language.
   languages: languageList(value.languages),
   // Site chat on (the studio's docs/site-chat.md): { name } for the chat button, null while off.
   chat: value.chat && typeof value.chat.name === 'string' && value.chat.name.trim() ? { name: value.chat.name.trim().slice(0, 24) } : null,
   // Locations (docs/locations.md): every location once the site has two or more and the add-on is on, else [],
   // as the studio sent them; what visitors call one, and whether to suggest the nearest. The runtime and
   // useTimbrrLocation tidy them (utils/locations.js), which only pages of such a site ever load.
   locations: locationSlugs(value.locations).length ? value.locations : [],
   locationWord: typeof value.locationWord === 'string' ? value.locationWord : '',
   locationNearest: value.locationNearest !== false,
  };
 });
 // On a dev or staging address (the note the server writes says it is one),
 // the page follows its draft: every two seconds, while the tab is showing,
 // it asks whether the draft changed and reads it again only if so. The
 // studio saves a moment after each change, so this is what "live" means.
 // While nothing changes it asks less often (4, 8, then every 15 seconds),
 // back to two on a change or when the tab is shown again, since every ask
 // costs the studio a few reads. It stops once the visitor's access has
 // gone, or after a run of failures.
 const LIVE_MS = 2000;
 const LIVE_MOST = 15_000;
 const LIVE_GIVE_UP = 15;
 onMounted(() => {
  const when = document.getElementById('timbrr-preview-when');
  // The note says when the branding drawn here isn't live yet, and follows it.
  const brandNote = document.getElementById('timbrr-preview-brand');
  if (brandNote) watchEffect(() => (brandNote.textContent = site.value.brandNotLive ? ' · new branding' : ''));
  if (!when || source) return;
  let stamp = null;
  let misses = 0;
  let busy = false;
  let wait = LIVE_MS;
  let timer = null;
  let stopped = false;
  const later = () => {
   clearTimeout(timer);
   if (!stopped) timer = setTimeout(tick, wait);
  };
  const tick = async () => {
   await check();
   wait = Math.min(LIVE_MOST, wait * 2);
   later();
  };
  const said = () => (when.textContent = ` · updated ${new Date().toLocaleTimeString()}`);
  const missed = (status) => {
   if (status === 401 || ++misses >= LIVE_GIVE_UP) {
    stopped = true;
    clearTimeout(timer);
   }
  };
  // A failed read empties the page (Nuxt sets its data back to the default),
  // so the copy on screen is put back and the stamp isn't taken: the next
  // tick tries again. Access gone: the reload lands on the studio's gate.
  const reread = async () => {
   const before = fetched.data.value;
   await fetched.refresh();
   const status = fetched.error.value ? (fetched.error.value.statusCode ?? 0) : null;
   if (status === null) return true;
   fetched.data.value = before;
   fetched.error.value = undefined;
   fetched.status.value = 'success';
   missed(status);
   if (status === 401) window.location.reload();
   return false;
  };
  const check = async () => {
   if (document.hidden || busy) return;
   busy = true;
   try {
    const answer = await $fetch('/__timbrr/stamp', { query: { path: address.value }, retry: false }).catch((error) => ({ failed: error?.statusCode ?? error?.response?.status ?? 0 }));
    if (answer.failed !== undefined) return missed(answer.failed);
    // The first answer isn't known to match what was read (a save can land
    // while the page loads, or while the tab is hidden), so it's read once
    // more; after that, only when the stamp moves.
    if (answer.stamp !== stamp) {
     if (!(await reread())) return;
     if (stamp !== null) said();
     wait = LIVE_MS / 2; // doubled back to LIVE_MS by tick
    }
    misses = 0;
    stamp = answer.stamp;
   } finally {
    busy = false;
   }
  };
  later();
  // Back on this tab: ask now, then every two seconds again.
  const onShow = () => {
   if (document.hidden || stopped) return;
   wait = LIVE_MS / 2;
   tick();
  };
  document.addEventListener('visibilitychange', onShow);
  onBeforeUnmount(() => {
   stopped = true;
   clearTimeout(timer);
   document.removeEventListener('visibilitychange', onShow);
  });
 });

 // Every block reads the site from here, on a live page as on the canvas.
 provide(TIMBRR_SITE_KEY, site);

 // The visitor's location (docs/locations.md), only on a site with two or
 // more: a tiny head script puts a remembered choice on <html data-loc>
 // before the first paint, and once the page is up the runtime's own chunk
 // loads (app/locations/load.js). A one-location site gets neither: no
 // script, no attribute, no request.
 const slugs = computed(() => locationSlugs(site.value.locations));
 useHead({ script: () => (slugs.value.length ? [{ key: 'timbrr-loc-head', innerHTML: locationHeadScript(slugs.value) }] : []) });
 // A list or cards that follow the visitor (docs/locations.md § Filtered
 // lists) need a few styles from the first paint: only on such a page.
 useHead({ style: () => (slugs.value.length && blocksFollowVisitor(blocks.value) ? [{ key: 'timbrr-loc-follow', innerHTML: LOCATION_FOLLOW_CSS }] : []) });
 onMounted(() => {
  if (site.value.locations.length) loadLocations(site.value, nuxtApp);
 });
 // The header's location bar (TIM-98, components/loc/LocationBar.vue),
 // handed to TbSiteHeader from here rather than named in it: then neither
 // the header nor anything a one-location site draws points at the bar's
 // chunk, so such a site's pages don't preload or prefetch it, and its HTML
 // is the same as before. `start` is this page's runtime.
 const locationBar = { component: shallowRef(import.meta.server ? null : LocationBarLater), start: () => loadLocations(site.value, nuxtApp) };
 provide(LOCATION_BAR, locationBar);

 // The brand color, exactly as the canvas applies the studio's theme.
 // The brand (utils/brand.js) sets the rest of the --site-* variables. They
 // go on :root too, so the page's own background and type follow.
 const style = computed(() => brandStyle(site.value.accent, site.value.brand));
 useBrandHead(style, () => site.value.brand, () => site.value.name);

 // Where the site lives: https://<its domain>, or this host until it has one.
 const origin = computed(() => {
  if (DOMAIN.test(site.value.domain)) return `https://${site.value.domain.toLowerCase()}`;
  return LOCAL.test(here.hostname) ? here.origin : `https://${here.host}`;
 });

 // Head tags. The page's own settings (meta) win; the title falls back to
 // "<page> · <site>" (Home: the site's name), share previews fall back to
 // the search settings and the title, and addresses are made absolute.
 const head = computed(() => {
  if (typeof page.value.path !== 'string') return {};
  const meta = page.value.meta ?? {};
  const seo = meta.seo ?? {};
  const social = meta.social ?? {};
  const fallback = page.value.path === '/' ? site.value.name : [text(page.value.title), site.value.name].filter(Boolean).join(' · ');
  const title = text(seo.title) || fallback || text(page.value.title);
  const description = text(seo.description) || undefined;
  const canonical = /^https:\/\//i.test(text(meta.canonical)) ? meta.canonical : origin.value + page.value.path;
  const image = absolute(text(social.image), origin.value);
  return {
   title,
   description,
   canonical,
   robots: seo.noindex === true ? 'noindex' : undefined,
   shareTitle: text(social.title) || title,
   shareDescription: text(social.description) || description,
   image,
  };
 });

 // Analytics (docs/analytics.md). The studio says on the page whether this
 // site counts and which events the owner picked; only then does the page
 // load /__timbrr/a.js, and the script reads what to send from these two
 // attributes, set again whenever the page changes. A studio that sends
 // nothing (an older one), a draft on a dev or staging address and the canvas
 // (which never comes through here) count nothing.
 const preview = useState('timbrr-preview', () => Boolean(useRequestEvent()?.context.timbrrPreview));
 const analytics = computed(() => {
  const picks = fetched.data.value?.analytics;
  const events = Array.isArray(picks?.events) ? picks.events.filter((name) => /^[a-z]+$/.test(name)) : [];
  return !preview.value && picks?.on === true && events.length && typeof page.value.path === 'string' ? { events: events.join(','), where: `${page.value.path} ${typeof page.value.id === 'string' ? page.value.id : ''}`.trim() } : null;
 });

 // Session recordings (docs/recordings.md). The studio says on the page
 // whether the owner records visits, whether the page's words are masked too
 // and which pages are never recorded; it goes to the browser as JSON in
 // data-tb-r, which plugins/recordings.client.js reads. Never on a dev or
 // staging address or a preview link (`source`), and not on a `quiet` page
 // (it sets no head at all). Anything malformed is off.
 const recordings = computed(() => {
  const settings = preview.value || source ? null : recordingSettings(fetched.data.value?.recordings);
  return settings ? JSON.stringify(settings) : undefined;
 });

 // `quiet`: the site and its look only, for a page that sets its own head
 // and counts nothing (error.vue reads the home page for its header, menu
 // and footer): no title, share tags, canonical address or analytics.
 if (quiet) useHead({ htmlAttrs: { lang: () => site.value.language } });
 else {
  useHead({
   htmlAttrs: { lang: () => site.value.language, 'data-tb-a': () => analytics.value?.events, 'data-tb-p': () => analytics.value?.where, 'data-tb-r': () => recordings.value },
   // Each language version of the page (hreflang), and x-default the main one.
   link: () => [...(head.value.canonical ? [{ rel: 'canonical', href: head.value.canonical }] : []), ...alternateLinks(page.value.alternates, origin.value)],
   script: () => (analytics.value ? [{ key: 'timbrr-analytics', src: '/__timbrr/a.js', defer: true }] : []),
  });
  // Motion (docs/motion.md): its CSS, the head snippet that turns the
  // start state on, and the observer at the end of the body, only on a page
  // where something moves. Inline, so the page's nonce marks them.
  const motion = computed(() => motionHead(site.value.brand, { any: pageMotion(blocks.value, site.value.brand).any }));
  useHead({
   style: () => (motion.value ? [{ key: 'timbrr-motion', innerHTML: motion.value.css }] : []),
   script: () => (motion.value ? [{ key: 'timbrr-motion-head', innerHTML: motion.value.head }, { key: 'timbrr-motion', innerHTML: motion.value.body, tagPosition: 'bodyClose' }] : []),
  });
  useSeoMeta({
   title: () => head.value.title,
   description: () => head.value.description,
   robots: () => head.value.robots,
   ogType: () => (head.value.title ? 'website' : undefined),
   ogSiteName: () => site.value.name || undefined,
   ogUrl: () => head.value.canonical,
   ogTitle: () => head.value.shareTitle,
   ogDescription: () => head.value.shareDescription,
   ogImage: () => head.value.image,
   twitterCard: () => (head.value.title ? (head.value.image ? 'summary_large_image' : 'summary') : undefined),
   twitterTitle: () => head.value.shareTitle,
   twitterDescription: () => head.value.shareDescription,
   twitterImage: () => head.value.image,
  });
  // Structured data for Google and other search engines (utils/listing.js):
  // the business on the home page and on a page with a Visit block, the
  // WebSite on the home page, a breadcrumb trail elsewhere. JSON with every
  // character that could close the script escaped (jsonLdText), never HTML.
  const listing = computed(() => {
   if (typeof page.value.path !== 'string' || head.value.robots) return '';
   const footer = page.value.frame?.footer;
   const graph = listingGraph({ site: site.value, path: page.value.path, title: page.value.title, origin: origin.value, image: head.value.image, blocks: blocks.value, legacySocial: footer && typeof footer === 'object' ? footer.social : [] });
   return graph.length ? jsonLdText(graph.length === 1 ? graph[0] : graph) : '';
  });
  useHead({ script: () => (listing.value ? [{ key: 'timbrr-listing', type: 'application/ld+json', innerHTML: listing.value }] : []) });
 }

 // The forms the page shows, for the blocks and footer that name one. This has
 // to be set up before the await: a watcher made after it belongs to no
 // component, outlives the page, and would empty the next page's forms when this
 // page's data is cleared.
 watch(page, (value) => (forms.value = value.forms ?? {}));
 // The own blocks it shows, the same way (useTimbrrOwnBlocks).
 watch(page, (value) => (ownBlocks.value = value.ownBlocks ?? {}));
 await fetched;
 if (import.meta.server && site.value.locations.length) locationBar.component.value = markRaw((await import('../components/loc/LocationBar.vue')).default);
 forms.value = page.value.forms ?? {};
 ownBlocks.value = page.value.ownBlocks ?? {};
 // A dev or staging address whose access ran out while it was open: going
 // back through the server lands on the studio's gate.
 if (import.meta.client && fetched.error.value?.statusCode === 401) {
  window.location.reload();
  return new Promise(() => {});
 }
 // An old address of an entry's, or an old-site picture path the studio
 // moved into the media library (D20): the studio says where it lives now
 // (a 301 on the server, or a 302 when the studio says it's temporary; a plain move in the browser). Only a path on this
 // site or a library file's own address is followed; anything else is the
 // 404 it came with, so the answer can never send a visitor elsewhere.
 const moved = !source && fetched.error.value?.statusCode === 404 ? fetched.error.value.data?.data?.redirect?.to : null;
 const external = mediaFile(moved);
 if ((sitePath(moved) || external) && moved !== address.value) {
  // A 302 stays temporary (a location's page while Locations is off, docs/locations.md); every other move is a 301.
  const code = fetched.error.value.data?.data?.redirect?.status === 302 ? 302 : 301;
  await nuxtApp.runWithContext(() => navigateTo(moved, { redirectCode: code, replace: true, external }));
  // The browser waits for the move; the server's answer is the 301 itself, whatever renders.
  if (import.meta.client) return new Promise(() => {});
  return { site, page, blocks, style };
 }
 if (fetched.error.value || !fetched.data.value?.page) {
  if (source && fetched.error.value?.statusCode === 404) throw createError({ statusCode: 404, statusMessage: 'Page Not Found', message: "This preview link doesn't work any more.", data: { preview: true }, fatal: import.meta.client });
  const missing = fetched.error.value?.statusCode === 404;
  if (missing && import.meta.server) nuxtApp.runWithContext(tellStudioMissed); // after an await, so the app is given back
  throw pageError(missing, address.value);
 }
 return { site, page, blocks, style, data: fetched.data };
}

// A path on this site, never another site's address or a protocol.
const sitePath = (value) => typeof value === 'string' && /^\/(?![/\\])[a-z0-9/_-]*$/i.test(value) && value.length <= 500;

// A media library file's own address (https://<media host>/<id>/<version>/<variant>,
// or the studio's /media/ route, over http only on localhost in development),
// the only absolute target a redirect answer can name.
const mediaFile = (value) =>
 typeof value === 'string' && value.length <= 500 && /^(?:https:\/\/[a-z0-9.-]+|http:\/\/localhost)(?::\d+)?(?:\/media)?\/[A-Za-z0-9_-]{16}\/[0-9a-f]{8}\/[a-z0-9]+\.[a-z0-9]+$/.test(value);

// The error page (error.vue) for an address: nothing published there (404)
// or the studio failing (502). Fatal only in the browser, which is what
// shows it after a move between pages; the server shows it for any error,
// and would log a fatal one with its stack, which a mistyped address
// doesn't need. The studio failing is logged by the site's server
// (server/utils/studio.js).
function pageError(missing, address) {
 return createError({
  statusCode: missing ? 404 : 502,
  statusMessage: missing ? 'Page Not Found' : 'Bad Gateway',
  message: missing ? `Nothing is published at ${address}.` : `Couldn't get ${address} from the studio.`,
  fatal: import.meta.client,
 });
}

// A published site's 404 told to the studio (app/utils/missed.js), once per
// visit and after the response (waitUntil), so the visitor never waits for
// it. Server-side only, and never for a dev or staging address, which is a
// draft. The request's own path, not the page's: what the visitor asked for.
function tellStudioMissed() {
 const event = useRequestEvent();
 if (!event || event.context.timbrrPreview) return;
 const config = useRuntimeConfig();
 const path = missedPath({ method: event.method, pathname: useRequestURL().pathname, userAgent: useRequestHeaders(['user-agent'])['user-agent'] ?? '' });
 const api = String(config.timbrr?.api ?? '').trim().replace(/\/+$/, '');
 event.waitUntil?.(reportMissed({ api, site: String(config.public.site ?? '').trim(), path }));
}

function text(value) {
 return typeof value === 'string' ? value.trim() : '';
}

// A share image's full address: an https one as it is, a path on the site
// on the site's address. Anything else isn't shown.
function absolute(src, origin) {
 if (/^https:\/\//i.test(src)) return src;
 return /^\/(?!\/)/.test(src) ? origin + src : undefined;
}

// The brand color and the brand's variables, as one style object: what the
// page root (and the canvas) set. The text on the brand color is worked out
// for contrast unless the brand sets it.
export function brandStyle(accent, brand) {
 const vars = brandVars(brand);
 if (HEX.test(accent ?? '')) {
  // The brand color is also link and label text on the page and its bands,
  // and a button's fill under paper ink, so on a light page it's darkened
  // until it reads 4.5:1 against the darkest of those, whatever the owner
  // picked. Darkening can't help on a dark page, so there it stays as picked.
  const page = vars['--site-bg'] ?? '#ffffff';
  const light = HEX.test(page) && contrastRatio('#000000', page) > contrastRatio('#ffffff', page);
  const darkest = [page, vars['--site-surface'], '#f7f5ec'].filter((c) => HEX.test(c ?? '')).sort((a, b) => contrastRatio('#000000', a) - contrastRatio('#000000', b))[0];
  const safe = light ? nudgeAccent(accent, darkest, 4.5) : accent;
  vars['--site-accent'] = safe;
  vars['--site-accent-ink'] ??= inkOn(safe);
 }
 return vars;
}

// The brand in the page's head: its variables on :root (the body's own
// background and type read them), its fonts, and its icon. Every value has
// passed normalizeBrand, so none can close the rule or add another. The rule
// is :root:root so it outranks site.css's :root defaults: the head's inline
// <style> comes before the bundled stylesheet, so at equal specificity the
// defaults would win on html and body.
// The browser icon when the brand has none (FB-231): the site's first letter
// on its brand color, so a tab never shows a stand-in from the framework.
// Only a letter or digit and two checked colors go in, so nothing can break
// out of the SVG.
export function monogramIcon(name, fill, ink) {
 const letter = String(name ?? '').trim().match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? '';
 const bg = HEX.test(fill ?? '') ? fill : '#2f6b4f';
 const fg = HEX.test(ink ?? '') ? ink : '#ffffff';
 const text = letter ? `<text x='16' y='22' text-anchor='middle' font-family='system-ui,sans-serif' font-size='18' font-weight='700' fill='${fg}'>${letter}</text>` : '';
 return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='7' fill='${bg}'/>${text}</svg>`)}`;
}

export function useBrandHead(style, brand, name) {
 useHead({
  style: () => {
   const css = Object.entries(toValue(style))
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
   const faces = brandFontFaces(toValue(brand));
   return [...(css ? [{ key: 'timbrr-brand', innerHTML: `:root:root{${css}}` }] : []), ...(faces ? [{ key: 'timbrr-brand-faces', innerHTML: faces }] : [])];
  },
  link: () => {
   const value = normalizeBrand(toValue(brand));
   const href = brandFontsHref(value);
   return [
    ...(href ? [{ key: 'timbrr-brand-fonts', rel: 'stylesheet', href }] : []),
    value.favicon
     ? { key: 'timbrr-brand-icon', rel: 'icon', href: value.favicon.src }
     : { key: 'timbrr-brand-icon', rel: 'icon', type: 'image/svg+xml', href: monogramIcon(toValue(name), toValue(style)?.['--site-accent'], toValue(style)?.['--site-accent-ink']) },
   ];
  },
 });
}
