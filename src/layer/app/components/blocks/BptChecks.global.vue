<script>
 // A group's Lines field is one line per row: split here, so it can be
 // checked on its own. Empty rows are dropped.
 export function checkLines(lines) {
  return String(lines ?? '')
   .split(/\r?\n/)
   .map((line) => line.trim())
   .filter(Boolean);
 }
</script>

<script setup>
 // A checklist: what was done, or what's included. Every line gets a small
 // chalk tick, drawn here by hand. One group (the plain checklist) is a
 // ruled list; several are plain groups with a hairline over each: the title
 // in the display font, its lines, a small note. A photo, when there is one,
 // sits in a matted frame.
 //
 // It measures itself, not the window. From about 820px of room: with a
 // photo, the words and the photo side by side (the photo on the side
 // picked); without one, a plain checklist sits beside the heading and
 // several groups make two columns. Narrower, and in a Split's column, it's
 // one stack with the photo after the words.
 //
 // On the site a group with nothing in it isn't drawn (the canvas keeps it).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const place = useBlockPlace();
 const inColumn = computed(() => place.value !== 'page');

 const groups = computed(() =>
  (props.data.groups ?? []).flatMap((item, index) => {
   const rows = checkLines(item.lines);
   return canvas || rows.length || hasWords(item.title) || hasWords(item.note) ? [{ item, index, rows }] : [];
  }),
 );
 // How it arrives (the kit says when: KitBlock.vue § Motion): line by line,
 // down every group. Each tick draws itself (the kit's data-bpt-draw, a step
 // of --i is 140ms) as its words rise (data-bpt-rise, a step is 90ms, so
 // riseAt turns a line's place into the same moment). `starts` is each
 // group's first line's place among all the lines.
 const starts = computed(() => {
  let n = 0;
  return groups.value.map(({ rows }) => {
   const at = n;
   n += rows.length + 1;
   return at;
  });
 });
 const riseAt = (n) => (n * 140) / 90;
 const END_AT = computed(() => groups.value.reduce((sum, { rows }) => sum + rows.length + 1, 0));
 // One group is a plain checklist: its lines arrive one by one. Several
 // arrive group by group.
 const plain = computed(() => groups.value.length <= 1);
 const hasPhoto = computed(() => Boolean(safeSrc(props.data.image?.src)));
 const moreHref = computed(() => safeHref(props.data.more_to));
 const hasHead = computed(() => ['tagline', 'headline', 'headline_em', 'lede'].some((key) => shows(key, props.data[key])));
</script>

