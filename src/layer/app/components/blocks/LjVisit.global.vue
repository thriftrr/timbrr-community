<script setup>
 // Plan your visit (blocks/lj_visit.js). The hours are the season's: every
 // day of the week, open days with their hours, the rest Closed. Today's row
 // and the status are marked once the page is in the browser (Central time,
 // utils/lj-season.js); the server draws the week without them.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const route = useRoute();
 const status = useLjStatus(() => ({ season: props.data.season, status: props.data.status }));
 const today = ref('');
 onMounted(() => (today.value = (ljPretend(route.query.now) ?? ljCentral()).day));
 const NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
 const week = computed(() => Object.keys(NAMES).map((day) => ({ day, name: NAMES[day], open: (props.data.season?.days ?? []).includes(day) })));
 const hours = computed(() => `${ljTime(props.data.season?.open)} – ${ljTime(props.data.season?.close)}`);
 const seasonLine = computed(() => {
  const s = props.data.season ?? {};
  const a = ljDate(s.opens).replace(/^\w+, /, '');
  const b = ljDate(s.closes).replace(/^\w+, /, '');
  return a && b ? `Season: ${a} – ${b}` : '';
 });
 const directions = computed(() => safeHref(props.data.directions_to));
 const tel = computed(() => safeHref(props.data.phone_to));
 const map = computed(() => (hasWords(props.data.map_query) ? `https://www.google.com/maps?q=${encodeURIComponent(props.data.map_query)}&z=15&output=embed` : ''));
</script>

<template>
 <LjKitBlock class="lj-sec lj-visit" :tone="data.tone">
  <div class="lj-wrap">
   <LjHead :data="data" />
   <div class="lj-visit__grid">
    <div class="lj-visit__card">
     <p class="lj-status lj-visit__status" :data-tone="status?.tone ?? 'wait'" :data-state="status?.state ?? 'none'" role="status">
      <span class="lj-status__dot" aria-hidden="true"></span>
      <span>{{ status?.text ?? 'Hours this season' }}</span>
      <span v-if="status?.count" class="lj-visit__count">{{ status.count }}</span>
     </p>
     <table class="lj-visit__hours">
      <caption class="lj-sr">Opening hours</caption>
      <tbody>
       <tr v-for="row in week" :key="row.day" :class="{ 'lj-visit__today': row.day === today, 'lj-visit__shut': !row.open }">
        <th scope="row">{{ row.name }}<span v-if="row.day === today" class="lj-visit__now">Today</span></th>
        <td>{{ row.open ? hours : 'Closed' }}</td>
       </tr>
      </tbody>
     </table>
     <p class="lj-visit__season">
      <LjIcon name="calendar" :size="16" />
      <TbText v-if="shows('season_label', data.season_label)" :data="data" field="season_label" />
      <span v-else>{{ seasonLine }}</span>
     </p>
     <div class="lj-visit__rows">
      <div v-if="shows('address', data.address)" class="lj-visit__row">
       <span class="lj-icon-tile"><LjIcon name="pin" :size="20" /></span>
       <span class="lj-visit__rt">
        <TbText :data="data" field="address" class="lj-visit__strong" />
        <a v-if="directions" :href="directions" class="lj-link" target="_blank" rel="noopener">Get directions <LjIcon name="arrow" :size="14" /></a>
       </span>
      </div>
      <div v-if="shows('phone_label', data.phone_label)" class="lj-visit__row">
       <span class="lj-icon-tile"><LjIcon name="phone" :size="20" /></span>
       <span class="lj-visit__rt">
        <a v-if="tel" :href="tel" class="lj-visit__strong lj-visit__tel"><TbText :data="data" field="phone_label" /></a>
        <TbText v-else :data="data" field="phone_label" class="lj-visit__strong" />
        <span class="lj-visit__small">A real person on the farm picks up.</span>
       </span>
      </div>
     </div>
     <TbRich :data="data" field="note" class="lj-visit__note" />
    </div>
    <div class="lj-visit__side">
     <iframe v-if="data.side === 'map' && map" :src="map" class="lj-visit__map" title="Map of the farm" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
     <TbImage v-else :image="data.photo" field="photo" sizes="(min-width: 1000px) 600px, 100vw" />
     <span class="lj-tag lj-visit__pin" data-tone="trout"><LjIcon name="fish" :size="14" /> You’ll find us here</span>
    </div>
   </div>
  </div>
 </LjKitBlock>
</template>

