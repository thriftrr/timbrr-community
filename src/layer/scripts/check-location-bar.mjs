// Checks the header's location bar and the visitor's location picker with
// no build, server or studio (docs/locations.md § The header bar, TIM-98):
//   node layer/scripts/check-location-bar.mjs
// - The header's switch: on unless switched off, and only with 2+ locations.
// - A one-location site's header is what it was: the header names nothing of
//   the bar (the page hands it over), the announcement it drew before is
//   drawn by the same markup, and the bar's chunk is only ever fetched
//   through the page's async component (no preload, no prefetch).
// - The bar's words: the visitor word in the plural, short names for
//   phones, a zone in short.
// - Consent and storage: the picker writes nothing itself (the runtime's
//   choose/remember/forget do, after Remember), Remember and Just this visit
//   are the same button, Forget is there once something is chosen.
// - Accessibility: a modal <dialog> labelled by its title, Esc and a tap
//   outside close it, Tab kept inside, arrow keys between rows, a polite
//   live region, focus back on the bar, 44px targets in the picker, reduced
//   motion, the header's own phone width.
// - Theme: only the site's --site-* tokens, no colours of its own.
// The single-location HTML proof (byte-identical pages, same JS files) and
// the headless walk are in the PR (TIM-98); they need a build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const layer = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(layer, path), 'utf8');
const ok = (what) => console.log(`  ok  ${what}`);
const { headerData, HEADER_DEFAULTS } = await import('../schema/frames.js');
const { locationPlural, locationShortNames, locationZoneShort } = await import('../app/locations/words.js');

const header = read('app/components/TbSiteHeader.vue');
const page = read('app/composables/page.js');
const bar = read('app/components/loc/LocationBar.vue');
const row = read('app/components/loc/PickerRow.vue');
const status = read('app/components/loc/OpenStatus.vue');
const parts = [bar, row, status];
const template = (sfc) => sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>'));
const styles = (sfc) => sfc.slice(sfc.indexOf('<style>'));

console.log('The header switch');
{
 assert.equal(HEADER_DEFAULTS.locationBar, true, 'on by default');
 assert.equal(headerData({}).locationBar, true);
 assert.equal(headerData({ locationBar: false }).locationBar, false, 'switched off stays off');
 assert.equal(headerData({ locationBar: 'no' }).locationBar, true, 'anything else is the default');
 ok('locationBar: on unless switched off');
 const when = /const locationBar = computed\(\(\) => ([^\n]+)\);/.exec(header)?.[1] ?? '';
 assert.match(when, /header\.value\?\.locationBar !== false/, 'the switch');
 assert.match(when, /props\.site\.locations\.length > 1/, 'two or more locations');
 assert.match(when, /Boolean\(barComponent\.value\)/, 'and only when the page handed the bar over');
 ok('drawn only with the switch on, two or more locations, on a page that hands it over');
}

console.log('A one-location site is what it was');
{
 assert.doesNotMatch(header, /from '[^']*(?:\/loc\/|locations\/)[^']*'/, 'the header imports nothing of the bar or the runtime');
 assert.doesNotMatch(header, /LazyLoc|LocLocationBar/, 'nor names its component, which would prefetch its chunk');
 assert.match(header, /inject\('timbrr-location-bar', null\)/);
 assert.match(page, /export const LOCATION_BAR = 'timbrr-location-bar';/, 'the same key the page provides');
 assert.match(page, /provide\(LOCATION_BAR, locationBar\)/);
 assert.match(page, /defineAsyncComponent\(\(\) => import\('\.\.\/components\/loc\/LocationBar\.vue'\)\)/, 'the browser fetches it only when drawn');
 assert.match(page, /if \(import\.meta\.server && site\.value\.locations\.length\) locationBar\.component\.value = markRaw\(\(await import\('\.\.\/components\/loc\/LocationBar\.vue'\)\)\.default\)/, 'the server draws it outright');
 // The announcement: the same element in the bar's branch and in the v-else-if the header always had.
 const notices = [...header.matchAll(/<div v-(?:if|else-if)="announce" class="tb-site-header__notice">\s*(<component[^\n]+)\s*<\/div>/g)].map((match) => match[1]);
 assert.equal(notices.length, 2, 'the announcement in both branches');
 assert.equal(notices[0], notices[1], 'drawn by the same markup');
 assert.match(header, /<template v-if="locationBar">[\s\S]*?<\/template>\s*<div v-else-if="announce" class="tb-site-header__notice">/, 'one v-if chain: without the bar, the very same nodes (and comment) as before');
 ok('the header imports none of it; one v-if chain keeps its HTML the same; the chunk is fetched only when drawn');
}

