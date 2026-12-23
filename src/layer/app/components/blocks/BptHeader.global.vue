<script setup>
 // Bar Pool Tables: the header (Doop NhY-Q2CgNP: "Mobile header", "Site
 // header", "Menu row", frame "Menu open · phone").
 //
 // Under 900px: a 68px night-felt bar with the logo, a brass-outlined Call
 // pill and the menu button. The menu is a full-screen dialog on the same
 // felt: its own bar (logo, close), the pages as big rows (the page you're on
 // in brass, underlined), the small links, then Ask Randy and Call Randy
 // pinned at the bottom. It's sent to <body>, so nothing a page does to a
 // block (motion's transforms) can move it off the screen. Tab stays inside
 // it, Escape and the close button shut it and hand focus back to the menu
 // button, the page under it doesn't scroll, and following a link shuts it.
 //
 // From 900px: an 88px bar with the pages in a row (the current one brass with
 // a 3px underline), the phone number and one brass Ask Randy button. The bar
 // runs a little wider than the page's measure so all of it fits; the number
 // folds to its icon under 1280px and leaves under 1100px.
 //
 // Motion: the menu's felt wipes down from the bar and its rows, small links
 // and buttons rise one after another; the menu button's two lines cross into
 // the close button's X (and back as it shuts); from 900px a brass line
 // slides in under a page's name under the pointer or the keyboard. All of it
 // is CSS on the menu's own state, so focus moves exactly as before, and
 // none of it runs for a visitor who asked for less motion.
 //
 // The cart (utils/bpt-cart.js): a drawn cart in the bar, with a brass count
 // once something is in it (it lands like a stamp each time it changes). It
 // is a link to the cart page, and stays one without script; with script it
 // opens the drawer instead: night felt sliding in from the right over a
 // dimmed page, sent to <body> like the menu. The drawer lists the lines
 // (each can be removed), what the set prices come to, a note, a brass
 // button on to the cart page and a quiet link that shuts it. It also opens
 // when something is added (the window's bpt:cart:open). While it's open Tab
 // stays in it, Escape shuts it, the page doesn't scroll and everything else
 // on the page is inert; shutting it hands focus back to where it was. On
 // the cart page itself the button is just the link, and nothing opens.
 //
 // On the canvas it's the bar alone (the cart button with a sample count): nothing sticks and the menu never opens.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const route = useRoute();
 const site = useTimbrrSite();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();

 const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z';

 // ── Links ──
 const tidy = (value) => {
  const path = String(value ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
  return path || '/';
 };
 const here = computed(() => tidy(route.path));
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, newTab) } };
 }
 // A page is current on itself and on the pages under it: Tables for sale
 // stays lit on a table's own page (/tables/042524d). Home never is.
 function current(to) {
  const raw = String(to ?? '').trim();
  if (!/^\/(?![/\\])/.test(raw)) return false;
  const path = tidy(raw);
  return path !== '/' && (here.value === path || here.value.startsWith(`${path}/`));
 }

 const name = computed(() => site?.value?.name || 'Bar Pool Tables');
 const hasLogo = computed(() => Boolean(safeSrc(props.data.logo?.src)));
 const home = computed(() => linkTo(props.data.logo_to || '/', props.data.logo_to_new_tab));
 const tel = computed(() => safeHref(props.data.phone_to));
 const ask = computed(() => linkTo(props.data.ask_to, props.data.ask_to_new_tab));

 // The rows to draw, each by its place in the data. On the canvas every one
 // stays, so an emptied label can be typed into.
 const rows = (list) => (list ?? []).flatMap((item, index) => (canvas || hasWords(item?.label) ? [{ item, index, link: linkTo(item.to, item.to_new_tab), on: current(item.to) }] : []));
 const pages = computed(() => rows(props.data.nav));
 const extras = computed(() => rows(props.data.extra));

 // ── The cart ──
 const cart = bptCartUse();
 const cartHref = computed(() => safeHref(props.data.cart_to));
 const cartLink = computed(() => linkTo(props.data.cart_to, props.data.cart_to_new_tab));
 const emptyLink = computed(() => linkTo(props.data.drawer_empty_to, props.data.drawer_empty_to_new_tab));
 const hasCart = computed(() => Boolean(cartHref.value) && hasWords(props.data.cart_label));
 const onCartPage = computed(() => /^\/(?![/\\])/.test(cartHref.value ?? '') && here.value === tidy(cartHref.value));
 // The server and the first draw in the browser know no cart; the canvas shows a sample count.
 const count = computed(() => (canvas ? 2 : cart.ready ? cart.count : 0));
 const lines = computed(() => (cart.ready ? cart.lines : []));
 const sum = computed(() => (cart.ready && cart.subtotal > 0 ? bptCartMoney(cart.subtotal) : ''));
 const cartName = computed(() => `${props.data.cart_label}, ${count.value ? `${count.value} ${count.value === 1 ? 'item' : 'items'}` : 'empty'}`);
 const linePrice = (line) => line.priceText || (Number.isFinite(line.price) && line.priceMode === 'set' ? bptCartMoney(line.price) : '');
 const lineHref = (line) => safeHref(line.to);
 const thumbSrc = (line) => safeSrc(line.thumb?.src);

 const cartOpen = ref(false);
 const drawer = ref(null);
 const drawerClose = ref(null);
 let cameFrom = null;
 let hushed = [];
 // Everything on the page but the drawer stops taking the pointer, the
 // keyboard and screen readers; only what this set inert is given back.
 function hush() {
  if (!drawer.value) return;
  hushed = [...document.body.children].filter((el) => el !== drawer.value && !el.contains(drawer.value) && !el.inert && !['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(el.tagName));
  hushed.forEach((el) => (el.inert = true));
 }
 function unhush() {
  hushed.forEach((el) => (el.inert = false));
  hushed = [];
 }
 function openCart() {
  if (canvas || cartOpen.value || onCartPage.value) return;
  cameFrom = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (open.value) {
   open.value = false;
   cameFrom = menuButton.value;
  }
  cartOpen.value = true;
  nextTick(() => {
   hush();
   drawerClose.value?.focus();
  });
 }
 function closeCart(refocus = true) {
  if (!cartOpen.value) return;
  cartOpen.value = false;
  unhush();
  const back = cameFrom;
  cameFrom = null;
  if (refocus) nextTick(() => (back?.isConnected && back.getClientRects().length ? back : elOf(cartButton.value))?.focus?.());
 }
 const cartButton = ref(null);
 // The button is a link: a plain click opens the drawer, anything else (a
 // new tab, the cart page itself, no script) follows it.
 function cartClick(event) {
  if (canvas) return event.preventDefault();
  if (onCartPage.value || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openCart();
 }
 const onCartOpen = () => openCart();

 // ── The menu ──
 const open = ref(false);
 const menuButton = ref(null);
 const panel = ref(null);
 const closeButton = ref(null);
 let wide = null;

 const focusables = (el) => (el ? [...el.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((node) => node.offsetParent !== null || node === document.activeElement) : []);

 function openMenu() {
  if (canvas) return;
  open.value = true;
  nextTick(() => closeButton.value?.focus());
 }
 function close(refocus = true) {
  if (!open.value) return;
  open.value = false;
  if (refocus) nextTick(() => menuButton.value?.focus());
 }
 // Tab and Shift+Tab go round the menu; Escape shuts it.
 function onKey(event) {
  if (!open.value && !cartOpen.value) return;
  if (event.key === 'Escape') {
   event.preventDefault();
   if (cartOpen.value) closeCart();
   else close();
   return;
  }
  if (event.key !== 'Tab') return;
  const list = focusables(cartOpen.value ? drawer.value : panel.value);
  if (!list.length) return;
  const at = list.indexOf(document.activeElement);
  event.preventDefault();
  if (at === -1) list[event.shiftKey ? list.length - 1 : 0].focus();
  else list[(at + (event.shiftKey ? -1 : 1) + list.length) % list.length].focus();
 }
 // Turned to a wide screen with the menu open: the bar holds the pages now.
 const onWide = (event) => event.matches && close(false);
 // The bar's own cart link is a NuxtLink or an anchor: its element either way.
 const elOf = (target) => target?.$el ?? target ?? null;

 onMounted(() => {
  if (canvas) return;
  document.addEventListener('keydown', onKey);
  window.addEventListener('bpt:cart:open', onCartOpen);
  wide = window.matchMedia('(min-width: 900px)');
  wide.addEventListener?.('change', onWide);
 });
 onBeforeUnmount(() => {
  if (typeof document === 'undefined') return;
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('bpt:cart:open', onCartOpen);
  wide?.removeEventListener?.('change', onWide);
  unhush();
  if (open.value || cartOpen.value) document.documentElement.style.removeProperty('overflow');
 });
 // The page under an open menu stays still.
 watch([open, cartOpen], ([menuIs, cartIs]) => {
  if (typeof document === 'undefined') return;
  if (menuIs || cartIs) document.documentElement.style.overflow = 'hidden';
  else document.documentElement.style.removeProperty('overflow');
 });
 // Following a link shuts it; focus goes with the new page.
 watch(
  () => route.fullPath,
  () => {
   close(false);
   closeCart(false);
  },
 );
</script>

<template>
 <BptKitBlock tag="header" tone="felt" pad="none" class="bpt-hd" :class="{ 'bpt-hd--sticky': data.sticky && !canvas, 'bpt-hd--canvas': canvas }">
  <div class="bpt-hd-bar">
   <component :is="home.is" v-bind="home.attrs" class="bpt-hd-logo" :aria-label="`${name}, home`">
    <TbImage v-if="hasLogo" :image="data.logo" field="logo" ratio="auto" eager sizes="220px" />
    <span v-else class="bpt-hd-word">{{ name }}</span>
   </component>

   <nav v-if="pages.length" class="bpt-hd-nav" aria-label="Site pages">
    <component :is="row.link.is" v-for="row in pages" :key="row.index" v-bind="row.link.attrs" class="bpt-hd-link" :class="{ 'bpt-hd-link--on': row.on }" :aria-current="row.on ? 'page' : undefined">
     <TbText :data="data" :field="`nav.${row.index}.label`" />
    </component>
   </nav>

   <div class="bpt-hd-r">
    <a v-if="tel && shows('phone_number', data.phone_number)" :href="tel" class="bpt-hd-tel">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="PHONE" /></svg>
     <TbText :data="data" field="phone_number" class="bpt-hd-tel-n" />
    </a>
    <a v-if="hasCart" ref="cartButton" :href="cartHref" class="bpt-hd-cart" :aria-label="cartName" :aria-haspopup="canvas || onCartPage ? undefined : 'dialog'" @click="cartClick">
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h2.6l2.3 10.6a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.2L20.5 7.5H5.9" /><circle cx="9.5" cy="19.6" r="1.3" /><circle cx="17" cy="19.6" r="1.3" /></svg>
     <span v-if="count" :key="count" class="bpt-hd-count" aria-hidden="true">{{ count > 99 ? '99+' : count }}</span>
    </a>
    <component :is="ask.is" v-if="shows('ask_label', data.ask_label)" v-bind="ask.attrs" class="bpt-btn bpt-btn--brass bpt-hd-ask">
     <TbText :data="data" field="ask_label" />
    </component>
    <a v-if="tel && shows('phone_label', data.phone_label)" :href="tel" class="bpt-hd-call">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="PHONE" /></svg>
     <TbText :data="data" field="phone_label" />
    </a>
    <button ref="menuButton" type="button" class="bpt-hd-menu bpt-hd-burger" :class="{ 'bpt-hd-menu--x': open }" aria-label="Menu" aria-haspopup="dialog" :aria-expanded="open ? 'true' : 'false'" :aria-controls="`${uid}-menu`" @click="openMenu">
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="bpt-hd-l1" d="M4 8h16" /><path class="bpt-hd-l2" d="M4 16h16" /></svg>
    </button>
   </div>
  </div>

  <!-- The phone menu: never on the canvas, and only once the page is in the browser. -->
  <ClientOnly v-if="!canvas">
   <Teleport to="body">
    <Transition name="bpt-hd-ov">
     <div v-if="open" :id="`${uid}-menu`" ref="panel" class="bpt bpt-felt bpt-hd-ov" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="bpt-hd-ov-bar">
       <component :is="home.is" v-bind="home.attrs" class="bpt-hd-logo" :aria-label="`${name}, home`" @click="close(false)">
        <TbImage v-if="hasLogo" :image="data.logo" ratio="auto" eager sizes="220px" />
        <span v-else class="bpt-hd-word">{{ name }}</span>
       </component>
       <button ref="closeButton" type="button" class="bpt-hd-menu bpt-hd-menu--x bpt-hd-close" aria-label="Close menu" @click="close()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="bpt-hd-l1" d="M4 8h16" /><path class="bpt-hd-l2" d="M4 16h16" /></svg>
       </button>
      </div>

      <div class="bpt-hd-ov-scroll">
       <nav v-if="pages.length" class="bpt-hd-ov-nav" aria-label="Site pages">
        <component :is="row.link.is" v-for="(row, at) in pages" :key="row.index" v-bind="row.link.attrs" class="bpt-hd-row bpt-hd-in" :class="{ 'bpt-hd-row--on': row.on }" :style="{ '--i': at }" :aria-current="row.on ? 'page' : undefined" @click="close(false)">
         <span class="bpt-hd-row-l"><span class="bpt-hd-row-t">{{ row.item.label }}</span></span>
         <span v-if="hasWords(row.item.desc)" class="bpt-hd-row-tag">{{ row.item.desc }}</span>
        </component>
       </nav>
       <p v-if="extras.length" class="bpt-hd-ov-extra bpt-hd-in" :style="{ '--i': pages.length }">
        <template v-for="(row, at) in extras" :key="row.index">
         <span v-if="at" aria-hidden="true">·</span>
         <component :is="row.link.is" v-bind="row.link.attrs" @click="close(false)">{{ row.item.label }}</component>
        </template>
       </p>
      </div>

      <div class="bpt-hd-ov-foot bpt-hd-in" :style="{ '--i': pages.length + 1 }">
       <component :is="ask.is" v-if="hasWords(data.ask_label)" v-bind="ask.attrs" class="bpt-btn bpt-btn--brass bpt-btn--wide" @click="close(false)">{{ data.ask_label }}</component>
       <a v-if="tel && hasWords(data.phone_label)" :href="tel" class="bpt-btn bpt-btn--ghost bpt-btn--wide">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="PHONE" /></svg>
        {{ data.phone_label }}
       </a>
      </div>
     </div>
    </Transition>
   </Teleport>

   <!-- The cart drawer -->
   <Teleport to="body">
    <Transition name="bpt-hd-dr" :duration="{ enter: 650, leave: 320 }">
     <div v-if="cartOpen" ref="drawer" class="bpt-hd-dr">
      <div class="bpt-hd-dr-dim" @click="closeCart()"></div>
      <aside class="bpt bpt-felt bpt-hd-dr-panel" role="dialog" aria-modal="true" :aria-labelledby="`${uid}-cart`">
       <div class="bpt-hd-dr-bar">
        <h2 :id="`${uid}-cart`" class="bpt-h3 bpt-hd-dr-title">
         {{ data.drawer_title || data.cart_label }}
         <span v-if="lines.length" class="bpt-hd-dr-n">{{ cart.count }}</span>
        </h2>
        <button ref="drawerClose" type="button" class="bpt-hd-menu bpt-hd-menu--x" aria-label="Close cart" @click="closeCart()">
         <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="bpt-hd-l1" d="M4 8h16" /><path class="bpt-hd-l2" d="M4 16h16" /></svg>
        </button>
       </div>

       <div class="bpt-hd-dr-scroll">
        <ul v-if="lines.length" class="bpt-hd-dr-lines" role="list">
         <li v-for="(line, at) in lines" :key="line.key" class="bpt-hd-dr-line bpt-hd-in" :style="{ '--i': Math.min(at, 6) }">
          <span class="bpt-hd-dr-thumb" :class="{ 'bpt-hd-dr-thumb--none': !thumbSrc(line) }">
           <img v-if="thumbSrc(line)" :src="thumbSrc(line)" :alt="line.thumb.alt || ''" width="72" height="54" loading="lazy" decoding="async" />
           <span v-else class="bpt-sights" aria-hidden="true"><i></i></span>
          </span>
          <span class="bpt-hd-dr-words">
           <component :is="lineHref(line) ? 'a' : 'span'" :href="lineHref(line)" class="bpt-hd-dr-name" @click="closeCart(false)">{{ line.name }}</component>
           <span v-if="hasWords(line.detail)" class="bpt-hd-dr-detail">{{ line.detail }}</span>
           <button type="button" class="bpt-hd-dr-rm" :aria-label="`Remove ${line.name}`" @click="bptCartRemove(line.key)">Remove</button>
          </span>
          <span v-if="linePrice(line)" class="bpt-hd-dr-price" :class="{ 'bpt-hd-dr-price--quiet': line.priceMode !== 'set' }">{{ linePrice(line) }}</span>
         </li>
        </ul>
        <div v-else class="bpt-hd-dr-empty bpt-hd-in">
         <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
         <p v-if="hasWords(data.drawer_empty)" class="bpt-hd-dr-none">{{ data.drawer_empty }}</p>
         <component :is="emptyLink.is" v-if="hasWords(data.drawer_empty_link)" v-bind="emptyLink.attrs" class="bpt-more" @click="closeCart(false)">{{ data.drawer_empty_link }}</component>
        </div>
       </div>

       <div class="bpt-hd-dr-foot bpt-hd-in" :style="{ '--i': Math.min(lines.length, 6) + 1 }">
        <template v-if="lines.length">
         <p v-if="sum" class="bpt-hd-dr-sum">
          <span class="bpt-meta">{{ data.drawer_total }}</span>
          <span class="bpt-hd-dr-total">{{ sum }}</span>
         </p>
         <p v-if="hasWords(data.drawer_note)" class="bpt-hd-dr-note">{{ data.drawer_note }}</p>
         <component :is="cartLink.is" v-if="hasWords(data.drawer_button)" v-bind="cartLink.attrs" class="bpt-btn bpt-btn--brass bpt-btn--wide" @click="closeCart(false)">{{ data.drawer_button }}</component>
        </template>
        <button v-if="hasWords(data.drawer_continue)" type="button" class="bpt-hd-dr-keep" @click="closeCart()">{{ data.drawer_continue }}</button>
       </div>
      </aside>
     </div>
    </Transition>
   </Teleport>
  </ClientOnly>
 </BptKitBlock>
</template>

<style>
 .bpt-hd {
  position: relative;
  z-index: 50;
  /* Wider than the page's measure from 900px, so the pages, the number and
     the button share one line. */
  --bpt-hd-max: max(var(--site-max), 1240px);
 }

 .bpt-k.bpt-hd--sticky {
  position: sticky;
  top: 0;
 }

 .bpt-hd a,
 .bpt-hd-ov a {
  text-decoration: none;
 }

 /* ── The bar (phones) ── */
 .bpt-hd-bar,
 .bpt-hd-ov-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 68px;
  padding: 0 12px 0 var(--bpt-gutter);
 }

 .bpt-hd-logo {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  min-width: 0;
  min-height: 44px;
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-logo .tb-image {
  width: auto;
  height: 46px;
  max-width: 100%;
  border-radius: 0;
  object-fit: contain;
  background: none;
 }

 .bpt-hd-word {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.1;
  letter-spacing: -0.01em;
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-nav,
 .bpt-hd-tel,
 .bpt-hd .bpt-hd-ask {
  display: none;
 }

 .bpt-hd-r {
  display: flex;
  align-items: center;
  gap: 4px;
 }

 .bpt-hd-call {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 16px;
  border: 1.5px solid var(--bpt-brass);
  border-radius: 999px;
  color: var(--bpt-brass);
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  line-height: 1;
  white-space: nowrap;
 }

 .bpt-hd-menu {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 48px;
  height: 48px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--bpt-r-control);
  background: none;
  color: var(--bpt-felt-ink);
  cursor: pointer;
 }

 /* The cart: a drawn cart, 44px to the thumb, its count in brass on the
    corner. On phones it sits between the Call pill and the menu button. */
 .bpt-hd-cart {
  position: relative;
  order: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: var(--bpt-r-control);
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-burger {
  order: 2;
 }

 .bpt-hd-count {
  position: absolute;
  top: 2px;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--bpt-brass);
  color: var(--bpt-brass-ink);
  box-shadow: 0 0 0 2px var(--bpt-felt);
  font-weight: 800;
  font-size: calc(11 * var(--bpt-u));
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1;
 }

 .bpt-hd-call,
 .bpt-hd-cart,
 .bpt-hd-link,
 .bpt-hd-tel,
 .bpt-hd-row,
 .bpt-hd-ov-extra a,
 .bpt-hd-dr-name,
 .bpt-hd-dr-rm,
 .bpt-hd-dr-keep {
  transition: color 0.15s ease;
 }

 /* The menu button's two lines cross into an X while the menu is open. */
 .bpt-hd-l1,
 .bpt-hd-l2 {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-hd-menu--x .bpt-hd-l1 {
  transform: translateY(4px) rotate(45deg);
 }

 .bpt-hd-menu--x .bpt-hd-l2 {
  transform: translateY(-4px) rotate(-45deg);
 }

 /* ── The menu ── */
 .bpt-hd-ov {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  background: var(--bpt-felt);
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-ov-bar {
  flex: none;
 }

 .bpt-hd-ov-scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-hd-ov-nav {
  flex: 1 0 auto;
  display: grid;
  grid-auto-rows: 1fr;
 }

 .bpt-hd-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 64px;
  padding: 8px var(--bpt-gutter);
  border-bottom: 1px solid var(--bpt-felt-line);
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-row-l {
  flex: 1;
  min-width: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  line-height: 1.1;
  letter-spacing: -0.02em;
 }

 .bpt-hd-row-t {
  display: inline-block;
  padding-bottom: 5px;
  border-bottom: 2px solid transparent;
 }

 .bpt-hd-row-tag {
  color: var(--bpt-brass);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.3;
  white-space: nowrap;
 }

 .bpt-hd-row--on {
  color: var(--bpt-brass);
 }

 .bpt-hd-row--on .bpt-hd-row-t {
  border-bottom-color: var(--bpt-brass);
 }

 /* The focus ring sits inside a row: the list's edge would clip it. */
 .bpt-hd-ov a.bpt-hd-row:focus-visible {
  outline-offset: -3px;
 }

 .bpt-hd-ov-extra {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 10px;
  margin: 0;
  padding: 4px var(--bpt-gutter) 0;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.3;
  color: var(--bpt-felt-muted);
 }

 .bpt-hd-ov-extra a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--bpt-felt-ink);
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .bpt-hd-ov-foot {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px var(--bpt-gutter) calc(28px + env(safe-area-inset-bottom, 0px));
 }

 /* ── The cart drawer ── */
 .bpt-hd-dr {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
 }

 .bpt-hd-dr a {
  text-decoration: none;
 }

 .bpt-hd-dr-dim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--site-dark) 62%, transparent);
 }

 .bpt-hd-dr-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 460px);
  height: 100dvh;
  color: var(--bpt-felt-ink);
  box-shadow: -24px 0 48px -24px color-mix(in srgb, var(--bpt-brass-ink) 60%, transparent);
 }

 .bpt-hd-dr-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 68px;
  padding: 0 12px 0 var(--bpt-gutter);
  border-bottom: 1px solid var(--bpt-felt-line);
 }

 .bpt-hd-dr .bpt-hd-dr-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--bpt-t-xl);
 }

 .bpt-hd-dr-n {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--bpt-brass);
  color: var(--bpt-brass-ink);
  font-family: var(--site-font-body);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0;
  line-height: 1;
 }

 .bpt-hd-dr-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
 }

 .bpt-hd-dr-lines {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-hd-dr-line {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px var(--bpt-gutter);
  border-bottom: 1px solid var(--bpt-felt-line);
 }

 /* A small print in its mat. */
 .bpt-hd-dr-thumb {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 62px;
  padding: 4px;
  border: 1px solid var(--bpt-felt-line);
  border-radius: calc(var(--bpt-r-thumb) + 4px);
  background: var(--bpt-felt-raised);
 }

 .bpt-hd-dr-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: var(--bpt-r-thumb);
 }

 .bpt-hd-dr-words {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
 }

 .bpt-hd-dr-name {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--bpt-felt-ink);
  overflow-wrap: anywhere;
 }

 .bpt-hd-dr-detail {
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.4;
  color: var(--bpt-felt-muted);
 }

 /* Remove and the close link: quiet words, a thumb's height to press. */
 .bpt-hd-dr-rm,
 .bpt-hd-dr-keep {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--bpt-felt-muted);
  font: inherit;
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
 }

 .bpt-hd-dr-rm {
  margin-bottom: -12px;
 }

 .bpt-hd-dr-price {
  flex: none;
  max-width: 40%;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  font-variant-numeric: lining-nums;
  line-height: 1.2;
  text-align: right;
  color: var(--bpt-brass);
 }

 .bpt-hd-dr-price--quiet {
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1.6;
  color: var(--bpt-felt-muted);
 }

 .bpt-hd-dr-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 40px var(--bpt-gutter);
 }

 .bpt-hd-dr-none {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.2;
  color: var(--bpt-felt-ink);
 }

 .bpt-hd-dr-foot {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 18px var(--bpt-gutter) calc(16px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--bpt-felt-line);
 }

 .bpt-hd-dr-sum {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  margin: 0;
 }

 .bpt-hd-dr-total {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-2xl);
  font-variant-numeric: lining-nums;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--bpt-brass);
 }

 .bpt-hd-dr-note {
  margin: 0 0 4px;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.5;
  color: var(--bpt-felt-muted);
 }

 .bpt-hd-dr-keep {
  align-self: center;
 }

 /* Opening: the felt slides in from the right as the page dims. */
 .bpt-hd-dr-enter-active .bpt-hd-dr-panel {
  transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-hd-dr-leave-active .bpt-hd-dr-panel {
  transition: transform 0.3s ease;
 }

 .bpt-hd-dr-enter-active .bpt-hd-dr-dim,
 .bpt-hd-dr-leave-active .bpt-hd-dr-dim {
  transition: opacity 0.3s ease;
 }

 .bpt-hd-dr-enter-from .bpt-hd-dr-panel,
 .bpt-hd-dr-leave-to .bpt-hd-dr-panel {
  transform: translateX(100%);
 }

 .bpt-hd-dr-enter-from .bpt-hd-dr-dim,
 .bpt-hd-dr-leave-to .bpt-hd-dr-dim {
  opacity: 0;
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-hd-dr .bpt-hd-in {
   animation: bpt-hd-in 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 70ms + 220ms) backwards;
  }

  /* The count lands like a stamp each time it changes. */
  .bpt-hd-count {
   animation: bpt-hd-count 0.6s cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
  }
 }

 @keyframes bpt-hd-count {
  from {
   opacity: 0;
   transform: scale(0.4) rotate(-14deg);
  }
 }

 /* Opening: the felt wipes down from the bar. Shutting: it lifts away. */
 .bpt-hd-ov-enter-active {
  transition: clip-path 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 .bpt-hd-ov-enter-from {
  clip-path: inset(0 0 calc(100% - 68px) 0);
 }

 .bpt-hd-ov-enter-to {
  clip-path: inset(0);
 }

 .bpt-hd-ov-leave-active {
  transition:
   opacity 0.25s ease,
   transform 0.25s ease;
 }

 .bpt-hd-ov-leave-to {
  opacity: 0;
  transform: translateY(-12px);
 }

 @media (prefers-reduced-motion: no-preference) {
  /* The rows, the small links and the buttons rise one after another. */
  .bpt-hd-ov .bpt-hd-in {
   animation: bpt-hd-in 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i, 0) * 70ms + 180ms) backwards;
  }

  /* The close button arrives as the menu button's lines, crossing. */
  .bpt-hd-close .bpt-hd-l1 {
   animation: bpt-hd-x1 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
  }

  .bpt-hd-close .bpt-hd-l2 {
   animation: bpt-hd-x2 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
  }
 }

 @keyframes bpt-hd-in {
  from {
   opacity: 0;
   transform: translateY(18px);
  }
 }

 @keyframes bpt-hd-x1 {
  from {
   transform: none;
  }
 }

 @keyframes bpt-hd-x2 {
  from {
   transform: none;
  }
 }

 @media (hover: hover) {
  .bpt-hd-cart:hover,
  .bpt-hd-dr-name[href]:hover,
  .bpt-hd-dr-rm:hover,
  .bpt-hd-dr-keep:hover,
  .bpt-hd-link:hover,
  .bpt-hd-tel:hover,
  .bpt-hd-row:hover,
  .bpt-hd-ov-extra a:hover {
   color: var(--bpt-brass);
  }

  .bpt-hd-call:hover {
   background: color-mix(in srgb, var(--bpt-brass) 14%, transparent);
  }
 }

 /* ── From 900px: the pages in the bar ── */
 @media (min-width: 900px) {
  .bpt-hd-bar {
   justify-content: flex-start;
   gap: 16px;
   width: min(100% - 2 * var(--bpt-gutter), var(--bpt-hd-max));
   height: 88px;
   margin-inline: auto;
   padding: 0;
  }

  .bpt-hd-bar .bpt-hd-logo {
   flex: none;
  }

  .bpt-hd-bar .bpt-hd-logo .tb-image {
   height: 48px;
   max-width: none;
  }

  /* Each link carries 6px of its gap as padding, so its focus ring clears the
     words; the row starts 6px early to keep the first word on its line. */
  .bpt-hd-nav {
   display: flex;
   align-items: stretch;
   gap: 0;
   height: 100%;
   margin: 0 auto 0 -6px;
  }

  .bpt-hd-link {
   position: relative;
   display: flex;
   align-items: center;
   padding: 0 6px;
   color: var(--bpt-felt-ink);
   font-weight: 700;
   font-size: calc(14 * var(--bpt-u));
   white-space: nowrap;
  }

  .bpt-hd-link--on {
   color: var(--bpt-brass);
  }

  /* 3px of brass under a page's words, on the bar's bottom edge: there for
     the current page, sliding in from the left under the pointer or the
     keyboard for the rest. */
  .bpt-hd-link::after {
   content: '';
   position: absolute;
   inset: auto 6px 0;
   height: 3px;
   background: var(--bpt-brass);
   transform: scaleX(0);
   transform-origin: left center;
   transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .bpt-hd-link--on::after,
  .bpt-hd-link:focus-visible::after {
   transform: none;
  }

  @media (hover: hover) {
   .bpt-hd-link:hover::after {
    transform: none;
   }
  }

  /* The ring stays inside the bar: its top edge is the screen's. */
  .bpt-hd a.bpt-hd-link:focus-visible {
   outline-offset: -4px;
  }

  .bpt-hd-r {
   gap: 14px;
  }

  .bpt-hd .bpt-hd-ask {
   display: inline-flex;
   min-height: 48px;
   padding: 0 16px;
   font-weight: 800;
   font-size: var(--bpt-t-sm);
  }

  .bpt-hd-call,
  .bpt-hd-burger {
   display: none;
  }

  /* After the number, before Ask Randy: its place in the markup. */
  .bpt-hd-cart {
   order: 0;
   width: 48px;
   height: 48px;
  }

  .bpt-hd-count {
   top: 4px;
   right: 2px;
  }
 }

 @media (min-width: 1100px) {
  .bpt-hd-bar {
   gap: 28px;
  }

  .bpt-hd-bar .bpt-hd-logo .tb-image {
   height: 58px;
  }

  .bpt-hd-nav {
   gap: 4px;
  }

  .bpt-hd-link {
   font-size: var(--bpt-t-sm);
  }

  .bpt-hd .bpt-hd-ask {
   padding: 0 22px;
  }

  /* The number as its icon, until there's room for the digits. */
  .bpt-hd-tel {
   position: relative;
   display: inline-flex;
   align-items: center;
   justify-content: center;
   gap: 8px;
   min-width: 44px;
   min-height: 44px;
   color: var(--bpt-felt-ink);
   font-weight: 800;
   font-size: var(--bpt-t-sm);
   white-space: nowrap;
  }

  .bpt-hd-tel svg {
   flex: none;
   color: var(--bpt-brass);
  }
 }

 @media (min-width: 1100px) and (max-width: 1279.98px) {
  .bpt-hd-tel svg {
   width: 20px;
   height: 20px;
  }

  .bpt-hd-tel-n {
   position: absolute;
   width: 1px;
   height: 1px;
   overflow: hidden;
   clip-path: inset(50%);
   white-space: nowrap;
  }
 }

 @media (min-width: 1280px) {
  .bpt-hd-bar {
   gap: 32px;
  }

  .bpt-hd-nav {
   gap: 12px;
  }

  .bpt-hd-r {
   gap: 22px;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .bpt-hd-call,
  .bpt-hd-link,
  .bpt-hd-tel,
  .bpt-hd-row,
  .bpt-hd-ov-extra a,
  .bpt-hd-cart,
  .bpt-hd-dr-name,
  .bpt-hd-dr-rm,
  .bpt-hd-dr-keep,
  .bpt-hd-dr-enter-active .bpt-hd-dr-panel,
  .bpt-hd-dr-leave-active .bpt-hd-dr-panel,
  .bpt-hd-dr-enter-active .bpt-hd-dr-dim,
  .bpt-hd-dr-leave-active .bpt-hd-dr-dim,
  .bpt-hd-l1,
  .bpt-hd-l2,
  .bpt-hd-link::after,
  .bpt-hd-ov-enter-active,
  .bpt-hd-ov-leave-active {
   transition: none;
  }

  .bpt-hd-ov-enter-from {
   clip-path: none;
  }

  .bpt-hd-ov-leave-to {
   transform: none;
  }
 }
</style>
