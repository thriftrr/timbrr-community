<script setup>
 // Where the business is and when it's open, from Site details, with
 // anything typed into the block's `custom` winning over them, key by key.
 // The address, the number and how to get in touch on one side, the week
 // and a drawn map on the other, and the service area under both.
 //
 // Open now is worked out here in the browser, after the page loads, because
 // pages are cached for a minute at the edge and the answer has to be this
 // minute's. It starts empty on the server and stays empty for typed hours or
 // without a time zone, so it can be absent but never wrong. The map is a
 // drawing that links out, never an embed, so the page has no map script to
 // wait on and no map bill to run up, unless the owner picks Street map or
 // Satellite (FB-215): then it's Google's live map of the address, in a frame.
 //
 // Socials are the site's own, from Site settings (FB-209), unless the block
 // predates the switch and has its own list. Icons, when on, go before the
 // address, the number and the email (FB-211).
 import { socialLinks } from '../../../schema/frame-render.js';

 const props = defineProps({ data: { type: Object, required: true } });
 // Empty fields aren't drawn, but one being typed into on the canvas stays.
 const shows = useFieldShown();

 const canvas = useCanvas();
 const site = useTimbrrSite();
 const details = computed(() => site?.value?.details ?? null);
 // On a site with two or more locations, a block with a Location source
 // (`location`: the visitor's choice, one, or all) is TbVisitLocations'
 // (docs/locations.md § The blocks). It's a global component named by a
 // string, so its code and styles reach only pages that draw it, and a
 // page with a plain Visit doesn't even prefetch it. Without one, and on
 // every one-location site, everything below draws exactly as it always did.
 const LOCATED = 'TbVisitLocations';
 // Read here without the location helpers, so a plain Visit's code is what it was.
 const located = computed(() => ['visitor', 'one', 'all'].includes(props.data.location?.source) && Array.isArray(site?.value?.locations) && site.value.locations.length >= 2);
 const custom = computed(() => props.data.custom);

 const text = (value) => (typeof value === 'string' ? value.trim() : '');

 const phone = computed(() => text(custom.value.phone) || text(details.value?.phone));
 const email = computed(() => text(custom.value.email) || text(details.value?.email));
 // The block's note is rich text (or a plain string saved before it was); Site details' is plain.
 const note = computed(() => (hasWords(custom.value.note) ? custom.value.note : text(details.value?.note)));
 const hasNote = computed(() => hasWords(note.value));

 // Two lines: the street, then the city, region and postal code.
 const address = computed(() => {
  const typed = text(custom.value.address);
  if (typed) return typed;
  const place = [text(details.value?.city), [text(details.value?.region), text(details.value?.postal)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [text(details.value?.street), place].filter(Boolean).join('\n');
 });

 // Typed hours are words already; those from Site details share a line
 // where days in a row match.
 const typedHours = computed(() => custom.value.hours.filter((row) => text(row.title) || text(row.body)));
 const hours = computed(() => (typedHours.value.length ? typedHours.value : groupHours(details.value?.hours)));

 const mapHref = computed(() => {
  const own = safeHref(custom.value.map_url);
  if (own) return own;
  const place = address.value.replace(/\n/g, ', ');
  return place ? safeHref(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`) : undefined;
 });

 // Which parts are on: the block's `show` list, or, on a page saved before
 // that list existed, its five old switches (on unless switched off).
 const on = (part) => (props.data.show ? props.data.show.includes(part) : props.data[`show_${part}`] !== false);
 const showHours = computed(() => on('hours') && hours.value.length > 0);
 const showAddress = computed(() => on('address') && Boolean(address.value));
 const showPhone = computed(() => on('phone') && Boolean(phone.value));
 const showEmail = computed(() => on('phone') && Boolean(email.value));
 const showMap = computed(() => on('map') && Boolean(mapHref.value));
 // The map and the social links open another site in a new tab unless the
 // box says otherwise (app/utils/new-tab.js).
 const mapTab = computed(() => tabAttrs(mapHref.value, custom.value.map_url_new_tab));
 // The live map's frame, or undefined for the drawing.
 const liveMap = computed(() => visitMapSrc(address.value.replace(/\n/g, ', '), props.data.map));
 const zoomStep = computed(() => Math.min(5, Math.max(1, Math.round(Number(props.data.map?.zoom)) || 2)));
 const icons = computed(() => props.data.icons === true);
 // The site's socials (the same list the footer draws), or, on a block saved
 // before the switch that has its own, those.
 const own = computed(() => props.data.socials === undefined && props.data.links.length > 0);
 const siteSocials = computed(() => (props.data.socials !== false && !own.value ? socialLinks(details.value) : []));
 const links = computed(() =>
  !own.value ? [] : props.data.links.flatMap((item, index) => {
   if (!shows(`links.${index}.title`, item.title) && !shows(`links.${index}.body`, item.body)) return [];
   const href = profileHref(item);
   return [{ item, index, href, tab: tabAttrs(href, item.to_new_tab) }];
  }),
 );
 const areas = computed(() => props.data.areas.map((item, index) => ({ item, index })).filter(({ item, index }) => shows(`areas.${index}.title`, item.title)));
 const hasArea = computed(() => areas.value.length > 0 || shows('area_headline', props.data.area_headline) || shows('area_body', props.data.area_body));

 const hasDetails = computed(() => showAddress.value || showPhone.value || showEmail.value || hasNote.value || links.value.length > 0 || siteSocials.value.length > 0);
 const hasSide = computed(() => showHours.value || showMap.value);
 // Nothing to say at all, on the canvas: where to go to fix that.
 const empty = computed(() => Boolean(canvas) && !hasDetails.value && !hasSide.value && !hasArea.value);

 // ── Open now ──
 // Nothing until the page is in the browser, then once a minute, so a tab
 // left open doesn't go on saying "open" after closing time.
 const status = ref(null);
 // Closed days and special hours now or in the next 45 days, above the hours.
 const closures = ref([]);
 let clock = null;

 function tell() {
  const live = on('open_now') && !typedHours.value.length;
  status.value = live ? openNow(details.value?.hours, details.value?.timezone, new Date(), details.value?.closedDays) : null;
  // Told even over typed hours: a closed day is the business's, not the week's.
  closures.value = upcomingSpecialDays(details.value?.closedDays, details.value?.timezone);
 }

 onMounted(() => {
  tell();
  clock = setInterval(tell, 60000);
 });
 onBeforeUnmount(() => clearInterval(clock));
 // On the canvas the switch and the details change under a mounted block.
 watch([() => on('open_now'), typedHours, details], tell);
</script>

<template>
 <component :is="LOCATED" v-if="located" :data="data" />
 <section v-else class="tb-section tb-visit">
  <div class="tb-wrap">
   <div class="tb-visit__inner" :class="{ 'tb-visit__inner--one': !hasSide, 'tb-visit__inner--left': data.map_side === 'left', 'tb-visit__inner--icons': icons }">
    <div class="tb-visit__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
     <p v-if="status" class="tb-visit__status" :class="{ 'tb-visit__status--open': status.open }">
      <span class="tb-visit__dot" aria-hidden="true"></span>
      {{ status.label }}
     </p>
     <address v-if="showAddress" class="tb-visit__address">
      <span v-if="icons" class="tb-visit__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" /><circle cx="12" cy="10" r="2.5" /></svg></span><span>{{ address }}</span>
     </address>
     <ul v-if="showPhone || showEmail" class="tb-visit__contact" role="list">
      <li v-if="showPhone">
       <span v-if="icons" class="tb-visit__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z" /></svg></span><a :href="telHref(phone)" class="tb-visit__link">{{ phone }}</a>
      </li>
      <li v-if="showEmail">
       <span v-if="icons" class="tb-visit__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 7l-10 6L2 7" /></svg></span><a :href="mailHref(email)" class="tb-visit__link">{{ email }}</a>
      </li>
     </ul>
     <TbRich v-if="hasNote" :doc="note" class="tb-visit__note" />
     <ul v-if="links.length" class="tb-visit__links" role="list">
      <li v-for="{ item, index, href, tab } in links" :key="index">
       <a :href="href" v-bind="tab" class="tb-visit__social">
        <TbText v-if="shows(`links.${index}.title`, item.title)" :data="data" :field="`links.${index}.title`" class="tb-visit__network" />
        <TbText v-if="shows(`links.${index}.body`, item.body)" :data="data" :field="`links.${index}.body`" />
       </a>
      </li>
     </ul>
     <ul v-if="siteSocials.length" class="tb-visit__links tb-visit__links--site" role="list">
      <li v-for="row in siteSocials" :key="row.network">
       <a :href="row.href" v-bind="tabAttrs(row.href)" class="tb-visit__social">
        <svg width="16" height="16" viewBox="0 0 24 24" :fill="row.line ? 'none' : 'currentColor'" :stroke="row.line ? 'currentColor' : 'none'" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path :d="row.path" /></svg>
        <span class="tb-visit__network">{{ row.label }}</span>
       </a>
      </li>
     </ul>
     <div v-if="showAddress && mapHref" class="tb-buttons tb-visit__directions">
      <a :href="mapHref" v-bind="mapTab" class="tb-button tb-button--outline">Get directions</a>
     </div>
     <p v-if="empty" class="tb-visit__empty">Add your address, phone and hours in Site settings, under Business details, and they'll show here.</p>
    </div>
    <div v-if="hasSide" class="tb-visit__side">
     <ul v-if="showHours && closures.length" class="tb-visit__closures" role="list">
      <li v-for="closure in closures" :key="closure.from + closure.to" class="tb-visit__closure">
       <strong>{{ closure.line }}</strong>
      </li>
     </ul>
     <dl v-if="showHours" class="tb-card tb-visit__hours">
      <div v-for="(row, index) in hours" :key="index" class="tb-visit__row">
       <dt class="tb-visit__days">{{ row.title }}</dt>
       <dd class="tb-visit__time">{{ row.body }}</dd>
      </div>
     </dl>
     <div v-if="showMap && liveMap" class="tb-visit__map tb-visit__map--live">
      <iframe :src="liveMap" :title="`Map: ${address.replace(/\n/g, ', ')}`" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
     </div>
     <a v-else-if="showMap" :href="mapHref" :style="{ '--tb-visit-zoom': zoomStep }" :tabindex="showAddress ? -1 : undefined" :aria-hidden="showAddress ? 'true' : undefined" :aria-label="showAddress ? undefined : 'Open the map'" class="tb-visit__map" v-bind="mapTab">
      <span class="tb-visit__road tb-visit__road--main"></span>
      <span class="tb-visit__road tb-visit__road--cross"></span>
      <svg class="tb-visit__pin" viewBox="0 0 24 24" width="36" height="36" aria-hidden="true">
       <path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" />
       <circle cx="12" cy="10" r="2.5" />
      </svg>
     </a>
    </div>
   </div>
   <div v-if="hasArea" class="tb-visit__area" :class="{ 'tb-visit__area--first': !hasDetails && !hasSide }">
    <TbText v-if="shows('area_headline', data.area_headline)" :data="data" field="area_headline" tag="h3" class="tb-visit__area-headline" />
    <TbRich v-if="shows('area_body', data.area_body)" :data="data" field="area_body" class="tb-visit__area-body" />
    <ul v-if="areas.length" class="tb-visit__areas" role="list">
     <TbText v-for="{ index } in areas" :key="index" :data="data" :field="`areas.${index}.title`" tag="li" class="tb-visit__chip" />
    </ul>
   </div>
  </div>
 </section>
</template>

<style>
 .tb-visit__inner {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(28px, 4vw, 40px);
  align-items: start;
 }

 /* Only the words: one column, kept to a readable width. */
 .tb-visit__inner--one {
  grid-template-columns: minmax(0, 1fr);
  max-width: 640px;
 }

 .tb-visit__words {
  overflow-wrap: break-word;
 }

 .tb-visit__words > :first-child {
  margin-top: 0;
 }

 /* Open now: a soft pill, with a dot that has a field when the doors are. */
 .tb-visit__status {
  display: flex;
  align-items: center;
  gap: 9px;
  width: fit-content;
  max-width: 100%;
  margin: 16px 0 0;
  border-radius: 999px;
  padding: 6px 14px 6px 11px;
  background: var(--site-surface);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--site-body);
 }

 .tb-visit__dot {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--site-muted);
 }

 .tb-visit__status--open {
  background: color-mix(in srgb, var(--site-accent) 8%, var(--site-surface));
  color: color-mix(in srgb, var(--site-accent) 70%, var(--site-heading));
 }

 .tb-visit__status--open .tb-visit__dot {
  background: var(--site-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--site-accent) 18%, transparent);
 }

 .tb-visit__address {
  margin: 18px 0 0;
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.5vw + 14.5px, 20px);
  font-style: normal;
  font-weight: 700;
  line-height: 1.4;
  color: var(--site-heading);
  white-space: pre-line;
 }

 .tb-visit__contact,
 .tb-visit__links {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
 }

 .tb-visit__contact li + li,
 .tb-visit__links li + li {
  margin-top: 4px;
 }

 .tb-visit__link,
 .tb-visit__social {
  color: var(--site-accent);
  text-decoration: none;
 }

 .tb-visit__link {
  font-size: 17px;
  font-weight: 700;
 }

 a.tb-visit__link:not([href]),
 a.tb-visit__social:not([href]) {
  color: var(--site-body);
 }

 .tb-visit__social {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0 8px;
  font-size: 15px;
 }

 .tb-visit__network {
  font-weight: 700;
 }

 .tb-visit__note {
  margin: 14px 0 0;
  font-size: 15px;
  line-height: 1.55;
  color: var(--site-muted);
 }

 .tb-visit__note p {
  margin: 0;
 }

 .tb-visit__note p + p {
  margin-top: 0.5em;
 }

 .tb-visit__directions {
  margin-top: 20px;
 }

 .tb-visit__empty {
  margin: 16px 0 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .tb-visit__side {
  display: grid;
  gap: clamp(16px, 2vw, 20px);
 }

 /* The week: days on the left, hours on the right, a rule between each. */
 .tb-visit__closures {
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
 }

 .tb-visit__closure {
  margin: 0;
  border-radius: 12px;
  padding: 10px 14px;
  background: color-mix(in srgb, var(--site-accent) 8%, var(--site-surface));
  color: color-mix(in srgb, var(--site-accent) 70%, var(--site-heading));
  font-size: 15px;
  line-height: 1.45;
 }

 .tb-visit__closure + .tb-visit__closure {
  margin-top: 8px;
 }

 .tb-visit .tb-visit__hours {
  margin: 0;
  padding: 6px clamp(18px, 2.2vw, 22px);
 }

 .tb-visit__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 16px;
  padding: clamp(11px, 1.3vw, 13px) 0;
 }

 .tb-visit__row + .tb-visit__row {
  border-top: 1px solid var(--site-border);
 }

 .tb-visit__days {
  font-family: var(--site-font-display);
  font-size: clamp(16px, 0.3vw + 14.5px, 17px);
  font-weight: 700;
  color: var(--site-heading);
 }

 .tb-visit__time {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: 14px;
  color: var(--site-body);
 }

 /* The hours and map on the left (map_side). */
 .tb-visit__inner--left .tb-visit__side {
  order: -1;
 }

 /* Icons before the address, number and email (FB-211). */
 .tb-visit__inner--icons .tb-visit__address,
 .tb-visit__inner--icons .tb-visit__contact li {
  display: flex;
  align-items: center;
  gap: 10px;
 }

 .tb-visit__icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--site-surface);
  color: var(--site-accent);
 }

 .tb-visit__icon svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
 }

 .tb-visit__links--site {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
 }

 .tb-visit__links--site li + li {
  margin-top: 0;
 }

 .tb-visit__links--site .tb-visit__social {
  align-items: center;
  gap: 6px;
 }

 /* The live map: Google's frame, the same size as the drawing. */
 .tb-visit__map--live iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
 }

 /* The map: a street grid in the site's colors, and a pin. Zoom (1 Street …
    5 Town) makes the grid finer as it goes out. */
 .tb-visit__map {
  --tb-visit-paper: color-mix(in srgb, var(--site-surface), var(--site-bg));
  --tb-visit-land: color-mix(in srgb, var(--site-accent) 10%, var(--tb-visit-paper));
  --tb-visit-line: color-mix(in srgb, var(--site-accent) 20%, var(--tb-visit-paper));
  --tb-visit-cell: calc(clamp(26px, 3vw, 34px) * (1.3 - var(--tb-visit-zoom, 2) * 0.15));
  position: relative;
  display: block;
  min-height: clamp(180px, 20vw, 220px);
  overflow: hidden;
  border-radius: var(--site-radius);
  background-color: var(--tb-visit-land);
  background-image:
   linear-gradient(var(--tb-visit-line) 1px, transparent 1px),
   linear-gradient(90deg, var(--tb-visit-line) 1px, transparent 1px);
  background-size: var(--tb-visit-cell) var(--tb-visit-cell);
 }

 .tb-visit__road {
  position: absolute;
  background: var(--site-surface);
 }

 .tb-visit__road--main {
  top: 46%;
  right: -6%;
  left: -6%;
  height: clamp(12px, 1.4vw, 17px);
  transform: rotate(-6deg);
 }

 .tb-visit__road--cross {
  top: 0;
  bottom: 0;
  left: 38%;
  width: clamp(9px, 1vw, 12px);
 }

 .tb-visit__pin {
  position: absolute;
  top: 50%;
  left: 50%;
  color: var(--site-accent);
  transform: translate(-50%, -100%);
  transition: transform 160ms ease;
 }

 .tb-visit__pin path {
  fill: currentColor;
 }

 .tb-visit__pin circle {
  fill: var(--site-accent-ink);
 }

 .tb-visit__map:hover .tb-visit__pin {
  transform: translate(-50%, calc(-100% - 4px));
 }

 /* The service area: its own row under the rest, the places as chips. */
 .tb-visit__area {
  margin-top: clamp(28px, 4vw, 40px);
  border-top: 1px solid var(--site-border);
  padding-top: clamp(20px, 2.4vw, 28px);
  overflow-wrap: break-word;
 }

 .tb-visit__area--first {
  margin-top: 16px;
  border-top: 0;
  padding-top: 0;
 }

 .tb-visit__area-headline {
  margin: 0 0 8px;
  font-family: var(--site-font-display);
  font-size: clamp(18px, 0.5vw + 15.5px, 21px);
  line-height: 1.3;
  color: var(--site-heading);
 }

 .tb-visit__area-body {
  max-width: 40em;
  font-size: 16px;
  line-height: 1.6;
  color: var(--site-body);
 }

 .tb-visit__areas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
 }

 .tb-visit__chip {
  border: 1px solid var(--site-border);
  border-radius: 999px;
  padding: 5px 13px;
  background: var(--site-surface);
  font-size: 14.5px;
  line-height: 1.35;
  color: var(--site-ink);
 }

 @media (prefers-reduced-motion: reduce) {
  .tb-visit__pin {
   transition: none;
  }

  .tb-visit__map:hover .tb-visit__pin {
   transform: translate(-50%, -100%);
  }
 }

 /* Small screens: everything in one column, the map cropped wider so it
    doesn't take the whole screen. */
 @media (max-width: 720px) {
  .tb-visit__inner {
   grid-template-columns: minmax(0, 1fr);
  }

  .tb-visit__map {
   min-height: 0;
   aspect-ratio: 16 / 9;
  }
 }
</style>