console.log('Words');
{
 assert.equal(locationPlural('gym'), 'gyms');
 assert.equal(locationPlural('branch'), 'branches');
 assert.equal(locationPlural('pharmacy'), 'pharmacies');
 assert.equal(locationPlural('studio'), 'studios');
 assert.equal(locationPlural(''), 'locations');
 const north = [
  { slug: 'logan-square', name: 'North Wall Logan Square' },
  { slug: 'evanston', name: 'North Wall Evanston' },
  { slug: 'denver', name: 'North Wall Denver' },
 ];
 assert.deepEqual([...locationShortNames(north).values()], ['Logan Square', 'Evanston', 'Denver']);
 assert.deepEqual([...locationShortNames([{ slug: 'a', name: 'Main Street' }, { slug: 'b', name: 'Oak Park' }]).values()], ['Main Street', 'Oak Park'], 'nothing shared, nothing cut');
 assert.deepEqual([...locationShortNames([{ slug: 'a', name: 'North Wall' }, { slug: 'b', name: 'North Wall Denver' }]).values()], ['North Wall', 'North Wall Denver'], 'never down to nothing');
 const denver = { slug: 'denver', timezone: 'America/Denver' };
 assert.equal(locationZoneShort(denver, true, new Date('2026-12-14T17:20:00Z')), 'MT');
 assert.equal(locationZoneShort(denver, false), '', 'only where the zone is not the site’s');
 ok('plural, short names for phones, the zone in short');
}

console.log('Consent and storage');
{
 for (const sfc of parts) {
  assert.doesNotMatch(sfc, /localStorage|sessionStorage|document\.cookie|indexedDB/, 'nothing stored by the picker itself');
 }
 assert.match(bar, /if \(keep\) await loc\.remember\(\);\s*else await loc\.justThisVisit\(\);/, 'only Remember remembers');
 const choices = [...template(bar).matchAll(/<button type="button" class="([^"]+)" @click="answer\((true|false)\)">([^<]+)<\/button>/g)].map((match) => ({ cls: match[1], said: match[3] }));
 assert.deepEqual(choices.map((one) => one.said), ['Remember', 'Just this visit']);
 assert.equal(choices[0].cls, choices[1].cls, 'Remember and Just this visit: the same button, equal prominence');
 assert.match(bar, /if \(step\.value === 'remember'\) return answer\(false\);/, 'closing the question stores nothing');
 assert.match(template(bar), /<button v-if="chosen" type="button" class="tb-loc-forget" @click="forget">Forget<\/button>/, 'Forget once something is chosen');
 assert.match(bar, /toastTimer = setTimeout\(\(\) => showToast\(false\), 10_000\)/, 'with a 10-second Undo');
 assert.match(bar, /nearest: sorted\.value \? at === 0 && km !== null : !chosen\.value && hint\.value\?\.location\?\.slug === location\.slug/, 'the edge’s guess only tags a row; the order changes only after Use my location');
 ok('nothing stored before Remember, equal answers, Forget with Undo, the guess never reorders or chooses');
}

