<script setup>
 // One program's dates and prices (blocks/northwall_program_schedule.js):
 // the sessions still to come on the left, the price table on the right with
 // the program's one button under it. Read from the program's entry, named
 // by `program` (the {slug} token in the Program page template).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const site = useTimbrrSite();

 const { entries, standIn } = await useEntries(() => nwSource(props.data.source, NW_SCHEDULE_FIELDS), { field: 'source' });
 const today = nwToday(site?.value?.details?.timezone || 'America/Chicago');

 const STAND_IN = {
  title: 'A program',
  sessions: [{ name: 'Winter', starts: '2027-01-11', ends: '2027-03-01', detail: 'Mondays · 4:30–6 pm' }],
  next: '',
  prices: [{ label: 'Members', amount: '$120', note: 'a session' }],
  cta: { label: 'Register online', href: '' },
  partner: { name: '', href: '' },
 };
 // The entry this block shows: its slug, or the first one while the canvas
 // previews the template with the token still in place.
 const slug = computed(() => String(props.data.program ?? '').trim().toLowerCase());
 const program = computed(() => {
  if (standIn.value) return STAND_IN;
  const list = entries.value;
  const entry = list.find((one) => one.slug === slug.value) ?? (canvas && /^\{.*\}$/.test(slug.value) ? list[0] : null);
  return entry ? nwProgram(entry, today) : null;
 });

 const range = (session) => {
  const a = nwShortDate(session.starts);
  const b = nwShortDate(session.ends);
  return a && b ? `${a} – ${b}` : a || b || 'Dates to come';
 };
 // Every session has ended: say new dates are coming rather than nothing.
 const ended = computed(() => program.value && !program.value.sessions.length && program.value.next === 'New dates coming soon');
 // A dated program whose sessions have all ended has nothing to register for.
 const button = computed(() => {
  if (ended.value) return null;
  const href = safeHref(program.value?.cta?.href ?? '');
  const label = program.value?.cta?.label ?? '';
  return href && label ? { href, label } : null;
 });
 const partnerHref = computed(() => safeHref(program.value?.partner?.href ?? ''));
 const hasSessions = computed(() => Boolean(program.value?.sessions.length || ended.value));
 const hasPrices = computed(() => Boolean(program.value?.prices.length || button.value || program.value?.partner?.name));
</script>

<template>
 <section v-if="program && (hasSessions || hasPrices)" class="tb-section nw-psched">
  <div class="tb-wrap">
   <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-psched__title" />
   <div class="nw-psched__grid" :class="{ 'nw-psched__grid--one': !hasSessions || !hasPrices }">
    <div v-if="hasSessions" class="nw-psched__col">
     <TbText :data="data" field="sessions_label" tag="h3" class="nw-psched__label" />
     <ol v-if="program.sessions.length" class="nw-psched__sessions" role="list">
      <li v-for="(session, index) in program.sessions" :key="index" class="nw-psched__session" :class="{ 'nw-psched__session--next': index === 0 }">
       <p class="nw-psched__name">{{ session.name || 'Session' }}</p>
       <p class="nw-psched__dates">{{ range(session) }}</p>
       <p v-if="session.detail && !nwSameWords(session.detail, program.when)" class="nw-psched__detail">{{ session.detail }}</p>
      </li>
     </ol>
     <p v-else class="nw-psched__soon">New dates coming soon.</p>
    </div>
    <div v-if="hasPrices" class="nw-psched__col">
     <TbText v-if="program.prices.length" :data="data" field="prices_label" tag="h3" class="nw-psched__label" />
     <table v-if="program.prices.length" class="nw-psched__prices">
      <tbody>
       <tr v-for="(row, index) in program.prices" :key="index">
        <th scope="row">
         {{ row.label }}
         <span v-if="row.note" class="nw-psched__note">{{ row.note }}</span>
        </th>
        <td>{{ row.amount }}</td>
       </tr>
      </tbody>
     </table>
     <p v-if="program.partner?.name" class="nw-psched__partner">
      {{ data.partner_label || 'Run with' }}
      <a v-if="partnerHref" :href="partnerHref" v-bind="tabAttrs(partnerHref)">{{ program.partner.name }}</a>
      <strong v-else>{{ program.partner.name }}</strong>
     </p>
     <a v-if="button" :href="button.href" v-bind="tabAttrs(button.href)" class="tb-button tb-button--solid nw-psched__button">
      <svg class="tb-button__icon tb-button__icon--arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
       <path v-for="d in BUTTON_ICONS.arrow" :key="d" :d="d" />
      </svg>
      <span class="tb-spread" :data-spread="button.label"><span class="tb-button__label">{{ button.label }}</span></span>
     </a>
    </div>
   </div>
  </div>
 </section>
</template>

<style>
 .nw-psched__title {
  margin: 0 0 28px;
 }

 .nw-psched__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 32px clamp(32px, 6vw, 96px);
  align-items: start;
 }

 .nw-psched__grid--one {
  grid-template-columns: minmax(0, 720px);
 }

 .nw-psched__label {
  margin: 0;
  padding-bottom: 12px;
  border-bottom: 3px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 0.78rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-psched__sessions {
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-psched__session {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-psched__session p {
  margin: 0;
 }

 .nw-psched__name {
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: 1.1rem;
  color: var(--site-heading);
 }

 .nw-psched__dates {
  font-family: var(--site-font-display);
  font-weight: 600;
  color: var(--site-heading);
  text-align: right;
 }

 .nw-psched__detail {
  grid-column: 1 / -1;
  font-size: 0.92rem;
  color: var(--site-body);
 }

 /* The next session: a left rule in the site's dark, not a colour of its own. */
 .nw-psched__session--next {
  padding-left: 14px;
  border-left: 4px solid var(--site-heading);
 }

 .nw-psched__soon {
  margin: 0;
  padding: 16px 0;
  color: var(--site-body);
 }

 .nw-psched__prices {
  width: 100%;
  border-collapse: collapse;
 }

 .nw-psched__prices th,
 .nw-psched__prices td {
  padding: 14px 0;
  border-bottom: 1px solid var(--site-border);
  vertical-align: top;
 }

 .nw-psched__prices th {
  font-weight: 600;
  text-align: left;
  color: var(--site-heading);
 }

 .nw-psched__note {
  display: block;
  margin-top: 2px;
  font-weight: 400;
  font-size: 0.88rem;
  color: var(--site-muted);
 }

 .nw-psched__prices td {
  padding-left: 16px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: 1.1rem;
  text-align: right;
  white-space: nowrap;
  color: var(--site-heading);
 }

 .nw-psched__partner {
  margin: 18px 0 0;
  color: var(--site-body);
 }

 .nw-psched__partner a,
 .nw-psched__partner strong {
  font-weight: 700;
  color: var(--site-heading);
 }

 .nw-psched__button {
  margin-top: 24px;
 }

 @media (max-width: 760px) {
  .nw-psched__grid {
   grid-template-columns: minmax(0, 1fr);
  }
 }
</style>