<style>
 .lj-visit__grid { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: clamp(18px, 2.4vw, 28px); margin-top: clamp(32px, 5vw, 48px); align-items: stretch; }

 .lj-visit__card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: clamp(22px, 3vw, 34px);
  border-radius: var(--lj-r-lg);
  background: var(--lj-paper);
  box-shadow: 0 0 0 1px var(--lj-line), 0 24px 48px -36px color-mix(in srgb, var(--lj-spring) 60%, transparent);
 }

 [data-tone='paper'] .lj-visit__card { background: var(--lj-soft); }

 .lj-visit__status {
  align-self: flex-start;
  flex-wrap: wrap;
  row-gap: 2px;
  margin: 0;
  padding: 8px 16px 8px 14px;
  border-radius: var(--lj-r-pill);
  background: var(--lj-shallows);
  color: var(--lj-heading);
  font-weight: 600;
  font-size: var(--lj-text-sm);
 }

 .lj-visit__status[data-tone='go'] { background: color-mix(in srgb, #3fb87a 16%, var(--lj-paper)); }
 .lj-visit__count { color: var(--lj-trout); font-weight: 500; white-space: nowrap; }
 .lj-visit__count::before { content: '·'; margin-right: 8px; color: var(--lj-muted); }

 .lj-visit__hours { width: 100%; border-collapse: collapse; font-size: calc(15.5 * var(--lj-u)); }
 .lj-visit__hours th,
 .lj-visit__hours td { padding: 9px 0; border-bottom: 1px dashed var(--lj-line); text-align: left; font-weight: 500; color: var(--lj-ink); }
 .lj-visit__hours td { text-align: right; font-variant-numeric: tabular-nums; }
 .lj-visit__shut th,
 .lj-visit__shut td { color: var(--lj-muted); font-weight: 400; }
 .lj-visit__today th,
 .lj-visit__today td { color: var(--lj-heading); font-weight: 700; }
 .lj-visit__now { margin-left: 10px; padding: 2px 8px; border-radius: var(--lj-r-pill); background: var(--lj-trout); color: var(--lj-on-trout); font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; vertical-align: 2px; }

 .lj-visit__season { margin: 0; display: flex; align-items: center; gap: 8px; color: var(--lj-muted); font-size: var(--lj-text-sm); }
 .lj-visit__season .lj-icon { color: var(--lj-trout); flex: none; }

 .lj-visit__rows { display: flex; flex-direction: column; gap: 16px; padding-top: 6px; }
 .lj-visit__row { display: flex; gap: 14px; align-items: flex-start; }
 .lj-visit__rt { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding-top: 2px; }
 .lj-visit__strong { color: var(--lj-heading); font-weight: 600; text-decoration: none; }
 .lj-visit__tel { font-family: var(--lj-font-display); font-size: calc(22 * var(--lj-hu)); font-weight: var(--lj-heading-weight); letter-spacing: 0.01em; }
 .lj-visit__tel:hover { color: var(--lj-trout); }
 .lj-visit__small { color: var(--lj-muted); font-size: calc(14 * var(--lj-u)); }
 .lj-visit__note { padding: 14px 16px; border-radius: var(--lj-r-md); background: var(--lj-blush); color: var(--lj-ink); font-size: calc(15 * var(--lj-u)); }
 .lj-visit__note p { margin: 0; }
 .lj-visit__note:empty { display: none; }

 .lj-visit__side {
  position: relative;
  min-height: 380px;
  border-radius: var(--lj-r-lg);
  overflow: hidden;
  background:
   radial-gradient(circle at 62% 46%, var(--lj-trout) 0 7px, transparent 8px),
   radial-gradient(circle at 62% 46%, color-mix(in srgb, var(--lj-trout) 25%, transparent) 0 26px, transparent 27px),
   radial-gradient(ellipse 38% 26% at 40% 62%, color-mix(in srgb, var(--lj-spring) 22%, var(--lj-shallows)) 0 98%, transparent 100%),
   repeating-linear-gradient(35deg, transparent 0 46px, color-mix(in srgb, var(--lj-heading) 7%, transparent) 46px 48px),
   repeating-linear-gradient(-55deg, transparent 0 70px, color-mix(in srgb, var(--lj-heading) 5%, transparent) 70px 72px),
   var(--lj-shallows);
  box-shadow: 0 0 0 1px var(--lj-line);
 }

 .lj-visit__side img,
 .lj-visit__map { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; object-fit: cover; filter: saturate(0.85); }
 .lj-visit__pin { position: absolute; left: 16px; top: 16px; pointer-events: none; }

 @media (max-width: 900px) {
  .lj-visit__grid { grid-template-columns: 1fr; }
  .lj-visit__side { min-height: 300px; }
 }
</style>
