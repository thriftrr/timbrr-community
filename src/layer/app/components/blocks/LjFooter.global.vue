<script setup>
 // Lake Julian Trout Farm: the footer (blocks/lj_footer.js). The wave on top
 // is filled with spring water and rises out of whatever ground is above it.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const shows = useFieldShown();
 const site = useTimbrrSite();
 const NuxtLink = resolveComponent('NuxtLink');
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, newTab) } };
 }
 const badge = computed(() => (safeSrc(props.data.logo?.src) ? props.data.logo : site?.value?.brand?.logo ?? null));
 const pages = computed(() => (props.data.nav ?? []).flatMap((item, index) => (canvas || hasWords(item?.label) ? [{ item, index, link: linkTo(item.to, item.to_new_tab) }] : [])));
 const tel = computed(() => safeHref(props.data.phone_to));
 const directions = computed(() => safeHref(props.data.directions_to));
 const socials = computed(() => [
  { key: 'facebook', label: 'Facebook', href: safeHref(props.data.facebook), d: 'M14 8.5V7c0-.8.5-1 1-1h2V2.5h-3C11 2.5 10 4.6 10 7v1.5H7.5V12H10v9.5h4V12h2.7l.5-3.5z' },
  { key: 'instagram', label: 'Instagram', href: safeHref(props.data.instagram), d: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.2-1.8h.01' },
 ].filter((s) => s.href));
 const status = useLjStatus(() => ({ season: props.data.season, status: props.data.status }));
 const live = computed(() => (props.data.live ? status.value : null));
 function toTop(event) {
  event.preventDefault();
  if (canvas) return;
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: quiet ? 'auto' : 'smooth' });
 }
</script>

