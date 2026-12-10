// Checks the comment overlay on dev and staging addresses (app/review; the
// studio's docs/preview-comments.md) with no build and no Vue:
//   node layer/scripts/check-review.mjs
// The overlay and its routes only ever answer on a dev or staging address,
// it calls only its own paths, and it names no product.
import { equal, ok } from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { commentRoute } from '../server/utils/comment-routes.js';
import { LIVE_ROUTES, liveRoute } from '../server/utils/live-routes.js';
import { WORDS } from '../app/review/words.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

// Only the overlay's own paths go on to the studio, each with its own methods.
for (const [sub, method] of [['', 'GET'], ['', 'POST'], ['/name', 'PUT'], ['/0b7d4c1e-6a2f-4f53-9c1a-2d4e5f6a7b8c', 'PATCH'], ['/0b7d4c1e-6a2f-4f53-9c1a-2d4e5f6a7b8c/resolve', 'POST'], ['/files', 'POST'], ['/files/AbCdEfGhIjKlMnOpQrSt.png', 'GET']]) {
 ok(commentRoute(sub)?.methods.includes(method), `${method} ${sub || '/'}`);
}
for (const sub of ['/../admin', '/files/../../x', '/name/x', '/0b7d4c1e/resolve', '/files/a.svg', '/x?y', '//evil']) equal(commentRoute(sub), undefined, sub);
equal(commentRoute('/name').methods.includes('GET'), false);

