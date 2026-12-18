<script setup>
 // One program on the North Wall sheet (blocks/northwall_program_sheet.js):
 // a blue band, a grey sheet with a dark offset shadow, the program's story on
 // the left (its own Page builder blocks, drawn as the site draws any blocks)
 // and a sticky blue fact card on the right. On a phone the card comes first.
 // Read from the program's entry, named by `program` ({slug} in the template).
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const site = useTimbrrSite();

 const { entries, standIn } = await useEntries(() => nwSource(props.data.source, NW_SHEET_FIELDS), { field: 'source' });
 const today = nwToday(site?.value?.details?.timezone || 'America/Chicago');

 const STAND_IN = {
  title: 'A program',
  price: '$30 a season',
  prices: [],
  ages: 'Ages 14+',
  who: '',
  when: 'Fridays · 6:30–8 pm',
  sessions: [{ name: 'Winter', starts: '2027-01-22', ends: '2027-03-12', detail: '' }],
  next: '',
  partner: { name: '', href: '' },
  cta: { label: 'Register online', href: '#' },
  story: [],
 };
 // The entry this sheet shows: its slug, or the first one while the canvas
 // previews the template with the token still in place.
 const slug = computed(() => String(props.data.program ?? '').trim().toLowerCase());
 const program = computed(() => {
  if (standIn.value) return STAND_IN;
  const list = entries.value;
  const entry = list.find((one) => one.slug === slug.value) ?? (canvas && /^\{.*\}$/.test(slug.value) ? list[0] : null);
  return entry ? nwProgram(entry, today) : null;
 });

 const ages = computed(() => (program.value?.ages ?? '').replace(/^(Ages?|Up to age)\s+/, (m) => (m.startsWith('Up') ? 'Up to ' : '')));
 // The next session, unless the dated list over the story already leads with it.
 const next = computed(() => ((program.value?.sessions?.length ?? 0) === 1 ? program.value.sessions[0] : null));
 const range = (session) => {
  const a = nwShortDate(session?.starts);
  const b = nwShortDate(session?.ends);
  return a && b ? `${a} – ${b}` : a || b || '';
 };
 // The price line big; under it the price rows when there's more than one
 // (one row would only say the line again).
 const rows = computed(() => ((program.value?.prices?.length ?? 0) > 1 ? program.value.prices : []));
 // A dated program whose sessions have all ended has nothing to register for.
 const ended = computed(() => program.value?.next === 'New dates coming soon');
 const button = computed(() => {
  if (ended.value) return null;
  const href = safeHref(program.value?.cta?.href ?? '');
  const label = program.value?.cta?.label ?? '';
  return href && label ? { href, label } : null;
 });
 const partnerHref = computed(() => safeHref(program.value?.partner?.href ?? ''));
 // More than one session to come: the dated list goes over the story.
 const later = computed(() => ((program.value?.sessions?.length ?? 0) > 1 ? program.value.sessions : []));
 const story = computed(() => program.value?.story ?? []);
 // The story is the entry's, not the template's: inside the sheet the canvas
 // is the site's own, so nothing in it is selected or typed into.
 provide(CANVAS_KEY, null);
</script>

