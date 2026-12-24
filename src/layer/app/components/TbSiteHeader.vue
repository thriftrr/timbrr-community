<script setup>
 // The site's header, the one component that draws one (docs/README.md §
 // Header and footer; the data is headerSchema in schema/frames.js). Three
 // rows, an announcement, small utility links and the bar, in three layouts:
 // the logo left beside the menu, the logo centered over it, or the logo and
 // a button with the whole menu behind a Menu toggle.
 //
 // `site.frame.header` says what to draw: `false` draws nothing, an object is
 // a header from the Library, in the old shape or the new (headerData), and
 // null or missing turns the site's own menu and button into header data, so
 // there's only this one way through. The studio's canvas draws it over the
 // page in Render view, a published page (pages/[...slug].vue) draws it the
 // same way, and on the Library's stage (TbFrameStage) it runs live.
 //
 // A menu item opens by hover, focus or click. Hover and focus open it
 // loosely and it goes when they leave; a click pins it, and a second click,
 // Escape or a click elsewhere shuts it. That split is what stops a click
 // from shutting the menu its own hover or focus just opened. On a phone the
 // menu is one <details> with one nested <details> per item, so it opens
 // with no script at all.
 //
 // The header itself is `.tb-site-header`, so a theme's rules keep reaching
 // what they always did. The shell around it is the one root element: it's
 // what sticks. A see-through header was removed (FB-137): a stored
 // `transparent` is dropped by headerSchema and the header draws solid.
 import { NuxtLink } from '#components';
 import { megaColumns, paletteVar, socialLinks, telHref } from '../../schema/frame-render.js';
 import { frameParsers, loadFrameParsers } from '../utils/frame-parsers.js';

 const props = defineProps({
  site: { type: Object, required: true }, // { name, domain, nav: NavItem[], cta?: NavItem, details?, frame?: { header } }
  showMenu: { type: Boolean, default: false }, // open the menu, at its first item with more under it: the studio's preview of a phone menu style
 });

 const uid = useId();
 const bar = ref(null); // the header
 const sheet = ref(null); // the phone menu or the overlay, a <details>
 const live = ref(false); // true once the page's script is running
 const open = ref(null); // the index of the open menu item
 const pinned = ref(null); // the one a click opened
 const sheetOpen = ref(false);
 const hidden = ref(false); // scrolled away, with sticky set to 'up'

 const chosen = computed(() => props.site.frame?.header);
 // A published page's header comes filled by the site's server
 // (server/utils/live-blocks.js); anything else (the canvas, a draft) is
 // filled here, with the schema loaded first, and only then.
 if (!chosen.value?.filled && chosen.value !== false) await loadFrameParsers();
 const header = computed(() => {
  if (chosen.value === false) return null;
  if (chosen.value?.filled) return chosen.value;
  const parse = frameParsers();
  if (!parse) {
   loadFrameParsers();
   return null;
  }
  return parse.headerData(chosen.value && typeof chosen.value === 'object' ? chosen.value : parse.headerFromSite(props.site));
 });
 const layout = computed(() => header.value?.layout);
 // The visitor's location bar (TIM-98, components/loc/LocationBar.vue): only
 // for a site with two or more locations (a published page's site has
 // `locations` only then), and unless the header switched it off. The page
 // (composables/page.js) hands the bar's component over, so this header
 // imports none of it and a one-location site loads exactly what it did.
 const barPart = inject('timbrr-location-bar', null);
 const barComponent = computed(() => barPart?.component.value ?? null);
 const locationBar = computed(() => Boolean(barComponent.value) && header.value?.locationBar !== false && Array.isArray(props.site.locations) && props.site.locations.length > 1);
 const name = computed(() => String(props.site.name || props.site.domain || ''));
 // A wordmark: the site's name, or the words the header gives, as text.
 const wordmark = computed(() => (header.value?.mark === 'wordmark' ? header.value.wordmark.trim() || name.value : ''));
 const logo = computed(() => {
  if (wordmark.value) return null;
  // The header's own logo, else the brand's (utils/brand.js).
  const own = header.value?.logo;
  const image = safeSrc(own?.src) ? own : props.site.brand?.logo;
  const src = safeSrc(image?.src);
  if (!src) return null;
  return { src, alt: image.alt || name.value, width: image.width, height: image.height, srcset: image.width ? mediaSrcset(src, image.width) : '' };
 });

 // `at` is where the item is in the header's own menu, for the studio's stage.
 // Members on, with the header link (the studio's docs/members.md): Sign in at
 // the end of the menu, or Account once signed in (useTimbrrMemberIn).
 const memberIn = useTimbrrMemberIn();
 const memberItem = computed(() => (props.site?.members?.header ? { ...linked({ label: memberIn.value ? 'Account' : 'Sign in', to: memberIn.value ? '/account' : '/members' }), at: -1, kind: 'link', children: [], columns: [], feature: null, button: null } : null));
 const items = computed(() =>
  (header.value?.menu ?? []).map((item, at) => ({ item, at })).filter(({ item }) => named([item]).length).map(({ item, at }) => {
   const children = item.layout === 'link' ? [] : named(item.children).map(linked);
   const kind = !children.length ? 'link' : item.layout === 'mega' ? 'mega' : 'dropdown';
   // What a big menu holds beside its links (schema/frames.js, navItem).
   const feature = kind === 'mega' && item.feature ? { ...item.feature, link: linkTo(item.feature), src: safeSrc(item.feature.image?.src) } : null;
   const button = kind === 'mega' && item.button ? { ...item.button, link: linkTo(item.button) } : null;
   return { ...linked(item), at, kind, children, columns: kind === 'mega' ? megaColumns(children) : [], feature, button, here: isHere(item.to) };
  }).concat(memberItem.value ? [memberItem.value] : []),
 );
 // The header's own announcement wins. Without one, Site details' automatic
 // notice (`notice`): the soonest closure covering today or starting in the
 // next 7 days, by the date in the site's time zone when the page is drawn.
 const announce = computed(() => {
  const notice = header.value?.announce;
  if (notice?.on && notice.text.trim()) return linked(notice);
  const details = props.site.details;
  const text = header.value && details?.notice === true ? closureNotice(details.closedDays, details.timezone, new Date(), 7, details.hours) : '';
  return text ? { text, link: { is: 'span' } } : null;
 });
 // The page being looked at, for the look's `current` mark: an item whose
 // address is this path, or a page under it (/programs for /programs/yoga).
 // Home only counts on Home. A link elsewhere, or none, is never here.
 const route = useRoute();
 function isHere(to) {
  if (typeof to !== 'string' || !to.startsWith('/')) return false;
  const path = to.split(/[?#]/)[0].replace(/\/+$/, '');
  const here = route.path.replace(/\/+$/, '');
  return path === '' ? here === '' : here === path || here.startsWith(`${path}/`);
 }
 const utility = computed(() => (header.value?.utility.on ? named(header.value.utility.links).map(linked) : []));
 const primary = computed(() => button(header.value?.primary));
 const secondary = computed(() => button(header.value?.secondary));

 // Site search (TbSiteSearch): with the studio's search on, the icon is
 // /search, and in the pop-up's mode a click opens the pop-up there instead
 // (a plain link, so without script it still goes). Off, there's no icon. A
 // site with no search settings (the canvas, an older studio) links where
 // the header says.
 const finder = ref(null);
 const popup = computed(() => props.site.search?.on === true && props.site.search.opens !== 'page');
 const finding = computed(() => {
  const search = props.site.search;
  if (!search) return { link: linkTo(header.value?.icons.search ?? {}) };
  if (!search.on) return false;
  return popup.value ? { link: { is: 'a', href: '/search' }, open: openSearch } : { link: { is: NuxtLink, to: '/search' } };
 });
 function openSearch(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !finder.value) return;
  event.preventDefault();
  // From the phone menu, which shuts as it's clicked, focus comes back to its toggle.
  const from = sheet.value?.contains(event.currentTarget) ? sheet.value.querySelector('summary') : event.currentTarget;
  finder.value.open(from);
 }

 const languages = computed(() => languageList(props.site.languages));
 const phone = computed(() => String(props.site.details?.phone ?? '').trim());
 const dial = computed(() => telHref(phone.value));
 const icons = computed(() => {
  const set = header.value?.icons;
  if (!set) return [];
  return [
   set.search.on && finding.value !== false && { key: 'search', label: 'Search', ...finding.value },
   set.account.on && { key: 'account', text: 'Sign in', link: linkTo(set.account) },
   set.cart.on && { key: 'cart', label: 'Cart', link: linkTo(set.cart) },
   set.phone.on && phone.value && { key: 'phone', text: phone.value, link: linkTo({ to: dial.value }) },
   // The language switcher (the studio's docs/languages.md): one short code a
   // language, once a second one is live; the icon draws nothing before that.
   ...(set.language.on ? languages.value.map((one) => ({ key: `language-${one.code}`, text: one.label, lang: one.code, current: one.current, link: { is: 'a', href: one.href } })) : []),
  ].filter(Boolean);
 });

 // The site's social icons, from Site details, when the header's switch is on
 // (FB-122). On the bar beside the icons, and in the menu on a phone.
 const allSocials = computed(() =>
  socialLinks(props.site.details)
   .map((row) => ({ ...row, href: safeHref(row.href), ...tabAttrs(safeHref(row.href)) }))
   .filter((row) => row.href),
 );
 const socials = computed(() => (header.value?.showSocial ? allSocials.value : []));
 // In the open menu: the bar's icons when the switch is on, or the menu's
 // own (phone.extras.social) when it isn't.
 const sheetSocials = computed(() => (header.value?.showSocial || header.value?.phone.extras.social ? allSocials.value : []));
 // Phone and email from Site details, in the open menu (phone.extras.contact).
 const contact = computed(() => {
  if (!header.value?.phone.extras.contact) return [];
  const email = String(props.site.details?.email ?? '').trim();
  return [
   phone.value && { key: 'phone', text: phone.value, link: dial.value ? { is: 'a', href: dial.value } : { is: 'span' } },
   /^[^\s@]+@[^\s@]+$/.test(email) && { key: 'email', text: email, link: { is: 'a', href: `mailto:${email}` } },
  ].filter(Boolean);
 });
 const buttonTop = computed(() => header.value?.phone.buttonAt === 'top' && layout.value !== 'button');

 // The look's palette colors and font (FB-123). Any color chosen turns the bar
 // into a custom one: what's left unchosen keeps what `background` gives.
 // Everything is a var() of a Branding key, so it follows Branding, and the
 // header's own --tb-* names never refer to themselves.
 const PRESET = { light: ['var(--site-bg)', 'var(--site-heading)'], brand: ['var(--site-accent)', 'var(--site-accent-ink)'], dark: ['var(--site-dark)', 'var(--site-dark-ink)'] };
 const palette = computed(() => {
  const look = header.value?.look;
  const colors = look?.colors ?? {};
  const [presetBg, presetInk] = PRESET[look?.background] ?? PRESET.light;
  const bg = paletteVar(colors.bg);
  const ink = paletteVar(colors.ink);
  const button = paletteVar(colors.button);
  const style = {};
  if (bg || ink) {
   style['--tb-look-bg'] = bg || presetBg;
   style['--tb-look-ink'] = ink || presetInk;
  }
  if (button) {
   style['--tb-btn-bg'] = button;
   style['--tb-btn-ink'] = paletteVar(colors.buttonInk) || 'var(--site-accent-ink)';
  }
  // A logo height in px (look.logoPx): the phone's falls back to the wide one.
  const px = look?.logoPx ?? {};
  if (px.desk || px.phone) {
   style['--tb-logo-h'] = `${px.desk ?? px.phone}px`;
   style['--tb-logo-h-phone'] = `${px.phone ?? px.desk}px`;
  }
  return { style, custom: Boolean(bg || ink), button: Boolean(button), font: look?.font ?? '', logoPx: Boolean(px.desk || px.phone) };
 });

 // What stays on the bar on a phone. The button layout always has its button
 // up there, so only the other two pin.
 const pins = computed(() => {
  const wanted = header.value?.phone.pins;
  if (!wanted) return {};
  return {
   phone: wanted.phone && dial.value ? linkTo({ to: dial.value }) : null,
   cart: wanted.cart ? linkTo(header.value.icons.cart) : null,
   button: wanted.button && layout.value !== 'button' ? primary.value : null,
  };
 });
 const anyPin = computed(() => Boolean(pins.value.phone || pins.value.cart || pins.value.button));

 // Icons have no place of their own on a phone's bar, so what isn't pinned
 // there goes in the menu with the utility links.
 const menuIcons = computed(() => icons.value.filter((icon) => !pins.value[icon.key]));
 const hasMenu = computed(() => Boolean(items.value.length || contact.value.length || utility.value.length || secondary.value || menuIcons.value.length || (primary.value && layout.value !== 'button')));

 // Too much for the bar: it gives way to the phone menu sooner. The sum is
 // the studio's nudge about a crowded bar.
 const crowded = computed(() => {
  if (layout.value !== 'left') return false;
  const words = [...items.value.map((item) => item.label), primary.value?.label ?? '', secondary.value?.label ?? ''];
  return words.join('').length + icons.value.length * 4 > 70;
 });

 const away = computed(() => header.value?.sticky === 'up' && hidden.value && open.value === null && !sheetOpen.value);
 const sticks = computed(() => header.value && header.value.sticky !== 'never');

 // Items with a label to show; anything else is left out.
 function named(list) {
  return Array.isArray(list) ? list.filter((item) => typeof item?.label === 'string' && item.label.trim()) : [];
 }

 function linked(item) {
  return { ...item, link: linkTo(item) };
 }

 function button(value) {
  return value?.label.trim() ? linked(value) : null;
 }

 // How an item links. A page on this site goes through the router, so
 // moving between pages doesn't load the site again; anything else a
 // visitor can safely follow (another site, mail, a phone, a spot on this
 // page) is a plain link; a heading-only item, or an address safeHref
 // turns down, is just its label. On the canvas none of them go anywhere.
 // Another site opens in a new tab unless the item's "Open in a new tab"
 // box says otherwise (`to_new_tab`, app/utils/new-tab.js).
 function linkTo(item) {
  const to = item.kind === 'none' ? undefined : safeHref(item.to);
  if (!to) return { is: 'span' };
  return to.startsWith('/') && item.to_new_tab !== true ? { is: NuxtLink, to } : { is: 'a', href: to, ...tabAttrs(to, item.to_new_tab) };
 }

 // ── The bar's menus ──

 let leaving; // the timer that shuts a loose menu after the pointer left it
 let quiet = false; // true while focus goes back to an opener on Escape

 function shut() {
  clearTimeout(leaving);
  open.value = null;
  pinned.value = null;
 }

 function pointerIn(event, index) {
  if (event.pointerType === 'touch' || items.value[index]?.kind === 'link') return;
  clearTimeout(leaving);
  if (pinned.value !== index) pinned.value = null;
  open.value = index;
 }

 // A moment's grace, for a pointer crossing the gap down to the panel.
 function pointerOut(event, index) {
  if (event.pointerType === 'touch' || pinned.value === index) return;
  clearTimeout(leaving);
  leaving = setTimeout(() => {
   if (open.value === index && pinned.value !== index) open.value = null;
  }, 180);
 }

 function focusIn(index) {
  if (quiet || items.value[index]?.kind === 'link') return;
  clearTimeout(leaving);
  if (pinned.value !== index) pinned.value = null;
  open.value = index;
 }

 // Only when focus went somewhere else on the page: a press on a bare part of
 // the panel takes it nowhere, and that's no reason to shut it.
 function focusOut(event, index) {
  const to = event.relatedTarget;
  if (open.value === index && to && !event.currentTarget.contains(to)) shut();
 }

 function press(index) {
  if (pinned.value === index) {
   shut();
   return;
  }
  clearTimeout(leaving);
  open.value = index;
  pinned.value = index;
 }

 // ── The phone menu and the overlay ──

 function sheetToggled(event) {
  const details = event.target;
  sheetOpen.value = details.open;
  if (details.open) {
   details.style.setProperty('--tb-sheet-top', `${Math.ceil(bar.value.getBoundingClientRect().bottom)}px`);
   return;
  }
  for (const fold of details.querySelectorAll('details[open]')) fold.open = false;
 }

 // Step-through's Back: shut the item this panel belongs to, and go back to
 // it, since Back itself has just gone.
 function back(event) {
  const fold = event.currentTarget.closest('details');
  fold.open = false;
  fold.querySelector('summary').focus();
 }

 // ── Closing, from anywhere ──

 function onClick(event) {
  if (!event.target.closest?.('a')) return;
  shut();
  if (sheet.value) sheet.value.open = false;
 }

 function onPress(event) {
  if (!event.target.closest?.('.tb-site-header__item.is-open')) shut();
  if (sheet.value?.open && (!bar.value?.contains(event.target) || event.target === sheet.value)) sheet.value.open = false;
 }

 function onKey(event) {
  if (event.key !== 'Escape') return;
  const item = bar.value?.querySelector('.tb-site-header__item.is-open');
  if (item?.contains(document.activeElement)) {
   quiet = true;
   item.querySelector('button')?.focus();
   quiet = false;
  }
  shut();
  if (sheet.value?.open) {
   const inside = sheet.value.contains(document.activeElement);
   sheet.value.open = false;
   if (inside) sheet.value.querySelector('summary').focus();
  }
 }

 // ── Following the page ──

 let lastY = 0;

 function onScroll() {
  const y = Math.max(0, window.scrollY);
  const moved = y - lastY;
  if (Math.abs(moved) < 4) return; // a phone's jitter isn't a change of direction
  hidden.value = moved > 0 && y > 90;
  lastY = y;
 }

 function follow(on) {
  window.removeEventListener('scroll', onScroll);
  if (!on) return;
  lastY = Math.max(0, window.scrollY);
  window.addEventListener('scroll', onScroll, { passive: true });
 }

 onMounted(() => {
  live.value = true;
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onPress);
  // The stage changes all of these as the panel is edited.
  watch(() => header.value?.sticky === 'up', follow, { immediate: true });
  watch(
   () => props.showMenu && header.value?.phone.style,
   (on) => {
    if (!on || !sheet.value) return;
    sheet.value.open = true;
    sheet.value.querySelector('details.tb-site-header__fold')?.setAttribute('open', '');
   },
   { immediate: true, flush: 'post' },
  );
 });

 onBeforeUnmount(() => {
  clearTimeout(leaving);
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('pointerdown', onPress);
  follow(false);
 });
