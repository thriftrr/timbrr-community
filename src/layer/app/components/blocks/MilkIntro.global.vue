<script setup>
 // MILK (LUCI): an inner page's opener (Doop qIm54VCWe9 Wear, sb0ge86GeP Art,
 // YkwibaDoml Beats, pyUHUok_15 News, yI8F6qZFSp Studio, AyYW_SJ_7J MILK,
 // 1DKaCmfeNw Purpose). The heading is the page's h1 when this opens it.
 //
 // Layouts: split (lead on the right, bottom-aligned), stack (lead under),
 // hero (the studio picture behind, a taped paper note on the right), giant
 // (one huge word and the note) and quote (a draft strip, then a giant line in
 // red brackets and who said it).
 //
 // Split, stack and hero may carry: tabs (the current one, by this page's
 // address or the #anchor, underlined red), the buying strip (bold up to the
 // first colon) and filter chips. A chip sends `milk:filter` { value } on the
 // window for milk_flyers and shows itself picked. Nothing is sent on the
 // canvas. On a phone everything stacks, the tabs scroll sideways and the
 // chips wrap under the strip.
 //
 // Tabs with a `panel` (a section's anchor on this page) are in-place tabs
 // (Jon, 18 Dec, like shadcn's Tabs): a click shows that section and hides the
 // other panels, and the address becomes the tab's `to` (history.pushState,
 // no page load). Every such address is a page with the same sections, so a
 // fresh load or a shared link lands on the right tab, drawn on the server.
 // The red underline slides to the new tab and the section fades up.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const heading = useHeadingTag();
 const route = useRoute();
 const NuxtLink = resolveComponent('NuxtLink');

 const layout = computed(() => (['stack', 'hero', 'giant', 'quote'].includes(props.data.layout) ? props.data.layout : 'split'));
 const parts = computed(() => ['split', 'stack', 'hero'].includes(layout.value));
 const typing = computed(() => Boolean(canvas?.editable?.value));

 // A link field's address as what draws it.
 function linkTo(to, newTab) {
  const address = safeHref(to);
  if (!address) return { is: 'span', attrs: {} };
  if (address.startsWith('#')) return { is: 'a', attrs: { href: address } };
  if (/^\/(?![/\\])/.test(address)) return { is: NuxtLink, attrs: { to: address } };
  return { is: 'a', attrs: { href: address, ...tabAttrs(address, newTab) } };
 }

 // ── Tabs ──
 const hash = ref('');
 const syncHash = () => (hash.value = window.location.hash);
 const tabs = computed(() => (parts.value ? (props.data.tabs ?? []).flatMap((tab, index) => (canvas || hasWords(tab.label) ? [{ tab, index }] : [])) : []));
 const trim = (path) => String(path ?? '').replace(/\/+$/, '') || '/';
 // The address the tabs go by: the route's, or the one a panel tab pushed.
 const shownPath = ref(trim(route.path));
 watch(() => route.path, (path) => (shownPath.value = trim(path)));
 const current = computed(() => {
  const list = tabs.value;
  const here = shownPath.value;
  const byPath =
   list.find(({ tab }) => !String(tab.to).startsWith('#') && trim(String(tab.to).split(/[?#]/)[0]) === here) ??
   list.find(({ tab }) => (tab.match ?? []).some((path) => String(path).startsWith('/') && trim(path) === here));
  if (byPath) return byPath.index;
  const hashes = list.filter(({ tab }) => String(tab.to).startsWith('#'));
  if (!hashes.length) return -1;
  const now = hash.value || route.hash || '';
  return (hashes.find(({ tab }) => tab.to === now) ?? hashes[0]).index;
 });
 // ── In-place tabs (panels) ──
 const panelOf = (tab) => String(tab?.panel ?? '').trim().replace(/^#/, '').replace(/[^A-Za-z0-9_-]/g, '');
 const panels = computed(() => (canvas ? [] : tabs.value.filter(({ tab }) => panelOf(tab) && /^\/(?![/\\])/.test(safeHref(tab.to) || ''))));
 const panelMode = computed(() => panels.value.length > 1);
 const swapped = ref(false); // a tab was clicked: the section fades up
 // Hide every panel but the current tab's, server-drawn so a deep link never
 // flashes the wrong section. No current panel tab: the first one shows.
 const panelCss = computed(() => {
  if (!panelMode.value) return '';
  const on = panels.value.find(({ index }) => index === current.value) ?? panels.value[0];
  const hide = panels.value.filter((one) => one !== on).map(({ tab }) => `#${panelOf(tab)}`);
  const show = `#${panelOf(on.tab)}`;
  return [hide.length ? `${hide.join(',')}{display:none!important}` : '', swapped.value ? `${show}{animation:milk-panel-in .32s cubic-bezier(.2,.7,.2,1) both}@media (prefers-reduced-motion:reduce){${show}{animation:none}}` : ''].join('');
 });
 const uid = useId();
 useHead(() => ({ style: panelMode.value ? [{ key: `milk-panels-${uid}`, innerHTML: panelCss.value }] : [] }));
 function pickTab(event, tab) {
  if (!panelMode.value || !panelOf(tab)) return;
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const to = safeHref(tab.to);
  if (!to) return;
  event.preventDefault();
  const path = trim(to.split(/[?#]/)[0]);
  if (path === shownPath.value) return;
  swapped.value = true;
  shownPath.value = path;
  // Keep vue-router's own state so Back still works; only the address moves.
  window.history.pushState({ ...(window.history.state ?? {}), milkTab: path }, '', to);
  // The shown panel moved every wall block below it: re-slice the side art.
  nextTick(milkWallRemeasure);
 }
 const onPop = () => {
  if (!panelMode.value) return;
  shownPath.value = trim(window.location.pathname);
  nextTick(milkWallRemeasure);
 };

 // The sliding underline: measured once mounted; until then each tab's own border shows.
 const nav = ref(null);
 const ink = ref(null); // { x, w } or null
 function measureInk() {
  const el = nav.value?.querySelector('.milk-intro__tab--on');
  ink.value = el ? { x: el.offsetLeft, w: el.offsetWidth } : null;
 }
 watch(current, () => nextTick(measureInk));
 let resize = null;
 onMounted(() => {
  syncHash();
  window.addEventListener('hashchange', syncHash);
  window.addEventListener('popstate', onPop);
  nextTick(measureInk);
  if (typeof ResizeObserver !== 'undefined' && nav.value) {
   resize = new ResizeObserver(measureInk);
   resize.observe(nav.value);
  }
 });
 onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncHash);
  window.removeEventListener('popstate', onPop);
  resize?.disconnect();
 });

 // ── Strip: bold up to the first colon ──
 const strip = computed(() => {
  const text = String(props.data.strip ?? '');
  const at = text.indexOf(':');
  return at > 0 ? { bold: text.slice(0, at + 1), rest: text.slice(at + 1) } : { bold: '', rest: text };
 });
 const hasStrip = computed(() => parts.value && shows('strip', props.data.strip));

 // The title's longest word, so a phone can size a long one to fit (CSS).
 const wordStyle = computed(() => {
  const longest = Math.max(0, ...String(props.data.title ?? '').split(/\s+/).map((word) => word.length));
  return longest > 8 ? { '--milk-intro-word': String(longest + (layout.value === 'quote' ? 1 : 0)) } : undefined;
 });

 // ── Chips ──
 const chips = computed(() => (parts.value ? (props.data.chips ?? []).flatMap((chip, index) => (canvas || hasWords(chip.label) ? [{ chip, index }] : [])) : []));
 const picked = ref(-1);
 function pick(chip, index) {
  picked.value = index;
  if (canvas) return;
  window.dispatchEvent(new CustomEvent('milk:filter', { detail: { value: String(chip.value || chip.label || '').trim() } }));
 }

 // ── Draft strip: [brackets] in red ──
 const draft = computed(() =>
  String(props.data.draft_note ?? '')
   .split(/(\[[^\]]*\])/)
   .filter(Boolean)
   .map((text) => ({ text, red: /^\[.*\]$/.test(text) })),
 );

 const note = computed(() => props.data.note ?? {});
 const hasNote = computed(() => ['hero', 'giant'].includes(layout.value) && ['eyebrow', 'title', 'text'].some((key) => shows(`note.${key}`, note.value[key])));
 const photo = computed(() => Boolean(safeSrc(props.data.image?.src)));
 // The breadcrumb (as on the item pages) wins over the older back link.
 const hasCrumbs = computed(() => parts.value && (props.data.crumbs ?? []).some((crumb) => canvas || hasWords(crumb?.label)));
 const back = computed(() => (parts.value && !hasCrumbs.value && shows('back_label', props.data.back_label) ? linkTo(props.data.back_to, props.data.back_to_new_tab) : null));
</script>

<template>
 <MilkKitBlock :wall="!(layout === 'hero' || (layout === 'giant' && photo))" :pad="layout === 'hero' || layout === 'quote' ? 'none' : 'normal'" class="milk-intro" :class="[`milk-intro--${layout}`, { 'milk-intro--parts': tabs.length || hasStrip }]">
  <!-- Quote: the draft strip across the top -->
  <div v-if="layout === 'quote' && shows('draft_note', data.draft_note)" class="milk-intro__draft">
   <p class="milk-k-wrap milk-intro__draft-in">
    <TbText v-if="typing" :data="data" field="draft_note" />
    <template v-else><span v-for="(part, at) in draft" :key="at" :class="{ 'milk-intro__red': part.red }">{{ part.text }}</span></template>
   </p>
  </div>

  <!-- Hero / giant: the picture behind -->
  <div v-if="layout === 'hero' || (layout === 'giant' && photo)" class="milk-intro__bg" aria-hidden="true">
   <MilkKitArt :image="data.image" kind="studio" tone="wall" ratio="fill" field="image" sizes="100vw" eager />
  </div>
  <div v-if="layout === 'hero'" class="milk-intro__shade" aria-hidden="true"></div>

  <div class="milk-k-wrap milk-intro__wrap">
   <div class="milk-intro__top">
    <div class="milk-intro__main">
     <MilkKitCrumbs v-if="hasCrumbs" :data="data" class="milk-intro__crumbs" />
     <component :is="back.is" v-else-if="back" v-bind="back.attrs" class="milk-intro__back"><span aria-hidden="true">← </span><TbText :data="data" field="back_label" /></component>
     <MilkKitEyebrow v-if="layout !== 'giant' || shows('eyebrow', data.eyebrow)" :data="data" field="eyebrow" />
     <component :is="heading" v-if="layout === 'quote'" class="milk-k-h milk-intro__title" :style="wordStyle">
      <span class="milk-intro__bracket" aria-hidden="true">[</span><TbText :data="data" field="title" /><span class="milk-intro__bracket" aria-hidden="true">]</span>
     </component>
     <TbText v-else :data="data" field="title" :tag="heading" class="milk-k-h milk-intro__title" :style="wordStyle" />
     <TbText v-if="layout === 'stack' || layout === 'hero' ? shows('lead', data.lead) : false" :data="data" field="lead" tag="p" class="milk-intro__lead" />
     <p v-if="(layout === 'hero' || layout === 'quote') && shows('meta', data.meta)" class="milk-intro__meta">
      <span v-if="layout === 'hero'" class="milk-intro__square" aria-hidden="true"></span>
      <TbText :data="data" field="meta" />
     </p>
    </div>

    <TbText v-if="layout === 'split' && shows('lead', data.lead)" :data="data" field="lead" tag="p" class="milk-intro__lead milk-intro__lead--side" />

    <MilkKitPaper v-if="hasNote" :tilt="1" class="milk-intro__note" :class="`milk-intro__note--${layout}`">
     <MilkKitEyebrow tone="paper" :data="data" field="note.eyebrow" />
     <TbText v-if="shows('note.title', note.title)" :data="data" field="note.title" :tag="layout === 'hero' ? 'b' : 'p'" class="milk-intro__note-title" />
     <TbText v-if="shows('note.text', note.text)" :data="data" field="note.text" tag="p" class="milk-intro__note-text" />
     <template v-if="layout === 'hero'">
      <MilkKitButton v-if="shows('note.button_label', note.button_label)" :to="note.button_to" :new-tab="note.button_to_new_tab ?? null" :data="data" field="note.button_label" />
      <TbText v-if="shows('note.small', note.small)" :data="data" field="note.small" tag="p" class="milk-intro__note-small" />
     </template>
    </MilkKitPaper>
   </div>

   <nav v-if="tabs.length" ref="nav" class="milk-intro__tabs" :class="{ 'milk-intro__tabs--ink': ink }" :aria-label="data.title ? `${data.title}: sections` : 'Sections'">
    <component
     :is="panelMode && panelOf(tab) ? 'a' : linkTo(tab.to, tab.to_new_tab).is"
     v-for="{ tab, index } in tabs"
     :key="index"
     v-bind="panelMode && panelOf(tab) ? { href: safeHref(tab.to), 'aria-controls': panelOf(tab) } : linkTo(tab.to, tab.to_new_tab).attrs"
     class="milk-intro__tab"
     @click="pickTab($event, tab)"
     :style="{ '--milk-i': index }"
     :class="{ 'milk-intro__tab--on': index === current }"
     :aria-current="index === current ? (String(tab.to).startsWith('#') ? 'location' : 'page') : undefined"
    >
     <TbText :data="data" :field="`tabs.${index}.label`" />
     <TbText v-if="shows(`tabs.${index}.count`, tab.count)" :data="data" :field="`tabs.${index}.count`" class="milk-intro__count" />
    </component>
    <span v-if="ink" class="milk-intro__ink" aria-hidden="true" :style="{ width: `${ink.w}px`, transform: `translateX(${ink.x}px)` }"></span>
   </nav>

   <div v-if="hasStrip || chips.length" class="milk-intro__strip">
    <p v-if="hasStrip" class="milk-intro__strip-text">
     <TbText v-if="typing" :data="data" field="strip" />
     <template v-else><b v-if="strip.bold">{{ strip.bold }}</b>{{ strip.rest }}</template>
    </p>
    <div v-if="chips.length" class="milk-intro__chips" role="group" aria-label="Show">
     <button
      v-for="{ chip, index } in chips"
      :key="index"
      type="button"
      class="milk-k-tag milk-k-tag--line milk-intro__chip"
      :style="{ '--milk-i': index }"
      :class="{ 'milk-intro__chip--on': picked === index }"
      :aria-pressed="picked === index ? 'true' : 'false'"
      @click="pick(chip, index)"
     >
      <TbText :data="data" :field="`chips.${index}.label`" />
     </button>
    </div>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* The room around it, as each frame. Timbrr's Space above / below win. */
 .milk-intro--split {
  padding-top: var(--site-space-above, clamp(44px, 5.625vw, 72px));
  padding-bottom: var(--site-space-below, 40px);
 }

 .milk-intro--split.milk-intro--parts {
  padding-top: var(--site-space-above, clamp(48px, 6.875vw, 88px));
 }

 .milk-intro--split.milk-intro--parts,
 .milk-intro--stack.milk-intro--parts {
  padding-bottom: var(--site-space-below, 0px);
 }

 .milk-intro--stack {
  padding-top: var(--site-space-above, clamp(56px, 8.125vw, 104px));
  padding-bottom: var(--site-space-below, clamp(48px, 5.625vw, 72px));
 }

 .milk-intro--giant {
  padding-top: var(--site-space-above, clamp(32px, 4.375vw, 56px));
  padding-bottom: var(--site-space-below, 0px);
 }

 .milk-intro--hero {
  overflow: hidden;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-intro--quote {
  border-bottom: 1px solid var(--site-border);
 }

 .milk-intro__wrap {
  position: relative;
 }

 .milk-intro__top {
  display: grid;
  grid-template-columns: minmax(min-content, 1.4fr) minmax(0, 1fr);
  gap: 48px;
  align-items: end;
 }

 .milk-intro__main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  min-width: 0;
 }

 .milk-intro .milk-intro__title {
  max-width: 100%;
  font-size: var(--milk-t-h1);
  line-height: 0.9;
  white-space: pre-line;
 }

 .milk-intro__lead {
  max-width: 40ch;
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.45;
  color: var(--site-body);
 }

 .milk-intro__back {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--site-muted);
 }

 .milk-intro__back:hover {
  color: var(--site-heading);
 }

 /* ── Tabs, strip, chips ── */
 .milk-intro__tabs {
  position: relative;
  display: flex;
  margin-top: 56px;
  border-bottom: 1px solid var(--site-border);
  overflow-x: auto;
  scrollbar-width: none;
 }

 .milk-intro__tabs::-webkit-scrollbar {
  display: none;
 }

 .milk-intro__tab {
  flex: none;
  margin-right: 36px;
  margin-bottom: -1px;
  padding: 18px 0;
  border-bottom: 3px solid transparent;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-decoration: none;
  white-space: nowrap;
  color: var(--site-muted);
 }

 .milk-intro__tab:hover,
 .milk-intro__tab--on {
  color: var(--site-heading);
 }

 .milk-intro__tab--on {
  border-bottom-color: var(--milk-red);
 }

 /* Once measured, one red bar slides between the tabs instead of each tab's own border. */
 .milk-intro__tabs--ink .milk-intro__tab--on {
  border-bottom-color: transparent;
 }

 .milk-intro__ink {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  background: var(--milk-red);
  transition: transform 0.32s cubic-bezier(0.2, 0.7, 0.2, 1), width 0.32s cubic-bezier(0.2, 0.7, 0.2, 1);
  pointer-events: none;
 }

 .milk-intro__tab {
  transition: color 0.2s ease;
 }

 @keyframes milk-panel-in {
  from {
   opacity: 0;
   transform: translateY(14px);
  }
  to {
   opacity: 1;
   transform: none;
  }
 }

 @media (prefers-reduced-motion: reduce) {
  .milk-intro__ink {
   transition: none;
  }
 }

 .milk-intro__count {
  margin-left: 6px;
  font-weight: 400;
  color: var(--site-muted);
 }

 .milk-intro__strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 24px;
  padding: 20px 0;
  border-bottom: 1px solid var(--site-border);
 }

 .milk-intro__strip-text {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-intro__strip-text b {
  color: var(--site-heading);
 }

 .milk-intro__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
 }

 .milk-intro__chip {
  position: relative;
  margin: 0;
  cursor: pointer;
 }

 /* A finger-sized target around each chip. */
 .milk-intro__chip::before {
  content: '';
  position: absolute;
  inset: -12px -4px;
 }

 .milk-intro__chip:hover {
  border-color: var(--site-heading);
 }

 .milk-intro__chip--on {
  border-color: var(--site-heading);
  background: var(--site-heading);
  color: var(--site-bg);
 }

 /* ── Stack ── */
 .milk-intro--stack .milk-intro__top {
  grid-template-columns: minmax(0, 1fr);
 }

 .milk-intro--stack .milk-intro__main {
  gap: 24px;
 }

 .milk-intro--stack .milk-intro__lead {
  max-width: 50ch;
  line-height: 1.5;
 }

 /* ── Hero (Studio) ── */
 .milk-intro__bg {
  position: absolute;
  inset: 0;
  opacity: 0.5;
 }

 .milk-intro__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--site-bg) 45%, transparent);
 }

 .milk-intro--hero .milk-intro__wrap {
  padding: var(--site-space-above, clamp(56px, 7.5vw, 96px)) 0 var(--site-space-below, clamp(48px, 6.875vw, 88px));
 }

 .milk-intro--hero .milk-intro__top {
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 64px;
 }

 .milk-intro--hero .milk-intro__main {
  gap: 24px;
 }

 .milk-intro--hero .milk-intro__title {
  font-size: calc(clamp(44px, 6.875vw, 88px) * var(--site-heading-scale));
  line-height: 0.86;
 }

 /* The Studio lead's measure in frame yI8F6qZFSp (573px at 21px). */
 .milk-intro--hero .milk-intro__lead {
  max-width: 575px;
 }

 .milk-intro__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  color: var(--site-ink);
 }

 .milk-intro__square {
  flex: none;
  width: 8px;
  height: 8px;
  background: var(--milk-red);
 }

 .milk-intro__note {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 26px;
 }

 .milk-intro__note--hero {
  padding-inline: 26px 30px;
  box-shadow: 0 18px 36px -14px rgba(0, 0, 0, 0.9);
 }

 /* The Studio note's button runs the card's width (frame yI8F6qZFSp). */
 .milk-intro__note--hero .milk-k-button {
  align-self: stretch;
  justify-content: center;
 }

 .milk-intro__note-title {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: calc(36px * var(--site-heading-scale));
  line-height: 0.9;
  letter-spacing: var(--site-heading-tracking);
  text-transform: uppercase;
  color: var(--milk-paper-ink);
 }

 .milk-intro__note-text {
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--milk-paper-muted);
 }

 .milk-intro__note-small {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: calc(10 * var(--milk-u));
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--milk-paper-muted);
 }

 /* ── Giant (MILK) ── */
 .milk-intro--giant .milk-intro__top {
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 40px;
 }

 .milk-intro--giant .milk-intro__title {
  font-size: calc(clamp(120px, 18.4vw, 236px) * var(--site-heading-scale));
  line-height: 0.78;
  letter-spacing: -0.03em;
 }

 .milk-intro--giant .milk-intro__note {
  gap: 14px;
  padding: 24px;
 }

 .milk-intro--giant .milk-intro__note-title {
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--milk-t-lead);
  line-height: 1.35;
  letter-spacing: 0;
  text-transform: none;
 }

 /* ── Quote (Purpose) ── */
 .milk-intro__draft {
  position: relative;
  background: var(--site-surface);
  border-bottom: 1px solid var(--site-border);
 }

 .milk-intro__draft-in {
  margin-block: 0;
  padding: 12px 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-intro__red {
  font-weight: 700;
  color: var(--milk-red-text);
 }

 .milk-intro--quote .milk-intro__wrap {
  padding: var(--site-space-above, clamp(64px, 9.375vw, 120px)) 0 var(--site-space-below, clamp(56px, 8.125vw, 104px));
 }

 .milk-intro--quote .milk-intro__top {
  grid-template-columns: minmax(0, 1fr);
 }

 .milk-intro--quote .milk-intro__main {
  gap: 36px;
 }

 .milk-intro--quote .milk-intro__title {
  max-width: 13ch;
  font-size: calc(clamp(52px, 8.125vw, 104px) * var(--site-heading-scale));
  line-height: 0.86;
 }

 .milk-intro__bracket {
  color: var(--milk-red-text);
 }

 .milk-intro--quote .milk-intro__meta {
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 /* ── Narrow ── */
 @media (max-width: 900px) {
  .milk-intro__top,
  .milk-intro--hero .milk-intro__top,
  .milk-intro--giant .milk-intro__top {
   grid-template-columns: minmax(0, 1fr);
   gap: 28px;
   align-items: start;
  }

  .milk-intro .milk-intro__note {
   max-width: 420px;
   transform: none;
  }

  /* Stacked, the words run the full width, so the picture is dimmed under
     them and fades out to the page, as the Home hero fades (v_g93i9G4J). */
  .milk-intro--hero .milk-intro__shade {
   background: linear-gradient(180deg, color-mix(in srgb, var(--site-bg) 72%, transparent) 0%, var(--site-bg) 80%);
  }
 }

 @media (max-width: 600px) {
  /* A long word ("INSTRUMENTALS") steps the size down to fit the phone,
     about 0.76em a letter in Archivo 900 caps (--milk-intro-word is the
     title's longest word, in letters). */
  .milk-intro .milk-intro__title {
   --milk-intro-fit: calc((100vw - 2 * var(--milk-gutter)) / (var(--milk-intro-word, 1) * 0.76));
   font-size: min(44px, var(--milk-intro-fit));
  }

  .milk-intro--giant .milk-intro__title {
   font-size: min(120px, var(--milk-intro-fit));
  }

  .milk-intro--quote .milk-intro__title {
   font-size: min(48px, var(--milk-intro-fit));
  }

  .milk-intro__lead {
   font-size: var(--milk-t-body);
  }

  .milk-intro__tabs {
   margin-top: 36px;
   margin-inline: calc(-1 * var(--milk-gutter));
   padding-inline: var(--milk-gutter);
  }

  .milk-intro__tab {
   margin-right: 24px;
   font-size: var(--milk-t-label);
  }

  .milk-intro__strip-text {
   font-size: var(--milk-t-label);
  }
 }
</style>