// Off a dev or staging address, the routes are a 404 before anything else.
const relay = read('server/utils/comments.js');
ok(/const route = preview && commentRoute\(sub\);\s*if \(!route\) return answer\(event, 404/.test(relay), 'no preview, no route');
ok(/method !== 'GET' && !sameOrigin\(event\)/.test(relay), 'writes must come from the address itself');
ok(/authorization: `Bearer \$\{token\}`/.test(relay) && !/set-cookie/i.test(relay), 'the token goes on from the cookie, and never back to the page');

// The overlay loads only where the server marked the note, and the note is only on a preview.
const banner = read('server/plugins/preview-banner.js');
ok(/const preview = event\.context\.timbrrPreview;\s*if \(!preview\) return;/.test(banner), 'no note off a preview');
ok(/startsWith\('\/__timbrr'\)/.test(banner), "no overlay on the layer's own pages");
const plugin = read('app/plugins/review.client.js');
ok(/if \(!note\?\.dataset\.review\) return;/.test(plugin) && /import\('\.\.\/review\/mount\.js'\)/.test(plugin), 'the overlay is its own chunk, loaded only on a marked note');

// The canvas draws comment badges only in the studio's builder.
ok(/timbrr:comments[\s\S]{0,80}if \(!preview\) commentBadges\.apply/.test(read('app/pages/__timbrr/canvas.vue')), 'badges on the builder canvas only');

// It names no product, so another studio can ship it.
const words = JSON.stringify(Object.values(WORDS).map((word) => (typeof word === 'function' ? word('x', 'm') : word)));
ok(!/timbrr/i.test(words), 'no product name in its words');
const overlay = ['app/review/Review.vue', 'app/review/review.css', 'app/review/anchor.js', 'app/review/api.js', 'app/review/live.js', 'app/review/LiveFields.vue', 'app/review/LiveAsk.vue', 'app/review/LiveChanges.vue'];
for (const file of overlay) ok(!/timbrr(?!-preview|-review)/i.test(read(file).replace(/\/__timbrr\/(comments|live)/g, '').replace(/'#timbrr\/(blocks|manifest)'|'..\/utils\/timbrr\.js'/g, '')), `${file} names no product`);

// Live edit (TIM-81, the studio's docs/preview-edit.md): its own short list of
// paths, each with its methods; nothing else goes on to the studio.
for (const route of LIVE_ROUTES) ok(liveRoute(route.path) === route, route.path);
for (const sub of ['', '../admin', 'edits/x', 'gate?x', 'comments', 'pages', 'live', 'EDITS']) equal(liveRoute(sub), undefined, sub || '(none)');
equal(liveRoute('edits').methods.join(), 'POST');
equal(liveRoute('gate').methods.join(), 'GET');
const live = read('server/utils/live.js');
ok(/const route = preview && liveRoute\(sub\);\s*if \(!route\) return answer\(event, 404/.test(live), 'live edit: no preview, no route (a live site has none of it)');
ok(/method !== 'GET' && !sameOrigin\(event\)/.test(live), 'live edit: writes must come from the address itself');
ok(/authorization: `Bearer \$\{token\}`/.test(live) && !/set-cookie/i.test(live), 'live edit: the token goes on from the cookie, never back');
// The page's blocks are only editable while the overlay says Edit, and only the overlay (a preview's own chunk) can.
const page = read('app/components/TbPageView.vue');
ok(/const editing = computed\(\(\) => liveEdit\.on/.test(page) && /<TbLiveEditHost v-if="editing"/.test(page), 'the page edits only in Edit mode');
// Every page that draws a published page does it through TbPageView,
// so none can lose Edit: the starter's own index.vue wins for / and drew
// its own copy without it, so the home page never became editable (TIM-89).
{
 const vueFiles = (dir) => readdirSync(join(root, dir), { recursive: true }).filter((name) => String(name).endsWith('.vue')).map((name) => join(dir, String(name)));
 // A page draws a published page when it draws the blocks useTimbrrPage
 // gave it. The share link's page is the one exception: it's for guests,
 // who never edit, and it draws its own frame on purpose.
 const SHARE = 'app/pages/__timbrr/preview/[token].vue';
 const drawsPage = (source) => /useTimbrrPage\(/.test(source) && /const \{[^}]*\bblocks\b[^}]*\} = await useTimbrrPage|published\?\.blocks/.test(source);
 const pageFiles = [...vueFiles('app/pages'), ...vueFiles('../starter/app/pages'), 'app/components/TbPublishedPage.vue'].filter((file) => file !== SHARE && drawsPage(read(file)));
 for (const must of ['app/pages/[...slug].vue', '../starter/app/pages/index.vue', 'app/components/TbPublishedPage.vue']) ok(pageFiles.includes(must), `${must} draws a published page`);
 for (const file of pageFiles) {
  const source = read(file);
  ok(/<TbPageView\b/.test(source) && !/<TbLiveEditHost|<TbSiteHeader|class="tb-page"/.test(source), `${file} draws it through TbPageView, not a copy of its own (the home page too)`);
 }
}
ok(/on: false,/.test(read('app/composables/live-edit.js')), 'Edit starts off');
ok(!/liveEdit\.on = true/.test(read('app/plugins/review.client.js')) && /liveEdit\.on = true/.test(read('app/review/live.js')), 'only the overlay turns Edit on');
ok(/if \(!viewer\.canEdit\) return;/.test(read('app/review/live.js')), 'Edit only for someone the studio says can edit');

// What each address is called comes from the studio's gate (TIM-85), with
// plain fallbacks for an older studio, and nothing else names them.
{
 const { envNames, envName, setEnvNames } = await import('../app/review/names.js');
 equal(envName('dev'), WORDS.dev, 'before the gate: the fallback dev name');
 equal(envName('staging'), WORDS.staging, 'before the gate: the fallback staging name');
 setEnvNames(undefined);
 setEnvNames({ dev: 42, staging: '', production: 'x'.repeat(41) });
 equal(envName('dev'), WORDS.dev, 'an old studio or a bad answer keeps the fallbacks');
 equal(envNames.production, WORDS.live, 'a name that is too long is not taken');
 setEnvNames({ dev: 'Workshop', staging: ' Preview ', production: 'Live' });
 equal(envName('dev'), 'Workshop', "the gate's dev name");
 equal(envName('staging'), 'Preview', "the gate's staging name, trimmed");
 equal(WORDS.sendTo(envName('staging')), 'Send to Preview', 'the step reads as the studio says it');
 ok(/setEnvNames\(state\.gate\?\.names\);\s*if \(viewer && !registered\) register\(viewer\);/.test(read('app/review/live.js')), 'the gate names the addresses before Edit is registered');
 for (const file of ['app/review/live.js', 'app/review/Review.vue']) ok(!/WORDS\.(dev|staging)\b/.test(read(file)), `${file} takes the address names from names.js`);
 ok(!/Workshop|(dev|staging): *'Preview'/.test(read('app/review/words.js') + read('app/review/names.js') + read('app/review/live.js')), "the studio's own names aren't written into the overlay");
}

// A phone (TIM-91): the toolbar is one short row and everything else is a
// sheet from the bottom of the part of the window that shows, with a handle,
// at most three quarters tall, scrolling inside; the toolbar steps aside
// while one is up, and the page under an open sheet holds still. Live edit's
// panel opens as a peek so the page stays free to type on, and carries the
// save and next step in its foot.
{
 const css = read('app/review/review.css');
 const vue = read('app/review/Review.vue');
 const fields = read('app/review/LiveFields.vue');
 ok(/\.rv\.is-phone\.has-sheet \.rv-bar[^{]*\{\s*display: none;/.test(css), 'the toolbar steps aside for a sheet on a phone');
 ok(/sheetUp = computed\(\(\) => phone\.value && Boolean\(composer\.value \|\| current\.value \|\| side\.value \|\| moreOpen\.value \|\| review\.panel\)\)/.test(vue), 'every sheet counts: composer, thread, list, More, a panel');
 ok(/\.rv\.is-phone \.rv-sheet, \.rv\.is-phone \.rv-panel\.is-sheet \{[^}]*bottom: var\(--rv-below, 0px\) !important;[^}]*max-height: calc\(var\(--rv-vh, 100vh\) \* \.75\)/.test(css), 'sheets sit on what the keyboard and the browser leave, at most three quarters of it');
 ok(/visualViewport\?\.addEventListener\('resize', onWindowResize\)/.test(vue) && /viewport\.below = /.test(vue), 'the visible part of the window is followed (visualViewport)');
 ok(/corner\.top \+ viewport\.top/.test(vue) && /viewport\.height - safeBottom\.value/.test(vue), "the bar sits in the visible part, above the home bar's safe area");
 ok(/\.rv\.is-phone \.rv-bar \{[^}]*flex-wrap: nowrap/.test(css) && !/\.rv\.is-phone \.rv-bar \{[^}]*flex-wrap: wrap/.test(css), "a phone's bar is one row");
 ok(/\.rv\.is-phone \.rv-bar__note, \.rv\.is-phone \.rv-bar__status \{ display: none; \}/.test(css) && /v-if="review\.status && !phone"/.test(vue), "a phone's bar holds no status or steps: More does");
 ok(/class="rv-bar__icon rv-bar__more"/.test(vue) && /v-if="phone && moreOpen"/.test(vue), 'More opens a sheet with the save, the next step and pins');
 ok(/data-sheet/.test(vue) && (vue.match(/class="rv-handle"/g) ?? []).length >= 5, 'every phone sheet has a handle');
 ok(/class="rv-panel__foot"/.test(vue) && /\.rv-panel\.is-sheet \.rv-panel__body \{[^}]*overflow-y: auto/.test(css) && /\.rv-panel\.is-sheet \.rv-panel__head \{[^}]*position: sticky/.test(css), 'the panel sheet: a head that stays, a body that scrolls, a foot with the steps');
 ok(/setReviewPanel\(\{ component: LiveFields, peek: true \}\)/.test(read('app/review/live.js')) && /peek: Boolean\(panel\.peek\)/.test(read('app/review/registry.js')), "live edit's panel peeks on a phone");
 ok(/lockScroll = computed/.test(vue) && /setScrollLock\(false\)/.test(vue), 'the page under an open sheet holds still, and is let go after');
 ok(/\.rv\.is-phone :where\(input\[type='text'\], input\[type='number'\], textarea, select\) \{[^}]*font-size: 16px/.test(css), "phone fields are 16px, so Safari doesn't zoom in");
 ok(!/\.rv-field__label \{[^}]*text-transform: uppercase/.test(css) && /\.rv-field__label \{[^}]*text-transform: none/.test(css), "field labels are the field's words, not a mono caption");
 ok(/const isFile = \(field\) => field\.widget === 'text' && Boolean\(field\.media\)/.test(fields) && /fileName\(value\(field\)\)/.test(fields), 'a file is named by its file, never its address');
 ok(/STYLE_WIDGETS = new Set\(\['buttons', 'select', 'switch', 'checks', 'color', 'range'\]\)/.test(fields) && /WORDS\.styleGroup/.test(fields), "style choices fold under Style, as the builder's tab");
 const z = (sel) => Number(new RegExp(`\\${sel} \\{[^}]*z-index: (\\d+)`).exec(css)?.[1]);
 ok(z('.rv-panel') > z('.rv-pins'), 'a panel is drawn over the pins');
 ok(/class="rv-bar__moreicon"[\s\S]{0,400}class="rv-bar__badge"/.test(vue) && /\.rv-bar__moreicon \{ position: relative;/.test(css), "More's dot is a badge on its icon");
 ok(/@error="markBroken\(field\)"/.test(fields) && /class="rv-picture__none"/.test(fields) && /\.rv-picture__box \{[^}]*min-height: 80px/.test(css), "a picture that can't load shows a placeholder, never a sliver");
 const site = read('app/assets/site.css');
 ok(/\.tb-frame \.tb-text,\n\.tb-frame \.tb-rich\[data-field\] \{\n outline: [^;]*solid transparent;/.test(site) && !/\.tb-text:focus,[^{]*\{[^}]*box-shadow/.test(site), 'text being edited has one solid outline, no second box (the Edit outline)');
 ok(/onPage: true/.test(read('app/components/TbLiveEditHost.vue')) && /settingsPlace\(canvas\)/.test(read('app/components/TbImage.vue')) && !/panel on the right/.test(read('app/components/TbImage.vue')), "on the page, hints name the builder, not a panel that isn't there");
}

// The bar folds to a pill, is dragged to any side and remembered per person
// (TIM-90, app/review/bar.js): the place maths keep it on screen, a guest
// keeps it in the browser, and it waits at the bottom while a panel is up.
{
 const bar = await import('../app/review/bar.js');
 const desk = bar.cornerFor({ edge: 'right', offset: 0.5, collapsed: true }, 120, 36, 1280, 800);
 ok(desk.left === 1280 - 120 - 8 && desk.top === 400 - 18, 'snapped right, middle of the side');
 const wide = bar.cornerFor({ edge: 'bottom', offset: 1, collapsed: false }, 700, 38, 1280, 800);
 ok(wide.left === 1280 - 700 - 8 && wide.top === 800 - 38 - 14, 'opening at the corner grows back on screen');
 const phone = bar.cornerFor({ edge: 'left', offset: 0, collapsed: true }, 100, 36, 390, 844);
 ok(phone.left === 8 && phone.top === 8, 'never past the top');
 equal(bar.placeAt(1270, 300, 1280, 800).edge, 'right');
 equal(bar.placeAt(640, 795, 1280, 800).edge, 'bottom');
 const odd = bar.cleanPlace({ edge: 'middle', offset: 9, collapsed: 'x' });
 ok(odd.edge === 'bottom' && odd.offset === 1 && odd.collapsed === true, 'an odd stored place is cleaned');
 ok(bar.DEFAULT_PLACE.collapsed && bar.DEFAULT_PLACE.edge === 'bottom' && bar.DEFAULT_PLACE.offset === 0.5, 'everyone starts folded at the bottom middle');
 ok(liveRoute('bar')?.methods.includes('PUT') && liveRoute('bar').methods.includes('GET'), 'the place is read and saved through the relay');
 const vue = read('app/review/Review.vue');
 const css = read('app/review/review.css');
 ok(/docked = computed\(\(\) => side\.value \|\| Boolean\(review\.panel\)\)/.test(vue), 'it waits at the bottom while the list or a panel is up');
 ok(/\.rv-bar \{[^}]*visibility: hidden/.test(css) && /\.rv-bar\.is-ready \{ visibility: visible; \}/.test(css), 'hidden until its place is known, so it never jumps');
 ok(/prefers-reduced-motion: no-preference/.test(css), 'it only glides when motion is welcome');
 ok(/data-bar-handle :aria-label="WORDS\.moveBar"/.test(vue) && /@keydown="onHandleKey"/.test(vue), 'the handle is a button that moves with the arrow keys');
 ok(/if \(!barPlace\.place\.value\.collapsed && !docked\.value\) fold\(\);/.test(vue), 'Esc folds it');
}

console.log('✔ check-review: routes, preview-only, live edit, no product name, address names from the studio, phone sheets and a one-row bar, the bar folds and moves');