<template>
 <section v-if="program" class="tb-section nw-psheet">
  <div class="nw-psheet__band">
   <article class="nw-psheet__sheet">
    <div class="nw-psheet__main">
     <div v-if="later.length" class="nw-psheet__sessions">
      <p class="nw-psheet__label">{{ data.sessions_label || 'Sessions' }}</p>
      <ol role="list">
       <li v-for="(session, index) in later" :key="index">
        <span class="nw-psheet__sname">{{ session.name || 'Session' }}</span>
        <span class="nw-psheet__sdates">{{ range(session) }}</span>
        <span v-if="session.detail && !nwSameWords(session.detail, program.when)" class="nw-psheet__sdetail">{{ session.detail }}</span>
       </li>
      </ol>
     </div>
     <p v-else-if="ended" class="nw-psheet__soon">New dates coming soon.</p>
     <div v-if="story.length" class="nw-psheet__story">
      <TbBlocks :blocks="story" />
     </div>
    </div>

    <aside class="nw-psheet__card" aria-label="At a glance">
     <template v-if="program.price">
      <p class="nw-psheet__price">{{ program.price }}</p>
      <table v-if="rows.length" class="nw-psheet__rows">
       <tbody>
        <tr v-for="(row, index) in rows" :key="index">
         <th scope="row">
          {{ row.label }}<span v-if="row.note" class="nw-psheet__note">{{ row.note }}</span>
         </th>
         <td>{{ row.amount }}</td>
        </tr>
       </tbody>
      </table>
      <hr class="nw-psheet__rule" />
     </template>
     <dl class="nw-psheet__facts">
      <div v-if="ages">
       <dt>{{ data.ages_label || 'Ages' }}</dt>
       <dd>{{ ages }}</dd>
      </div>
      <div v-else-if="program.who">
       <dt>{{ data.who_label || 'Who' }}</dt>
       <dd>{{ program.who }}</dd>
      </div>
      <div v-if="program.when" :class="{ 'nw-psheet__wide': program.when.length > 18 }">
       <dt>{{ data.when_label || 'When' }}</dt>
       <dd>{{ program.when }}</dd>
      </div>
      <div v-if="next" class="nw-psheet__wide">
       <dt>{{ data.next_label || 'Next session' }}</dt>
       <dd>{{ next.name || 'Next session' }}<template v-if="range(next)"> · {{ range(next) }}</template></dd>
      </div>
      <div v-if="program.partner?.name" class="nw-psheet__wide">
       <dt>{{ data.partner_label || 'Run with' }}</dt>
       <dd>
        <a v-if="partnerHref" :href="partnerHref" v-bind="tabAttrs(partnerHref)">{{ program.partner.name }}</a>
        <template v-else>{{ program.partner.name }}</template>
       </dd>
      </div>
     </dl>
     <template v-if="button">
      <hr class="nw-psheet__rule" />
      <a :href="button.href" v-bind="tabAttrs(button.href)" class="tb-button tb-button--solid nw-psheet__button">
       <svg class="tb-button__icon tb-button__icon--arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path v-for="d in BUTTON_ICONS.arrow" :key="d" :d="d" />
       </svg>
       <span class="tb-spread" :data-spread="button.label"><span class="tb-button__label">{{ button.label }}</span></span>
      </a>
     </template>
    </aside>
   </article>
  </div>
 </section>
</template>

