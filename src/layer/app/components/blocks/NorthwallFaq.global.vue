<script setup>
 // North Wall's FAQ (blocks/northwall_faq.js): questions in topics, each
 // answer a <details> folded shut until it's opened, one open at a time in a
 // block (the shared `name`). Two looks:
 //  index  every topic, three across, so all of it scans without a click;
 //         under 860px it turns into the chips, as one topic is all a
 //         phone needs to scroll past
 //  chips  one topic at a time, picked from a row of chips
 // The chips are the Programs index's: plain links that put the pick in the
 // address (?topic=rentals), so they work before any script and the server
 // draws the same topic the visitor will see (no layout shift). On the canvas
 // nothing navigates, a chip just changes what's drawn, and every answer is
 // drawn open so it can be typed into.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const scope = useBlockScope();
 const route = useRoute();

 const slug = (words) =>
  String(words ?? '')
   .toLowerCase()
   .normalize('NFKD')
   .replace(/[̀-ͯ]/g, '')
   .replace(/[^a-z0-9]+/g, '-')
   .replace(/^-|-$/g, '')
   .slice(0, 60);

 const items = computed(() => (Array.isArray(props.data.items) ? props.data.items : []));
 const groups = computed(() => groupRows(items.value, 'topic').map((group) => ({ ...group, slug: slug(group.name) || 'more' })));
 // Each question's id: its words, made unique within the block.
 const ids = computed(() => {
  const seen = new Map();
  return items.value.map((row, index) => {
   const base = slug(row.question) || `question-${index + 1}`;
   const count = seen.get(base) ?? 0;
   seen.set(base, count + 1);
   return count ? `${base}-${count + 1}` : base;
  });
 });

 const chipsLook = computed(() => props.data.look === 'chips');
 const hasChips = computed(() => groups.value.length > 1 && groups.value.some((group) => group.name));
 const picked = ref(null);
 const topic = computed(() => {
  const wanted = canvas || picked.value !== null ? picked.value : String(route.query.topic ?? '').toLowerCase();
  return groups.value.some((group) => group.slug === wanted) ? wanted : groups.value[0]?.slug;
 });
 watch(
  () => route.query.topic,
  () => {
   if (!canvas) picked.value = null;
  },
 );
 const chipTo = (to) => ({ query: { ...route.query, topic: to === groups.value[0]?.slug ? undefined : to } });
 function pick(to, event) {
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) leaves this one as it is.
  if (!canvas && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)) return;
  if (canvas) event.preventDefault();
  picked.value = to;
 }

 // The one answer open to start with: the first in the topic being drawn
 // (the one a ?topic= address picks, else the first).
 const firstOpen = computed(() => (groups.value.find((group) => group.slug === topic.value) ?? groups.value[0])?.rows[0]?.index);
 const name = computed(() => `nw-faq-${scope?.id ?? 'block'}`);

 // A link to a question (#do-i-need-a-climbing-partner) picks its topic and
 // opens its answer.
 const root = ref(null);
 function follow() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const at = ids.value.indexOf(id);
  if (at < 0) return;
  const group = groups.value.find((one) => one.rows.some((row) => row.index === at));
  if (group) picked.value = group.slug;
  nextTick(() => {
   const el = root.value?.querySelector(`#${CSS.escape(id)}`);
   if (!el) return;
   el.open = true;
   el.scrollIntoView({ block: 'start' });
  });
 }
 onMounted(() => {
  if (canvas) return;
  follow();
  window.addEventListener('hashchange', follow);
 });
 onBeforeUnmount(() => window.removeEventListener('hashchange', follow));

 // The quiet line: a phone number or an email address in it becomes a link.
 const NOTE_LINK = /(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})|([^\s@]+@[^\s@]+\.[a-z]{2,})/gi;
 const noteParts = computed(() => {
  const note = String(props.data.note ?? '');
  const parts = [];
  let last = 0;
  for (const match of note.matchAll(NOTE_LINK)) {
   if (match.index > last) parts.push({ text: note.slice(last, match.index) });
   const words = match[0].replace(/\.$/, '');
   parts.push({ text: words, href: match[1] ? telHref(words) : mailHref(words) });
   if (words.length < match[0].length) parts.push({ text: '.' });
   last = match.index + match[0].length;
  }
  if (last < note.length) parts.push({ text: note.slice(last) });
  return parts;
 });

 // Search engines get every question, the ones in hidden topics too.
 const plain = (node) => {
  if (typeof node === 'string') return node;
  if (node?.type === 'text') return node.text ?? '';
  const inner = (node?.content ?? []).map(plain);
  return ['paragraph', 'listItem', 'bulletList', 'orderedList'].includes(node?.type) ? `${inner.join('')}\n` : inner.join('');
 };
 const faqPage = computed(() => {
  const questions = items.value
   .map((row) => ({ q: String(row.question ?? '').trim(), a: plain(row.answer).replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim() }))
   .filter((one) => one.q && one.a)
   .map((one) => ({ '@type': 'Question', name: one.q, acceptedAnswer: { '@type': 'Answer', text: one.a } }));
  return questions.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions } : null;
 });
 if (!canvas) useHead({ script: () => (faqPage.value ? [{ key: name.value, type: 'application/ld+json', innerHTML: jsonLdText(faqPage.value) }] : []) });

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
</script>

