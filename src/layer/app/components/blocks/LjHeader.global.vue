<script setup>
 // Lake Julian Trout Farm: the header (blocks/lj_header.js).
 //
 // The announcement bar (40px, spring water) scrolls away and the bar under it
 // sticks: the whole header is sticky at top: -40px. The status is worked out
 // in the browser (utils/lj-season.js); until then, and on the canvas before
 // it mounts, the bar shows the message alone.
 //
 // From 1000px: badge and name, the pages in a row (the current one with a
 // trout underline), the Call button with the number, Plan your visit. Under
 // 1180px the number folds to its icon. Under 1000px: badge and name, a Call
 // pill and the menu button, which opens a full-screen sheet sent to <body>.
 // Tab stays inside it, Escape and the close button shut it and hand focus
 // back, the page under it doesn't scroll, and following a link shuts it.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const route = useRoute();
 const site = useTimbrrSite();
 const NuxtLink = resolveComponent('NuxtLink');
 const uid = useId();

 const tidy = (value) => String(value ?? '').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
 const here = computed(() => tidy(route.path));
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, newTab) } };
 }
 function current(to) {
  const raw = String(to ?? '').trim();
  if (!/^\/(?![/\\])/.test(raw)) return false;
  const path = tidy(raw);
  return path !== '/' && (here.value === path || here.value.startsWith(`${path}/`));
 }

 const name = computed(() => site?.value?.name || 'Lake Julian Trout Farm');
 const badge = computed(() => (safeSrc(props.data.logo?.src) ? props.data.logo : site?.value?.brand?.logo ?? null));
 const hasBadge = computed(() => Boolean(safeSrc(badge.value?.src)));
 const home = computed(() => linkTo(props.data.logo_to || '/', props.data.logo_to_new_tab));
 const tel = computed(() => safeHref(props.data.phone_to));
 const cta = computed(() => linkTo(props.data.cta_to, props.data.cta_to_new_tab));
 const info = computed(() => linkTo(props.data.info_to, props.data.info_to_new_tab));
 const message = computed(() => linkTo(props.data.message_to, props.data.message_to_new_tab));
 const pages = computed(() => (props.data.nav ?? []).flatMap((item, index) => (canvas || hasWords(item?.label) ? [{ item, index, link: linkTo(item.to, item.to_new_tab), on: current(item.to) }] : [])));

 const status = useLjStatus(() => ({ season: props.data.season, status: props.data.status }));
 const live = computed(() => (props.data.live ? status.value : null));

 // ── The phone menu ──
 const open = ref(false);
 const menuButton = ref(null);
 const panel = ref(null);
 const closeButton = ref(null);
 let wide = null;
 const focusables = (el) => (el ? [...el.querySelectorAll('a[href], button:not([disabled])')].filter((node) => node.offsetParent !== null) : []);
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
 function onKey(event) {
  if (!open.value) return;
  if (event.key === 'Escape') {
   event.preventDefault();
   close();
   return;
  }
  if (event.key !== 'Tab') return;
  const list = focusables(panel.value);
  if (!list.length) return;
  const at = list.indexOf(document.activeElement);
  event.preventDefault();
  if (at === -1) list[event.shiftKey ? list.length - 1 : 0].focus();
  else list[(at + (event.shiftKey ? -1 : 1) + list.length) % list.length].focus();
 }
 const onWide = (event) => event.matches && close(false);

 // A shadow under the bar once the page has scrolled.
 const lifted = ref(false);
 const onScroll = () => (lifted.value = window.scrollY > 48);

 onMounted(() => {
  if (canvas) return;
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  wide = window.matchMedia('(min-width: 1000px)');
  wide.addEventListener?.('change', onWide);
 });
 onBeforeUnmount(() => {
  if (typeof document === 'undefined') return;
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('scroll', onScroll);
  wide?.removeEventListener?.('change', onWide);
  if (open.value) document.documentElement.style.removeProperty('overflow');
 });
 watch(open, (is) => {
  if (typeof document === 'undefined') return;
  if (is) document.documentElement.style.overflow = 'hidden';
  else document.documentElement.style.removeProperty('overflow');
 });
 watch(() => route.fullPath, () => close(false));
