<script setup>
 // MILK (LUCI): "Brief sent". Left: eyebrow, the page's heading (an h1 when
 // it's the page's opener: useHeadingTag), the lead, two facts drawn as kit
 // Steps, and an outline button with a typed note. Right: the taped paper
 // ticket "What you sent me", read from sessionStorage['milk:brief:sent'],
 // which milk_brief writes as it sends: the needs as tags (the first two ink,
 // the rest red, as drawn), the answers as label/value rows, and "A copy went
 // to …". No record in this tab: no ticket, and the left side stands alone.
 // The canvas shows the design's sample ticket so its words can be checked.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const heading = useHeadingTag();

 const SAMPLE = {
  at: '2026-12-16T14:41:00',
  needs: ['Mixing', 'Mastering', 'Cover art'],
  songs: '2',
  have: 'Recorded vocals + stems',
  deadline: 'Feb 14, 2027',
  references: 'Earl Sweatshirt\'s "Sick!", dusty, vocals up front',
  details: 'Two-song EP. Cover should feel like the paintings on your site, red and black.',
  email: 'dae.moreno@gmail.com',
 };

 const sent = ref(null);
 onMounted(() => {
  sent.value = canvas ? SAMPLE : readBriefSent();
 });
 if (canvas) sent.value = SAMPLE;

 const when = computed(() => {
  const at = sent.value?.at ? new Date(sent.value.at) : null;
  if (!at || Number.isNaN(at.getTime())) return '';
  const day = at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
  return `${day} · ${time}`;
 });
 const str = (value) => (Array.isArray(value) ? value.join(', ') : String(value ?? '')).trim();
 const needs = computed(() => (Array.isArray(sent.value?.needs) ? sent.value.needs.map(str).filter(Boolean) : []));
 const rows = computed(() =>
  [
   ['songs_label', 'songs'],
   ['have_label', 'have'],
   ['deadline_label', 'deadline'],
   ['references_label', 'references'],
   ['details_label', 'details'],
  ]
   .map(([label, key]) => ({ label: props.data[label], value: str(sent.value?.[key]) }))
   .filter((row) => row.value),
 );
 const copy = computed(() => {
  const email = str(sent.value?.email);
  const line = String(props.data.copy_line ?? '');
  return email && line.trim() ? milkFill(line, { email }) : '';
 });

 const facts = computed(() => (props.data.facts ?? []).map((fact, index) => ({ fact, index })).filter(({ fact, index }) => canvas || hasWords(fact.title) || hasWords(fact.text) || shows(`facts.${index}.title`, fact.title)));
</script>

<template>
 <MilkKitBlock class="milk-sent">
  <div class="milk-k-wrap milk-sent__grid" :class="{ 'milk-sent__grid--alone': !sent }">
   <div class="milk-sent__main">
    <MilkKitEyebrow :data="data" field="eyebrow" />
    <TbText v-if="shows('title', data.title)" :data="data" field="title" :tag="heading" multiline class="milk-k-h milk-sent__title" />
    <TbText v-if="shows('lead', data.lead)" :data="data" field="lead" tag="p" class="milk-sent__lead" />
    <div v-if="facts.length" class="milk-sent__facts">
     <MilkKitStep v-for="{ index } in facts" :key="index" data-motion-item :data="data" :num-field="`facts.${index}.label`" :title-field="`facts.${index}.title`" :text-field="`facts.${index}.text`" />
    </div>
    <div v-if="shows('button_label', data.button_label) || shows('note', data.note)" class="milk-sent__actions">
     <MilkKitButton v-if="shows('button_label', data.button_label)" tone="outline" :to="data.button_to" :new-tab="data.button_to_new_tab ?? null" :data="data" field="button_label" />
     <TbText v-if="shows('note', data.note)" :data="data" field="note" class="milk-sent__note" />
    </div>
   </div>

   <MilkKitPaper v-if="sent" tag="aside" :tilt="0.8" class="milk-sent__ticket" aria-label="What you sent">
    <div class="milk-sent__top">
     <MilkKitEyebrow tone="paper" :data="data" field="ticket_eyebrow" />
     <span v-if="when" class="milk-sent__when">{{ when }}</span>
    </div>
    <div v-if="needs.length" class="milk-sent__tags">
     <MilkKitTag v-for="(need, i) in needs" :key="need" :tone="i < 2 ? 'ink' : 'brand'" :text="need" />
    </div>
    <dl class="milk-sent__rows">
     <div v-for="row in rows" :key="row.label" class="milk-sent__row">
      <dt>{{ row.label }}</dt>
      <dd>{{ row.value }}</dd>
     </div>
    </dl>
    <p v-if="copy" class="milk-sent__copy">{{ copy }}</p>
   </MilkKitPaper>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-sent {
  padding-top: var(--site-space-above, 72px);
 }

 .milk-sent__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 460px;
  gap: 72px;
  align-items: start;
 }

 .milk-sent__grid--alone {
  grid-template-columns: minmax(0, 1fr);
 }

 .milk-sent__grid--alone .milk-sent__main {
  max-width: 572px;
 }

 .milk-sent__main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  min-width: 0;
 }

 .milk-sent__title {
  font-size: calc(clamp(52px, 7.5vw, 96px) * var(--site-heading-scale));
  line-height: 0.9;
  white-space: pre-line;
 }

 .milk-sent__lead {
  max-width: 40ch;
  margin: 0;
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-sent__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
  align-self: stretch;
  margin-top: 14px;
 }

 .milk-sent__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-top: 10px;
 }

 .milk-sent__note {
  flex: 1 1 200px;
  max-width: 300px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-sent__ticket {
  padding: 30px 28px 26px;
  margin-top: 8px;
  font-size: var(--milk-t-small);
 }

 .milk-sent__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 2px dashed var(--milk-paper-ink);
 }

 .milk-sent__when {
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--milk-paper-muted);
  white-space: nowrap;
 }

 .milk-sent__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 18px 0 8px;
 }

 .milk-sent__rows {
  margin: 0;
 }

 .milk-sent__row {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--milk-paper-line);
  line-height: 1.5;
 }

 .milk-sent__row:last-child {
  border-bottom: 0;
 }

 .milk-sent__row dt {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--milk-paper-muted);
 }

 .milk-sent__row dd {
  margin: 0;
  color: var(--milk-paper-ink);
  overflow-wrap: anywhere;
 }

 .milk-sent__copy {
  margin: 14px 0 0;
  padding-top: 14px;
  border-top: 2px solid var(--milk-paper-ink);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--milk-paper-muted);
  overflow-wrap: anywhere;
 }

 @media (max-width: 1000px) {
  .milk-sent__grid {
   grid-template-columns: 1fr;
   gap: 56px;
  }

  .milk-sent__ticket {
   max-width: 520px;
  }
 }

 @media (max-width: 600px) {
  .milk-k-block.milk-sent {
   padding-top: var(--site-space-above, 48px);
  }

  .milk-sent__facts {
   grid-template-columns: 1fr;
  }

  .milk-sent__ticket {
   padding: 26px 20px 22px;
  }

  .milk-sent__row {
   grid-template-columns: 104px minmax(0, 1fr);
  }
 }
</style>
