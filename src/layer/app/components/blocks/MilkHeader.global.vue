<script setup>
 // MILK (LUCI): the header (Doop "Site header"), the full-screen menu (frames
 // M-AMPrXMqs, FShdW_p1rN) and the bag drawer (SrnFewHmSj). It's sticky; the
 // red strip above the bar shows only on the paths in `announce_paths`.
 //
 // The menu: the button toggles it (its label swaps to Close); Escape, the
 // button and following a link shut it; Tab stays inside it while it's open,
 // and the page under it doesn't scroll. Wide, it's a framed panel with the
 // groups in two columns and a side column (Next up, Pay me direct, the
 // social links, Start a project). Narrow, it fills the screen as one dark
 // surface, no boxes or rules: the groups stacked, then the button and the
 // handle. Every narrow link is its own row that ends in an arrow (red on a
 // tap, and for the page you're on); a group's label is a quiet caption.
 // Narrow, it also arrives the way the page's sections do on scroll:
 // the screen wipes down, then each label and link rises in turn, the button
 // last; it wipes back up on close. With reduced motion it just appears.
 //
 // The drawer opens on `milk:bag:open` (sent by addToBag and by the bag
 // button) and lists the visitor's bag (useMilkBag). Without JavaScript the
 // bag button is just a link to the bag page.
 //
 // On the canvas nothing opens by itself: a small Preview switch shows the
 // menu or the drawer under the bar, with the design's bag when the real one
 // is empty, so their words can be typed into.
 import { milkSampleLines } from '../milk/BagLine.vue';

 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 // The menu's foot button has its own words; empty, it borrows the header link's.
 const menuCta = computed(() => (canvas || hasWords(props.data.menu_cta_label) ? 'menu_cta_label' : 'cta_label'));
 const route = useRoute();
 const bag = useMilkBag();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();

 // ── Links ──
 const tidy = (value) => {
  const path = String(value ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
  return path || '/';
 };
 const here = computed(() => tidy(route.path));
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href, ...tabAttrs(href, newTab) };
 }
 // A quick link is underlined on its own page (or a "Current on" path) only,
 // not on the pages under it: Wear isn't current on /wear/sticker-pack-01
 // (Jon, 16 Dec). A "Current on" path ending in /* takes the pages under it too.
 const quickCurrent = (row) => (row.match?.length ? row.match : [row.to]).some((entry) => {
  const raw = String(entry ?? '').trim();
  if (!raw) return false;
  const under = raw.endsWith('/*');
  const p = tidy(under ? raw.slice(0, -2) : raw);
  if (!p || !p.startsWith('/')) return false;
  return here.value === p || (under && p !== '/' && here.value.startsWith(`${p}/`));
 });
 const menuCurrent = (to) => Boolean(to) && /^\//.test(to) && tidy(to) === here.value;

 // ── The strip ──
 const stripShown = computed(() => {
  if (!props.data.announce_on || !shows('announce', props.data.announce)) return false;
  if (canvas) return true;
  const paths = (props.data.announce_paths ?? []).filter(Boolean);
  return !paths.length || paths.some((path) => tidy(path) === here.value);
 });

 // ── Overlays ──
 const menuOpen = ref(false);
 const drawerOpen = ref(false);
 const preview = ref(''); // canvas only: '' | 'menu' | 'bag'
 const showMenu = computed(() => (canvas ? preview.value === 'menu' : menuOpen.value));
 const showDrawer = computed(() => (canvas ? preview.value === 'bag' : drawerOpen.value));
 const menuButton = ref(null);
 const menuPanel = ref(null);
 // The red strip stays above an open menu (Jon, 16 Dec: don't hide it), so the
 // menu starts under it: its height (it wraps on phones) goes to --milk-strip-h.
 const strip = ref(null);
 const stripH = ref(0);
 let stripWatch = null;
 // The strip comes and goes with the page (announce_paths), so watch the element.
 const watchStrip = (el, old) => {
  if (old?.nodeType === 1) stripWatch?.unobserve(old);
  if (el?.nodeType === 1) stripWatch?.observe(el);
  measureStrip();
 };
 const measureStrip = () => {
  const el = strip.value?.$el ?? strip.value;
  stripH.value = el && el.getBoundingClientRect ? Math.round(el.getBoundingClientRect().height) : 0;
 };
 const drawer = ref(null);
 let opener = null;

 const lines = computed(() => (canvas && !bag.lines.length ? milkSampleLines() : bag.lines));
 const count = computed(() => (canvas && !bag.lines.length ? 0 : bag.count));
 const drawerCount = computed(() => bagCount(lines.value));
 const subtotal = computed(() => milkMoney(bagSubtotal(lines.value)));
 const oneLine = computed(() => lines.value.find((line) => line.one));
 const oneNote = computed(() => milkFill(props.data.drawer_one_note, { name: milkShortName(oneLine.value) }));

 const focusables = (el) => (el ? [...el.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((node) => node.offsetParent !== null || node === document.activeElement) : []);

 function openMenu() {
  if (canvas) return;
  drawerOpen.value = false;
  opener = document.activeElement;
  menuOpen.value = true;
  nextTick(() => focusables(menuPanel.value)[0]?.focus());
 }
 function openDrawer() {
  if (canvas) return;
  menuOpen.value = false;
  if (!drawerOpen.value) opener = document.activeElement;
  drawerOpen.value = true;
  nextTick(() => drawer.value?.querySelector('.milk-header__x')?.focus());
 }
 function close() {
  const was = menuOpen.value || drawerOpen.value;
  menuOpen.value = false;
  drawerOpen.value = false;
  if (was && opener?.isConnected) opener.focus();
  opener = null;
 }
 const toggleMenu = () => (canvas ? (preview.value = preview.value === 'menu' ? '' : 'menu') : menuOpen.value ? close() : openMenu());
 function bagClick(event) {
  if (canvas) {
   event.preventDefault();
   preview.value = preview.value === 'bag' ? '' : 'bag';
   return;
  }
  event.preventDefault();
  openDrawer();
 }

 // Tab and Shift+Tab go round what's open: the menu with its button, or the drawer.
 function trap(event) {
  if (canvas || event.key !== 'Tab') return;
  const list = menuOpen.value ? [menuButton.value, ...focusables(menuPanel.value)] : drawerOpen.value ? focusables(drawer.value) : [];
  if (!list.length) return;
  // Step through the list itself: in the page, the logo and the bag sit
  // between the menu's button and the menu.
  const at = list.indexOf(document.activeElement);
  event.preventDefault();
  if (at === -1) list[event.shiftKey ? list.length - 1 : 0].focus();
  else list[(at + (event.shiftKey ? -1 : 1) + list.length) % list.length].focus();
 }
 function onKey(event) {
  if (event.key === 'Escape' && (menuOpen.value || drawerOpen.value)) {
   event.preventDefault();
   close();
  } else trap(event);
 }

 const onOpen = () => openDrawer();
 onMounted(() => {
  if (canvas) return;
  if (typeof ResizeObserver !== 'undefined') stripWatch = new ResizeObserver(measureStrip);
  watchStrip(strip.value?.$el ?? strip.value, null);
  window.addEventListener('milk:bag:open', onOpen);
  document.addEventListener('keydown', onKey);
 });
 onBeforeUnmount(() => {
  if (typeof window === 'undefined') return;
  stripWatch?.disconnect();
  window.removeEventListener('milk:bag:open', onOpen);
  document.removeEventListener('keydown', onKey);
  document.documentElement.style.removeProperty('overflow');
 });
 watch(() => strip.value?.$el ?? strip.value, (el, old) => !canvas && typeof window !== 'undefined' && watchStrip(el, old), { flush: 'post' });
 // The page under an open menu or drawer stays still.
 watch([menuOpen, drawerOpen], ([menu, open]) => {
  if (typeof document === 'undefined') return;
  if (menu || open) document.documentElement.style.overflow = 'hidden';
  else document.documentElement.style.removeProperty('overflow');
 });
 // Following a link shuts whatever was open.
 watch(
  () => route.fullPath,
  () => {
   menuOpen.value = false;
   drawerOpen.value = false;
  },
 );

 const removeLine = (line) => setQty(line.key, 0);

 // ── Menu columns ──
 const groups = computed(() => (props.data.groups ?? []).map((group, index) => ({ group, index })));
 const columns = computed(() => [groups.value.filter(({ group }) => group.column !== '2'), groups.value.filter(({ group }) => group.column === '2')]);
 const nextShown = computed(() => shows('next.title', props.data.next?.title));
 const payShown = computed(() => shows('pay.handle', props.data.pay?.handle) || shows('pay.text', props.data.pay?.text));
 // The narrow menu's arrival order: each group's label, then its links, in
 // reading order (`--milk-rise` delays each by one step; capped, so a long
 // menu doesn't keep the last links waiting). `end` is the button's turn,
 // always after the last link.
 const rise = computed(() => {
  const at = {};
  let step = 0;
  const next = () => Math.min(step++, 11);
  for (const column of columns.value) {
   for (const { group, index } of column) {
    if (!group.inline) at[index] = next();
    (group.links ?? []).forEach((_, l) => (at[`${index}.${l}`] = next()));
   }
  }
  at.end = Math.min(step, 11) + 1;
  return at;
 });
 const riseStyle = (step) => ({ '--milk-rise': step ?? 0 });

 // ── The site-wide wall art, for pages with Background art on (a page's own picture wins: KitBlock) ──
 const wallCss = computed(() => {
  const src = safeSrc(props.data.wall_art?.src);
  return src ? `:root{--milk-wall-art:url("${src.replace(/["\\\n\r]/g, (c) => encodeURIComponent(c))}")}` : '';
 });
 useHead(() => (wallCss.value ? { style: [{ key: 'milk-wall-art', innerHTML: wallCss.value }] } : {}));
</script>

<template>
 <MilkKitBlock tag="header" pad="none" :wall="false" class="milk-header" :class="{ 'milk-header--menu': showMenu, 'milk-header--canvas': canvas }" :style="stripShown && stripH ? { '--milk-strip-h': `${stripH}px` } : undefined">
  <component :is="linkTo(data.announce_to, data.announce_to_new_tab).is" v-if="stripShown" ref="strip" v-bind="linkTo(data.announce_to, data.announce_to_new_tab)" class="milk-header__strip">
   <TbText :data="data" field="announce" :class="{ 'milk-header__wideonly': hasWords(data.announce_short) }" />
   <TbText v-if="hasWords(data.announce_short)" :data="data" field="announce_short" class="milk-header__phoneonly" />
   <span aria-hidden="true">→</span>
  </component>

  <div class="milk-header__bar">
   <div class="milk-header__l">
    <button ref="menuButton" type="button" class="milk-header__menu-btn" :class="{ 'milk-header__menu-btn--open': showMenu }" :aria-expanded="showMenu ? 'true' : 'false'" :aria-controls="`${uid}-menu`" @click="toggleMenu">
     <!-- Three lines that swing into a red ✕ as the menu opens (CAC-style), and back. -->
     <span class="milk-header__burger" aria-hidden="true"><i></i><i></i><i></i></span>
     <!-- Both words sit in one grid cell: MENU fades out, then CLOSE fades in. -->
     <span class="milk-header__word milk-header__words">
      <span class="milk-header__w milk-header__w--menu" :aria-hidden="showMenu ? 'true' : undefined"><TbText :data="data" field="menu_label" /></span>
      <span class="milk-header__w milk-header__w--close" :aria-hidden="showMenu ? undefined : 'true'"><TbText :data="data" field="close_label" /></span>
     </span>
     <span v-if="!data.menu_label && !showMenu" class="milk-k-sr">Menu</span>
    </button>
    <nav v-if="data.quick?.length" class="milk-header__quick" aria-label="Sections">
     <component :is="linkTo(row.to, row.to_new_tab).is" v-for="(row, index) in data.quick" :key="index" v-bind="linkTo(row.to, row.to_new_tab)" :class="{ 'milk-header__q--on': quickCurrent(row) }" :aria-current="quickCurrent(row) ? 'page' : undefined">
      <TbText :data="data" :field="`quick.${index}.label`" />
     </component>
    </nav>
   </div>

   <component :is="linkTo(data.home_to, data.home_to_new_tab).is" v-bind="linkTo(data.home_to, data.home_to_new_tab)" class="milk-header__logo">
    <i aria-hidden="true"></i>
    <TbText :data="data" field="wordmark" />
    <i aria-hidden="true"></i>
   </component>

   <div class="milk-header__r">
    <component :is="linkTo(data.cta_to, data.cta_to_new_tab).is" v-if="shows('cta_label', data.cta_label)" v-bind="linkTo(data.cta_to, data.cta_to_new_tab)" class="milk-header__cta">
     <TbText :data="data" field="cta_label" />
    </component>
    <a :href="safeHref(data.bag_to) || '#'" class="milk-header__bag" :aria-label="`${data.bag_label || 'Stash'}${count ? `, ${count} ${count === 1 ? 'thing' : 'things'}` : ', empty'}`" aria-haspopup="dialog" @click="bagClick">
     <span class="milk-header__word"><TbText :data="data" field="bag_label" /></span>
     <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 8h16l-1.5 13h-13z" /><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2" /></svg>
     <b v-if="count" class="milk-header__count" aria-hidden="true">{{ count }}</b>
    </a>
   </div>
  </div>

  <div v-if="canvas" class="milk-header__preview" role="group" aria-label="Preview">
   <span>Preview:</span>
   <button type="button" :aria-pressed="preview === 'menu' ? 'true' : 'false'" @click="preview = preview === 'menu' ? '' : 'menu'">Menu</button>
   <button type="button" :aria-pressed="preview === 'bag' ? 'true' : 'false'" @click="preview = preview === 'bag' ? '' : 'bag'">Bag</button>
  </div>

  <!-- The menu -->
  <Transition name="milk-header-menu">
  <div v-if="showMenu" :id="`${uid}-menu`" ref="menuPanel" class="milk-header__overlay" role="dialog" aria-modal="true" :aria-label="data.menu_label || 'Menu'">
   <div class="milk-header__panel">
    <nav v-for="(column, c) in columns" :key="c" class="milk-header__col" :aria-label="c === 0 ? 'Menu' : 'More of the menu'">
     <div v-for="{ group, index } in column" :key="index" class="milk-header__grp" :class="{ 'milk-header__grp--inline': group.inline }">
      <p class="milk-header__gl milk-header__rise" :style="riseStyle(rise[index])">
       <i aria-hidden="true"></i>
       <TbText :data="data" :field="`groups.${index}.eyebrow`" />
       <em v-if="shows(`groups.${index}.note`, group.note)"><TbText :data="data" :field="`groups.${index}.note`" /></em>
      </p>
      <div class="milk-header__links">
       <component :is="linkTo(link.to, link.to_new_tab).is" v-for="(link, l) in group.links" :key="l" v-bind="linkTo(link.to, link.to_new_tab)" class="milk-header__lk milk-header__rise" :class="{ 'milk-header__lk--on': menuCurrent(link.to) }" :style="riseStyle(rise[`${index}.${l}`])" :aria-current="menuCurrent(link.to) ? 'page' : undefined">
        <TbText :data="data" :field="`groups.${index}.links.${l}.label`" class="milk-header__lab" :class="{ 'milk-header__wideonly': hasWords(link.label_short) }" multiline />
        <TbText v-if="hasWords(link.label_short)" :data="data" :field="`groups.${index}.links.${l}.label_short`" class="milk-header__lab milk-header__phoneonly" />
        <svg class="milk-header__arr" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
       </component>
      </div>
     </div>
    </nav>
    <aside class="milk-header__side">
     <template v-if="nextShown">
      <MilkKitEyebrow :data="data" field="next.eyebrow" :text="data.next.eyebrow" />
      <component :is="linkTo(data.next.to, data.next.to_new_tab).is" v-bind="linkTo(data.next.to, data.next.to_new_tab)" class="milk-header__next">
       <TbText class="milk-header__date" :data="data" field="next.date" />
       <TbText class="milk-header__ntitle" tag="b" :data="data" field="next.title" />
       <span class="milk-header__meta">
        <TbText :data="data" field="next.meta" /><template v-if="shows('next.link_label', data.next.link_label)"> · <TbText :data="data" field="next.link_label" /></template>
       </span>
      </component>
     </template>
     <div v-if="payShown" class="milk-header__pay">
      <MilkKitEyebrow :data="data" field="pay.eyebrow" :text="data.pay.eyebrow" />
      <p class="milk-header__handle">Venmo <TbText :data="data" field="pay.handle" /></p>
      <TbText v-if="shows('pay.text', data.pay.text)" class="milk-header__paytext" tag="p" :data="data" field="pay.text" />
     </div>
     <div v-if="data.social?.length" class="milk-header__social">
      <component :is="linkTo(row.to, row.to_new_tab).is" v-for="(row, index) in data.social" :key="index" v-bind="linkTo(row.to, row.to_new_tab)"><TbText :data="data" :field="`social.${index}.label`" /> →</component>
     </div>
     <div v-if="shows(menuCta, data[menuCta])" class="milk-header__go milk-header__rise" :style="riseStyle(rise.end)">
      <MilkKitButton :to="data.cta_to" :new-tab="data.cta_to_new_tab ?? null" :data="data" :field="menuCta" />
     </div>
     <p class="milk-header__phone milk-header__rise" :style="riseStyle(rise.end + 1)">
      <span v-if="data.pay?.handle"><b>Venmo</b> {{ data.pay.handle }}</span>
      <span v-if="data.social?.length">
       <template v-for="(row, index) in data.social" :key="index"><template v-if="index"> · </template><component :is="linkTo(row.to, row.to_new_tab).is" v-bind="linkTo(row.to, row.to_new_tab)">{{ hasWords(row.label_short) ? row.label_short : row.label }}</component></template>
      </span>
     </p>
    </aside>
   </div>
  </div>
  </Transition>

  <!-- The bag drawer -->
  <Transition name="milk-header-scrim"><div v-if="showDrawer" class="milk-header__scrim" aria-hidden="true" @click="close"></div></Transition>
  <Transition name="milk-header-drawer">
   <aside v-if="showDrawer" ref="drawer" class="milk-header__drawer" role="dialog" aria-modal="true" :aria-labelledby="`${uid}-bag`">
    <div class="milk-header__dhead">
     <h2 :id="`${uid}-bag`" class="milk-k-h milk-header__dtitle">
      <TbText :data="data" field="drawer_title" />
      <span v-if="drawerCount" class="milk-header__dcount">({{ drawerCount }})</span>
     </h2>
     <button type="button" class="milk-header__x" aria-label="Close" @click="canvas ? (preview = '') : close()">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
     </button>
    </div>
    <div class="milk-header__dbody">
     <template v-if="lines.length">
      <MilkBagLine v-for="line in lines" :key="line.key" :line="line" removable @remove="removeLine" />
      <template v-if="oneLine && shows('drawer_one_note', data.drawer_one_note)">
       <TbText v-if="canvas" class="milk-header__onenote" tag="p" :data="data" field="drawer_one_note" />
       <p v-else class="milk-header__onenote">{{ oneNote }}</p>
      </template>
     </template>
     <div v-else class="milk-header__empty">
      <TbText tag="p" :data="data" field="drawer_empty" />
      <component :is="linkTo(data.drawer_empty_to, data.drawer_empty_to_new_tab).is" v-if="shows('drawer_empty_label', data.drawer_empty_label)" v-bind="linkTo(data.drawer_empty_to, data.drawer_empty_to_new_tab)" class="milk-k-link milk-k-link--red">
       <TbText :data="data" field="drawer_empty_label" /> →
      </component>
     </div>
    </div>
    <div v-if="lines.length" class="milk-header__dfoot">
     <div class="milk-header__sub">
      <TbText :data="data" field="drawer_subtotal" />
      <b>{{ subtotal }}</b>
     </div>
     <TbRich v-if="shows('drawer_note', data.drawer_note)" class="milk-header__dnote" :data="data" field="drawer_note" />
     <div class="milk-header__dgo">
      <MilkKitButton :to="data.bag_to" block :data="data" field="drawer_send" @click="close" />
      <button type="button" class="milk-header__keep" @click="canvas ? (preview = '') : close()"><TbText :data="data" field="drawer_keep" /></button>
     </div>
    </div>
   </aside>
  </Transition>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-header {
  position: sticky;
  top: 0;
  z-index: 50;
  color: var(--site-heading);
  font-family: var(--site-font-mono);
 }

 .milk-header--canvas.milk-k-block {
  position: relative;
 }

 .milk-header a {
  color: inherit;
  text-decoration: none;
 }

 /* ── The strip ── */
 .milk-header .milk-header__strip {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 36px;
  padding: 4px 18px;
  background: var(--milk-red);
  color: var(--milk-red-ink);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  line-height: 1.3;
  text-align: center;
  text-transform: uppercase;
 }

 .milk-header__strip:focus-visible {
  outline-color: var(--milk-red-ink);
  outline-offset: -4px;
 }

 /* ── The bar ── */
 .milk-header__bar {
  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: 84px;
  padding: 0 32px;
  background: var(--site-bg);
  border-bottom: 1px solid var(--site-border);
 }

 .milk-header__l {
  display: flex;
  align-items: center;
  gap: 36px;
  justify-self: start;
 }

 .milk-header__r {
  display: flex;
  align-items: center;
  gap: 28px;
  justify-self: end;
 }

 .milk-header .milk-header__menu-btn,
 .milk-header .milk-header__bag {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-header__word,
 .milk-header__quick a,
 .milk-header__cta {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.14em;
  text-transform: uppercase;
 }

 /* ── The menu button's morph (like architecture.org's "More" pill): the three lines swing into a
    red ✕ (the middle one thins away), and MENU fades out before CLOSE fades in, in red. ~0.3s,
    ease-in-out; reversed on close. Reduced motion: an instant swap. */
 .milk-header__burger {
  position: relative;
  display: inline-block;
  flex: none;
  width: 22px;
  height: 22px;
 }

 .milk-header__burger i {
  position: absolute;
  left: 2px;
  top: calc(50% - 1.3px);
  width: 18px;
  height: 2.6px;
  background: currentColor;
  transition:
   transform 0.3s cubic-bezier(0.65, 0, 0.35, 1),
   opacity 0.2s ease-in-out,
   background-color 0.25s ease-in-out;
 }

 .milk-header__burger i:nth-child(1) {
  transform: translateY(-6px);
 }

 .milk-header__burger i:nth-child(3) {
  transform: translateY(6px);
 }

 .milk-header__menu-btn--open .milk-header__burger i {
  background: var(--milk-red);
 }

 .milk-header__menu-btn--open .milk-header__burger i:nth-child(1) {
  transform: translateY(0) rotate(45deg);
 }

 .milk-header__menu-btn--open .milk-header__burger i:nth-child(2) {
  opacity: 0;
  transform: scaleX(0.2);
 }

 .milk-header__menu-btn--open .milk-header__burger i:nth-child(3) {
  transform: translateY(0) rotate(-45deg);
 }

 .milk-header__words {
  display: inline-grid;
 }

 .milk-header__w {
  grid-area: 1 / 1;
  transition: opacity 0.15s ease-in-out;
 }

 .milk-header__w--menu {
  transition-delay: 0.15s;
 }

 .milk-header__w--close {
  opacity: 0;
  pointer-events: none;
  color: var(--milk-red-text, var(--milk-red));
 }

 .milk-header__menu-btn--open .milk-header__w--menu {
  opacity: 0;
  pointer-events: none;
  transition-delay: 0s;
 }

 .milk-header__menu-btn--open .milk-header__w--close {
  opacity: 1;
  pointer-events: auto;
  transition-delay: 0.15s;
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-header__burger i,
  .milk-header__w {
   transition: none;
  }
 }

 .milk-header__quick {
  display: flex;
  gap: 26px;
  padding-left: 28px;
  border-left: 1px solid var(--site-border);
 }

 .milk-header__quick a {
  padding: 6px 0;
  border-bottom: 2px solid transparent;
 }

 .milk-header__quick a:hover {
  border-bottom-color: var(--site-heading);
 }

 .milk-header__quick a.milk-header__q--on {
  border-bottom-color: var(--milk-red);
 }

 .milk-header--menu .milk-header__quick {
  visibility: hidden;
 }

 .milk-header__logo {
  display: inline-flex;
  align-items: center;
  justify-self: center;
  gap: 14px;
  padding-left: 0.14em;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(34px * var(--site-heading-scale));
  line-height: 1;
  letter-spacing: 0.14em;
  text-transform: uppercase;
 }

 .milk-header__logo i {
  display: block;
  width: 18px;
  height: 3px;
  background: currentColor;
 }

 /* No standing red rule: that's how the current page's quick link is marked, so the CTA looked
    active on every page. It underlines on hover like the quick links. */
 .milk-header__cta {
  padding: 6px 0;
  border-bottom: 2px solid transparent;
 }

 .milk-header__cta:hover {
  color: var(--milk-red-text);
  border-bottom-color: var(--milk-red);
 }

 /* Stash: the same hover as the CTA (red words, red rule under them), and the bag lifts. */
 .milk-header .milk-header__bag .milk-header__word {
  padding: 6px 0;
  border-bottom: 2px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
 }

 .milk-header .milk-header__bag svg {
  transition: transform 0.15s ease, color 0.15s ease;
 }

 .milk-header .milk-header__bag:hover,
 .milk-header .milk-header__bag:focus-visible {
  color: var(--milk-red-text);
 }

 .milk-header .milk-header__bag:hover .milk-header__word,
 .milk-header .milk-header__bag:focus-visible .milk-header__word {
  border-bottom-color: var(--milk-red);
 }

 .milk-header .milk-header__bag:hover svg,
 .milk-header .milk-header__bag:focus-visible svg {
  transform: translateY(-2px) rotate(-4deg);
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-header .milk-header__bag:hover svg,
  .milk-header .milk-header__bag:focus-visible svg {
   transform: none;
  }
 }

 .milk-header__count {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--milk-red);
  color: var(--milk-red-ink);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  font-weight: 700;
 }

 /* The canvas's Preview switch. */
 .milk-header__preview {
  position: absolute;
  z-index: 4;
  top: 6px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 4px 3px 8px;
  background: var(--site-surface);
  border: 1px dashed var(--site-border);
  font-family: var(--site-font-mono);
  font-size: calc(11 * var(--milk-u));
  color: var(--site-muted);
 }

 .milk-header__strip ~ .milk-header__preview {
  top: 42px;
 }

 .milk-header__preview button {
  padding: 2px 8px;
  border: 1px solid var(--site-border);
  background: none;
  color: var(--site-heading);
  font: inherit;
  cursor: pointer;
 }

 .milk-header__preview button[aria-pressed='true'] {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 /* ── The menu ── */
 .milk-header__overlay {
  position: fixed;
  z-index: 2;
  inset: 0;
  padding: calc(116px + var(--milk-strip-h, 0px)) 32px 32px;
  background: color-mix(in srgb, var(--site-bg) 72%, transparent);
  overflow-y: auto;
  overscroll-behavior: contain;
 }

 .milk-header__panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 340px;
  min-height: 100%;
  background: var(--site-bg);
  border: 2px solid var(--site-heading);
  box-shadow: 12px 12px 0 var(--milk-red);
  color: var(--site-heading);
 }

 .milk-header__col {
  display: flex;
  flex-direction: column;
  gap: 44px;
  padding: 48px 44px;
  border-right: 1px solid var(--site-border);
 }

 .milk-header__grp,
 .milk-header__links {
  display: flex;
  flex-direction: column;
  gap: 6px;
 }

 .milk-header__gl {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 8px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-header__gl i {
  flex: none;
  display: block;
  width: 10px;
  height: 10px;
  background: var(--milk-red);
 }

 .milk-header__gl em {
  font-style: normal;
  letter-spacing: 0.08em;
  color: var(--site-muted);
 }

 /* A line break typed into a menu label (Enter) holds on wide screens; on
    phones the label wraps on its own, as the phone frame does. */
 .milk-header__lab {
  white-space: pre-line;
 }

 .milk-header .milk-header__phoneonly {
  display: none;
 }

 .milk-header__lk {
  width: fit-content;
  max-width: 100%;
  border-bottom: 4px solid transparent;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(40px * var(--site-heading-scale));
  line-height: 1.02;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 /* Hover: a red underline. The page you're on: red words (SPEC, menu). */
 .milk-header .milk-header__lk:hover {
  border-bottom-color: var(--milk-red);
 }

 .milk-header .milk-header__lk--on {
  color: var(--milk-red-text);
 }

 /* The arrow that marks a link: narrow menu only (wide, the framed panel
    and the hover underline already say it). */
 .milk-header__arr {
  display: none;
 }

 .milk-header__side {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 40px 32px;
  background: var(--site-surface);
 }

 .milk-header__next {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-header__date {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 .milk-header__ntitle {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(28px * var(--site-heading-scale));
  line-height: 0.9;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .milk-header__meta {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--site-muted);
 }

 .milk-header__next:hover .milk-header__ntitle {
  color: var(--milk-red-text);
 }

 .milk-header__pay {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-header__handle {
  margin: 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-heading);
 }

 .milk-header__paytext {
  margin: 0;
  font-family: var(--site-font-body);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-header__social {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  letter-spacing: 0.1em;
  text-transform: uppercase;
 }

 .milk-header__social a:hover {
  color: var(--milk-red-text);
 }

 .milk-header__go {
  margin-top: auto;
 }

 .milk-header__phone {
  display: none;
 }

 /* ── The drawer ── */
 .milk-header__scrim {
  position: fixed;
  z-index: 5;
  inset: 0;
  background: color-mix(in srgb, var(--site-dark) 66%, transparent);
 }

 .milk-header__drawer {
  position: fixed;
  z-index: 6;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(480px, 100%);
  background: var(--site-surface);
  border-left: 2px solid var(--site-heading);
  color: var(--site-ink);
  font-family: var(--site-font-body);
 }

 .milk-header__dhead {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 84px;
  padding: 0 28px;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-header__dtitle.milk-k-h {
  font-size: calc(30px * var(--site-heading-scale));
  line-height: 0.9;
 }

 .milk-header__dcount {
  margin-left: 6px;
  font-family: var(--site-font-mono);
  font-weight: 400;
  font-size: calc(20 * var(--milk-u));
  letter-spacing: 0;
  color: var(--milk-red-text);
 }

 .milk-header__x {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-right: -10px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-header__dbody {
  flex: 1;
  min-height: 0;
  padding: 8px 28px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
 }

 .milk-header__onenote {
  margin: 14px 0 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.6;
  color: var(--site-muted);
 }

 .milk-header__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  padding-top: 24px;
 }

 .milk-header__empty p {
  margin: 0;
  color: var(--site-body);
 }

 .milk-header__dfoot {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px 28px 28px;
  border-top: 1px solid var(--site-border);
 }

 .milk-header__sub {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-body);
 }

 .milk-header__sub b {
  font-size: calc(26px * var(--site-heading-scale));
  letter-spacing: 0;
  color: var(--site-heading);
 }

 .milk-header__dnote {
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-header__dnote p {
  margin: 0;
 }

 .milk-header__dnote strong {
  color: var(--site-heading);
 }

 .milk-header__dgo {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 .milk-header__keep {
  min-height: 44px;
  padding: 12px;
  border: 0;
  background: none;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-header__keep:hover {
  color: var(--milk-red-text);
 }

 /* On the canvas the menu and the drawer sit under the bar, in the page. */
 .milk-header--canvas .milk-header__overlay {
  position: relative;
  min-height: 760px;
  padding-top: 32px;
 }

 .milk-header--canvas .milk-header__scrim {
  display: none;
 }

 .milk-header--canvas .milk-header__drawer {
  position: relative;
  height: 820px;
  margin-left: auto;
 }

 /* ── Narrower: ☰ · LUCI · bag, and the menu fills the screen ── */
 @media (max-width: 900px) {
  .milk-header__quick,
  .milk-header__cta {
   display: none;
  }

  .milk-header__overlay {
   padding: 0;
   top: calc(var(--milk-header-h, 84px) + var(--milk-strip-h, 0px));
   background: var(--site-bg);
  }

  /* One dark surface: no frame, no rules between the groups, no box round
     the foot; space does the grouping. */
  .milk-header__panel {
   display: flex;
   flex-direction: column;
   gap: 26px;
   min-height: 100%;
   padding-top: 22px;
   border: 0;
   box-shadow: none;
  }

  .milk-header__col {
   display: contents;
  }

  .milk-header__grp {
   gap: 10px;
   margin: 0 20px;
   padding: 0;
  }

  /* A group's label is a quiet caption, not a link: small grey mono after a
     short rule, no arrow. */
  .milk-header__gl {
   gap: 10px;
   margin-bottom: 2px;
   font-size: calc(10 * var(--milk-u));
   letter-spacing: 0.2em;
   color: var(--site-muted);
  }

  .milk-header__gl i {
   width: 16px;
   height: 2px;
   background: var(--milk-red);
  }

  .milk-header__gl em {
   display: none;
  }

  .milk-header__links {
   gap: 0;
  }

  /* Every link is its own full-width row (at least 44px to tap) that ends in
     an arrow; the arrow arrives with its link. */
  .milk-header__lk {
   display: flex;
   align-items: center;
   justify-content: space-between;
   gap: 16px;
   width: 100%;
   min-height: 44px;
   padding: 5px 0;
   border-bottom: 0;
   font-size: calc(27px * var(--site-heading-scale));
   line-height: 1.08;
   letter-spacing: -0.01em;
   transition: color 0.12s ease-out;
  }

  .milk-header__arr {
   display: block;
   flex: none;
   color: var(--site-muted);
   transition:
    color 0.12s ease-out,
    transform 0.12s ease-out;
  }

  /* The page you're on: red words and a red arrow. */
  .milk-header .milk-header__lk--on .milk-header__arr {
   color: var(--milk-red-text);
  }

  /* A tap (or a hover): red words, and the arrow turns red and nudges on. */
  .milk-header .milk-header__lk:active,
  .milk-header .milk-header__lk:focus-visible {
   color: var(--milk-red-text);
  }

  .milk-header .milk-header__lk:active .milk-header__arr,
  .milk-header .milk-header__lk:focus-visible .milk-header__arr {
   color: var(--milk-red-text);
   transform: translateX(4px);
  }

  @media (hover: hover) {
   .milk-header .milk-header__lk:hover {
    color: var(--milk-red-text);
   }

   .milk-header .milk-header__lk:hover .milk-header__arr {
    color: var(--milk-red-text);
    transform: translateX(4px);
   }
  }

  .milk-header__grp--inline .milk-header__gl {
   display: none;
  }

  .milk-header__side {
   margin-top: auto;
   gap: 18px;
   padding: 14px 20px 24px;
   background: none;
  }

  .milk-header__side > :not(.milk-header__go, .milk-header__phone) {
   display: none;
  }

  .milk-header__go .milk-k-button {
   width: 100%;
  }

  .milk-header__phone {
   display: flex;
   justify-content: space-between;
   gap: 12px;
   margin: 0;
   font-family: var(--site-font-mono);
   font-size: var(--milk-t-label);
   line-height: 1.5;
   color: var(--site-body);
  }

  .milk-header__phone b {
   color: var(--site-heading);
  }
 }

 /* The narrow menu's arrival, like a section revealed on scroll: the screen
    wipes down (0.26s), then each label and link fades up 16px, one step
    (40ms) after the last, the button and the handle last. Closing wipes it
    back up (0.15s). Not on the canvas, where its words are being typed. */
 @media (max-width: 900px) and (prefers-reduced-motion: no-preference) {
  .milk-header:not(.milk-header--canvas) .milk-header-menu-enter-active {
   animation: milk-header-wipe 0.26s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }

  .milk-header:not(.milk-header--canvas) .milk-header-menu-leave-active {
   animation: milk-header-wipe 0.15s cubic-bezier(0.4, 0, 1, 1) reverse both;
  }

  .milk-header:not(.milk-header--canvas) .milk-header__rise {
   animation: milk-header-rise 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
   animation-delay: calc(0.1s + var(--milk-rise, 0) * 40ms);
  }
 }

 /* The stash drawer slides in from the right over a fading screen (0.32s),
    and slides back out (0.2s) when it shuts (Jon, 16 Dec: animate it in,
    don't toggle it). Not on the canvas, and not with reduced motion. */
 @media (prefers-reduced-motion: no-preference) {
  .milk-header:not(.milk-header--canvas) .milk-header-drawer-enter-active {
   transition: transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .milk-header:not(.milk-header--canvas) .milk-header-drawer-leave-active {
   transition: transform 0.2s cubic-bezier(0.4, 0, 1, 1);
  }

  .milk-header:not(.milk-header--canvas) :is(.milk-header-drawer-enter-from, .milk-header-drawer-leave-to) {
   transform: translateX(100%);
  }

  .milk-header:not(.milk-header--canvas) .milk-header-scrim-enter-active {
   transition: opacity 0.32s ease;
  }

  .milk-header:not(.milk-header--canvas) .milk-header-scrim-leave-active {
   transition: opacity 0.2s ease;
  }

  .milk-header:not(.milk-header--canvas) :is(.milk-header-scrim-enter-from, .milk-header-scrim-leave-to) {
   opacity: 0;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-header .milk-header__lk:is(:active, :focus-visible, :hover) .milk-header__arr {
   transform: none;
  }
 }

 @keyframes milk-header-wipe {
  from {
   clip-path: inset(0 0 100% 0);
  }

  to {
   clip-path: inset(0 0 0 0);
  }
 }

 @keyframes milk-header-rise {
  from {
   opacity: 0;
   transform: translateY(16px);
  }
 }

 @media (max-width: 600px) {
  .milk-header__bar {
   height: 64px;
   padding: 0 18px;
  }

  .milk-header {
   --milk-header-h: 64px;
  }

  .milk-header__word {
   display: none;
  }

  .milk-header__menu-btn,
  .milk-header__bag {
   min-width: 44px;
  }

  .milk-header__bag {
   justify-content: flex-end;
  }

  .milk-header__logo {
   gap: 10px;
   font-size: calc(26px * var(--site-heading-scale));
  }

  .milk-header__logo i {
   width: 12px;
  }

  .milk-header .milk-header__strip {
   font-size: calc(10 * var(--milk-u));
   letter-spacing: 0.1em;
  }

  .milk-header .milk-header__wideonly {
   display: none;
  }

  .milk-header .milk-header__phoneonly {
   display: inline;
  }

  .milk-header__lab {
   white-space: normal;
  }

  .milk-header__dhead,
  .milk-header__dbody,
  .milk-header__dfoot {
   padding-inline: 20px;
  }
 }
</style>