</script>

<template>
 <LjKitBlock tag="header" class="lj-hd" :class="{ 'lj-hd--sticky': data.sticky && !canvas, 'lj-hd--lifted': lifted, 'lj-hd--bare': !data.announce }">
  <!-- Announcement -->
  <div v-if="data.announce" class="lj-hd-ann" data-tone="spring">
   <div class="lj-hd-ann-in">
    <p v-if="live" class="lj-status lj-hd-ann-status" :data-tone="live.tone" role="status">
     <span class="lj-status__dot" aria-hidden="true"></span>
     <span class="lj-hd-ann-strong">{{ live.text }}</span>
     <span v-if="live.count" class="lj-hd-ann-count">{{ live.count }}</span>
    </p>
    <span v-if="live && shows('message', data.message)" class="lj-hd-ann-sep" aria-hidden="true"></span>
    <component :is="message.is" v-if="shows('message', data.message)" v-bind="message.attrs" class="lj-hd-ann-msg" :class="{ 'lj-hd-ann-msg--quiet': live }">
     <TbText :data="data" field="message" />
    </component>
    <component :is="info.is" v-if="shows('info_label', data.info_label)" v-bind="info.attrs" class="lj-hd-ann-link">
     <TbText :data="data" field="info_label" />
     <LjIcon name="arrow" :size="14" />
    </component>
   </div>
  </div>

  <!-- The bar -->
  <div class="lj-hd-bar">
   <div class="lj-hd-bar-in">
    <component :is="home.is" v-bind="home.attrs" class="lj-hd-brand" :aria-label="`${name}, home`">
     <span v-if="hasBadge" class="lj-hd-badge"><TbImage :image="badge" :field="safeSrc(data.logo?.src) ? 'logo' : undefined" ratio="1 / 1" eager sizes="104px" /></span>
     <span class="lj-hd-words">
      <TbText :data="data" field="name" class="lj-hd-name" />
      <TbText v-if="shows('sub', data.sub)" :data="data" field="sub" class="lj-hd-sub" />
     </span>
    </component>

    <nav v-if="pages.length" class="lj-hd-nav" aria-label="Site pages">
     <component :is="row.link.is" v-for="row in pages" :key="row.index" v-bind="row.link.attrs" class="lj-hd-link" :class="{ 'lj-hd-link--on': row.on }" :aria-current="row.on ? 'page' : undefined">
      <TbText :data="data" :field="`nav.${row.index}.label`" />
     </component>
    </nav>

    <div class="lj-hd-r">
     <a v-if="tel && shows('phone_label', data.phone_label)" :href="tel" class="lj-btn lj-btn--outline lj-hd-call" :aria-label="`Call ${data.phone_label}`">
      <span class="lj-hd-call-ic"><LjIcon name="phone" :size="16" /></span>
      <TbText :data="data" field="phone_label" class="lj-hd-call-n" />
      <span class="lj-hd-call-s" aria-hidden="true">{{ data.phone_short || 'Call' }}</span>
     </a>
     <component :is="cta.is" v-if="shows('cta_label', data.cta_label)" v-bind="cta.attrs" class="lj-btn lj-btn--trout lj-hd-cta">
      <TbText :data="data" field="cta_label" />
     </component>
     <button ref="menuButton" type="button" class="lj-hd-menu" :class="{ 'lj-hd-menu--x': open }" aria-label="Menu" aria-haspopup="dialog" :aria-expanded="open ? 'true' : 'false'" :aria-controls="`${uid}-menu`" @click="openMenu">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="lj-hd-l1" d="M4 8h16" /><path class="lj-hd-l2" d="M4 16h16" /></svg>
     </button>
    </div>
   </div>
  </div>

  <ClientOnly v-if="!canvas">
   <Teleport to="body">
    <Transition name="lj-hd-ov">
     <div v-if="open" :id="`${uid}-menu`" ref="panel" class="lj lj-hd-ov" data-tone="spring" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="lj-hd-ov-bar">
       <component :is="home.is" v-bind="home.attrs" class="lj-hd-brand" :aria-label="`${name}, home`" @click="close(false)">
        <span v-if="hasBadge" class="lj-hd-badge"><TbImage :image="badge" ratio="1 / 1" eager sizes="104px" /></span>
        <span class="lj-hd-words"><span class="lj-hd-name">{{ data.name }}</span><span v-if="hasWords(data.sub)" class="lj-hd-sub">{{ data.sub }}</span></span>
       </component>
       <button ref="closeButton" type="button" class="lj-hd-menu lj-hd-menu--x" aria-label="Close menu" @click="close()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="lj-hd-l1" d="M4 8h16" /><path class="lj-hd-l2" d="M4 16h16" /></svg>
       </button>
      </div>
      <nav class="lj-hd-ov-nav" aria-label="Site pages">
       <component :is="row.link.is" v-for="(row, at) in pages" :key="row.index" v-bind="row.link.attrs" class="lj-hd-row" :class="{ 'lj-hd-row--on': row.on }" :style="{ '--i': at }" :aria-current="row.on ? 'page' : undefined" @click="close(false)">
        <span>{{ row.item.label }}</span>
        <LjIcon name="arrow" :size="22" />
       </component>
      </nav>
      <div class="lj-hd-ov-foot" :style="{ '--i': pages.length }">
       <p v-if="live" class="lj-status lj-hd-ov-status" :data-tone="live.tone">
        <span class="lj-status__dot" aria-hidden="true"></span>
        <span>{{ live.text }}<template v-if="live.count"> · {{ live.count }}</template></span>
       </p>
       <component :is="cta.is" v-if="hasWords(data.cta_label)" v-bind="cta.attrs" class="lj-btn lj-btn--trout lj-hd-wide" @click="close(false)">{{ data.cta_label }}</component>
       <a v-if="tel && hasWords(data.phone_label)" :href="tel" class="lj-btn lj-btn--outline lj-hd-wide">
        <LjIcon name="phone" :size="18" />
        {{ data.phone_label }}
       </a>
      </div>
     </div>
    </Transition>
   </Teleport>
  </ClientOnly>
 </LjKitBlock>