</script>

<template>
 <div v-if="header" class="tb-site-header-shell" :class="{ 'is-sticky': sticks }">
  <header
   ref="bar"
   class="tb-site-header"
   :class="[`tb-site-header--${layout}`, `tb-site-header--menu-${header.menuAt ?? 'left'}`, `tb-site-header--phone-${header.phone.style}`, palette.custom ? 'tb-site-header--bg-custom' : `tb-site-header--bg-${header.look.background}`, palette.button && 'tb-site-header--btn-custom', palette.font && `tb-site-header--font-${palette.font}`, `tb-site-header--height-${header.look.height}`, `tb-site-header--edge-${header.look.edge}`, `tb-site-header--cta-${header.look.button}`, `tb-site-header--logo-${header.look.logo}`, `tb-site-header--width-${header.look.width}`, `tb-site-header--text-${header.look.menuText.size}`, `tb-site-header--here-${header.look.current}`, `tb-site-header--toggle-${header.phone.toggle}`, { 'tb-site-header--caps': header.look.menuText.case === 'upper', 'tb-site-header--logo-px': palette.logoPx, 'is-live': live, 'is-away': away, 'is-crowded': crowded }]"
   :style="palette.style"
   @click="onClick"
   @focusin="hidden = false"
  >
   <!-- One v-if chain, so a header without the location bar renders to the very same HTML as before it. -->
   <template v-if="locationBar">
    <component :is="barComponent" :site="site" :start="barPart.start" />
    <div v-if="announce" class="tb-site-header__notice">
     <component :is="announce.link.is" :to="announce.link.to" :href="announce.link.href" :target="announce.link.target" :rel="announce.link.rel" class="tb-wrap tb-site-header__notice-text">{{ announce.text }}</component>
    </div>
   </template>
   <div v-else-if="announce" class="tb-site-header__notice">
    <component :is="announce.link.is" :to="announce.link.to" :href="announce.link.href" :target="announce.link.target" :rel="announce.link.rel" class="tb-wrap tb-site-header__notice-text">{{ announce.text }}</component>
   </div>

   <nav v-if="utility.length" class="tb-site-header__utility" aria-label="Utility">
    <ul class="tb-wrap tb-site-header__utility-links">
     <li v-for="(entry, index) in utility" :key="index">
      <component :is="entry.link.is" :to="entry.link.to" :href="entry.link.href" :target="entry.link.target" :rel="entry.link.rel" class="tb-site-header__utility-link">{{ entry.label }}</component>
     </li>
    </ul>
   </nav>

   <div class="tb-wrap tb-site-header__bar">
    <NuxtLink to="/" class="tb-site-header__name">
     <img v-if="logo" class="tb-site-header__logo" :src="logo.src" :alt="logo.alt" :width="logo.width" :height="logo.height" :srcset="logo.srcset || undefined" :sizes="logo.srcset ? '200px' : undefined" />
     <template v-else>{{ wordmark || name }}</template>
    </NuxtLink>

    <nav v-if="layout !== 'button' && items.length" class="tb-site-header__nav" aria-label="Main">
     <ul class="tb-site-header__links">
      <li
       v-for="(item, index) in items"
       :key="index"
       class="tb-site-header__item"
       :data-tb-item="item.at"
       :class="{ 'is-open': open === index, 'tb-site-header__item--mega': item.kind === 'mega' }"
       @pointerenter="pointerIn($event, index)"
       @pointerleave="pointerOut($event, index)"
       @focusin="focusIn(index)"
       @focusout="focusOut($event, index)"
      >
       <component :is="item.link.is" v-if="item.kind === 'link'" :to="item.link.to" :href="item.link.href" :target="item.link.target" :rel="item.link.rel" class="tb-site-header__link" :aria-current="item.here ? 'page' : undefined">{{ item.label }}</component>
       <button v-else type="button" class="tb-site-header__link" :data-here="item.here || undefined" :aria-expanded="open === index" :aria-controls="`${uid}-${index}`" @click="press(index)">
        {{ item.label }}<span class="tb-site-header__caret" aria-hidden="true">▾</span>
       </button>

       <ul v-if="item.kind === 'dropdown'" :id="`${uid}-${index}`" class="tb-site-header__panel">
        <li v-for="(child, at) in item.children" :key="at">
         <component :is="child.link.is" :to="child.link.to" :href="child.link.href" :target="child.link.target" :rel="child.link.rel" class="tb-site-header__sublink">
          <span class="tb-site-header__sublabel">{{ child.label }}</span>
         </component>
        </li>
       </ul>

       <div v-else-if="item.kind === 'mega'" :id="`${uid}-${index}`" class="tb-site-header__panel tb-site-header__panel--mega">
        <div class="tb-wrap">
         <component :is="item.link.is" :to="item.link.to" :href="item.link.href" :target="item.link.target" :rel="item.link.rel" class="tb-site-header__mega-title">{{ item.label }}</component>
         <div class="tb-site-header__mega-body" :class="{ 'has-feature': item.feature }">
         <div class="tb-site-header__mega-columns" :style="{ '--tb-mega-columns': item.columns[0].title ? Math.min(item.feature ? 3 : 4, item.columns.length) : item.feature ? 2 : 3 }">
          <div v-for="(column, at) in item.columns" :key="at">
           <p v-if="column.title" class="tb-site-header__mega-heading">{{ column.title }}</p>
           <ul class="tb-site-header__mega-links">
            <li v-for="(child, row) in column.links" :key="row">
             <component :is="child.link.is" :to="child.link.to" :href="child.link.href" :target="child.link.target" :rel="child.link.rel" class="tb-site-header__sublink">
              <span class="tb-site-header__sublabel">{{ child.label }}</span>
              <span v-if="child.desc" class="tb-site-header__desc">{{ child.desc }}</span>
             </component>
            </li>
           </ul>
          </div>
         </div>
         <component :is="item.feature.link.is" v-if="item.feature" :to="item.feature.link.to" :href="item.feature.link.href" :target="item.feature.link.target" :rel="item.feature.link.rel" class="tb-site-header__feature">
          <img v-if="item.feature.src" class="tb-site-header__feature-image" :src="item.feature.src" :alt="item.feature.image.alt || ''" loading="lazy" />
          <span v-if="item.feature.heading" class="tb-site-header__feature-heading">{{ item.feature.heading }}</span>
          <span v-if="item.feature.text" class="tb-site-header__desc">{{ item.feature.text }}</span>
         </component>
         </div>
         <p v-if="item.button" class="tb-site-header__mega-foot">
          <component :is="item.button.link.is" :to="item.button.link.to" :href="item.button.link.href" :target="item.button.link.target" :rel="item.button.link.rel" class="tb-site-header__cta tb-site-header__cta--outline">{{ item.button.label }}</component>
         </p>
        </div>
       </div>
      </li>
     </ul>
    </nav>

    <div v-if="layout !== 'button' && (icons.length || socials.length)" class="tb-site-header__icons">
     <component :is="icon.link.is" v-for="icon in icons" :key="icon.key" :to="icon.link.to" :href="icon.link.href" :target="icon.link.target" :rel="icon.link.rel" class="tb-site-header__icon" :aria-label="icon.label" :aria-haspopup="icon.open ? 'dialog' : undefined" :aria-current="icon.current ? 'true' : undefined" :hreflang="icon.lang" :lang="icon.lang" @click="icon.open?.($event)">
      <svg v-if="icon.key === 'search'" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
       <circle cx="7" cy="7" r="5" />
       <path d="M11 11l3.5 3.5" />
      </svg>
      <svg v-else-if="icon.key === 'cart'" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
       <rect x="2.5" y="5" width="11" height="9.5" rx="1.5" />
       <path d="M5.5 5V4a2.5 2.5 0 0 1 5 0v1" />
      </svg>
      <template v-else>{{ icon.text }}</template>
     </component>
     <ul v-if="socials.length" class="tb-site-header__social">
      <li v-for="row in socials" :key="row.network">
       <a class="tb-site-header__network" :href="row.href" :target="row.target" :rel="row.rel" :aria-label="row.label">
        <svg width="16" height="16" viewBox="0 0 24 24" :fill="row.line ? 'none' : 'currentColor'" :stroke="row.line ? 'currentColor' : 'none'" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
         <path :d="row.path" />
        </svg>
       </a>
      </li>
     </ul>
    </div>

    <div v-if="primary || (secondary && layout !== 'button')" class="tb-site-header__buttons">
     <component :is="secondary.link.is" v-if="secondary && layout !== 'button'" :to="secondary.link.to" :href="secondary.link.href" :target="secondary.link.target" :rel="secondary.link.rel" data-tb-button="secondary" class="tb-site-header__cta tb-site-header__cta--outline">{{ secondary.label }}</component>
     <component :is="primary.link.is" v-if="primary" :to="primary.link.to" :href="primary.link.href" :target="primary.link.target" :rel="primary.link.rel" data-tb-button="primary" class="tb-site-header__cta">{{ primary.label }}</component>
    </div>

    <div v-if="anyPin" class="tb-site-header__pins">
     <component :is="pins.phone.is" v-if="pins.phone" :to="pins.phone.to" :href="pins.phone.href" :target="pins.phone.target" :rel="pins.phone.rel" class="tb-site-header__pin">Call</component>
     <component :is="pins.cart.is" v-if="pins.cart" :to="pins.cart.to" :href="pins.cart.href" :target="pins.cart.target" :rel="pins.cart.rel" class="tb-site-header__pin" aria-label="Cart">
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
       <rect x="2.5" y="5" width="11" height="9.5" rx="1.5" />
       <path d="M5.5 5V4a2.5 2.5 0 0 1 5 0v1" />
      </svg>
     </component>
     <component :is="pins.button.link.is" v-if="pins.button" :to="pins.button.link.to" :href="pins.button.link.href" :target="pins.button.link.target" :rel="pins.button.link.rel" class="tb-site-header__cta tb-site-header__cta--pin">{{ pins.button.label }}</component>
    </div>

    <details v-if="hasMenu" ref="sheet" class="tb-site-header__menu" @toggle="sheetToggled">
     <summary class="tb-site-header__toggle" :aria-label="header.phone.toggle === 'icon' ? 'Menu' : undefined">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
       <path class="tb-site-header__bars" d="M4 7h16M4 12h16M4 17h16" />
       <path class="tb-site-header__cross" d="M6 6l12 12M18 6L6 18" />
      </svg>
      <span class="tb-site-header__when-shut">Menu</span>
      <span class="tb-site-header__when-open">Close</span>
     </summary>
     <div class="tb-site-header__sheet">
      <div class="tb-site-header__sheet-body">
       <div class="tb-site-header__sheet-scroll">
        <p v-if="primary && buttonTop" class="tb-site-header__sheet-top">
         <component :is="primary.link.is" :to="primary.link.to" :href="primary.link.href" :target="primary.link.target" :rel="primary.link.rel" data-tb-button="primary" class="tb-site-header__cta">{{ primary.label }}</component>
        </p>
        <nav v-if="items.length" aria-label="Main">
         <ul v-if="layout === 'button'" class="tb-site-header__overlay">
          <li v-for="(item, index) in items" :key="index">
           <component :is="item.link.is" :to="item.link.to" :href="item.link.href" :target="item.link.target" :rel="item.link.rel" class="tb-site-header__overlay-link">{{ item.label }}</component>
           <ul v-if="item.children.length" class="tb-site-header__substack">
            <li v-for="(child, at) in item.children" :key="at">
             <component :is="child.link.is" :to="child.link.to" :href="child.link.href" :target="child.link.target" :rel="child.link.rel" class="tb-site-header__subrow">{{ child.label }}</component>
            </li>
           </ul>
          </li>
         </ul>

         <ul v-else class="tb-site-header__stack">
          <li v-for="(item, index) in items" :key="index">
           <component :is="item.link.is" v-if="item.kind === 'link'" :to="item.link.to" :href="item.link.href" :target="item.link.target" :rel="item.link.rel" class="tb-site-header__row" :aria-current="item.here ? 'page' : undefined">{{ item.label }}</component>
           <details v-else class="tb-site-header__fold" :name="uid">
            <summary class="tb-site-header__row">{{ item.label }}</summary>
            <div class="tb-site-header__drawer">
             <button type="button" class="tb-site-header__back" @click="back">
              <span aria-hidden="true">‹</span>
              Back
             </button>
             <p class="tb-site-header__drawer-title">{{ item.label }}</p>
             <ul class="tb-site-header__substack">
              <li v-if="item.kind === 'mega' && item.link.is !== 'span'">
               <component :is="item.link.is" :to="item.link.to" :href="item.link.href" :target="item.link.target" :rel="item.link.rel" class="tb-site-header__subrow tb-site-header__subrow--all">All {{ item.label }}</component>
              </li>
              <li v-for="(child, at) in item.children" :key="at">
               <component :is="child.link.is" :to="child.link.to" :href="child.link.href" :target="child.link.target" :rel="child.link.rel" class="tb-site-header__subrow">
                {{ child.label }}
                <span v-if="item.kind === 'mega' && child.desc" class="tb-site-header__desc">{{ child.desc }}</span>
               </component>
              </li>
              <li v-if="item.feature">
               <component :is="item.feature.link.is" :to="item.feature.link.to" :href="item.feature.link.href" :target="item.feature.link.target" :rel="item.feature.link.rel" class="tb-site-header__subrow">
                {{ item.feature.heading || item.feature.image.alt }}
                <span v-if="item.feature.text" class="tb-site-header__desc">{{ item.feature.text }}</span>
               </component>
              </li>
              <li v-if="item.button">
               <component :is="item.button.link.is" :to="item.button.link.to" :href="item.button.link.href" :target="item.button.link.target" :rel="item.button.link.rel" class="tb-site-header__subrow tb-site-header__subrow--all">{{ item.button.label }}</component>
              </li>
             </ul>
            </div>
           </details>
          </li>
         </ul>
        </nav>
        <div v-if="contact.length || (sheetSocials.length && !socials.length)" class="tb-site-header__extras">
         <ul v-if="contact.length" class="tb-site-header__contact">
          <li v-for="row in contact" :key="row.key">
           <component :is="row.link.is" :href="row.link.href" :target="row.link.target" :rel="row.link.rel" class="tb-site-header__contact-link">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
             <path v-if="row.key === 'phone'" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
             <template v-else><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></template>
            </svg>
            {{ row.text }}
           </component>
          </li>
         </ul>
         <ul v-if="sheetSocials.length && !socials.length" class="tb-site-header__social tb-site-header__social--extras">
          <li v-for="row in sheetSocials" :key="row.network">
           <a class="tb-site-header__network" :href="row.href" :target="row.target" :rel="row.rel" :aria-label="row.label">
            <svg width="30" height="30" viewBox="0 0 24 24" :fill="row.line ? 'none' : 'currentColor'" :stroke="row.line ? 'currentColor' : 'none'" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
             <path :d="row.path" />
            </svg>
           </a>
          </li>
         </ul>
        </div>
       </div>
      </div>

      <div v-if="utility.length || menuIcons.length || socials.length || secondary || (primary && layout !== 'button' && !buttonTop)" class="tb-site-header__sheet-foot">
       <ul v-if="socials.length" class="tb-site-header__social tb-site-header__social--sheet">
        <li v-for="row in socials" :key="row.network">
         <a class="tb-site-header__network" :href="row.href" :target="row.target" :rel="row.rel" :aria-label="row.label">
          <svg width="18" height="18" viewBox="0 0 24 24" :fill="row.line ? 'none' : 'currentColor'" :stroke="row.line ? 'currentColor' : 'none'" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
           <path :d="row.path" />
          </svg>
         </a>
        </li>
       </ul>
       <ul v-if="utility.length || menuIcons.length" class="tb-site-header__sheet-links">
        <li v-for="(entry, index) in utility" :key="index">
         <component :is="entry.link.is" :to="entry.link.to" :href="entry.link.href" :target="entry.link.target" :rel="entry.link.rel" class="tb-site-header__sheet-link">{{ entry.label }}</component>
        </li>
        <li v-for="icon in menuIcons" :key="icon.key">
         <component :is="icon.link.is" :to="icon.link.to" :href="icon.link.href" :target="icon.link.target" :rel="icon.link.rel" class="tb-site-header__sheet-link" :aria-haspopup="icon.open ? 'dialog' : undefined" :aria-current="icon.current ? 'true' : undefined" :hreflang="icon.lang" :lang="icon.lang" @click="icon.open?.($event)">{{ icon.text ?? icon.label }}</component>
        </li>
       </ul>
       <component :is="secondary.link.is" v-if="secondary" :to="secondary.link.to" :href="secondary.link.href" :target="secondary.link.target" :rel="secondary.link.rel" data-tb-button="secondary" class="tb-site-header__cta tb-site-header__cta--outline tb-site-header__cta--wide">{{ secondary.label }}</component>
       <component :is="primary.link.is" v-if="primary && layout !== 'button' && !buttonTop" :to="primary.link.to" :href="primary.link.href" :target="primary.link.target" :rel="primary.link.rel" data-tb-button="primary" class="tb-site-header__cta tb-site-header__cta--wide">{{ primary.label }}</component>
      </div>
     </div>
    </details>
   </div>
  </header>
  <TbSiteSearch v-if="popup" ref="finder" :site="site" />
 </div>