<template>
 <section ref="root" class="tb-section nw-faq" :class="chipsLook ? 'nw-faq--chips' : 'nw-faq--index'">
  <div class="tb-wrap" :class="{ 'tb-wrap--narrow': chipsLook }">
   <header v-if="hasHead" class="tb-section__head tb-section__head--start nw-faq__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading" />
   </header>
   <nav v-if="hasChips" class="nw-faq__chips" aria-label="Topics">
    <NuxtLink
     v-for="group in groups"
     :key="group.slug"
     :to="chipTo(group.slug)"
     class="nw-faq__chip"
     :aria-current="topic === group.slug ? 'true' : undefined"
     :replace="true"
     :prefetch="false"
     @click="pick(group.slug, $event)"
    >
     {{ group.name || 'More' }} <span class="nw-faq__count">{{ group.rows.length }}</span>
    </NuxtLink>
   </nav>
   <div v-if="items.length" class="nw-faq__groups">
    <div v-for="group in groups" :key="group.slug" class="nw-faq__group" :class="{ 'nw-faq__group--off': hasChips && topic !== group.slug }">
     <h3 v-if="group.name" class="nw-faq__topic">
      {{ group.name }} <span class="nw-faq__count">{{ group.rows.length }}</span>
     </h3>
     <component
      :is="canvas ? 'div' : 'details'"
      v-for="{ row, index } in group.rows"
      :id="ids[index]"
      :key="index"
      class="nw-faq__item"
      :name="canvas ? undefined : name"
      :open="canvas ? undefined : index === firstOpen || undefined"
     >
      <component :is="canvas ? 'div' : 'summary'" class="nw-faq__question">
       <TbText :data="data" :field="`items.${index}.question`" class="nw-faq__words" />
       <i class="nw-faq__mark" aria-hidden="true" />
      </component>
      <div v-if="shows(`items.${index}.answer`, row.answer)" class="nw-faq__answer">
       <TbRich :data="data" :field="`items.${index}.answer`" />
      </div>
     </component>
    </div>
   </div>
   <p v-if="canvas ? shows('note', data.note) : data.note" class="nw-faq__note">
    <TbText v-if="canvas" :data="data" field="note" />
    <template v-else>
     <template v-for="(part, at) in noteParts" :key="at">
      <a v-if="part.href" :href="part.href">{{ part.text }}</a>
      <template v-else>{{ part.text }}</template>
     </template>
    </template>
   </p>
  </div>
 </section>
</template>