<template>
 <BptKitBlock :pad="inColumn ? 'none' : 'normal'" class="bpt-ck-block">
  <div class="bpt-ck-wrap" :class="{ 'bpt-wrap': !inColumn }">
   <div
    class="bpt-ck"
    :class="[
     plain ? 'bpt-ck--plain' : 'bpt-ck--groups',
     {
      'bpt-ck--photo': hasPhoto,
      'bpt-ck--left': hasPhoto && data.image_side === 'left',
      'bpt-ck--headless': !hasHead,
     },
    ]"
   >
    <div class="bpt-ck-main">
     <div v-if="hasHead" class="bpt-head bpt-ck-head">
      <span class="bpt-sights" aria-hidden="true"><i></i><i></i><i></i></span>
      <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
      <h2 v-if="shows('headline', data.headline) || shows('headline_em', data.headline_em)" class="bpt-h2">
       <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" />{{ ' ' }}<TbText v-if="shows('headline_em', data.headline_em)" :data="data" field="headline_em" tag="em" class="bpt-em" />
      </h2>
      <TbText v-if="shows('lede', data.lede)" :data="data" field="lede" tag="p" class="bpt-lede" multiline />
     </div>

     <div class="bpt-ck-body">
      <div v-if="groups.length" class="bpt-ck-groups">
       <div v-for="({ item, index, rows }, g) in groups" :key="index" class="bpt-ck-g" :data-motion-item="plain ? undefined : ''">
        <TbText v-if="shows(`groups.${index}.title`, item.title)" :data="data" :field="`groups.${index}.title`" tag="h3" class="bpt-ck-t" data-bpt-rise :style="{ '--i': riseAt(starts[g]) }" />
        <ul v-if="rows.length" class="bpt-ck-l" role="list">
         <li v-for="(row, at) in rows" :key="at" :data-motion-item="plain ? '' : undefined">
          <svg class="bpt-ck-tick" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
           <path class="bpt-ck-dust" d="M4.9 13.4c1.6 1 3.2 2.8 4.6 5.3 2.3-5.3 5.8-9.6 10.9-13" pathLength="1" data-bpt-draw :style="{ '--i': starts[g] + at + 1.6 }" />
           <path d="M4 12.6c1.7 1 3.4 2.9 4.9 5.6C11.3 12.4 14.9 8 20.2 4.6" pathLength="1" data-bpt-draw :style="{ '--i': starts[g] + at + 1 }" />
          </svg>
          <span data-bpt-rise :style="{ '--i': riseAt(starts[g] + at + 1) }">{{ row }}</span>
         </li>
        </ul>
        <p v-else-if="canvas" class="bpt-ck-hint">Type this group's lines in the panel, one per row.</p>
        <TbText v-if="shows(`groups.${index}.note`, item.note)" :data="data" :field="`groups.${index}.note`" tag="p" class="bpt-ck-note" data-bpt-rise :style="{ '--i': riseAt(starts[g] + rows.length + 1) }" />
       </div>
      </div>
      <p v-else-if="canvas" class="bpt-ck-hint">Add a group in the panel, then type its lines, one per row.</p>

      <p v-if="shows('more_label', data.more_label)" class="bpt-ck-more" data-bpt-rise :style="{ '--i': riseAt(END_AT) }">
       <a :href="moreHref" v-bind="tabAttrs(moreHref, data.more_to_new_tab)" class="bpt-more"><TbText :data="data" field="more_label" /></a>
      </p>
     </div>
    </div>

    <figure v-if="hasPhoto" class="bpt-ck-fig">
     <div class="bpt-well">
      <TbImage :image="data.image" field="image" ratio="4 / 3" sizes="(min-width: 900px) 50vw, 100vw" />
     </div>
     <figcaption v-if="shows('caption', data.caption)" data-bpt-rise :style="{ '--i': 5 }">
      <TbText :data="data" field="caption" />
     </figcaption>
    </figure>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-ck-wrap {
  container: bpt-ck / inline-size;
 }

 .bpt-ck {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(28px, 6cqi, 40px);
 }

 .bpt-ck-main,
 .bpt-ck-body {
  min-width: 0;
 }

 /* ── Groups: plain, a hairline over each ── */
 .bpt-ck-groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
 }

 .bpt-ck-g {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 22px 0 26px;
  border-top: 1px solid var(--bpt-line-strong);
 }

 .bpt-ck-t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--bpt-heading);
  text-wrap: balance;
 }

 .bpt-ck-l {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-ck-l li {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  column-gap: 12px;
  align-items: start;
  font-weight: 600;
  font-size: var(--bpt-t-base);
  line-height: 1.4;
  color: var(--bpt-ink);
  overflow-wrap: anywhere;
 }

 /* The chalk tick: one firm stroke and the dust beside it. */
 .bpt-ck-tick {
  display: block;
  /* Level with the first line of the words beside it. */
  margin-top: calc((1.4em - 22px) / 2);
  color: var(--bpt-accent);
  stroke-width: 2.5;
 }

 .bpt-ck-dust {
  stroke-width: 1.4;
  opacity: 0.34;
 }

 .bpt-ck-note {
  margin: 0;
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.4;
  color: var(--bpt-muted);
 }

 .bpt-ck-hint {
  margin: 0;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── The plain checklist: bigger lines, a rule under each ── */
 .bpt-ck--plain .bpt-ck-g {
  padding: 0;
  border-top: 0;
 }

 .bpt-ck--plain .bpt-ck-l {
  gap: 0;
  border-top: 1px solid var(--bpt-line-strong);
 }

 .bpt-ck--plain .bpt-ck-l li {
  padding: 14px 0;
  border-bottom: 1px solid var(--bpt-line);
  font-size: var(--bpt-t-lg);
  line-height: 1.3;
  color: var(--bpt-heading);
 }

 .bpt-ck--plain .bpt-ck-tick {
  margin-top: calc((1.3em - 22px) / 2);
 }

 .bpt-ck-more {
  margin: 14px 0 0;
 }

 /* Several groups end on a rule, as they began. */
 .bpt-ck--groups .bpt-ck-groups {
  border-bottom: 1px solid var(--bpt-line-strong);
 }

 /* ── The photo: matted, its caption under it ── */
 .bpt-ck-fig {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  margin: 0;
 }

 .bpt-ck-fig .tb-image {
  aspect-ratio: 4 / 3;
  object-fit: cover;
 }

 .bpt-ck-fig figcaption {
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-muted);
 }

 /* ── Motion: the photo settles into place like a print set on the wall,
       a touch large and askew, then square. (The ticks and the lines are
       the kit's: data-bpt-draw and data-bpt-rise.) ── */
 @media (prefers-reduced-motion: no-preference) {
  .bpt-js .bpt-k:not(.bpt-in) .bpt-ck-fig .bpt-well {
   opacity: 0;
   transform: translateY(18px) rotate(-1.4deg) scale(1.03);
   animation: bpt-failsafe 0s 4s forwards;
  }

  .bpt-js .bpt-k .bpt-ck-fig .bpt-well {
   transition:
    opacity 0.7s ease 0.2s,
    transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s;
  }
 }

 /* ── With room ── */
 @container bpt-ck (min-width: 820px) {
  /* A photo: the words and the photo side by side. */
  .bpt-ck--photo {
   grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
   gap: clamp(40px, 6cqi, 88px);
   align-items: center;
  }

  /* Several groups run long: the photo keeps to the top. */
  .bpt-ck--groups.bpt-ck--photo {
   align-items: start;
  }

  .bpt-ck--left .bpt-ck-fig {
   order: -1;
  }

  /* No photo, a plain checklist: the heading on the left, the list beside it. */
  .bpt-ck--plain:not(.bpt-ck--photo, .bpt-ck--headless) .bpt-ck-main {
   display: grid;
   grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
   gap: clamp(40px, 6cqi, 88px);
   align-items: start;
  }

  .bpt-ck--plain:not(.bpt-ck--photo, .bpt-ck--headless) .bpt-ck-head {
   margin-bottom: 0;
  }

  /* The list's top rule sits level with the heading, under the sights. */
  .bpt-ck--plain:not(.bpt-ck--photo, .bpt-ck--headless) .bpt-ck-body {
   padding-top: 25px;
  }

  .bpt-ck--plain.bpt-ck--headless:not(.bpt-ck--photo) .bpt-ck-body {
   max-width: 44rem;
  }

  /* No photo, several groups: two columns, each group under its own rule. */
  .bpt-ck--groups:not(.bpt-ck--photo) .bpt-ck-groups {
   grid-template-columns: repeat(2, minmax(0, 1fr));
   column-gap: clamp(40px, 6cqi, 88px);
   border-bottom: 0;
  }

  .bpt-ck--groups:not(.bpt-ck--photo) .bpt-ck-g {
   padding-bottom: 36px;
  }
 }
</style>