</template>

<style>
 /* Themes: a site restyles this header with :root rules, which outrank a
    single class and tie with two, and component styles load in no fixed
    order. So a rule here that must beat a theme's takes three (:root and two
    classes), and the rest stay on properties themes leave alone. */

 /* The shell is what sticks, and it holds the header above the page's
    blocks. */
 .tb-site-header-shell {
  position: relative;
  z-index: 40;
 }

 .tb-site-header-shell.is-sticky {
  position: sticky;
  top: 0;
 }

 /* Inside the canvas's own wrappers the shade, the note and a block's tab go
    over the header, and nothing there needs to hang over the page. */
 .tb-canvas__chrome > .tb-site-header-shell,
 .tb-frame > .tb-site-header-shell {
  z-index: auto;
 }

 /* A bar across the top of the page on the page's own background, ruled off
    from what's under it. */
 .tb-site-header {
  position: relative;
  border-bottom: 1px solid var(--site-border);
  background: var(--site-bg);
  transition:
   background-color 200ms ease,
   border-color 200ms ease,
   transform 250ms ease;
 }

 .tb-site-header.is-away {
  transform: translateY(-110%);
 }

 /* The announcement: one line in the brand color, linked if it has an
    address. */
 .tb-site-header__notice {
  padding-block: 7px;
  background: var(--site-accent);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.4;
  text-align: center;
  color: var(--site-accent-ink);
 }

 .tb-site-header__notice-text {
  display: block;
  overflow: hidden;
  color: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
 }

 a.tb-site-header__notice-text {
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 /* The utility row: a few small links over the bar. */
 .tb-site-header__utility {
  border-bottom: 1px solid var(--site-border);
 }

 .tb-site-header__utility-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 2px 18px;
  margin-block: 0;
  padding-block: 6px;
  padding-inline: 0;
  list-style: none;
 }

 .tb-site-header__utility-link {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--site-muted);
  text-decoration: none;
 }

 a.tb-site-header__utility-link:hover {
  color: var(--site-heading);
 }

 /* The bar. Logo left, the default: the name, the menu beside it, then the
    icons and the buttons across from it. */
 .tb-site-header__bar {
  display: flex;
  align-items: center;
  gap: 12px 26px;
  min-height: 68px;
  padding-block: 12px;
 }

 .tb-site-header__name {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  flex: none;
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--site-heading);
  text-decoration: none;
  overflow-wrap: anywhere;
 }

 .tb-site-header__logo {
  display: block;
  width: auto;
  max-width: 200px;
  height: 40px;
  object-fit: contain;
 }

 .tb-site-header__nav {
  flex: 1 1 auto;
  min-width: 0;
 }

 .tb-site-header__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 22px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-site-header__item {
  position: relative;
 }

 .tb-site-header__link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  padding: 6px 0;
  background: none;
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-body);
  text-decoration: none;
  cursor: pointer;
  transition: color 120ms ease;
 }

 span.tb-site-header__link {
  cursor: default;
 }

 a.tb-site-header__link:hover,
 .tb-site-header__item:hover > .tb-site-header__link,
 .tb-site-header__item.is-open > .tb-site-header__link {
  color: var(--site-heading);
 }

 .tb-site-header__item.is-open > .tb-site-header__link {
  box-shadow: inset 0 -2px 0 var(--site-accent);
 }

 .tb-site-header__caret {
  font-size: 10px;
  color: var(--site-muted);
 }

 .tb-site-header__icons,
 .tb-site-header__buttons {
  display: flex;
  flex: none;
  align-items: center;
  gap: 14px;
 }

 /* With no menu to fill the middle, they still sit across from the name. */
 .tb-site-header__name + .tb-site-header__icons,
 .tb-site-header__name + .tb-site-header__buttons {
  margin-left: auto;
 }

 .tb-site-header__buttons {
  gap: 10px;
 }

 .tb-site-header__icon {
  display: inline-flex;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-body);
  text-decoration: none;
  white-space: nowrap;
 }

 a.tb-site-header__icon:hover {
  color: var(--site-heading);
 }

 /* The language the page is in, in the switcher. */
 .tb-site-header__icon[aria-current],
 .tb-site-header__sheet-link[aria-current] {
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 /* The site's social icons (FB-122): a row of marks beside the other icons,
    and a row of their own over the phone menu's links. */
 .tb-site-header__social {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-site-header__network {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--site-control-radius);
  color: var(--site-body);
  transition: color 120ms ease;
 }

 .tb-site-header__network:hover {
  background: var(--site-surface);
  color: var(--site-heading);
 }

 .tb-site-header__social--sheet {
  gap: 4px;
  margin-bottom: 4px;
 }

 .tb-site-header__cta {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: var(--site-control-radius);
  padding: 9px 15px;
  background: var(--site-accent);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--site-accent-ink);
  text-decoration: none;
  white-space: nowrap;
  transition: filter 120ms ease;
 }

 .tb-site-header__cta:hover {
  filter: brightness(0.94);
 }

 .tb-site-header__cta--outline {
  box-shadow: inset 0 0 0 1.5px currentColor;
  background: transparent;
  color: var(--site-heading);
 }

 .tb-site-header a:focus-visible,
 .tb-site-header button:focus-visible,
 .tb-site-header summary:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 3px;
  border-radius: 4px;
 }

 .tb-site-header__cta:focus-visible {
  border-radius: var(--site-control-radius);
 }

 /* An item's own links: a list under it, or a big menu across the whole
    header. Hidden until the item is opened; before the page's script runs,
    hover and focus open it, so the menu works without one. */
 .tb-site-header__panel {
  position: absolute;
  top: calc(100% + 8px);
  left: -12px;
  z-index: 30;
  display: flex;
  flex-direction: column;
  min-width: 220px;
  margin: 0;
  border: 1px solid var(--site-border);
  border-radius: var(--site-radius);
  padding: 6px;
  background: var(--site-bg);
  box-shadow: 0 10px 30px color-mix(in srgb, var(--site-heading) 12%, transparent);
  list-style: none;
  opacity: 0;
  pointer-events: none;
  transform: translateY(4px);
  visibility: hidden;
  transition:
   opacity 120ms ease,
   transform 120ms ease,
   visibility 0s linear 120ms;
 }

 /* Keeps the pointer in the item on its way down the gap. */
 .tb-site-header__panel:not(.tb-site-header__panel--mega)::before {
  content: '';
  position: absolute;
  right: 0;
  bottom: 100%;
  left: 0;
  height: 10px;
 }

 .tb-site-header__item:last-child > .tb-site-header__panel:not(.tb-site-header__panel--mega) {
  right: -12px;
  left: auto;
 }

 .tb-site-header__item.is-open > .tb-site-header__panel,
 .tb-site-header:not(.is-live) .tb-site-header__item:hover > .tb-site-header__panel,
 .tb-site-header:not(.is-live) .tb-site-header__item:focus-within > .tb-site-header__panel {
  opacity: 1;
  pointer-events: auto;
  transform: none;
  visibility: visible;
  transition-delay: 0s;
 }

 .tb-site-header__sublink {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-radius: calc(var(--site-radius) / 2);
  padding: 9px 12px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--site-heading);
  text-decoration: none;
 }

 .tb-site-header__sublink--all {
  font-weight: 700;
  color: var(--site-accent);
 }

 a.tb-site-header__sublink:hover {
  background: var(--site-surface);
 }

 .tb-site-header__desc {
  font-size: 13px;
  font-weight: 400;
  line-height: 1.45;
  color: var(--site-body);
 }

 /* A big menu runs the width of the header: its title, then its columns.
    The item gives up its place as the panel's anchor, so the panel hangs
    from the header. */
 .tb-site-header__item--mega {
  position: static;
 }

 .tb-site-header__panel--mega {
  top: 100%;
  right: 0;
  left: 0;
  display: block;
  border-width: 1px 0 0;
  border-radius: 0;
  padding: 22px 0 26px;
 }

 .tb-site-header__mega-title {
  display: block;
  margin-bottom: 10px;
  padding-inline: 12px;
  font-family: var(--site-font-mono);
  font-size: 11.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-muted);
  text-decoration: none;
 }

 a.tb-site-header__mega-title:hover {
  color: var(--site-heading);
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 .tb-site-header__mega-columns {
  display: grid;
  grid-template-columns: repeat(var(--tb-mega-columns, 3), minmax(0, 1fr));
  gap: 18px;
 }

 /* A big menu's feature card sits beside the columns; its button under them. */
 .tb-site-header__mega-body.has-feature {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(200px, 280px);
  gap: 24px;
 }

 .tb-site-header__feature {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid var(--site-border);
  border-radius: var(--site-radius);
  padding: 12px;
  background: var(--site-surface);
  color: var(--site-ink);
  text-decoration: none;
 }

 .tb-site-header__feature-image {
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: calc(var(--site-radius) - 4px);
  object-fit: cover;
 }

 .tb-site-header__feature-heading {
  font-family: var(--site-font-display);
  font-size: 16px;
  font-weight: var(--site-heading-weight);
  color: var(--site-heading);
 }

 .tb-site-header__mega-foot {
  margin: 16px 0 0;
  padding-inline: 12px;
 }

 .tb-site-header__mega-heading {
  margin: 0 0 4px;
  border-bottom: 1px solid var(--site-border);
  padding: 0 12px 6px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--site-heading);
 }

 .tb-site-header__mega-links {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 /* Logo left, with the menu in the middle or on the right of the room
    between the logo and the buttons, not straight after the logo. */
 @media (min-width: 860px) {
  .tb-site-header--left.tb-site-header--menu-center .tb-site-header__links {
   justify-content: center;
  }

  .tb-site-header--left.tb-site-header--menu-right .tb-site-header__links {
   justify-content: flex-end;
  }

  /* Right: the menu and the buttons as one group, the menu straight before
     the buttons, so the icons go after them (FB-140). */
  .tb-site-header--left.tb-site-header--menu-right .tb-site-header__icons {
   order: 1;
  }
 }

 /* Logo centered: the icons, the name and the buttons on one row, and the
    menu centered under it. On a phone it's the same bar as any other. */
 @media (min-width: 860px) {
  .tb-site-header--center .tb-site-header__bar {
   display: grid;
   grid-template-areas:
    'icons name buttons'
    'nav nav nav';
   grid-template-columns: 1fr auto 1fr;
   gap: 6px 26px;
   padding-bottom: 8px;
  }

  .tb-site-header--center .tb-site-header__name {
   grid-area: name;
   font-size: 22px;
  }

  .tb-site-header--center .tb-site-header__nav {
   grid-area: nav;
  }

  .tb-site-header--center .tb-site-header__links {
   justify-content: center;
  }

  .tb-site-header--center .tb-site-header__icons {
   grid-area: icons;
   margin: 0;
  }

  .tb-site-header--center .tb-site-header__buttons {
   grid-area: buttons;
   justify-content: flex-end;
   margin: 0;
  }
 }

 /* Logo and button: the name, the main button, and a Menu toggle, at every
    width. Past a phone's width the overlay's links and buttons share a row. */
 .tb-site-header--button .tb-site-header__bar {
  min-height: 72px;
 }

 .tb-site-header--button .tb-site-header__name {
  margin-right: auto;
 }

 @media (min-width: 860px) {
  .tb-site-header--button .tb-site-header__name {
   font-size: 22px;
  }

  .tb-site-header--button .tb-site-header__sheet-foot {
   flex-direction: row;
   align-items: center;
   gap: 18px;
  }

  .tb-site-header--button .tb-site-header__sheet-links {
   margin-right: auto;
  }

  .tb-site-header--button .tb-site-header__cta--wide {
   min-width: 200px;
  }
 }

 /* The menu behind the toggle: the phone menu, or the button layout's
    overlay. It's the same <details>, hanging from the header and filling
    what's left of the window, with its buttons pinned at the bottom. The
    list scrolls in .tb-site-header__sheet-scroll, which isn't positioned, so
    Step-through's panels are placed against the body around it: they cover
    the list wherever it's scrolled to, and stop above the buttons. */
 .tb-site-header__menu {
  display: none;
 }

 .tb-site-header--button .tb-site-header__menu {
  display: block;
 }

 .tb-site-header__toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  border: 1px solid var(--site-border);
  border-radius: var(--site-control-radius);
  padding: 8px 12px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--site-heading);
  list-style: none;
  cursor: pointer;
  user-select: none;
 }

 .tb-site-header__toggle::-webkit-details-marker,
 .tb-site-header__fold > summary::-webkit-details-marker {
  display: none;
 }

 .tb-site-header__menu[open] > .tb-site-header__toggle {
  background: var(--site-surface);
 }

 .tb-site-header__cross,
 .tb-site-header__when-open,
 .tb-site-header__menu[open] .tb-site-header__bars,
 .tb-site-header__menu[open] .tb-site-header__when-shut {
  display: none;
 }

 .tb-site-header__menu[open] .tb-site-header__cross,
 .tb-site-header__menu[open] .tb-site-header__when-open {
  display: inline;
 }

 .tb-site-header__sheet {
  position: absolute;
  top: 100%;
  right: 0;
  left: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  --tb-sheet-inset: max(var(--site-gutter), calc((100% - var(--site-max)) / 2)); /* the bar's own edges */
  height: calc(100vh - var(--tb-sheet-top, 72px));
  height: calc(100dvh - var(--tb-sheet-top, 72px));
  border-bottom: 1px solid var(--site-border);
  background: var(--site-bg);
  box-shadow: 0 14px 24px color-mix(in srgb, var(--site-heading) 10%, transparent);
  color: var(--site-body);
 }

 .tb-site-header__sheet-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
 }

 .tb-site-header__sheet-scroll {
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
 }

 .tb-site-header__stack,
 .tb-site-header__substack,
 .tb-site-header__overlay,
 .tb-site-header__sheet-links {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-site-header__stack > li + li {
  border-top: 1px solid var(--site-border);
 }

 .tb-site-header__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  padding-inline: var(--tb-sheet-inset);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--site-heading);
  text-decoration: none;
  list-style: none;
  cursor: pointer;
 }

 span.tb-site-header__row {
  cursor: default;
 }

 .tb-site-header__fold > .tb-site-header__row::after {
  content: '+';
  font-size: 18px;
  font-weight: 400;
  color: var(--site-muted);
 }

 .tb-site-header__fold[open] > .tb-site-header__row::after {
  content: '−';
 }

 .tb-site-header__back,
 .tb-site-header__drawer-title {
  display: none;
 }

 .tb-site-header__substack {
  padding: 0 var(--tb-sheet-inset) 12px calc(var(--tb-sheet-inset) + 12px);
 }

 .tb-site-header__subrow {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 44px;
  padding-block: 8px;
  font-size: 15px;
  line-height: 1.35;
  color: var(--site-body);
  text-decoration: none;
 }

 .tb-site-header__subrow--all {
  font-weight: 700;
  color: var(--site-accent);
 }

 .tb-site-header__sheet-foot {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 10px;
  border-top: 1px solid var(--site-border);
  padding: 12px var(--tb-sheet-inset) 20px;
 }

 .tb-site-header__sheet-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 18px;
 }

 .tb-site-header__sheet-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  color: var(--site-body);
  text-decoration: none;
 }

 .tb-site-header__cta--wide {
  display: flex;
  min-height: 48px;
  font-size: 15px;
 }

 .tb-site-header__pins {
  display: none;
  flex: none;
  align-items: center;
  gap: 4px;
 }

 .tb-site-header__pin {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  font-size: 13px;
  font-weight: 700;
  color: var(--site-heading);
  text-decoration: none;
 }

 .tb-site-header__cta--pin {
  min-height: 44px;
  padding: 8px 12px;
  font-size: 13px;
 }

 /* Step-through: an item's panel covers the list, with a Back button. With
    no script there'd be no Back, so until there is one it opens in place. */
 .tb-site-header--phone-drill .tb-site-header__fold > .tb-site-header__row::after,
 .tb-site-header--phone-drill .tb-site-header__fold[open] > .tb-site-header__row::after {
  content: '›';
 }

 .tb-site-header--phone-drill.is-live .tb-site-header__fold[open] > .tb-site-header__drawer {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--site-bg);
 }

 .tb-site-header--phone-drill.is-live .tb-site-header__back {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 44px;
  border: 0;
  padding: 0 var(--tb-sheet-inset);
  background: none;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  color: var(--site-muted);
  cursor: pointer;
 }

 .tb-site-header--phone-drill.is-live .tb-site-header__drawer-title {
  display: block;
  margin: 0;
  padding: 2px var(--tb-sheet-inset) 8px;
  font-family: var(--site-font-display);
  font-size: 24px;
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
  color: var(--site-heading);
 }

 .tb-site-header--phone-drill .tb-site-header__substack {
  padding-inline: var(--tb-sheet-inset);
 }

 /* Full screen, and the button layout's overlay: the dark band with the
    words big. It repaints the variables, so what's inside needs no colors
    of its own. */
 .tb-site-header--phone-full .tb-site-header__sheet,
 .tb-site-header--button .tb-site-header__sheet {
  --site-accent: var(--site-dark-ink);
  --site-accent-ink: var(--site-dark);
  --site-bg: var(--site-dark);
  --site-heading: var(--site-dark-ink);
  --site-body: color-mix(in srgb, var(--site-dark-ink) 82%, var(--site-dark));
  --site-muted: color-mix(in srgb, var(--site-dark-ink) 65%, var(--site-dark));
  --site-border: color-mix(in srgb, var(--site-dark-ink) 16%, var(--site-dark));
 }

 .tb-site-header--phone-full .tb-site-header__row {
  min-height: 64px;
  font-family: var(--site-font-display);
  font-size: 28px;
  font-weight: var(--site-heading-weight);
 }

 .tb-site-header__overlay {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px 40px;
  padding: 36px var(--tb-sheet-inset);
 }

 .tb-site-header__overlay-link {
  display: block;
  padding-block: 4px;
  font-family: var(--site-font-display);
  font-size: clamp(28px, 4vw, 40px);
  font-weight: var(--site-heading-weight);
  line-height: 1.15;
  color: var(--site-heading);
  text-decoration: none;
 }

 a.tb-site-header__overlay-link:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .tb-site-header__overlay .tb-site-header__substack {
  padding: 4px 0 0;
 }

 @media (prefers-reduced-motion: reduce) {
  .tb-site-header,
  .tb-site-header__panel {
   transition: none;
  }

  .tb-site-header__panel {
   transform: none;
  }
 }

 /* Under 860px (sooner if the bar is crowded, which only Logo left is): the
    name, the pins and the Menu toggle. The rows that won't fit move into the
    menu. The button layout is the same at every width, less its utility row. */
 @media (max-width: 859px) {
  .tb-site-header__bar {
   min-height: 60px;
   gap: 8px;
   padding-block: 8px;
  }

  .tb-site-header__name {
   flex: 0 1 auto;
   min-width: 0;
   margin-right: auto;
   overflow: hidden;
   font-size: 18px;
   text-overflow: ellipsis;
   white-space: nowrap;
  }

  .tb-site-header__notice-text {
   overflow: visible;
   white-space: normal;
  }

  .tb-site-header__utility,
  .tb-site-header__nav,
  .tb-site-header__icons,
  .tb-site-header:not(.tb-site-header--button) .tb-site-header__buttons {
   display: none;
  }

  .tb-site-header__menu {
   display: block;
  }

  .tb-site-header__pins {
   display: flex;
  }

  .tb-site-header__overlay {
   grid-template-columns: minmax(0, 1fr);
  }
 }

 @media (max-width: 1079px) {
  .tb-site-header.is-crowded .tb-site-header__nav,
  .tb-site-header.is-crowded .tb-site-header__icons,
  .tb-site-header.is-crowded .tb-site-header__buttons,
  .tb-site-header.is-crowded .tb-site-header__utility {
   display: none;
  }

  .tb-site-header.is-crowded .tb-site-header__name {
   margin-right: auto;
  }

  .tb-site-header.is-crowded .tb-site-header__menu {
   display: block;
  }

  .tb-site-header.is-crowded .tb-site-header__pins {
   display: flex;
  }
 }

 /* The look (headerSchema `look`): the bar's background, height, edge,
    button and logo size, drawn on the site's own variables so nothing can
    clash with Branding. See-through wins while it lasts. */
 .tb-site-header--height-compact .tb-site-header__bar {
  min-height: 56px;
  padding-block: 8px;
 }

 .tb-site-header--height-roomy .tb-site-header__bar {
  min-height: 84px;
  padding-block: 18px;
 }

 .tb-site-header--edge-none.tb-site-header,
 .tb-site-header--edge-shadow.tb-site-header {
  border-bottom-color: transparent;
 }

 .tb-site-header--edge-shadow.tb-site-header {
  box-shadow: 0 2px 14px color-mix(in srgb, var(--site-heading) 10%, transparent);
 }

 .tb-site-header--logo-small .tb-site-header__logo {
  height: 32px;
 }

 .tb-site-header--logo-large .tb-site-header__logo {
  max-width: 240px;
  height: 52px;
 }

 .tb-site-header--cta-outline .tb-site-header__cta {
  box-shadow: inset 0 0 0 1.5px currentColor;
  background: transparent;
  color: var(--site-heading);
 }

 .tb-site-header--bg-brand {
  --tb-look-bg: var(--site-accent);
  --tb-look-ink: var(--site-accent-ink);
 }

 .tb-site-header--bg-dark {
  --tb-look-bg: var(--site-dark);
  --tb-look-ink: var(--site-dark-ink);
 }

 /* The page's own colors are kept for what opens out of the bar: the
    dropdowns and the phone menu stay on the page's background. */
 :is(.tb-site-header--bg-brand, .tb-site-header--bg-dark, .tb-site-header--bg-custom).tb-site-header {
  --tb-page-accent: var(--site-accent);
  --tb-page-accent-ink: var(--site-accent-ink);
  --tb-page-heading: var(--site-heading);
  --tb-page-body: var(--site-body);
  --tb-page-muted: var(--site-muted);
  --tb-page-border: var(--site-border);
  --tb-page-surface: var(--site-surface);
  background: var(--tb-look-bg);
 }

 :is(.tb-site-header--bg-brand, .tb-site-header--bg-dark, .tb-site-header--bg-custom).tb-site-header :is(.tb-site-header__bar, .tb-site-header__utility) {
  --site-heading: var(--tb-look-ink);
  --site-body: var(--tb-look-ink);
  --site-muted: color-mix(in srgb, var(--tb-look-ink) 78%, transparent);
  --site-border: color-mix(in srgb, var(--tb-look-ink) 25%, transparent);
  --site-surface: color-mix(in srgb, var(--tb-look-ink) 12%, transparent);
 }

 /* On the brand color the button can't be the brand color too: it turns
    over, ink for its background and the brand color for its words. */
 .tb-site-header--bg-brand.tb-site-header .tb-site-header__bar {
  --site-accent: var(--tb-look-ink);
  --site-accent-ink: var(--tb-look-bg);
 }

 :where(.tb-site-header--bg-brand, .tb-site-header--bg-dark, .tb-site-header--bg-custom).tb-site-header :where(.tb-site-header__panel, .tb-site-header__sheet) {
  --site-accent: var(--tb-page-accent);
  --site-accent-ink: var(--tb-page-accent-ink);
  --site-heading: var(--tb-page-heading);
  --site-body: var(--tb-page-body);
  --site-muted: var(--tb-page-muted);
  --site-border: var(--tb-page-border);
  --site-surface: var(--tb-page-surface);
 }

 /* Palette colors (look.colors, FB-123). The bar's own colors come from the
    inline --tb-look-* the component sets; the main button takes its own pair
    (--tb-btn-*), and a button the brand color sits on can't be the brand
    color too, so it turns over as it does on the Brand background. */
 .tb-site-header--bg-custom:not(.tb-site-header--btn-custom) .tb-site-header__bar {
  --site-accent: var(--tb-look-ink);
  --site-accent-ink: var(--tb-look-bg);
 }

 .tb-site-header--btn-custom.tb-site-header .tb-site-header__cta:not(.tb-site-header__cta--outline) {
  background: var(--tb-btn-bg);
  color: var(--tb-btn-ink);
 }

 .tb-site-header--btn-custom.tb-site-header--cta-outline.tb-site-header .tb-site-header__cta[data-tb-button='primary'] {
  background: transparent;
  color: var(--tb-btn-bg);
 }

 /* Which of the brand's two text fonts the bar and its menus are set in. */
 .tb-site-header--font-display {
  font-family: var(--site-font-display);
 }

 .tb-site-header--font-body {
  font-family: var(--site-font-body);
 }

 /* Width (look.width): full runs the rows edge to edge, less the gutter. */
 .tb-site-header--width-full .tb-wrap {
  width: calc(100% - 2 * var(--site-gutter));
  max-width: none;
 }

 /* A logo height in px (look.logoPx), on wide screens and on phones. The bar
    is the logo plus Space around: 8, 16 or 24 above and below. */
 .tb-site-header--logo-px .tb-site-header__logo {
  max-width: calc(var(--tb-logo-h) * 5);
  height: var(--tb-logo-h);
 }

 .tb-site-header--logo-px .tb-site-header__bar {
  min-height: 0;
  padding-block: 16px;
 }

 .tb-site-header--logo-px.tb-site-header--height-compact .tb-site-header__bar {
  padding-block: 8px;
 }

 .tb-site-header--logo-px.tb-site-header--height-roomy .tb-site-header__bar {
  padding-block: 24px;
 }

 @media (max-width: 859px) {
  .tb-site-header--logo-px .tb-site-header__logo {
   max-width: calc(var(--tb-logo-h-phone) * 5);
   height: var(--tb-logo-h-phone);
  }
 }

 /* Menu text (look.menuText): the bar's links and buttons, never the phone
    menu, which keeps the words as typed. */
 .tb-site-header--text-s .tb-site-header__link {
  font-size: 13.5px;
 }

 .tb-site-header--text-l .tb-site-header__link {
  font-size: 16px;
 }

 .tb-site-header--text-l .tb-site-header__buttons .tb-site-header__cta,
 .tb-site-header--text-l .tb-site-header__pins .tb-site-header__cta,
 .tb-site-header--text-l .tb-site-header__sheet-top .tb-site-header__cta {
  padding: 10px 13px;
  font-size: 18px;
 }

 .tb-site-header--caps .tb-site-header__links > li > .tb-site-header__link {
  text-transform: uppercase;
 }

 /* The page being looked at (look.current), on the bar and in the menu. */
 .tb-site-header--here-faded .tb-site-header__link[aria-current='page'],
 .tb-site-header--here-faded .tb-site-header__link[data-here],
 .tb-site-header--here-faded .tb-site-header__row[aria-current='page'] {
  opacity: 0.45;
 }

 .tb-site-header--here-brand .tb-site-header__link[aria-current='page'],
 .tb-site-header--here-brand .tb-site-header__link[data-here],
 .tb-site-header--here-brand .tb-site-header__row[aria-current='page'] {
  color: var(--site-accent);
 }

 .tb-site-header--here-underline .tb-site-header__link[aria-current='page'],
 .tb-site-header--here-underline .tb-site-header__link[data-here] {
  box-shadow: inset 0 -2px 0 currentColor;
 }

 .tb-site-header--here-underline .tb-site-header__row[aria-current='page'] {
  text-decoration: underline;
  text-underline-offset: 6px;
 }

 /* The menu button (phone.toggle): the icon alone, bigger, with no box. */
 .tb-site-header--toggle-icon .tb-site-header__toggle {
  justify-content: center;
  min-width: 44px;
  border-color: transparent;
  padding: 4px;
 }

 .tb-site-header--toggle-icon .tb-site-header__toggle svg {
  width: 40px;
  height: 40px;
  stroke-width: 1.6;
 }

 .tb-site-header--toggle-icon .tb-site-header__menu > .tb-site-header__toggle .tb-site-header__when-shut,
 .tb-site-header--toggle-icon .tb-site-header__menu[open] > .tb-site-header__toggle .tb-site-header__when-open {
  display: none;
 }

 .tb-site-header--toggle-icon .tb-site-header__menu[open] > .tb-site-header__toggle {
  background: none;
 }

 /* The main button at the top of the open menu (phone.buttonAt). */
 .tb-site-header__sheet-top {
  margin: 0;
  padding: 20px var(--tb-sheet-inset) 8px;
 }

 /* Phone and email, and the social icons, from Site details (phone.extras). */
 .tb-site-header__extras {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-inline: var(--tb-sheet-inset);
  border-top: 1px solid var(--site-border);
  padding-block: 24px;
 }

 .tb-site-header__contact {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-site-header__contact-link {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  font-size: 15px;
  font-weight: 600;
  color: var(--site-heading);
  text-decoration: none;
  overflow-wrap: anywhere;
 }

 .tb-site-header__social--extras {
  justify-content: center;
  gap: 14px;
  color: var(--site-accent);
 }

 .tb-site-header__social--extras .tb-site-header__network {
  width: 48px;
  height: 48px;
  color: var(--site-accent);
 }

 .tb-site-header__social--extras svg {
  width: 32px;
  height: 32px;
 }

 /* Drawer (phone.style): the menu slides in from the right as a white panel
    over the dimmed page, with big words and no rules, and the toggle turns
    into its close button in the corner. */
 .tb-site-header--phone-drawer .tb-site-header__menu[open]::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 55;
  background: color-mix(in srgb, var(--site-dark) 62%, transparent);
 }

 .tb-site-header--phone-drawer .tb-site-header__sheet {
  --tb-sheet-inset: 34px;
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: auto;
  z-index: 60;
  width: min(352px, calc(100vw - 38px));
  height: 100vh;
  height: 100dvh;
  border-bottom: 0;
  padding-top: 76px;
  box-shadow: -8px 0 30px color-mix(in srgb, var(--site-dark) 22%, transparent);
 }

 .tb-site-header--phone-drawer .tb-site-header__menu[open] > .tb-site-header__toggle {
  position: fixed;
  top: 16px;
  right: 14px;
  z-index: 61;
  border-color: transparent;
  background: none;
 }

 .tb-site-header--phone-drawer .tb-site-header__stack > li + li {
  border-top: 0;
 }

 .tb-site-header--phone-drawer .tb-site-header__row {
  min-height: 0;
  padding-block: 12px;
  font-family: var(--site-font-display);
  font-size: 30px;
  font-weight: var(--site-heading-weight);
  line-height: 1.15;
 }

 .tb-site-header--phone-drawer .tb-site-header__sheet-foot {
  border-top: 0;
 }
</style>