<style>
 .nw-psheet.tb-section {
  padding: 0;
 }

 .nw-psheet__band {
  padding: 0 var(--site-gutter, 24px) clamp(64px, 8vw, 120px);
  background: var(--site-accent);
 }

 .nw-psheet__sheet {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 56px;
  align-items: start;
  max-width: 1200px;
  margin: 0 auto;
  padding: 56px;
  border: 1px solid var(--site-heading);
  background: var(--site-surface);
  box-shadow: 18px 18px 0 var(--site-heading);
  color: var(--site-body);
  /* The sheet rides up into the ridge above it, over it. */
  position: relative;
  z-index: 3;
  top: -40px;
  margin-bottom: -40px;
 }

 .nw-psheet__label {
  margin: 0 0 10px;
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-psheet__sessions {
  margin-bottom: 36px;
 }

 .nw-psheet__sessions ol {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 3px solid var(--site-heading);
 }

 .nw-psheet__sessions li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--site-border);
 }

 .nw-psheet__sname,
 .nw-psheet__sdates {
  font-family: var(--site-font-display);
  font-weight: 700;
  color: var(--site-heading);
 }

 .nw-psheet__sdates {
  font-weight: 600;
  white-space: nowrap;
 }

 .nw-psheet__sdetail {
  grid-column: 1 / -1;
  font-size: 0.9rem;
 }

 .nw-psheet__soon {
  margin: 0 0 28px;
  font-family: var(--site-font-display);
  font-weight: 700;
  color: var(--site-heading);
 }

 /* The story: the entry's own blocks, flattened onto the sheet and set
    left, whatever their own section, width and centring would be. */
 .nw-psheet__story > * {
  margin: 0;
  padding-block: 0 clamp(20px, 2.4vw, 32px);
  background: none;
  color: inherit;
  text-align: left;
 }

 .nw-psheet__story > *:last-child {
  padding-bottom: 0;
 }

 .nw-psheet__story .tb-wrap {
  max-width: none;
  margin: 0;
  padding-inline: 0;
 }

 .nw-psheet__story .tb-section__head,
 .nw-psheet__story h2,
 .nw-psheet__story h3,
 .nw-psheet__story p,
 .nw-psheet__story ul,
 .nw-psheet__story ol {
  margin-inline: 0;
  text-align: left;
 }

 /* Set left, bullets hang outside their words (Copy centres them inside). */
 .nw-psheet__story ul,
 .nw-psheet__story ol,
 .nw-psheet__story .tb-copy__body ul,
 .nw-psheet__story .tb-copy__body ol {
  padding-left: 1.2em;
  list-style-position: outside;
 }

 .nw-psheet__story li {
  padding-left: 0.2em;
 }

 .nw-psheet__story h2 {
  font-size: 1.45rem;
  margin-bottom: 12px;
 }

 .nw-psheet__story a {
  color: var(--site-accent);
  font-weight: 700;
 }

 /* The fact card. */
 .nw-psheet__card {
  position: sticky;
  top: 24px;
  padding: 30px;
  background: var(--site-accent);
  color: var(--site-accent-ink);
 }

 .nw-psheet__price {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: 2.1rem;
  line-height: 1.1;
 }

 .nw-psheet__rows {
  width: 100%;
  margin-top: 14px;
  border-collapse: collapse;
  font-size: 0.9rem;
 }

 .nw-psheet__rows th,
 .nw-psheet__rows td {
  padding: 7px 0;
  border-top: 1px solid color-mix(in srgb, var(--site-accent-ink) 22%, transparent);
  vertical-align: top;
 }

 .nw-psheet__rows th {
  font-weight: 600;
  text-align: left;
 }

 .nw-psheet__rows td {
  padding-left: 12px;
  font-family: var(--site-font-display);
  font-weight: 700;
  text-align: right;
  white-space: nowrap;
 }

 .nw-psheet__note {
  display: block;
  font-weight: 400;
  font-size: 0.8rem;
  opacity: 0.85;
 }

 .nw-psheet__rule {
  margin: 20px 0;
  border: 0;
  border-top: 1px solid color-mix(in srgb, var(--site-accent-ink) 30%, transparent);
 }

 .nw-psheet__facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 0;
 }

 .nw-psheet__wide {
  grid-column: 1 / -1;
 }

 .nw-psheet__facts dt {
  margin-bottom: 3px;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.8;
 }

 .nw-psheet__facts dd {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: 700;
  font-size: 1.05rem;
  line-height: 1.35;
 }

 .nw-psheet__facts a {
  color: inherit;
 }

 .nw-psheet__card .nw-psheet__button {
  background: var(--site-accent-ink);
  border-color: var(--site-accent-ink);
  color: var(--site-accent);
 }

 @media (max-width: 960px) {
  .nw-psheet__sheet {
   grid-template-columns: minmax(0, 1fr);
   gap: 28px;
   padding: 0 0 28px;
   box-shadow: 8px 8px 0 var(--site-heading);
  }

  .nw-psheet__card {
   position: static;
   order: -1;
   padding: 24px 20px;
  }

  .nw-psheet__main {
   padding-inline: 20px;
  }

  .nw-psheet__band {
   padding-inline: 12px;
  }
 }
</style>