<style>
 .nw-faq__head {
  margin-bottom: clamp(24px, 2.6vw, 36px);
 }

 .nw-faq__head .tb-heading {
  margin: 0;
 }

 /* The Programs index's chips, so the two read as one family. */
 .nw-faq__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 20px;
  border-bottom: 2px solid var(--site-heading);
 }

 .nw-faq__chip {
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
 }

 .nw-faq__chip:hover {
  background: color-mix(in srgb, var(--site-heading) 8%, transparent);
 }

 .nw-faq__chip[aria-current='true'] {
  background: var(--site-heading);
  color: var(--site-bg);
 }

 .nw-faq__count {
  font-size: 0.72em;
  font-weight: 600;
  opacity: 0.7;
 }

 .nw-faq__topic {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--site-heading);
  font-family: var(--site-font-display);
  font-size: clamp(18px, 0.5vw + 14px, 21px);
  font-weight: 700;
  line-height: 1.2;
  color: var(--site-heading);
 }

 .nw-faq__topic .nw-faq__count {
  color: var(--site-muted);
  opacity: 1;
 }

 .nw-faq__item {
  border-bottom: 1px solid var(--site-border);
 }

 .nw-faq__question {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: clamp(14px, 1.4vw, 20px) 0;
  font-family: var(--site-font-display);
  font-weight: 600;
  line-height: 1.35;
  color: var(--site-heading);
  list-style: none;
  cursor: pointer;
 }

 .nw-faq__question::-webkit-details-marker {
  display: none;
 }

 div.nw-faq__question {
  cursor: text;
 }

 .nw-faq__question:focus-visible {
  outline: 2px solid var(--site-accent);
  outline-offset: 2px;
 }

 /* One marker colour: a plus that loses its upright when open. */
 .nw-faq__mark {
  position: relative;
  flex: none;
  width: 16px;
  height: 16px;
 }

 .nw-faq__mark::before,
 .nw-faq__mark::after {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  width: 16px;
  height: 2px;
  background: var(--site-accent);
  transition: transform 0.2s ease;
 }

 .nw-faq__mark::after {
  transform: rotate(90deg);
 }

 details[open] > .nw-faq__question .nw-faq__mark::after,
 div.nw-faq__item .nw-faq__mark::after {
  transform: rotate(0deg);
 }

 .nw-faq__answer {
  padding: 0 0 clamp(16px, 1.6vw, 24px);
  font-size: clamp(15.5px, 0.25vw + 14px, 17px);
  line-height: 1.6;
  color: var(--site-body);
  overflow-wrap: break-word;
 }

 .nw-faq__answer a {
  text-underline-offset: 0.15em;
 }

 .nw-faq__answer ul,
 .nw-faq__answer ol {
  padding-left: 1.3em;
 }

 .nw-faq__answer li > p:last-child {
  margin-bottom: 0;
 }

 .nw-faq__note {
  margin: clamp(24px, 2.6vw, 36px) 0 0;
  font-size: 0.95rem;
  color: var(--site-muted);
 }

 .nw-faq__note a {
  font-weight: 700;
  color: var(--site-accent);
  text-decoration: none;
 }

 .nw-faq__note a:hover {
  text-decoration: underline;
 }

 /* Chips: one topic, one column; its own heading is the chip. */
 .nw-faq--chips .nw-faq__group--off,
 .nw-faq--chips .nw-faq__topic {
  display: none;
 }

 .nw-faq--chips .nw-faq__question {
  font-size: clamp(17px, 0.4vw + 14.5px, 19.5px);
 }

 .nw-faq--chips .nw-faq__answer {
  padding-right: clamp(0px, 5vw, 64px);
 }

 /* Index: every topic, three across; the chips are for phones. */
 .nw-faq--index .nw-faq__chips {
  display: none;
 }

 .nw-faq--index .nw-faq__groups {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(36px, 3.4vw, 48px) clamp(32px, 3.8vw, 56px);
  align-items: start;
 }

 .nw-faq--index .nw-faq__question {
  font-size: 15.5px;
 }

 .nw-faq--index .nw-faq__answer {
  font-size: 15.5px;
 }

 @media (max-width: 1100px) {
  .nw-faq--index .nw-faq__groups {
   grid-template-columns: repeat(2, minmax(0, 1fr));
  }
 }

 @media (max-width: 860px) {
  .nw-faq--index .nw-faq__chips {
   display: flex;
  }

  .nw-faq--index .nw-faq__groups {
   display: block;
  }

  .nw-faq--index .nw-faq__group--off,
  .nw-faq--index .nw-faq__topic {
   display: none;
  }

  .nw-faq--index .nw-faq__question {
   font-size: 16.5px;
  }
 }

 /* Phones: the chips scroll sideways and run off the edge, so they read as more. */
 @media (max-width: 760px) {
  .nw-faq__chips {
   flex-wrap: nowrap;
   gap: 6px;
   margin-right: calc(-1 * var(--site-gutter));
   overflow-x: auto;
   scrollbar-width: none;
  }

  .nw-faq__chip {
   padding: 8px 12px;
  }
 }
</style>
