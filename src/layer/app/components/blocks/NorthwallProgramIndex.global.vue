<script setup>
 // North Wall's programs as a timetable (blocks/northwall_program_index.js):
 // chips that narrow by who's climbing, then one ruled row per program, the
 // whole row its link. Facts come from the entry's fields through
 // app/utils/northwall-programs.js; an empty field draws nothing.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const route = useRoute();
 const site = useTimbrrSite();

 const { entries, standIn } = await useEntries(() => nwSource(props.data.source, NW_INDEX_FIELDS), { field: 'source' });
 const today = nwToday(site?.value?.details?.timezone || 'America/Chicago');

 const STAND_INS = [
  { title: 'Youth climbing club', ages: 'Ages 7–12', when: 'Tuesdays · 4:30–6 pm', price: '$120 a session' },
  { title: 'Bouldering league', ages: 'Ages 14+', when: 'Fridays · 6:30–8 pm', price: '$30 a season' },
  { title: 'Yoga', ages: '', when: 'Saturdays · 9 am', price: 'Free for members' },
 ];
 const programs = computed(() =>
  standIn.value
   ? STAND_INS.map((one, index) => ({ id: `s${index}`, path: '', image: null, pitch: '', deal: false, audience: [], next: '', sort: index, ...one }))
   : entries.value.map((entry) => nwProgram(entry, today)).filter((program) => program.title),
 );

 // The pick lives in the address (?who=kids), so a chip is a plain link. On
 // the canvas nothing navigates: a chip just changes what's drawn. On the
 // site a click answers at once (`picked`) and the address takes over when
 // it catches up, so the rows move with the click itself (no layout shift).
 const picked = ref(null);
 const who = computed(() => (canvas || picked.value !== null ? (picked.value ?? '') : String(route.query.who ?? '').toLowerCase()));
 watch(
  () => route.query.who,
  () => {
   if (!canvas) picked.value = null;
  },
 );
 const audiences = computed(() => nwAudiences(programs.value, ['kids', 'teens', 'adults']));
 const known = computed(() => audiences.value.some((one) => one.slug === who.value));
 const cards = computed(() => props.data.look === 'cards');
 const cols = computed(() => (props.data.columns === '4' ? 4 : 3));
 // In cards, a deal (a band across the grid) goes last, so it never leaves a gap in a row.
 const shown = computed(() => {
  const list = nwPicked(programs.value, known.value ? who.value : '');
  return cards.value ? [...list.filter((one) => !one.deal), ...list.filter((one) => one.deal)] : list;
 });
 const picSizes = computed(() => (cards.value ? (cols.value === 4 ? '(min-width: 1180px) 25vw, (min-width: 600px) 50vw, 100vw' : '(min-width: 960px) 33vw, (min-width: 600px) 50vw, 100vw') : '(min-width: 760px) 200px, 72px'));
 const chipTo = (slug) => ({ query: { ...route.query, who: slug || undefined } });
 const pick = (slug, event) => {
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) leaves this one as it is.
  if (!canvas && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)) return;
  if (canvas) event.preventDefault();
  picked.value = slug;
 };

 // Rows that don't fit a pick fade out where they stood while the rest slide
 // into place (TransitionGroup's move); rows coming back fade in a beat apart.
 // Where each row stood is read before the list changes: each leaving row
 // taken out of the flow would move the next one.
 const listRef = ref(null);
 const stood = new WeakMap();
 onBeforeUpdate(() => {
  for (const li of listRef.value?.$el?.children ?? []) stood.set(li, { offsetLeft: li.offsetLeft, offsetTop: li.offsetTop, offsetWidth: li.offsetWidth, offsetHeight: li.offsetHeight });
 });
 function beforeLeave(el) {
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = stood.get(el) ?? el;
  Object.assign(el.style, { position: 'absolute', left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px`, height: `${offsetHeight}px`, margin: '0' });
 }

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const chips = computed(() => props.data.chips !== false && audiences.value.length > 1);
</script>

<template>
 <section class="tb-section nw-pidx" :class="{ 'nw-pidx--cards': cards, 'nw-pidx--four': cards && cols === 4 }">
  <div class="tb-wrap">
   <header v-if="hasHead || chips" class="nw-pidx__head">
    <div v-if="hasHead" class="nw-pidx__words">
     <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
     <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-pidx__title" />
    </div>
    <nav v-if="chips" class="nw-pidx__chips" aria-label="Who’s climbing">
     <NuxtLink :to="chipTo('')" class="nw-pidx__chip" :aria-current="!known ? 'true' : undefined" @click="pick('', $event)">
      <span>{{ data.all_label || 'All' }}</span><span v-if="data.counts !== false" class="nw-pidx__count">{{ programs.length }}</span>
     </NuxtLink>
     <NuxtLink v-for="one in audiences" :key="one.slug" :to="chipTo(one.slug)" class="nw-pidx__chip" :aria-current="who === one.slug ? 'true' : undefined" @click="pick(one.slug, $event)">
      <span>{{ one.name }}</span><span v-if="data.counts !== false" class="nw-pidx__count">{{ one.count }}</span>
     </NuxtLink>
    </nav>
   </header>

   <TransitionGroup v-if="programs.length" ref="listRef" tag="ul" name="nw-pidx-t" class="nw-pidx__list" role="list" @before-leave="beforeLeave">
    <li v-for="(program, i) in shown" :key="program.id" class="nw-pidx__item" :class="{ 'nw-pidx__item--deal': program.deal }" :style="{ '--in': `${i * 45}ms` }">
     <div v-if="program.deal" class="nw-pidx__deal">
      <p v-if="program.price" class="nw-pidx__badge">{{ program.price }}</p>
      <p class="nw-pidx__dealtext">
       <strong>{{ program.title }}.</strong>
       <template v-if="program.pitch">{{ ' ' }}{{ program.pitch }}</template>
      </p>
     </div>
     <NuxtLink v-else :to="program.path || undefined" class="nw-pidx__row" :class="{ 'nw-pidx__row--nolink': !program.path }">
      <div class="nw-pidx__pic">
       <TbImage v-if="program.image" :image="program.image" ratio="10 / 7" :sizes="picSizes" />
       <span v-else class="nw-pidx__blank" aria-hidden="true" />
      </div>
      <div class="nw-pidx__main">
       <p v-if="program.ages" class="nw-pidx__ages">{{ program.ages }}</p>
       <h3 class="nw-pidx__name">{{ program.title }}</h3>
       <p v-if="program.pitch" class="nw-pidx__pitch">{{ program.pitch }}</p>
      </div>
      <div class="nw-pidx__when">
       <p v-if="program.when"><template v-for="(part, i) in nwWhenParts(program.when)" :key="i"><template v-if="i"> · </template><span class="nw-pidx__nobr">{{ part }}</span></template></p>
       <p v-if="program.next" class="nw-pidx__next">{{ program.next }}</p>
      </div>
      <p class="nw-pidx__price">{{ program.price }}</p>
      <svg v-if="program.path" class="nw-pidx__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
     </NuxtLink>
    </li>
   </TransitionGroup>
   <p v-if="!shown.length" class="nw-pidx__empty">{{ data.empty || 'Nothing for this group right now.' }}</p>
  </div>
 </section>
</template>

<style>
 .nw-pidx__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px 40px;
  padding-bottom: 28px;
  border-bottom: 3px solid var(--site-heading);
 }

 .nw-pidx__words .tb-heading {
  margin: 0;
 }

 .nw-pidx__chips {
  display: flex;
  gap: 8px;
 }

 .nw-pidx__chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: 2px solid var(--site-heading);
  border-radius: var(--site-control-radius);
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--site-heading);
  text-decoration: none;
  white-space: nowrap;
  background: transparent;
 }

 .nw-pidx__chip:hover {
  background: color-mix(in srgb, var(--site-heading) 8%, transparent);
 }

 .nw-pidx__chip[aria-current='true'] {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .nw-pidx__count {
  font-size: 0.75rem;
  opacity: 0.7;
 }

 .nw-pidx__list {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 /* Rows coming and going with a pick. Transforms and opacity only, so nothing shifts. */
 .nw-pidx-t-enter-active {
  /* After the rows leaving are gone (0.16s), a beat apart. */
  transition:
   opacity 0.32s ease calc(0.16s + var(--in, 0ms)),
   transform 0.32s cubic-bezier(0.2, 0.7, 0.2, 1) calc(0.16s + var(--in, 0ms));
 }

 .nw-pidx-t-enter-from {
  opacity: 0;
  transform: translateY(12px);
 }

 .nw-pidx-t-leave-active {
  z-index: 0;
  pointer-events: none;
  transition:
   opacity 0.16s ease,
   transform 0.16s ease;
 }

 .nw-pidx-t-leave-to {
  opacity: 0;
  transform: translateX(-12px);
 }

 .nw-pidx-t-move {
  transition: transform 0.42s cubic-bezier(0.2, 0.7, 0.2, 1);
 }

 @media (prefers-reduced-motion: reduce) {
  .nw-pidx-t-enter-active,
  .nw-pidx-t-leave-active,
  .nw-pidx-t-move {
   transition: none;
  }
 }

 /* The rule between rows takes no room, so a row leaving can't nudge what's below. */
 .nw-pidx__item {
  position: relative;
 }

 .nw-pidx__item::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 1px;
  background: var(--site-border);
  pointer-events: none;
 }

 .nw-pidx__item:last-child::after,
 .nw-pidx-t-leave-active::after {
  display: none;
 }

 .nw-pidx__row {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) 240px 200px 24px;
  gap: 36px;
  align-items: center;
  padding: 22px 0;
  color: inherit;
  text-decoration: none;
 }

 .nw-pidx__row:focus-visible {
  outline: 3px solid var(--site-accent);
  outline-offset: 4px;
 }

 .nw-pidx__pic .tb-image,
 .nw-pidx__pic img {
  display: block;
  width: 100%;
 }

 .nw-pidx__blank {
  display: block;
  aspect-ratio: 10 / 7;
  background: var(--site-surface);
 }

 .nw-pidx__ages {
  margin: 0 0 6px;
  font-family: var(--site-font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-heading);
 }

 .nw-pidx__name {
  margin: 0 0 4px;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight, 700);
  font-size: 1.3rem;
  line-height: 1.25;
  color: var(--site-heading);
 }

 .nw-pidx__row:hover .nw-pidx__name {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
 }

 .nw-pidx__pitch {
  margin: 0;
  color: var(--site-body);
  line-height: 1.5;
 }

 .nw-pidx__when p {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.45;
  color: var(--site-heading);
 }

 .nw-pidx__nobr {
  white-space: nowrap;
 }

 .nw-pidx__when .nw-pidx__next {
  margin-top: 8px;
  font-size: 0.8rem;
  font-weight: 700;
 }

 .nw-pidx__price {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: 1.05rem;
  line-height: 1.35;
  color: var(--site-heading);
 }

 .nw-pidx__arrow {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: var(--site-accent);
  stroke-width: 2.2;
  stroke-linecap: square;
  transition: transform var(--site-button-time, 0.2s) var(--site-button-ease, ease);
 }

 .nw-pidx__row:hover .nw-pidx__arrow {
  transform: translateX(4px);
 }

 /* A deal: a slim band among the rows, with no link. */
 .nw-pidx__deal {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 36px;
  align-items: center;
  padding: 18px 0;
 }

 .nw-pidx__badge {
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 72px;
  padding: 8px;
  background: var(--site-accent);
  color: var(--site-accent-ink);
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: 2rem;
  line-height: 1;
  text-align: center;
 }

 .nw-pidx__dealtext {
  margin: 0;
  color: var(--site-heading);
  line-height: 1.5;
 }

 .nw-pidx__dealtext strong {
  font-family: var(--site-font-display);
 }

 .nw-pidx__empty {
  margin: 0;
  padding: 32px 0;
  color: var(--site-muted);
 }

 @media (max-width: 1080px) {
  .nw-pidx__row {
   grid-template-columns: 150px minmax(0, 1fr) 190px 160px 20px;
   gap: 24px;
  }

  .nw-pidx__deal {
   grid-template-columns: 150px minmax(0, 1fr);
   gap: 24px;
  }
 }

 /* Phone: a 72px thumb, then ages, name, when and price stacked; no pitch. */
 @media (max-width: 760px) {
  .nw-pidx__head {
   flex-direction: column;
   align-items: stretch;
  }

  .nw-pidx__chips {
   min-width: 0;
   max-width: 100%;
   gap: 6px;
   overflow-x: auto;
   scrollbar-width: none;
  }

  .nw-pidx__chip {
   padding: 8px 12px;
  }

  .nw-pidx__row {
   grid-template-columns: 72px minmax(0, 1fr);
   gap: 2px 16px;
   align-items: start;
   padding: 18px 0;
  }

  .nw-pidx__pic {
   grid-row: 1 / span 3;
  }

  .nw-pidx__main {
   grid-row: auto;
  }

  .nw-pidx__pitch,
  .nw-pidx__arrow {
   display: none;
  }

  .nw-pidx__when,
  .nw-pidx__row .nw-pidx__price {
   grid-column: 2;
   grid-row: auto;
  }

  .nw-pidx__name {
   font-size: 1.1rem;
  }

  .nw-pidx__row .nw-pidx__price {
   font-size: 0.95rem;
  }

  .nw-pidx__deal {
   grid-template-columns: 72px minmax(0, 1fr);
   gap: 16px;
   padding: 14px 0;
  }

  .nw-pidx__badge {
   min-height: 56px;
   font-size: 1.3rem;
  }
 }

 /* ── Cards: a grid 3 or 4 across, picture on top, price and arrow at the foot. ── */
 .nw-pidx--cards {
  --pidx-cols: 3;
 }

 .nw-pidx--cards.nw-pidx--four {
  --pidx-cols: 4;
 }

 .nw-pidx--cards .nw-pidx__list {
  display: grid;
  grid-template-columns: repeat(var(--pidx-cols), minmax(0, 1fr));
  gap: clamp(16px, 2vw, 28px);
  padding-top: clamp(24px, 2.6vw, 32px);
 }

 .nw-pidx--cards .nw-pidx__item::after {
  display: none;
 }

 .nw-pidx--cards .nw-pidx__item--deal {
  grid-column: 1 / -1;
 }

 .nw-pidx--cards .nw-pidx__row {
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto 1fr auto auto;
  grid-template-areas:
   'pic pic'
   'main main'
   'when when'
   'price arrow';
  gap: 0;
  align-items: start;
  height: 100%;
  padding: 0;
  border: 1px solid var(--site-border);
  background: var(--site-bg);
  transition: border-color 0.2s ease;
 }

 .nw-pidx--cards .nw-pidx__row:hover {
  border-color: var(--site-heading);
 }

 .nw-pidx--cards .nw-pidx__pic {
  grid-area: pic;
  overflow: hidden;
 }

 .nw-pidx--cards .nw-pidx__pic img {
  transition: transform 0.4s ease;
 }

 .nw-pidx--cards .nw-pidx__row:hover .nw-pidx__pic img {
  transform: scale(1.03);
 }

 .nw-pidx--cards .nw-pidx__main {
  grid-area: main;
  padding: 20px 22px 0;
 }

 .nw-pidx--cards .nw-pidx__pitch {
  display: block;
  margin-top: 6px;
  font-size: 0.95rem;
 }

 .nw-pidx--cards .nw-pidx__when {
  grid-area: when;
  padding: 16px 22px 0;
 }

 .nw-pidx--cards .nw-pidx__price {
  grid-area: price;
  align-self: center;
  margin-top: 18px;
  padding: 14px 0 16px 22px;
  border-top: 1px solid var(--site-border);
 }

 .nw-pidx--cards .nw-pidx__price:empty::before {
  content: '\00a0';
 }

 .nw-pidx--cards .nw-pidx__arrow {
  grid-area: arrow;
  display: block;
  box-sizing: content-box;
  align-self: stretch;
  margin-top: 18px;
  padding: 14px 22px 16px 12px;
  border-top: 1px solid var(--site-border);
  height: 22px;
 }

 .nw-pidx--cards .nw-pidx__row--nolink .nw-pidx__price {
  grid-column: 1 / -1;
  padding-right: 22px;
 }

 /* The deal band across the grid. */
 .nw-pidx--cards .nw-pidx__deal {
  grid-template-columns: 160px minmax(0, 1fr);
  padding: 0;
  background: var(--site-surface);
 }

 @media (max-width: 1179px) {
  .nw-pidx--cards.nw-pidx--four {
   --pidx-cols: 3;
  }
 }

 @media (max-width: 959px) {
  .nw-pidx--cards,
  .nw-pidx--cards.nw-pidx--four {
   --pidx-cols: 2;
  }
 }

 @media (max-width: 599px) {
  .nw-pidx--cards,
  .nw-pidx--cards.nw-pidx--four {
   --pidx-cols: 1;
  }

  .nw-pidx--cards .nw-pidx__deal {
   grid-template-columns: 96px minmax(0, 1fr);
   gap: 16px;
  }
 }
</style>