console.log('Accessibility');
{
 const t = template(bar);
 assert.match(t, /<dialog[\s\S]*?:aria-labelledby="`\$\{uid\}-title`"[\s\S]*?@cancel\.prevent="dismiss"[\s\S]*?@click="onPress"[\s\S]*?@keydown="onKeys"/, 'a labelled modal dialog: Esc, a tap outside, keys');
 assert.match(bar, /dialog\.value\.showModal\(\)/, 'modal: the page behind is inert');
 assert.match(bar, /if \(event\.key === 'Tab'\) \{/, 'Tab kept inside');
 assert.match(bar, /\['ArrowDown', 'ArrowUp', 'Home', 'End'\]/, 'arrow keys between rows');
 assert.match(bar, /opener\.value\?\.focus\(\);/, 'focus back on the bar');
 assert.match(t, /aria-haspopup="dialog" :aria-expanded="step \? 'true' : 'false'" :aria-controls=/, 'the bar says what it opens');
 assert.match(t, /<p class="tb-loc-sr" role="status" aria-live="polite">\{\{ said \}\}<\/p>/, 'changes said out loud');
 assert.match(row, /<button type="button" class="tb-loc-row"[^>]*:aria-current="chosen \? 'true' : undefined"/, 'a row is a button; the chosen one is current');
 for (const [name, rule] of [['row', /\.tb-loc-row \{[^}]*min-height: 44px;/], ['close', /\.tb-loc-x \{[^}]*width: 44px;\s*height: 44px;/], ['Forget and Undo', /\.tb-loc-forget,\s*\.tb-loc-toast__undo \{[^}]*min-width: 44px;\s*min-height: 44px;/], ['Use my location and the answers', /\.tb-loc-use,\s*\.tb-loc-choice \{[^}]*min-height: 46px;/]]) {
  assert.match(styles(name === 'row' ? row : bar), rule, `${name}: 44px or more`);
 }
 assert.match(styles(bar), /@media \(prefers-reduced-motion: reduce\) \{\s*\.tb-loc-dialog\.is-popover\[open\],\s*\.tb-loc-dialog\.is-sheet\[open\] \{\s*animation: none;/, 'no motion when asked');
 assert.match(header, /@media \(max-width: 859px\)/);
 assert.match(bar, /const PHONE = '\(max-width: 859px\)';/, 'the sheet from the header’s own phone width');
 assert.match(styles(bar), /@media \(max-width: 859px\)/);
 ok('labelled modal dialog, Esc, outside tap, Tab trap, arrows, focus return, live region, 44px, reduced motion, phone width');
}

console.log('Theme');
{
 for (const sfc of parts) {
  const css = styles(sfc);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, 'no colours of its own');
  const vars = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((match) => match[1]));
  for (const name of vars) assert.match(name, /^--(?:site-|tb-loc-)/, `${name}: the site's tokens only`);
 }
 ok('only --site-* tokens (and the bar’s own --tb-loc-* mixes of them)');
}

console.log('The blocks ask, the bar answers (TIM-99)');
{
 assert.match(bar, /document\.addEventListener\('timbrr:location-picker', onAskPicker\);/);
 assert.match(bar, /document\.addEventListener\('timbrr:location-remember', onAskRemember\);/);
 assert.match(bar, /function onAskPicker\(event\) \{\s*event\.preventDefault\(\);\s*openPicker\(\);/, 'taken: the picker opens');
 assert.match(bar, /if \(!location\) return;\s*event\.preventDefault\(\);[\s\S]*?openDialog\('remember'\);/, 'taken only for one of the site’s locations: Remember is asked');
 assert.match(bar, /document\.removeEventListener\('timbrr:location-picker', onAskPicker\);/, 'and let go on the way out');
 ok('timbrr:location-picker opens the picker; timbrr:location-remember asks Remember');
}

console.log('make check, CI, docs');
{
 const root = join(layer, '..', '..');
 assert.match(readFileSync(join(root, 'makefile'), 'utf8'), /node layer\/scripts\/check-location-bar\.mjs/);
 assert.match(readFileSync(join(root, '.github', 'workflows', 'checks.yml'), 'utf8'), /node layer\/scripts\/check-location-bar\.mjs/);
 assert.match(readFileSync(join(root, 'docs', 'locations.md'), 'utf8'), /## The header bar/);
 ok('in make check, the CI workflow and docs/locations.md');
}

console.log('check-location-bar: ok');