</template>

<style>
 .lj-hd { z-index: 40; background: var(--lj-paper); }
 .lj-hd--sticky { position: sticky; top: -40px; }
 .lj-hd--sticky.lj-hd--bare { top: 0; }

 /* ── Announcement ── */
 .lj-hd-ann {
  position: relative;
  height: 40px;
  overflow: hidden;
  background: var(--lj-spring);
  color: var(--lj-on-spring);
  font-size: calc(13.5 * var(--lj-u));
 }

 .lj-hd-ann::before { display: none; }

 .lj-hd-ann-in {
  width: var(--lj-wrap);
  height: 100%;
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: 14px;
  white-space: nowrap;
 }

 .lj-hd-ann-status { margin: 0; gap: 9px; }
 .lj-hd-ann-strong { font-weight: 600; }
 .lj-hd-ann-count { color: var(--lj-trout-pale); font-weight: 500; }
 .lj-hd-ann-count::before { content: '·'; margin-right: 9px; color: color-mix(in srgb, var(--lj-on-spring) 45%, transparent); }
 .lj-hd-ann-sep { width: 1px; height: 14px; background: var(--lj-veil-line); }

 .lj-hd-ann-msg {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: inherit;
  text-decoration: none;
 }

 .lj-hd-ann-msg--quiet { color: color-mix(in srgb, var(--lj-on-spring) 78%, transparent); }
 a.lj-hd-ann-msg:hover { text-decoration: underline; text-underline-offset: 3px; }

 .lj-hd-ann-link {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--lj-on-spring);
  font-weight: 600;
  text-decoration: none;
  transition: gap 0.2s var(--lj-ease);
 }

 .lj-hd-ann-link:hover { gap: 10px; }

 /* ── Bar ── */
 .lj-hd-bar {
  position: relative;
  background: color-mix(in srgb, var(--lj-paper) 94%, transparent);
  backdrop-filter: saturate(1.4) blur(12px);
  border-bottom: 1px solid var(--lj-line);
  transition: box-shadow 0.3s;
 }

 .lj-hd--lifted .lj-hd-bar { box-shadow: 0 10px 30px -18px color-mix(in srgb, var(--lj-spring) 55%, transparent); }

 .lj-hd-bar-in {
  width: var(--lj-wrap);
  min-height: 84px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: 24px;
 }

 .lj-hd-brand {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: var(--lj-heading);
  text-decoration: none;
 }

 .lj-hd-badge {
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  overflow: hidden;
  background: var(--lj-paper);
  box-shadow: 0 0 0 1px var(--lj-line), 0 6px 14px -8px color-mix(in srgb, var(--lj-spring) 50%, transparent);
  transition: transform 0.5s var(--lj-ease);
 }

 .lj-hd-brand:hover .lj-hd-badge { transform: rotate(-8deg) scale(1.04); }
 .lj-hd-badge img { display: block; width: 100%; height: 100%; object-fit: cover; }

 .lj-hd-words { display: flex; flex-direction: column; line-height: 1.05; }

 .lj-hd-name {
  font-family: var(--lj-font-display);
  font-size: calc(23 * var(--lj-u));
  font-weight: var(--lj-heading-weight);
  letter-spacing: var(--lj-heading-tracking);
  color: var(--lj-heading);
 }

 .lj-hd-sub {
  margin-top: 4px;
  font-size: calc(11 * var(--lj-u));
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--lj-eyebrow);
 }

 .lj-hd-nav { display: flex; align-items: center; gap: 4px; margin-inline: auto; }

 .lj-hd-link {
  position: relative;
  padding: 10px 12px;
  color: var(--lj-ink);
  font-size: var(--lj-text-sm);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s;
 }

 .lj-hd-link::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 4px;
  height: 2px;
  border-radius: 2px;
  background: var(--lj-trout);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s var(--lj-ease);
 }

 .lj-hd-link:hover { color: var(--lj-heading); }
 .lj-hd-link:hover::after,
 .lj-hd-link--on::after { transform: scaleX(1); }
 .lj-hd-link--on { color: var(--lj-heading); font-weight: 600; }

 .lj-hd-r { flex: none; display: flex; align-items: center; gap: 10px; margin-left: auto; }
 .lj-hd-nav + .lj-hd-r { margin-left: 0; }

 .lj-hd .lj-btn { min-height: 46px; padding: 0 20px; font-size: var(--lj-text-sm); }
 .lj-hd-call { padding-left: 6px !important; gap: 10px; }

 .lj-hd-call-ic {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--lj-blush);
  color: var(--lj-trout);
  transition: transform 0.3s var(--lj-ease);
 }

 .lj-hd-call:hover .lj-hd-call-ic { transform: rotate(-12deg); }
 .lj-hd-call-n { font-variant-numeric: tabular-nums; }
 .lj-hd-call-s { display: none; }

 .lj-hd-menu {
  display: none;
  place-items: center;
  width: 46px;
  height: 46px;
  padding: 0;
  border: 1.5px solid var(--lj-line);
  border-radius: 50%;
  background: var(--lj-paper);
  color: var(--lj-heading);
  cursor: pointer;
 }

 .lj-hd-menu path { transition: transform 0.35s var(--lj-ease); transform-origin: 12px 12px; }
 .lj-hd-menu--x .lj-hd-l1 { transform: translateY(4px) rotate(45deg); }
 .lj-hd-menu--x .lj-hd-l2 { transform: translateY(-4px) rotate(-45deg); }

 @media (max-width: 1180px) {
  .lj-hd-call { padding: 0 !important; width: 46px; justify-content: center; }
  .lj-hd-call-n { display: none; }
  .lj-hd-call-ic { background: none; }
  .lj-hd-bar-in { gap: 18px; }
  .lj-hd-link { padding-inline: 9px; }
  .lj-hd-link::after { left: 9px; right: 9px; }
 }

 @media (max-width: 999px) {
  .lj-hd-nav,
  .lj-hd-cta { display: none; }
  .lj-hd-menu { display: grid; }
  .lj-hd-bar-in { min-height: 70px; gap: 12px; }
  .lj-hd-badge { width: 44px; height: 44px; }
  .lj-hd-name { font-size: calc(20 * var(--lj-u)); }
  .lj-hd .lj-hd-call { width: auto; padding: 0 16px 0 4px !important; background: var(--lj-trout); border-color: var(--lj-trout); color: var(--lj-on-trout); }
  .lj-hd .lj-hd-call:hover { background: color-mix(in srgb, var(--lj-trout) 86%, black); border-color: color-mix(in srgb, var(--lj-trout) 86%, black); color: var(--lj-on-trout); }
  .lj-hd .lj-hd-r { margin-left: auto; }
  .lj-hd-call-ic { color: var(--lj-on-trout); width: 36px; height: 36px; }
  .lj-hd-call-s { display: inline; font-weight: 600; }
  .lj-hd-ann-link { display: none; }
 }

 @media (max-width: 560px) {
  .lj-hd-ann-in { justify-content: center; }
  .lj-hd-ann-status ~ .lj-hd-ann-sep,
  .lj-hd-ann-status ~ .lj-hd-ann-msg { display: none; }
  .lj-hd-sub { display: none; }
 }

 @media (max-width: 380px) {
  .lj-hd-ann-count { display: none; }
 }

 /* ── Phone menu ── */
 .lj-hd-ov {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  padding: 0 var(--lj-gutter) max(24px, env(safe-area-inset-bottom));
  overflow-y: auto;
 }

 .lj-hd-ov-bar { display: flex; align-items: center; justify-content: space-between; min-height: 70px; }
 .lj-hd-ov .lj-hd-name { color: var(--lj-on-spring); }
 .lj-hd-ov .lj-hd-sub { color: var(--lj-trout-pale); display: block; }
 .lj-hd-ov .lj-hd-menu { display: grid; background: var(--lj-veil); border-color: var(--lj-veil-line); color: var(--lj-on-spring); }

 .lj-hd-ov-nav { display: flex; flex-direction: column; margin-top: 18px; }

 .lj-hd-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 0;
  border-bottom: 1px solid var(--lj-veil-line);
  color: var(--lj-on-spring);
  font-family: var(--lj-font-display);
  font-size: clamp(28px, 8vw, 38px);
  font-weight: var(--lj-heading-weight);
  letter-spacing: var(--lj-heading-tracking);
  line-height: 1.1;
  text-decoration: none;
 }

 .lj-hd-row .lj-icon { color: var(--lj-trout-pale); transition: transform 0.3s var(--lj-ease); }
 .lj-hd-row:hover .lj-icon { transform: translateX(6px); }
 .lj-hd-row--on { color: var(--lj-trout-pale); font-style: italic; }

 .lj-hd-ov-foot { margin-top: auto; padding-top: 32px; display: flex; flex-direction: column; gap: 12px; }
 .lj-hd-ov-status { margin: 0 0 6px; font-size: var(--lj-text-sm); font-weight: 600; }
 .lj-hd-wide { width: 100%; justify-content: center; min-height: 56px !important; }

 .lj-hd-ov-enter-active,
 .lj-hd-ov-leave-active { transition: clip-path 0.5s var(--lj-ease), opacity 0.3s; }
 .lj-hd-ov-enter-from,
 .lj-hd-ov-leave-to { clip-path: inset(0 0 100% 0); opacity: 0.6; }
 .lj-hd-ov-enter-to,
 .lj-hd-ov-leave-from { clip-path: inset(0 0 0 0); }

 .lj-hd-ov-enter-active .lj-hd-row,
 .lj-hd-ov-enter-active .lj-hd-ov-foot { animation: lj-hd-rise 0.55s var(--lj-ease) both; animation-delay: calc(0.12s + var(--i) * 0.05s); }

 @keyframes lj-hd-rise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: none; }
 }
</style>
