<script setup>
 // North Wall's "Come on out!": the day's prices beside the gym's hours,
 // address and map, as one block. Prices come typed into the block (groups of
 // rows, as the Grouped price list keeps them) or from a collection, grouped
 // by a field the owner names, in the order the picker sorts them
 // (app/utils/northwall-prices.js). A row marked large is drawn across the
 // width under its group, with its badge.
 //
 // The visit side is Visit's (Visit.global.vue): Site details, with anything
 // typed into `custom` winning key by key; Open now worked out in the
 // browser, once a minute; a map that links out, never an embed: with a map
 // pin, OpenStreetMap's tiles around it as pictures (no map script), else a
 // drawing of one.
 //
 // Nothing is drawn that has nothing in it: no prices and Visit takes the
 // width, Visit showing nothing and the prices do, neither and the block is
 // hidden on the site (the canvas says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const site = useTimbrrSite();

 // Visit first: its lifecycle hooks must be set before the first await.
 // ── Visit (as Visit.global.vue) ──
 const details = computed(() => site?.value?.details ?? null);
 const custom = computed(() => props.data.custom ?? {});
 const text = (value) => (typeof value === 'string' ? value.trim() : '');
 const phone = computed(() => text(custom.value.phone) || text(details.value?.phone));
 const email = computed(() => text(custom.value.email) || text(details.value?.email));
 const note = computed(() => (hasWords(custom.value.note) ? custom.value.note : text(details.value?.note)));
 const address = computed(() => {
  const typed = text(custom.value.address);
  if (typed) return typed;
  const place = [text(details.value?.city), [text(details.value?.region), text(details.value?.postal)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [text(details.value?.street), place].filter(Boolean).join('\n');
 });
 const typedHours = computed(() => (custom.value.hours ?? []).filter((row) => text(row.title) || text(row.body)));
 const hours = computed(() => (typedHours.value.length ? typedHours.value : groupHours(details.value?.hours)));
 const mapHref = computed(() => {
  const own = safeHref(custom.value.map_url);
  if (own) return own;
  const place = address.value.replace(/\n/g, ', ');
  return place ? safeHref(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`) : undefined;
 });
 const on = (part) => (props.data.show ?? []).includes(part);
 const showHours = computed(() => on('hours') && hours.value.length > 0);
 const showAddress = computed(() => on('address') && Boolean(address.value));
 const showPhone = computed(() => on('phone') && Boolean(phone.value));
 const showEmail = computed(() => on('phone') && Boolean(email.value));
 const showMap = computed(() => on('map') && Boolean(mapHref.value));
 // The map opens in a new tab unless the box says otherwise (app/utils/new-tab.js).
 const mapTab = computed(() => tabAttrs(mapHref.value, custom.value.map_url_new_tab));
 const pin = computed(() => nwMapPin(custom.value.map_pin));
 // Visit alone is wider, so it takes seven tiles across instead of five.
 const tiles = computed(() => (pin.value ? nwMapTiles(pin.value, NW_MAP_ZOOM[props.data.map_zoom] ?? NW_MAP_ZOOM.area, both.value ? 5 : 7) : []));
 const tileStyle = (tile) => ({ left: `calc(50% + ${tile.left}px)`, top: `calc(50% + ${tile.top}px)` });
 const placeName = computed(() => text(site?.value?.name));
 const hasNote = computed(() => (on('address') || on('phone')) && hasWords(note.value));
 const hasWhere = computed(() => showAddress.value || showPhone.value || showEmail.value || hasNote.value);
 const hasVisit = computed(() => hasWhere.value || showHours.value || showMap.value);
 const visitHint = computed(() => Boolean(canvas) && (props.data.show ?? []).length > 0 && !hasVisit.value);

 const status = ref(null);
 const closures = ref([]);
 // Typed hours: the row that covers today, tagged once the page is in the
 // browser (never on the server, where a cached page would keep the wrong
 // day). Days are read from the row's words: one day, or a range of them
 // (Monday – Friday, Mon-Fri). A row it can't read is never tagged.
 const todayRow = ref(-1);
 const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
 function rowDays(title) {
  const found = [...String(title ?? '').toLowerCase().matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?/g)].map((m) => DAYS.indexOf(m[1]));
  if (found.length === 1) return [found[0]];
  if (found.length !== 2 || !/[–—-]|\bto\b|\bthrough\b/.test(String(title))) return [];
  const out = [];
  for (let day = found[0]; ; day = (day + 1) % 7) {
   out.push(day);
   if (day === found[1] || out.length > 7) return out;
  }
 }
 function markToday() {
  if (!typedHours.value.length) return (todayRow.value = -1);
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: details.value?.timezone || 'America/Chicago' }).format(new Date()).toLowerCase().slice(0, 3);
  todayRow.value = typedHours.value.findIndex((row) => rowDays(row.title).includes(DAYS.indexOf(name)));
 }
 let clock = null;
 function tell() {
  markToday();
  const live = on('open_now') && !typedHours.value.length;
  status.value = live ? openNow(details.value?.hours, details.value?.timezone, new Date(), details.value?.closedDays) : null;
  closures.value = upcomingSpecialDays(details.value?.closedDays, details.value?.timezone);
 }
 onMounted(() => {
  tell();
  clock = setInterval(tell, 60000);
 });
 onBeforeUnmount(() => clearInterval(clock));
 watch([() => on('open_now'), typedHours, details], tell);

 // ── Prices ──
 const fromCollection = computed(() => props.data.from === 'collection');
 const source = computed(() => props.data.source ?? {});
 // On the site the collection's fields come first, so the list can ask for
 // just the ones a price reads. The canvas gets the studio's own copy.
 const wantsMeta = props.data.from === 'collection' && !canvas && Boolean(source.value.collection);
 const meta = wantsMeta ? await useCollection(computed(() => source.value.collection)) : null;
 const asked = computed(() => nwPriceKeys(props.data.read, meta?.fields.value ?? []));
 const listSource = computed(() => {
  if (!fromCollection.value) return {};
  const out = { ...source.value };
  const need = nwPriceFieldKeys(asked.value);
  if (need.length) out.show = [...new Set([...(out.show ?? []), ...need])].slice(0, 12);
  return out;
 });
 const { entries, standIn } = await useEntries(listSource);
 const keys = computed(() => nwPriceKeys(props.data.read, meta?.fields.value?.length ? meta.fields.value : (entries.value[0]?.fields ?? [])));

 const STAND_INS = [1, 2, 3].map((id) => ({ id, name: 'Price', price: '$0', period: '', detail: '', large: false, badge: '', standIn: true }));
 const groups = computed(() => {
  if (fromCollection.value) {
   if (standIn.value) return [{ name: '', at: '', rows: STAND_INS }];
   return nwEntryGroups(entries.value, keys.value).map((group) => ({ ...group, at: '' }));
  }
  // On the canvas every typed group and row stays, so it can be typed into.
  return nwTypedGroups(props.data.groups, () => Boolean(canvas));
 });
 const parts = computed(() => groups.value.map((group) => ({ ...group, ...nwSplitLarge(group.rows) })));
 const hasPrices = computed(() => groups.value.some((group) => group.rows.length));
 // What the canvas says where prices would be.
 const priceHint = computed(() => {
  if (!canvas || hasPrices.value) return '';
  if (fromCollection.value) return source.value.collection ? 'No published prices in this collection yet.' : 'Pick the collection the prices come from.';
  return 'Add a group of prices.';
 });

 // A row's words: typed ones are typed into in place (TbText), a collection's drawn as text.
 const at = (row, key) => (row.at ? `${row.at}.${key}` : '');
 const has = (row, key) => (row.at ? shows(at(row, key), row[key]) : Boolean(row[key]));

 // ── Layout ──
 const pricesSide = computed(() => hasPrices.value || Boolean(priceHint.value));
 const visitSide = computed(() => hasVisit.value || visitHint.value);
 const both = computed(() => pricesSide.value && visitSide.value);
 const nothing = computed(() => !pricesSide.value && !visitSide.value);
 // Visit alone, with a map: the map on the left, the details beside it.
 const alone = computed(() => visitSide.value && !pricesSide.value && showMap.value);
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
</script>

<template>
 <section
  class="tb-section nw-pv"
  :class="[`nw-pv--${data.style === 'list' ? 'list' : 'tiles'}`, { 'nw-pv--both': both, 'nw-pv--left': both && data.side === 'left', 'nw-pv--alone': alone }]"
  :hidden="nothing && !canvas ? true : undefined"
 >
  <div class="tb-wrap">
   <header v-if="hasHead" class="nw-pv__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-pv__headline" />
   </header>
   <p v-if="nothing && canvas" class="nw-pv__hint">Add prices, or tick what Visit shows.</p>
   <div v-else class="nw-pv__inner">
    <div v-if="pricesSide" class="nw-pv__prices">
     <p v-if="priceHint" class="nw-pv__hint">{{ priceHint }}</p>
     <div v-for="(group, index) in parts" :key="group.at || `g${index}`" class="nw-pv__group">
      <h3 v-if="group.at ? shows(`${group.at}.name`, group.name) : group.name" class="nw-pv__group-name">
       <TbText v-if="group.at" :data="data" :field="`${group.at}.name`" />
       <template v-else>{{ group.name }}</template>
      </h3>
      <ul v-if="group.small.length" class="nw-pv__list" role="list">
       <li v-for="(row, r) in group.small" :key="row.at || row.id || r" class="nw-pv__price" :class="{ 'is-stand-in': row.standIn }">
        <TbText v-if="row.at" :data="data" :field="at(row, 'name')" tag="span" class="nw-pv__name" />
        <span v-else class="nw-pv__name">{{ row.name }}</span>
        <span class="nw-pv__dots" aria-hidden="true"></span>
        <span class="nw-pv__amount">
         <TbText v-if="row.at" :data="data" :field="at(row, 'price')" />
         <template v-else>{{ row.price }}</template>
         <TbText v-if="row.at && has(row, 'period')" :data="data" :field="at(row, 'period')" class="nw-pv__period" />
         <span v-else-if="!row.at && row.period" class="nw-pv__period">{{ row.period }}</span>
        </span>
        <TbText v-if="row.at && has(row, 'detail')" :data="data" :field="at(row, 'detail')" tag="span" class="nw-pv__detail" />
        <span v-else-if="!row.at && row.detail" class="nw-pv__detail">{{ row.detail }}</span>
       </li>
      </ul>
      <div v-for="(row, r) in group.large" :key="row.at || row.id || `l${r}`" class="nw-pv__large">
       <TbText v-if="row.at && has(row, 'badge')" :data="data" :field="at(row, 'badge')" tag="span" class="nw-pv__badge" />
       <span v-else-if="!row.at && row.badge" class="nw-pv__badge">{{ row.badge }}</span>
       <span class="nw-pv__large-text">
        <TbText v-if="row.at" :data="data" :field="at(row, 'name')" tag="span" class="nw-pv__name" />
        <span v-else class="nw-pv__name">{{ row.name }}</span>
        <TbText v-if="row.at && has(row, 'detail')" :data="data" :field="at(row, 'detail')" tag="span" class="nw-pv__detail" />
        <span v-else-if="!row.at && row.detail" class="nw-pv__detail">{{ row.detail }}</span>
       </span>
       <span class="nw-pv__amount">
        <TbText v-if="row.at" :data="data" :field="at(row, 'price')" />
        <template v-else>{{ row.price }}</template>
        <TbText v-if="row.at && has(row, 'period')" :data="data" :field="at(row, 'period')" class="nw-pv__period" />
        <span v-else-if="!row.at && row.period" class="nw-pv__period">{{ row.period }}</span>
       </span>
      </div>
     </div>
     <TbRich v-if="shows('note', data.note)" :data="data" field="note" class="nw-pv__note" />
    </div>

    <div v-if="visitSide" class="nw-pv__visit">
     <TbText v-if="shows('visit_headline', data.visit_headline)" :data="data" field="visit_headline" tag="h3" class="nw-pv__group-name" />
     <p v-if="visitHint" class="nw-pv__hint">Add your address, phone and hours in Site settings, under Business details, and they'll show here.</p>
     <a v-if="showMap" :href="mapHref" :tabindex="showAddress ? -1 : undefined" :aria-hidden="showAddress ? 'true' : undefined" :aria-label="showAddress ? undefined : 'Open the map'" class="nw-pv__map" v-bind="mapTab">
      <template v-if="pin">
       <span class="nw-pv__tiles" aria-hidden="true">
        <img v-for="tile in tiles" :key="tile.key" :src="`https://tile.openstreetmap.org/${tile.z}/${tile.x}/${tile.y}.png`" alt="" width="256" height="256" loading="lazy" decoding="async" :style="tileStyle(tile)" />
       </span>
       <span v-if="placeName" class="nw-pv__place" aria-hidden="true">{{ placeName }}</span>
      </template>
      <template v-else>
       <span class="nw-pv__road nw-pv__road--main"></span>
       <span class="nw-pv__road nw-pv__road--cross"></span>
      </template>
      <svg class="nw-pv__pin" viewBox="0 0 24 24" width="36" height="36" aria-hidden="true">
       <path d="M12 22s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z" />
       <circle cx="12" cy="10" r="2.5" />
      </svg>
     </a>
     <p v-if="showMap && pin" class="nw-pv__credit"><a href="https://www.openstreetmap.org/copyright" v-bind="tabAttrs('https://www.openstreetmap.org/copyright')">© OpenStreetMap contributors</a></p>
     <p v-else-if="showMap && canvas" class="nw-pv__hint nw-pv__map-hint">Add a Map pin, under From site settings, to show the real map around you.</p>
     <div v-if="hasWhere || showHours || status" class="nw-pv__details">
      <div v-if="hasWhere" class="nw-pv__where">
       <address v-if="showAddress" class="nw-pv__address">{{ address }}</address>
       <ul v-if="showPhone || showEmail" class="nw-pv__contact" role="list">
        <li v-if="showPhone">
         <a :href="telHref(phone)" class="nw-pv__link">
          <span class="nw-pv__icon"><svg class="nw-pv__icon-mark" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg></span>
          <span>{{ phone }}</span>
         </a>
        </li>
        <li v-if="showEmail">
         <a :href="mailHref(email)" class="nw-pv__link">
          <span class="nw-pv__icon"><svg class="nw-pv__icon-mark" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg></span>
          <span>{{ email }}</span>
         </a>
        </li>
       </ul>
       <TbRich v-if="hasNote" :doc="note" class="nw-pv__visit-note" />
      </div>
      <div v-if="showHours || status" class="nw-pv__when">
       <p v-if="status" class="nw-pv__status" :class="{ 'nw-pv__status--open': status.open }">
        <span class="nw-pv__dot" aria-hidden="true"></span>
        {{ status.label }}
       </p>
       <ul v-if="showHours && closures.length" class="nw-pv__closures" role="list">
        <li v-for="closure in closures" :key="closure.from + closure.to"><strong>{{ closure.line }}</strong></li>
       </ul>
       <dl v-if="showHours" class="nw-pv__hours">
        <div v-for="(row, index) in hours" :key="index" class="nw-pv__hours-row" :class="{ 'is-today': alone && index === todayRow }">
         <dt>{{ row.title }}<span v-if="alone && index === todayRow" class="nw-pv__today"><span class="nw-pv__sr">, </span>Today</span></dt>
         <dd>{{ row.body }}</dd>
        </div>
       </dl>
      </div>
     </div>
     <div v-if="showAddress && mapHref" class="tb-buttons nw-pv__directions">
      <a :href="mapHref" v-bind="mapTab" class="tb-button tb-button--outline">Get directions</a>
     </div>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 /* The page's own colors, kept on the block's root before a Brand or Dark
    band repaints the --site-* variables for what's inside (site.css, § The
    look of a block). Tiles and the large row keep them, so they stay paper
    on any band. The hard offset shadow is the page's heading color; under
    the charcoal Large row, where charcoal would vanish, it's the brand color. */
 .nw-pv {
  --nw-pv-paper: var(--site-bg);
  --nw-pv-ink: var(--site-heading);
  --nw-pv-muted: var(--site-muted);
  --nw-pv-accent: var(--site-accent);
  --nw-pv-drop: var(--nw-pv-ink);
  --nw-pv-shadow: 5px 5px 0 var(--nw-pv-drop);
 }

 .nw-pv.tb-look--dark {
  --nw-pv-drop: var(--nw-pv-accent);
 }

 .nw-pv[hidden] {
  display: none;
 }

 .nw-pv__head {
  margin-bottom: clamp(28px, 4vw, 48px);
 }

 .nw-pv__headline {
  font-size: calc(clamp(34px, 4.6vw, 60px) * var(--site-heading-scale));
 }

 .nw-pv__inner {
  display: grid;
  gap: clamp(40px, 6vw, 80px);
  align-items: start;
 }

 .nw-pv--both .nw-pv__inner {
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
 }

 .nw-pv--left .nw-pv__inner {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.18fr);
 }

 .nw-pv--left .nw-pv__visit {
  order: -1;
 }

 .nw-pv__group + .nw-pv__group {
  margin-top: clamp(32px, 4vw, 48px);
 }

 .nw-pv__group-name {
  margin: 0 0 18px;
  font-family: var(--site-font-display);
  font-size: clamp(22px, 1vw + 17px, 28px);
  font-weight: 600;
  line-height: 1.2;
  color: var(--site-heading);
 }

 .nw-pv__list {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 /* ── Tiles: the price large over its name, three across ── */
 .nw-pv--tiles .nw-pv__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: clamp(14px, 1.8vw, 24px);
 }

 /* Prices alone get the whole width: groups side by side. */
 .nw-pv--tiles:not(.nw-pv--both) .nw-pv__prices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  column-gap: clamp(32px, 4vw, 64px);
 }

 .nw-pv--tiles:not(.nw-pv--both) .nw-pv__group + .nw-pv__group {
  margin-top: 0;
 }

 .nw-pv--tiles:not(.nw-pv--both) .nw-pv__large,
 .nw-pv--tiles:not(.nw-pv--both) .nw-pv__note,
 .nw-pv--tiles:not(.nw-pv--both) .nw-pv__hint {
  grid-column: 1 / -1;
 }

 .nw-pv--tiles .nw-pv__price {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 150px;
  border: 2px solid var(--nw-pv-ink);
  border-radius: var(--site-radius);
  padding: 26px 12px 20px;
  background: var(--nw-pv-paper);
  box-shadow: var(--nw-pv-shadow);
  text-align: center;
  overflow-wrap: break-word;
 }

 .nw-pv--tiles .nw-pv__price .nw-pv__amount {
  order: -1;
  font-size: clamp(34px, 2.4vw + 16px, 46px);
  color: var(--nw-pv-ink);
 }

 .nw-pv--tiles .nw-pv__price .nw-pv__name {
  margin-top: 12px;
  font-family: var(--site-font-body);
  font-size: 15px;
  font-weight: var(--site-heading-weight);
  color: var(--nw-pv-ink);
 }

 .nw-pv--tiles .nw-pv__price .nw-pv__detail {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.35;
  color: var(--nw-pv-muted);
 }

 .nw-pv--tiles .nw-pv__dots {
  display: none;
 }

 /* ── List: name, a dotted leader, the price; the detail under ── */
 .nw-pv--list .nw-pv__list {
  border-top: 2px solid var(--site-heading);
 }

 .nw-pv--list .nw-pv__price {
  display: grid;
  grid-template-columns: auto minmax(24px, 1fr) auto;
  align-items: baseline;
  column-gap: 14px;
  border-bottom: 1px solid var(--site-border);
  padding: clamp(12px, 1.4vw, 15px) 0;
 }

 .nw-pv--list .nw-pv__name {
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.4vw + 14.5px, 19px);
  font-weight: 600;
  color: var(--site-heading);
 }

 .nw-pv--list .nw-pv__dots {
  border-bottom: 2px dotted var(--site-border);
  transform: translateY(-5px);
 }

 .nw-pv--list .nw-pv__amount {
  font-size: clamp(20px, 0.8vw + 16px, 26px);
  color: var(--site-heading);
 }

 .nw-pv--list .nw-pv__detail {
  grid-column: 1 / -1;
  margin-top: 2px;
  font-size: 14px;
  color: var(--site-muted);
 }

 .nw-pv__amount {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  line-height: 1;
  letter-spacing: -0.02em;
  white-space: nowrap;
 }

 .nw-pv__period {
  margin-left: 3px;
  font-size: 0.45em;
  font-weight: 600;
  letter-spacing: 0;
 }

 .nw-pv__price.is-stand-in {
  opacity: 0.45;
 }

 /* ── Large: across the width under its group, dark on paper ── */
 .nw-pv__large {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px clamp(16px, 2vw, 24px);
  margin-top: clamp(18px, 2vw, 28px);
  border-radius: var(--site-radius);
  padding: clamp(18px, 2vw, 24px) clamp(20px, 2.4vw, 32px);
  background: var(--nw-pv-ink);
  color: var(--nw-pv-paper);
  box-shadow: 8px 8px 0 var(--nw-pv-accent);
 }

 .nw-pv.tb-look--dark .nw-pv__large {
  background: var(--nw-pv-paper);
  color: var(--nw-pv-ink);
 }

 .nw-pv__large-text {
  display: flex;
  flex: 1 1 200px;
  flex-direction: column;
  min-width: 0;
 }

 .nw-pv__large .nw-pv__name {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(20px, 0.8vw + 16px, 24px);
  font-weight: 600;
  color: inherit;
 }

 .nw-pv__large .nw-pv__detail {
  margin-top: 4px;
  font-size: 14px;
  color: inherit;
  opacity: 0.8;
 }

 .nw-pv__large .nw-pv__amount {
  font-size: clamp(34px, 2.4vw + 16px, 48px);
  color: inherit;
 }

 .nw-pv__badge {
  flex: none;
  border-radius: var(--site-control-radius);
  padding: 5px 10px;
  background: color-mix(in srgb, var(--nw-pv-accent) 14%, var(--nw-pv-paper));
  color: var(--nw-pv-accent);
  font-family: var(--site-font-display);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
 }

 .nw-pv__note {
  margin: clamp(28px, 3vw, 36px) 0 0;
  max-width: 620px;
  border-left: 3px solid var(--site-eyebrow);
  padding-left: 14px;
  font-size: 15px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-pv__note :is(p, ul) {
  margin: 0;
 }

 .nw-pv__note :is(p, ul) + :is(p, ul) {
  margin-top: 0.35em;
 }

 .nw-pv__note ul {
  padding-left: 1.2em;
 }

 .nw-pv__hint {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 /* ── Visit ── */
 .nw-pv__visit {
  overflow-wrap: break-word;
 }

 .nw-pv__map {
  --nw-pv-map-paper: color-mix(in srgb, var(--nw-pv-paper) 92%, var(--nw-pv-ink));
  --nw-pv-map-line: color-mix(in srgb, var(--nw-pv-paper) 84%, var(--nw-pv-ink));
  --nw-pv-map-cell: clamp(26px, 3vw, 34px);
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 2px solid var(--nw-pv-ink);
  border-radius: var(--site-radius);
  background-color: var(--nw-pv-map-paper);
  background-image:
   linear-gradient(var(--nw-pv-map-line) 1px, transparent 1px),
   linear-gradient(90deg, var(--nw-pv-map-line) 1px, transparent 1px);
  background-size: var(--nw-pv-map-cell) var(--nw-pv-map-cell);
  box-shadow: 8px 8px 0 var(--nw-pv-drop);
 }

 /* Visit alone has the whole width: the map gets wider, not taller. */
 .nw-pv:not(.nw-pv--both) .nw-pv__map {
  max-height: 420px;
 }

 /* The real map: OpenStreetMap's tiles, quieter so the pin leads. */
 .nw-pv__tiles {
  position: absolute;
  inset: 0;
  filter: saturate(0.55) contrast(1.03);
 }

 .nw-pv__tiles img {
  position: absolute;
  width: 256px;
  height: 256px;
  max-width: none;
 }

 /* The gym's name over the pin, framed like the tiles. */
 .nw-pv__place {
  position: absolute;
  top: calc(50% - 40px);
  left: 50%;
  max-width: calc(100% - 24px);
  overflow: hidden;
  border: 2px solid var(--nw-pv-ink);
  padding: 3px 10px;
  background: var(--nw-pv-paper);
  box-shadow: 3px 3px 0 var(--nw-pv-drop);
  font-family: var(--site-font-display);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--nw-pv-ink);
  text-overflow: ellipsis;
  white-space: nowrap;
  transform: translate(-50%, -100%);
 }

 .nw-pv__credit {
  margin: 14px 0 0;
  font-size: 11px;
  line-height: 1.4;
  text-align: right;
 }

 .nw-pv__credit a {
  color: var(--site-muted);
  text-decoration: none;
 }

 .nw-pv__credit a:hover {
  text-decoration: underline;
 }

 .nw-pv__map-hint {
  margin-top: 14px;
 }

 .nw-pv__road {
  position: absolute;
  background: var(--nw-pv-paper);
 }

 .nw-pv__road--main {
  top: 46%;
  right: -6%;
  left: -6%;
  height: clamp(12px, 1.4vw, 17px);
  transform: rotate(-6deg);
 }

 .nw-pv__road--cross {
  top: 0;
  bottom: 0;
  left: 38%;
  width: clamp(9px, 1vw, 12px);
 }

 .nw-pv__pin {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 50%;
  color: var(--site-accent);
  transform: translate(-50%, -100%);
  transition: transform 160ms ease;
 }

 .nw-pv.tb-look--brand .nw-pv__pin,
 .nw-pv.tb-look--dark .nw-pv__pin {
  color: var(--nw-pv-ink);
 }

 .nw-pv__pin path {
  fill: currentColor;
 }

 .nw-pv__pin circle {
  fill: var(--nw-pv-paper);
 }

 .nw-pv__map:hover .nw-pv__pin {
  transform: translate(-50%, calc(-100% - 4px));
 }

 .nw-pv__details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 24px 28px;
  margin-top: clamp(24px, 3vw, 36px);
 }

 .nw-pv__visit > .nw-pv__group-name + .nw-pv__details {
  margin-top: 0;
 }

 .nw-pv__address {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(17px, 0.5vw + 14.5px, 19px);
  font-style: normal;
  font-weight: 600;
  line-height: 1.45;
  color: var(--site-heading);
  white-space: pre-line;
 }

 .nw-pv__contact {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
 }

 .nw-pv__contact li + li {
  margin-top: 8px;
 }

 .nw-pv__contact .nw-pv__link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 32px;
 }

 /* Phone and email each on a soft tinted square in the link's color, like
    the Open now pill: the same weight as the words beside it, not a frame. */
 .nw-pv__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: var(--site-control-radius);
  background: color-mix(in srgb, var(--site-accent) 10%, var(--site-surface));
  color: var(--site-accent);
 }

 .nw-pv.tb-look--brand .nw-pv__icon,
 .nw-pv.tb-look--dark .nw-pv__icon {
  background: color-mix(in srgb, currentColor 14%, transparent);
 }

 .nw-pv__icon-mark {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
 }

 .nw-pv__link {
  font-size: 15px;
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: none;
 }

 .nw-pv__visit-note {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-pv__visit-note p {
  margin: 0;
 }

 .nw-pv__visit-note p + p {
  margin-top: 0.5em;
 }

 .nw-pv__status {
  display: flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  max-width: 100%;
  margin: 0 0 10px;
  border-radius: var(--site-control-radius);
  padding: 4px 10px;
  background: var(--site-surface);
  font-size: 13px;
  font-weight: 700;
  color: var(--site-body);
 }

 .nw-pv__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--site-muted);
 }

 .nw-pv__status--open {
  background: color-mix(in srgb, var(--site-accent) 10%, var(--site-surface));
  color: color-mix(in srgb, var(--site-accent) 75%, var(--site-heading));
 }

 .nw-pv__status--open .nw-pv__dot {
  background: var(--site-accent);
 }

 .nw-pv__closures {
  margin: 0 0 10px;
  padding: 0;
  list-style: none;
  font-size: 14px;
  color: var(--site-heading);
 }

 .nw-pv__hours {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 14px;
  margin: 0;
  font-size: 15px;
 }

 .nw-pv__hours-row {
  display: contents;
 }

 .nw-pv__hours dt {
  color: var(--site-body);
 }

 .nw-pv__hours dd {
  margin: 0;
  font-weight: 700;
  color: var(--site-heading);
 }

 .nw-pv__directions {
  margin-top: clamp(22px, 2.6vw, 30px);
 }

 /* Phones: the prices, then the visit details; tiles two or three across. */
 @media (max-width: 860px) {
  .nw-pv--both .nw-pv__inner,
  .nw-pv--left .nw-pv__inner {
   grid-template-columns: minmax(0, 1fr);
  }

  .nw-pv--left .nw-pv__visit {
   order: 0;
  }

  .nw-pv--both .nw-pv__visit {
   border-top: 2px solid var(--site-heading);
   padding-top: clamp(28px, 6vw, 40px);
  }

  .nw-pv--tiles .nw-pv__list {
   grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  }

  .nw-pv--tiles .nw-pv__price {
   min-height: 0;
   padding: 16px 6px 14px;
   box-shadow: var(--nw-pv-shadow);
  }

  .nw-pv__large {
   box-shadow: 5px 5px 0 var(--nw-pv-accent);
  }

  .nw-pv__map {
   box-shadow: 5px 5px 0 var(--nw-pv-drop);
  }
 }

 /* Visit alone, with a map: the map on the left as tall as the details
    beside it; on a phone the details first and the map last. */
 .nw-pv--alone .nw-pv__visit {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  grid-template-areas: 'map head' 'map details' 'map go' 'credit .';
  grid-template-rows: auto auto 1fr auto;
  column-gap: clamp(40px, 5vw, 72px);
 }

 .nw-pv--alone .nw-pv__visit > .nw-pv__group-name {
  grid-area: head;
  margin-top: 0;
  /* The page's section heading, the same size as the blocks around it. */
  font-size: calc(clamp(26px, 3.2vw, 34px) * var(--site-heading-scale, 1));
  font-weight: var(--site-heading-weight, 700);
  line-height: 1.1;
 }

 .nw-pv--alone .nw-pv__map {
  grid-area: map;
  align-self: stretch;
  aspect-ratio: auto;
  min-height: 340px;
  max-height: none;
 }

 .nw-pv--alone .nw-pv__credit,
 .nw-pv--alone .nw-pv__map-hint {
  grid-area: credit;
 }

 .nw-pv--alone .nw-pv__details {
  grid-area: details;
  grid-template-columns: minmax(0, 1fr);
  gap: 30px;
  margin-top: 18px;
 }

 .nw-pv--alone .nw-pv__directions {
  grid-area: go;
  align-self: start;
 }

 .nw-pv--alone .nw-pv__hours {
  display: block;
  border-top: 2px solid var(--site-heading);
 }

 .nw-pv--alone .nw-pv__hours-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 0;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-pv--alone .nw-pv__hours dt {
  font-family: var(--site-font-display);
  font-weight: 600;
  color: var(--site-heading);
 }

 .nw-pv--alone .nw-pv__hours dd {
  font-weight: 400;
  color: var(--site-body);
 }

 .nw-pv--alone .nw-pv__hours-row.is-today dd {
  font-weight: 700;
  color: var(--site-heading);
 }

 .nw-pv__today {
  margin-left: 10px;
  padding: 3px 5px;
  border: 1.5px solid var(--site-eyebrow);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  line-height: 1;
  text-transform: uppercase;
  vertical-align: 2px;
  color: var(--site-eyebrow);
 }

 @media (max-width: 860px) {
  .nw-pv--alone .nw-pv__visit {
   grid-template-columns: minmax(0, 1fr);
   grid-template-areas: 'head' 'details' 'go' 'map' 'credit';
   grid-template-rows: none;
  }

  .nw-pv--alone .nw-pv__map {
   min-height: 0;
   margin-top: clamp(28px, 6vw, 40px);
   aspect-ratio: 16 / 10;
  }
 }

 /* Read out, not shown: "Sunday, Today". */
 .nw-pv__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
 }
</style>
