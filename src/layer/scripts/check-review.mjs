// Checks the comment overlay on dev and staging addresses (app/review; the
// studio's docs/preview-comments.md) with no build and no Vue:
//   node layer/scripts/check-review.mjs
// The overlay and its routes only ever answer on a dev or staging address,
// it calls only its own paths, and it names no product.
import { equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { commentRoute } from '../server/utils/comment-routes.js';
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
for (const file of ['app/review/Review.vue', 'app/review/review.css', 'app/review/anchor.js', 'app/review/api.js']) ok(!/timbrr(?!-preview|-review)/i.test(read(file).replace(/\/__timbrr\/comments/g, '')), `${file} names no product`);

console.log('✔ check-review: routes, preview-only, no product name');
