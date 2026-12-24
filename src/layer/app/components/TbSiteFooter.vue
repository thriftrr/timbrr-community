<script setup>
 // The site's footer, on the site's dark band (docs/README.md § Header and
 // footer; the data is footerSchema in schema/frames.js). Three layouts:
 // columns of links, everything centered, or one slim row. Around them, a
 // newsletter row, the business's hours, address and phone from Site details,
 // social links, and the small print. The newsletter is words and a link,
 // not a box: forms don't send yet, and a box that swallows an address on a
 // live site is worse than a link.
 //
 // `site.frame.footer` says what to draw: `false` draws nothing, an object is
 // a footer from the Library, in the old shape or the new (footerData), and
 // null or missing turns the site's own menu into footer data, so there's
 // only this one way through. The studio's canvas draws it under the page in
 // Render view, and a published page (pages/[...slug].vue) draws it the same
 // way. Links go through safeHref, and a page on this site through the
 // router, as in the header.
 import { NuxtLink } from '#components';
 import { addressLines, groupHours, paletteVar, socialLinks, telHref } from '../../schema/frame-render.js';
 import { frameParsers, loadFrameParsers } from '../utils/frame-parsers.js';

 const props = defineProps({
  site: { type: Object, required: true }, // { name, domain, nav: NavItem[], details?, frame?: { footer } }
 });

 const chosen = computed(() => props.site.frame?.footer);
 // A published page's footer comes filled by the site's server
 // (server/utils/live-blocks.js); anything else (the canvas, a draft) is
 // filled here, with the schema loaded first, and only then.
 if (!chosen.value?.filled && chosen.value !== false) await loadFrameParsers();
 const footer = computed(() => {
  if (chosen.value === false) return null;
  if (chosen.value?.filled) return chosen.value;
  const parse = frameParsers();
  if (!parse) {
   loadFrameParsers();
   return null;
  }
  return parse.footerData(chosen.value && typeof chosen.value === 'object' ? chosen.value : parse.footerFromSite(props.site));
 });
 const name = computed(() => String(props.site.name || props.site.domain || ''));
 // What stands for the site (brand): its name, the brand's logo (its name
 // when there's no logo), or nothing.
 const brand = computed(() => footer.value?.brand ?? 'name');
 const logo = computed(() => {
  const image = props.site.brand?.logo;
  const src = brand.value === 'logo' ? safeSrc(image?.src) : '';
  return src ? { src, alt: image.alt || name.value } : null;
 });

 // The page being looked at, for look.current (TbSiteHeader's isHere).
 const route = useRoute();
 function isHere(to) {
  if (typeof to !== 'string' || !to.startsWith('/')) return false;
  const path = to.split(/[?#]/)[0].replace(/\/+$/, '');
  const here = route.path.replace(/\/+$/, '');
  return path === '' ? here === '' : here === path || here.startsWith(`${path}/`);
 }
 const year = new Date().getFullYear();

 // The items without links under them share one column, unheaded; each
 // item with some is a column of those links.
 const columns = computed(() => {
  const items = named(footer.value?.columns).map((item) => ({ ...linked(item), here: isHere(item.to), children: item.layout === 'link' ? [] : named(item.children).map((child) => ({ ...linked(child), here: isHere(child.to) })) }));
  const loose = items.filter((item) => !item.children.length);
  return [
   ...(loose.length ? [{ heading: '', links: loose }] : []),
   ...items.filter((item) => item.children.length).map((item) => ({ heading: item.label, links: item.children })),
  ];
 });

 const forms = useTimbrrForms();
 const newsletterForm = computed(() => {
  const row = footer.value?.newsletter;
  return row?.on && row.form ? formNamed(forms.value, row.form) : null;
 });

 const newsletter = computed(() => {
  const row = footer.value?.newsletter;
  if (!row?.on || !(row.headline.trim() || row.label.trim() || newsletterForm.value)) return null;
  return linked(row);
 });

 // The icons come from Site details (FB-122), when the switch is on. A footer
 // not converted yet has no switch and follows its own old list, which is
 // drawn with Site details' until convert-blocks has moved it there.
 const social = computed(() => {
  const legacy = footer.value?.social ?? [];
  if (!(footer.value?.showSocial ?? legacy.length > 0)) return [];
  return socialLinks(props.site.details, legacy)
   .map((row) => ({ ...row, href: safeHref(row.href) }))
   .filter((row) => row.href);
 });

 // The footer's own colors and font, from the palette (FB-123): the band's
 // two colors (--tb-foot-bg and --tb-foot-ink, which start as the dark band's)
 // are set on the footer itself, so every rule under it follows.
 const look = computed(() => {
  const { colors, font, social: icons } = footer.value?.look ?? { colors: {}, font: '' };
  const style = {};
  if (paletteVar(colors.bg)) style['--tb-foot-bg'] = paletteVar(colors.bg);
  if (paletteVar(colors.ink)) style['--tb-foot-ink'] = paletteVar(colors.ink);
  // The social icons' own color, and the floating button's offset block.
  if (paletteVar(icons?.color)) style['--tb-foot-social'] = paletteVar(icons.color);
  if (paletteVar(footer.value?.floating?.color)) style['--tb-float-block'] = paletteVar(footer.value.floating.color);
  return { style, font };
 });

 // From Site details, each only when its switch is on and there's something
 // to show.
 const details = computed(() => props.site.details ?? null);
 const hours = computed(() => (footer.value?.contact.hours ? groupHours(details.value?.hours) : []));
 // Today's and the next two weeks' closed days and special hours, at most
 // three, under the hours: worked out by the date in the site's own time
 // zone when the page is drawn (pages are kept a minute at the edge).
 const specials = computed(() => (hours.value.length ? upcomingSpecialDays(details.value?.closedDays, details.value?.timezone, new Date(), 14).slice(0, 3) : []));
 const address = computed(() => (footer.value?.contact.address ? addressLines(details.value) : []));
 // On a site with two or more locations, the visitor's chosen one's number once the
 // browser knows it, when it has one (docs/locations.md § The blocks); the
 // primary's (Site details) before that and otherwise. It listens for the
 // runtime's timbrr:location event and imports nothing, so a one-location
 // site's footer is the code it always was.
 const chosenPhone = ref('');
 const canvasHere = useCanvas();
 let stopLocation = null;
 onMounted(() => {
  if (canvasHere || !Array.isArray(props.site?.locations) || props.site.locations.length < 2) return;
  const take = (location) => (chosenPhone.value = typeof location?.phone === 'string' ? location.phone.trim() : '');
  const heard = (event) => take(event.detail?.location);
  document.addEventListener('timbrr:location', heard);
  stopLocation = () => document.removeEventListener('timbrr:location', heard);
  take(window.timbrrLocation?.chosen);
 });
 onBeforeUnmount(() => stopLocation?.());
 const phone = computed(() => {
  const own = footer.value?.contact.phone ? String(details.value?.phone ?? '').trim() : '';
  return own && chosenPhone.value ? chosenPhone.value : own;
 });
 const hasContact = computed(() => Boolean(hours.value.length || address.value.length || phone.value));

 // The footer's own small-print links, then "How we count visits" when the
 // studio says to show it (analytics on, and the owner's howWeCountLink).
 const legalLinks = computed(() => [...named(footer.value?.legal_links).map(linked), ...(props.site.analytics?.howWeCountLink ? [{ label: 'How we count visits', link: { is: NuxtLink, to: HOW_WE_COUNT_PATH } }] : [])]);
 const legal = computed(() => footer.value?.legal.trim() || `© ${year} ${name.value}`);

 // "Report this site" (the studio's docs/payments-safety.md): on every
 // site, small, even when the owner turned the footer off, so it can't be
 // hidden. It names the page it came from.
 const report = computed(() => ({ path: REPORT_PATH, query: route.path.startsWith('/__timbrr') ? {} : { from: route.path } }));

 // The floating button, when it's on and has both words and somewhere to go.
 const floating = computed(() => {
  const row = footer.value?.floating;
  if (!row?.on || !row.label.trim()) return null;
  const link = linkTo(row);
  return link.is === 'span' ? null : { label: row.label, link };
 });

 // Items with a label to show; anything else is left out.
 function named(list) {
  return Array.isArray(list) ? list.filter((item) => typeof item?.label === 'string' && item.label.trim()) : [];
 }

 function linked(item) {
  return { ...item, link: linkTo(item) };
 }

 // A page on this site through the router, anything else safe as a plain
 // link, and nowhere to go as just the label (TbSiteHeader's linkTo). A web
 // address opens in a new tab unless the item's "Open in a new tab" box
 // says otherwise (`to_new_tab`, app/utils/new-tab.js).
 function linkTo(item) {
  const to = item.kind === 'none' ? undefined : safeHref(item.to);
  if (!to) return { is: 'span' };
  if (to.startsWith('/') && item.to_new_tab !== true) return { is: NuxtLink, to };
  return { is: 'a', href: to, ...tabAttrs(to, item.to_new_tab) };
 }
</script>

<template>
 <footer
  v-if="footer"
  class="tb-site-footer"
  :class="[`tb-site-footer--${footer.layout}`, look.font && `tb-site-footer--font-${look.font}`, `tb-site-footer--edge-${footer.look.edge}`, `tb-site-footer--text-${footer.look.links.size}`, `tb-site-footer--here-${footer.look.current}`, `tb-site-footer--social-${footer.look.social.size}`, `tb-site-footer--legal-${footer.look.legal}`, { 'tb-site-footer--floating': floating, 'tb-site-footer--caps': footer.look.links.case === 'upper', 'tb-site-footer--social-own': look.style['--tb-foot-social'] }]"
  :style="look.style"
 >
  <component :is="floating.link.is" v-if="floating" :to="floating.link.to" :href="floating.link.href" :target="floating.link.target" :rel="floating.link.rel" class="tb-site-float" :class="`tb-site-float--${footer.floating.style}`">{{ floating.label }}</component>
  <div v-if="newsletter" class="tb-site-footer__newsletter">
   <div class="tb-wrap tb-site-footer__newsletter-row">
    <p v-if="newsletter.headline.trim()" class="tb-site-footer__newsletter-words">{{ newsletter.headline }}</p>
    <TbForm v-if="newsletterForm" :form="newsletterForm" compact class="tb-site-footer__newsletter-form" />
    <component :is="newsletter.link.is" v-else-if="newsletter.label.trim()" :to="newsletter.link.to" :href="newsletter.link.href" class="tb-site-footer__button">{{ newsletter.label }}</component>
   </div>
  </div>

  <div class="tb-wrap tb-site-footer__main" :style="{ '--tb-site-footer-columns': Math.max(1, columns.length) }">
   <div v-if="brand !== 'none' || social.length" class="tb-site-footer__brand">
    <NuxtLink v-if="brand !== 'none'" to="/" class="tb-site-footer__name">
     <img v-if="logo" class="tb-site-footer__logo" :src="logo.src" :alt="logo.alt" />
     <template v-else>{{ name }}</template>
    </NuxtLink>
    <ul v-if="social.length" class="tb-site-footer__social">
     <li v-for="row in social" :key="row.network + row.href">
      <a class="tb-site-footer__network" :href="row.href" v-bind="tabAttrs(row.href)" :aria-label="row.label">
       <svg width="18" height="18" viewBox="0 0 24 24" :fill="row.line ? 'none' : 'currentColor'" :stroke="row.line ? 'currentColor' : 'none'" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path :d="row.path" />
       </svg>
      </a>
     </li>
    </ul>
   </div>

   <nav v-if="columns.length" class="tb-site-footer__nav" aria-label="Footer">
    <div v-for="(column, index) in columns" :key="index" class="tb-site-footer__column">
     <p v-if="column.heading && footer.layout !== 'slim' && footer.layout !== 'row'" class="tb-site-footer__heading">{{ column.heading }}</p>
     <ul class="tb-site-footer__links">
      <li v-for="(entry, at) in column.links" :key="at">
       <component :is="entry.link.is" :to="entry.link.to" :href="entry.link.href" :target="entry.link.target" :rel="entry.link.rel" class="tb-site-footer__link" :aria-current="entry.here ? 'page' : undefined">{{ entry.label }}</component>
      </li>
     </ul>
    </div>
   </nav>

   <div v-if="hasContact" class="tb-site-footer__contact">
    <div v-if="hours.length">
     <p class="tb-site-footer__heading">Hours</p>
     <dl class="tb-site-footer__hours">
      <div v-for="row in hours" :key="row.days" class="tb-site-footer__hours-row">
       <dt>{{ row.days }}</dt>
       <dd>{{ row.hours }}</dd>
      </div>
     </dl>
     <ul v-if="specials.length" class="tb-site-footer__specials" role="list">
      <li v-for="day in specials" :key="day.from + day.to">{{ day.line }}</li>
     </ul>
    </div>
    <div v-if="address.length">
     <p class="tb-site-footer__heading">Visit</p>
     <address class="tb-site-footer__address">
      <template v-for="(line, index) in address" :key="index">
       {{ line }}<br v-if="index < address.length - 1" />
      </template>
     </address>
    </div>
    <div v-if="phone">
     <p class="tb-site-footer__heading">Call</p>
     <a v-if="telHref(phone)" :href="telHref(phone)" class="tb-site-footer__link">{{ phone }}</a>
     <span v-else>{{ phone }}</span>
    </div>
   </div>
  </div>

  <div class="tb-wrap tb-site-footer__fine">
   <span class="tb-site-footer__legal">{{ legal }}</span>
   <ul v-if="legalLinks.length" class="tb-site-footer__legal-links">
    <li v-for="(entry, index) in legalLinks" :key="index">
     <component :is="entry.link.is" :to="entry.link.to" :href="entry.link.href" :target="entry.link.target" :rel="entry.link.rel" class="tb-site-footer__link">{{ entry.label }}</component>
    </li>
   </ul>
   <span class="tb-site-footer__built">Built on Timbrr · <NuxtLink :to="report" class="tb-site-footer__link" rel="nofollow">Report this site</NuxtLink></span>
  </div>
 </footer>
 <p v-else class="tb-site-report"><NuxtLink :to="report" rel="nofollow">Report this site</NuxtLink></p>
</template>

<style>
 .tb-site-report {
  margin: 0;
  padding: 12px var(--site-gutter, 20px);
  font-size: 12px;
  text-align: center;
  color: var(--site-body);
 }

 .tb-site-report a {
  color: inherit;
 }

 /* The dark band closing the page: the name in the display face, then the
    links in columns, then a ruled-off line of small print. Every color is
    the dark band's ink mixed down, so it reads on whatever --site-dark is. */
 .tb-site-footer {
  --tb-foot-bg: var(--site-dark);
  --tb-foot-ink: var(--site-dark-ink);
  background: var(--tb-foot-bg);
  color: color-mix(in srgb, var(--tb-foot-ink) 70%, var(--site-muted));
 }

 /* Which of the brand's two text fonts it's set in (look.font). */
 .tb-site-footer--font-display {
  font-family: var(--site-font-display);
 }

 .tb-site-footer--font-body {
  font-family: var(--site-font-body);
 }

 /* The floating button: the brand color in the bottom corner of the screen,
    over the page as it scrolls and clear of a phone's home bar. It sits
    under the header's menus (30 and up). The footer leaves room below its
    small print, so at the end of the page the button covers nothing. */
 .tb-site-float {
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));
  z-index: 20;
  display: inline-flex;
  align-items: center;
  max-width: calc(100vw - 32px);
  min-height: 48px;
  border-radius: var(--site-control-radius);
  padding: 12px 20px;
  background: var(--site-accent);
  box-shadow: 0 10px 24px -8px rgb(0 0 0 / 0.45);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--site-accent-ink);
  text-decoration: none;
  transition:
   transform 200ms cubic-bezier(0.16, 1, 0.3, 1),
   filter 120ms ease;
 }

 .tb-site-float:hover {
  filter: brightness(1.08);
  transform: translateY(-2px);
 }

 .tb-site-float:focus-visible {
  outline: 2px solid var(--site-accent-ink);
  outline-offset: -5px;
 }

 .tb-site-footer--floating {
  padding-bottom: 72px;
 }

 @media (prefers-reduced-motion: reduce) {
  .tb-site-float {
   transition: none;
  }

  .tb-site-float:hover {
   transform: none;
  }
 }

 @media print {
  .tb-site-float {
   display: none;
  }
 }

 /* The newsletter: its words and a form, or a button to wherever the sign-up
    lives. */
 .tb-site-footer__newsletter-form {
  flex: 1 1 320px;
  min-width: 0;
  max-width: 460px;
 }

 /* The words around the boxes take the footer's colors; the boxes keep their
    own, which are the page's. */
 .tb-site-footer__newsletter-form .tb-form__label,
 .tb-site-footer__newsletter-form .tb-form__optional,
 .tb-site-footer__newsletter-form .tb-form__consent-row,
 .tb-site-footer__newsletter-form .tb-form__help,
 .tb-site-footer__newsletter-form .tb-form__sent {
  color: inherit;
 }

 .tb-site-footer__newsletter-form .tb-form__error {
  color: inherit;
  font-weight: 600;
 }

 .tb-site-footer__newsletter {
  border-bottom: 1px solid color-mix(in srgb, var(--tb-foot-ink) 12%, transparent);
 }

 .tb-site-footer__newsletter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 28px;
  padding-block: 22px;
 }

 .tb-site-footer__newsletter-words {
  flex: 1 1 280px;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
  line-height: 1.25;
  color: var(--tb-foot-ink);
 }

 .tb-site-footer__button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: var(--site-control-radius);
  padding: 10px 16px;
  background: var(--tb-foot-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--tb-foot-bg);
  text-decoration: none;
  transition: filter 120ms ease;
 }

 a.tb-site-footer__button:hover {
  filter: brightness(0.92);
 }

 .tb-site-footer__main {
  display: flex;
  gap: 28px 40px;
  padding-block: clamp(36px, 5vw, 52px) clamp(28px, 4vw, 36px);
 }

 .tb-site-footer__brand {
  flex: 1.4 1 0;
  min-width: 0;
 }

 .tb-site-footer__name {
  font-family: var(--site-font-display);
  font-size: 20px;
  font-weight: var(--site-heading-weight);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--tb-foot-ink);
  text-decoration: none;
  overflow-wrap: anywhere;
 }

 .tb-site-footer__social {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0 0 -9px;
  padding: 0;
  list-style: none;
 }

 .tb-site-footer__network {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--site-control-radius);
  color: inherit;
  transition: color 120ms ease;
 }

 .tb-site-footer__network:hover {
  background: color-mix(in srgb, var(--tb-foot-ink) 12%, transparent);
  color: var(--tb-foot-ink);
 }

 .tb-site-footer__nav {
  display: flex;
  flex: var(--tb-site-footer-columns, 1) 1 0;
  gap: 24px 32px;
  min-width: 0;
 }

 .tb-site-footer__column {
  flex: 1 1 0;
  min-width: 0;
 }

 .tb-site-footer__heading {
  margin: 0 0 10px;
  font-family: var(--site-font-mono);
  font-size: 11.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--site-eyebrow) 55%, var(--tb-foot-ink));
 }

 .tb-site-footer__links {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 14.5px;
  line-height: 1.5;
 }

 .tb-site-footer__link {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding-block: 1px;
  color: inherit;
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: color 120ms ease;
 }

 a.tb-site-footer__link:hover,
 .tb-site-footer__name:hover {
  color: var(--tb-foot-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
 }

 .tb-site-footer a:focus-visible {
  outline: 2px solid var(--tb-foot-ink);
  outline-offset: 3px;
  border-radius: calc(var(--site-radius) / 3);
 }

 /* What Site details has: one more column in the row. */
 .tb-site-footer__contact {
  display: flex;
  flex: 1.2 1 0;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  font-size: 14.5px;
  line-height: 1.5;
 }

 .tb-site-footer__hours {
  display: grid;
  gap: 2px;
  margin: 0;
 }

 .tb-site-footer__hours-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 14px;
 }

 .tb-site-footer__hours dd {
  margin: 0;
 }

 /* Closed days and special hours, under the week. */
 .tb-site-footer__specials {
  display: grid;
  gap: 2px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-weight: 600;
 }

 .tb-site-footer__address {
  font-style: normal;
 }

 .tb-site-footer__fine {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 24px;
  border-top: 1px solid color-mix(in srgb, var(--tb-foot-ink) 12%, transparent);
  padding-block: 16px 20px;
  font-size: 12.5px;
  color: color-mix(in srgb, var(--tb-foot-ink) 62%, var(--tb-foot-bg));
 }

 .tb-site-footer__legal-links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .tb-site-footer__built {
  margin-left: auto;
 }

 @media (max-width: 640px) {
  .tb-site-footer__main {
   flex-direction: column;
  }

  .tb-site-footer__brand,
  .tb-site-footer__nav,
  .tb-site-footer__contact {
   flex: none;
  }

  .tb-site-footer__nav {
   flex-wrap: wrap;
  }

  .tb-site-footer__column {
   flex-basis: 140px;
  }

  .tb-site-footer__hours-row {
   justify-content: flex-start;
  }

  .tb-site-footer__built {
   margin-left: 0;
  }
 }

 /* Centered: everything on one axis, down the middle of the band. */
 .tb-site-footer--centered .tb-site-footer__newsletter-row {
  flex-direction: column;
  text-align: center;
 }

 .tb-site-footer--centered .tb-site-footer__newsletter-words {
  flex: none;
 }

 .tb-site-footer--centered .tb-site-footer__main {
  flex-direction: column;
  align-items: center;
  text-align: center;
 }

 .tb-site-footer--centered .tb-site-footer__brand,
 .tb-site-footer--centered .tb-site-footer__nav,
 .tb-site-footer--centered .tb-site-footer__contact {
  flex: none;
 }

 .tb-site-footer--centered .tb-site-footer__social {
  justify-content: center;
  margin-left: 0;
 }

 .tb-site-footer--centered .tb-site-footer__nav {
  flex-wrap: wrap;
  justify-content: center;
  gap: 24px 48px;
  width: 100%;
 }

 .tb-site-footer--centered .tb-site-footer__column {
  flex: 0 1 auto;
 }

 .tb-site-footer--centered .tb-site-footer__contact {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px 48px;
 }

 .tb-site-footer--centered .tb-site-footer__hours-row {
  justify-content: center;
 }

 .tb-site-footer--centered .tb-site-footer__fine {
  justify-content: center;
  text-align: center;
 }

 .tb-site-footer--centered .tb-site-footer__built {
  width: 100%;
  margin-left: 0;
 }

 /* Slim: one row, the name and then every link without its heading, over the
    small print with no rule between. Themes restyle this footer with :root
    rules (TbSiteHeader says why that matters); these stay on properties
    themes leave alone. */
 .tb-site-footer--slim .tb-site-footer__main {
  flex-wrap: wrap;
  align-items: center;
  padding-block: 22px 12px;
 }

 .tb-site-footer--slim .tb-site-footer__brand {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px 16px;
 }

 .tb-site-footer--slim .tb-site-footer__social {
  margin: 0;
 }

 .tb-site-footer--slim .tb-site-footer__nav {
  flex: 1 1 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px 22px;
 }

 /* Shrinks with the row, so its links wrap instead of running off it. */
 .tb-site-footer--slim .tb-site-footer__column {
  flex: 0 1 auto;
 }

 .tb-site-footer--slim .tb-site-footer__links {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px 22px;
 }

 .tb-site-footer--slim .tb-site-footer__contact {
  flex: 1 0 100%;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px 32px;
  font-size: 13.5px;
 }

 .tb-site-footer--slim .tb-site-footer__heading {
  display: none;
 }

 .tb-site-footer--slim .tb-site-footer__hours {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 16px;
 }

 .tb-site-footer--slim .tb-site-footer__fine {
  border-top: 0;
  padding-block: 0 18px;
 }

 @media (max-width: 640px) {
  .tb-site-footer--slim .tb-site-footer__main {
   align-items: flex-start;
  }

  .tb-site-footer--slim .tb-site-footer__nav {
   flex: none;
   justify-content: flex-start;
  }
 }

 /* What sits between the page and the footer (look.edge). */
 .tb-site-footer--edge-line {
  border-top: 1px solid color-mix(in srgb, var(--tb-foot-ink) 14%, var(--tb-foot-bg));
 }

 .tb-site-footer--edge-shadow {
  box-shadow: inset 0 16px 18px -16px rgb(0 0 0 / 0.22);
 }

 .tb-site-footer__logo {
  display: block;
  width: auto;
  max-width: 200px;
  height: 56px;
  object-fit: contain;
 }

 /* Link text (look.links): size, and caps for the links, never the small
    print. */
 .tb-site-footer--text-s .tb-site-footer__links {
  font-size: 13px;
 }

 .tb-site-footer--text-l .tb-site-footer__links {
  font-size: 16px;
 }

 .tb-site-footer--caps .tb-site-footer__links {
  font-weight: 700;
  text-transform: uppercase;
  color: var(--tb-foot-ink);
 }

 /* The page being looked at (look.current). */
 .tb-site-footer--here-faded .tb-site-footer__link[aria-current='page'] {
  opacity: 0.5;
 }

 .tb-site-footer--here-brand .tb-site-footer__link[aria-current='page'] {
  color: var(--site-accent);
 }

 .tb-site-footer--here-underline .tb-site-footer__link[aria-current='page'] {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 /* Social icons (look.social): their own color, and a large size. */
 .tb-site-footer--social-own .tb-site-footer__network {
  color: var(--tb-foot-social);
 }

 .tb-site-footer--social-large .tb-site-footer__network {
  width: 48px;
  height: 48px;
 }

 .tb-site-footer--social-large .tb-site-footer__network svg {
  width: 34px;
  height: 34px;
 }

 /* The legal line (look.legal): bold, in the footer's own ink. */
 .tb-site-footer--legal-bold .tb-site-footer__legal {
  font-family: var(--site-font-display);
  font-size: 15px;
  font-weight: 700;
  color: var(--tb-foot-ink);
 }

 /* One row: every link across the middle, a short rule, the icons, then the
    small print, centered. */
 .tb-site-footer--row .tb-site-footer__main {
  flex-direction: column;
  align-items: center;
  gap: 0;
  padding-block: clamp(32px, 5vw, 52px) 18px;
  text-align: center;
 }

 .tb-site-footer--row .tb-site-footer__nav {
  flex: none;
  justify-content: center;
  width: min(100%, 520px);
  border-bottom: 1px solid color-mix(in srgb, var(--tb-foot-ink) 14%, transparent);
  padding-bottom: 26px;
 }

 .tb-site-footer--row .tb-site-footer__column {
  flex: 0 1 auto;
 }

 .tb-site-footer--row .tb-site-footer__links {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 34px;
 }

 .tb-site-footer--row .tb-site-footer__brand {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  order: 2;
  padding-top: 20px;
 }

 .tb-site-footer--row .tb-site-footer__social {
  justify-content: center;
  margin: 0;
 }

 .tb-site-footer--row .tb-site-footer__name + .tb-site-footer__social {
  margin-top: 10px;
 }

 .tb-site-footer--row .tb-site-footer__contact {
  flex: none;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: center;
  order: 3;
  gap: 8px 32px;
  padding-top: 16px;
 }

 .tb-site-footer--row .tb-site-footer__fine {
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  border-top: 0;
  padding-block: 4px 28px;
  text-align: center;
 }

 .tb-site-footer--row .tb-site-footer__built {
  margin-left: 0;
 }

 @media (max-width: 640px) {
  .tb-site-footer--row .tb-site-footer__links {
   flex-direction: column;
   align-items: center;
   gap: 18px;
  }

  .tb-site-footer--row.tb-site-footer--text-m .tb-site-footer__links {
   font-size: 13px;
  }
 }

 /* The floating button's offset block (floating.style): a white edge and a
    solid block of color set behind it, eyebrow color unless one is chosen. */
 .tb-site-float--offset {
  border: 2px solid var(--site-bg);
  border-radius: 0;
  padding: 14px 32px;
  box-shadow: 8px 8px 0 var(--tb-float-block, var(--site-eyebrow));
 }

 .tb-site-float--offset:hover {
  transform: translate(-2px, -2px);
  box-shadow: 10px 10px 0 var(--tb-float-block, var(--site-eyebrow));
 }
</style>
