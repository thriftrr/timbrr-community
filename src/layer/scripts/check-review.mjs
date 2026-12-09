// Checks the comment overlay on dev and staging addresses (app/review; the
// studio's docs/preview-comments.md) with no build and no Vue:
//   node layer/scripts/check-review.mjs
// The overlay and its routes only ever answer on a dev or staging address,
// it calls only its own paths, and it names no product.
import { equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
for (const file of overlay) ok(!/timbrr(?!-preview|-review)/i.test(read(file).replace(/\/__timbrr\/(comments|live)/g, '').replace(/'#timbrr\/blocks'|'..\/utils\/timbrr\.js'/g, '')), `${file} names no product`);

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
const page = read('app/pages/[...slug].vue');
ok(/const editing = computed\(\(\) => liveEdit\.on/.test(page) && /<TbLiveEditHost v-if="editing"/.test(page), 'the page edits only in Edit mode');
ok(/on: false,/.test(read('app/composables/live-edit.js')), 'Edit starts off');
ok(!/liveEdit\.on = true/.test(read('app/plugins/review.client.js')) && /liveEdit\.on = true/.test(read('app/review/live.js')), 'only the overlay turns Edit on');
ok(/if \(!viewer\.canEdit\) return;/.test(read('app/review/live.js')), 'Edit only for someone the studio says can edit');

console.log('✔ check-review: routes, preview-only, live edit, no product name');