<template>
 <LjKitBlock tag="footer" class="lj-ft" tone="spring">
  <div class="lj-ft__wave" aria-hidden="true">
   <svg viewBox="0 0 1440 72" preserveAspectRatio="none"><path class="lj-ft__wave-back" d="M0 40c160-26 320-34 480-20s300 38 460 30 340-40 500-32v54H0z" /><path d="M0 52c180-24 340-26 500-10s300 28 460 20 320-34 480-30v40H0z" /></svg>
  </div>
  <svg class="lj-ft__trout" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-4.5 7-6 11-6 3 0 5.5 2 7 6-1.5 4-4 6-7 6-4 0-8-1.5-11-6z" /><path d="M3 12l-1.5-3.5M3 12l-1.5 3.5" /><path d="M16.5 10.5h.01" /><path d="M8 12c2 1 5 1 8 0" /></svg>

  <div class="lj-wrap lj-ft__in">
   <div class="lj-ft__sign">
    <h2 class="lj-h2 lj-ft__title"><TbText :data="data" field="title" />{{ ' ' }}<TbText v-if="shows('emphasis', data.emphasis)" :data="data" field="emphasis" tag="em" class="lj-em" /></h2>
    <LjButtons :data="data" />
   </div>

   <div class="lj-ft__cols">
    <div class="lj-ft__brand">
     <span v-if="safeSrc(badge?.src)" class="lj-ft__badge"><TbImage :image="badge" :field="safeSrc(data.logo?.src) ? 'logo' : undefined" ratio="1 / 1" sizes="144px" /></span>
     <TbText v-if="shows('name', data.name)" :data="data" field="name" tag="p" class="lj-ft__name" />
     <TbText v-if="shows('blurb', data.blurb)" :data="data" field="blurb" tag="p" class="lj-ft__blurb" multiline />
    </div>

    <nav v-if="pages.length" class="lj-ft__col" :aria-label="data.nav_title || 'Pages'">
     <TbText v-if="shows('nav_title', data.nav_title)" :data="data" field="nav_title" tag="p" class="lj-ft__h" />
     <ul class="lj-ft__links">
      <li v-for="row in pages" :key="row.index"><component :is="row.link.is" v-bind="row.link.attrs" class="lj-ft__link"><TbText :data="data" :field="`nav.${row.index}.label`" /></component></li>
     </ul>
    </nav>

    <div class="lj-ft__col">
     <TbText v-if="shows('visit_title', data.visit_title)" :data="data" field="visit_title" tag="p" class="lj-ft__h" />
     <p v-if="live" class="lj-status lj-ft__status" :data-tone="live.tone"><span class="lj-status__dot" aria-hidden="true"></span><span>{{ live.text }}</span></p>
     <TbText v-if="shows('hours', data.hours)" :data="data" field="hours" tag="p" class="lj-ft__line lj-ft__strong" />
     <TbText v-if="shows('season_line', data.season_line)" :data="data" field="season_line" tag="p" class="lj-ft__line" />
     <a v-if="directions && hasWords(data.address)" :href="directions" class="lj-ft__line lj-ft__addr" target="_blank" rel="noopener"><TbText :data="data" field="address" /></a>
     <TbText v-else-if="shows('address', data.address)" :data="data" field="address" tag="p" class="lj-ft__line" />
    </div>

    <div class="lj-ft__col">
     <TbText v-if="shows('call_title', data.call_title)" :data="data" field="call_title" tag="p" class="lj-ft__h" />
     <a v-if="tel && hasWords(data.phone_label)" :href="tel" class="lj-ft__phone"><TbText :data="data" field="phone_label" /></a>
     <TbText v-if="shows('phone_note', data.phone_note)" :data="data" field="phone_note" tag="p" class="lj-ft__line" />
     <div v-if="socials.length" class="lj-ft__socials">
      <a v-for="s in socials" :key="s.key" :href="s.href" class="lj-ft__social" target="_blank" rel="noopener" :aria-label="s.label">
       <svg width="18" height="18" viewBox="0 0 24 24" :fill="s.key === 'facebook' ? 'currentColor' : 'none'" stroke="currentColor" :stroke-width="s.key === 'facebook' ? 0 : 2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="s.d" /></svg>
      </a>
     </div>
    </div>
   </div>

   <div class="lj-ft__foot">
    <TbText v-if="shows('legal', data.legal)" :data="data" field="legal" tag="p" class="lj-ft__legal" />
    <a v-if="shows('top_label', data.top_label)" href="#" class="lj-ft__top" @click="toTop"><TbText :data="data" field="top_label" /><LjIcon name="arrow" :size="14" /></a>
   </div>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-ft { position: relative; margin-top: clamp(20px, 3vw, 40px); padding-top: clamp(40px, 6vw, 72px); background: var(--lj-spring); }
 .lj-ft::before { display: none; }

 .lj-ft__wave { position: absolute !important; left: 0; right: 0; top: 0; height: clamp(28px, 4vw, 56px); transform: translateY(-99%); pointer-events: none; }
 .lj-ft { overflow-x: clip; overflow-y: visible; }
 .lj-ft__wave svg { display: block; width: 100%; height: 100%; }
 .lj-ft__wave path { fill: var(--lj-spring); }
 .lj-ft__wave .lj-ft__wave-back { opacity: 0.4; }

 .lj-ft__trout { position: absolute !important; right: -6%; bottom: 8%; width: min(560px, 60vw); height: auto; color: var(--lj-on-spring); opacity: 0.06; transform: rotate(-8deg); pointer-events: none; }

 .lj-ft__in { position: relative; display: flex; flex-direction: column; gap: clamp(40px, 6vw, 64px); padding-bottom: 28px; }

 .lj-ft__sign { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px 40px; padding-bottom: clamp(32px, 5vw, 48px); border-bottom: 1px solid var(--lj-veil-line); }
 .lj-ft__title { font-size: clamp(calc(36 * var(--lj-hu)), calc(6vw * var(--site-heading-scale)), calc(72 * var(--lj-hu))); line-height: 1; }
 .lj-ft__sign .lj-buttons .tb-button--solid:hover { background-color: color-mix(in srgb, var(--lj-trout) 86%, white); }

 .lj-ft__cols { display: grid; grid-template-columns: 1.4fr 1fr 1.1fr 1fr; gap: 36px clamp(24px, 4vw, 56px); }
 .lj-ft__brand { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
 .lj-ft__badge { width: 72px; height: 72px; border-radius: 50%; overflow: hidden; background: var(--lj-paper); box-shadow: 0 0 0 4px var(--lj-veil); }
 .lj-ft__badge img { display: block; width: 100%; height: 100%; object-fit: cover; }
 .lj-ft__name { margin: 4px 0 0; font-family: var(--lj-font-display); font-size: calc(22 * var(--lj-hu)); color: var(--lj-on-spring); }
 .lj-ft__blurb { margin: 0; max-width: 34ch; font-size: calc(15 * var(--lj-u)); color: color-mix(in srgb, var(--lj-on-spring) 75%, transparent); }

 .lj-ft__col { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
 .lj-ft__h { margin: 0 0 8px; font-size: var(--lj-text-xs); font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: var(--lj-trout-pale); }
 .lj-ft__links { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }

 .lj-ft__link,
 .lj-ft__addr {
  color: var(--lj-on-spring);
  text-decoration: none;
  background-image: linear-gradient(var(--lj-trout-pale), var(--lj-trout-pale));
  background-size: 0 1.5px;
  background-position: 0 100%;
  background-repeat: no-repeat;
  transition: background-size 0.3s var(--lj-ease);
 }

 .lj-ft__link:hover,
 .lj-ft__addr:hover { background-size: 100% 1.5px; }

 .lj-ft__line { margin: 0; font-size: calc(15 * var(--lj-u)); color: color-mix(in srgb, var(--lj-on-spring) 75%, transparent); }
 .lj-ft__strong { color: var(--lj-on-spring); font-weight: 600; }
 .lj-ft__addr { color: var(--lj-on-spring); }
 .lj-ft__status { margin: 0 0 2px; font-size: calc(15 * var(--lj-u)); font-weight: 600; color: var(--lj-on-spring); }

 .lj-ft__phone { font-family: var(--lj-font-display); font-size: calc(28 * var(--lj-hu)); line-height: 1.1; color: var(--lj-on-spring); text-decoration: none; letter-spacing: 0.01em; transition: color 0.2s; }
 .lj-ft__phone:hover { color: var(--lj-trout-pale); }

 .lj-ft__socials { display: flex; gap: 10px; margin-top: 10px; }
 .lj-ft__social { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; background: var(--lj-veil); color: var(--lj-on-spring); transition: background-color 0.2s, color 0.2s; }
 .lj-ft__social:hover { background: var(--lj-trout); color: var(--lj-on-trout); }

 .lj-ft__foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px 24px; padding-top: 22px; border-top: 1px solid var(--lj-veil-line); }
 .lj-ft__legal { margin: 0; font-size: calc(13.5 * var(--lj-u)); color: color-mix(in srgb, var(--lj-on-spring) 62%, transparent); }
 .lj-ft__top { display: inline-flex; align-items: center; gap: 8px; font-size: calc(13.5 * var(--lj-u)); font-weight: 600; color: var(--lj-on-spring); text-decoration: none; }
 .lj-ft__top .lj-icon { transform: rotate(-90deg); transition: transform 0.3s var(--lj-ease); }
 .lj-ft__top:hover .lj-icon { transform: rotate(-90deg) translateX(4px); }

 @media (max-width: 900px) {
  .lj-ft__cols { grid-template-columns: 1fr 1fr; }
  .lj-ft__brand { grid-column: 1 / -1; }
 }

 @media (max-width: 640px) {
  .lj-ft__sign .lj-buttons { width: 100%; }
 }

 @media (max-width: 520px) {
  .lj-ft__cols { grid-template-columns: 1fr; }
 }
</style>
