<script setup>
 // North Wall's rooms: two to four rooms under a big headline, each a photo,
 // its size (a number with a small unit), a name, a line of summary and a few
 // facts (a bold value, then what it means), and a note of small print under
 // them all. No buttons: a room isn't a page. The look (`look`) only moves
 // those parts:
 //  plan    the photos side by side, each as wide as its room is big, the
 //          size on the photo and the words under it, every room's facts
 //          starting on one line across the row
 //  panels  tall photos with the words on them, under a shade
 //
 // Nothing empty is drawn: a room with no name, size or photo is left out on
 // the site, as is an empty summary, fact or note, and with no rooms the
 // block is hidden (the canvas says what to add).
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const LOOKS = ['plan', 'panels'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'plan'));

 // The rooms to draw, each by its place in the data. On the canvas every one
 // stays, so an empty one can be typed into.
 const rooms = computed(() =>
  (props.data.items ?? []).flatMap((room, index) =>
   canvas || hasWords(room.title) || hasWords(room.size) || room.image?.src ? [{ room, index, facts: facts(room, index) }] : [],
  ),
 );
 function facts(room, index) {
  return (room.facts ?? []).flatMap((fact, f) => (canvas || hasWords(fact.value) || hasWords(fact.label) ? [f] : []));
 }

 // Floor plan: each room's column is as wide as its size says, read from its
 // digits ("1,300" → 1300), to scale, but a room under 15% of the total is
 // drawn at about 15%, so a small room keeps room for its words. If any room
 // has no number, they all share the row evenly: a plan only means something
 // when every room is in it.
 const plan = computed(() => {
  if (look.value !== 'plan' || !rooms.value.length) return undefined;
  const sizes = rooms.value.map(({ room }) => Number(String(room.size ?? '').replace(/[^\d.]/g, '')) || 0);
  if (sizes.some((n) => !(n > 0))) return undefined;
  const total = sizes.reduce((a, b) => a + b, 0);
  return { '--nw-rm-plan': sizes.map((n) => `${Math.max(n / total, 0.15).toFixed(4)}fr`).join(' ') };
 });

 const sizes = '(min-width: 760px) 45vw, 100vw';
 // A ratio, not 'auto', so the canvas lets the photo be cropped (TbImage
 // only offers it to a picture its box crops). The box here is the room's
 // own, set by the CSS below, which fills it whatever the ratio says.
 const ratio = computed(() => (look.value === 'panels' ? '4 / 5' : '4 / 3'));
 const hasSize = (room, index) => shows(`items.${index}.size`, room.size);
</script>

<template>
 <section class="tb-section nw-rm" :class="`nw-rm--${look}`" :hidden="!rooms.length && !canvas ? true : undefined">
  <div class="tb-wrap">
   <header v-if="shows('tagline', data.tagline) || shows('headline', data.headline)" class="nw-rm__head">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-rm__headline" />
   </header>
   <p v-if="!rooms.length" class="nw-rm__hint">Add a room: a photo, its name and size, and a few facts.</p>
   <ul v-else class="nw-rm__rooms" :class="`nw-rm__rooms--${Math.min(4, rooms.length)}`" :style="plan" role="list">
    <li v-for="{ room, index, facts: shown } in rooms" :key="index" data-motion-item class="nw-rm__room">
     <div class="nw-rm__photo">
      <TbImage :image="room.image" :field="`items.${index}.image`" :ratio="ratio" :sizes="sizes" class="nw-rm__image" />
      <p v-if="hasSize(room, index)" class="nw-rm__size">
       <TbText :data="data" :field="`items.${index}.size`" />
       <TbText v-if="shows(`items.${index}.unit`, room.unit)" :data="data" :field="`items.${index}.unit`" class="nw-rm__unit" />
      </p>
     </div>
     <div class="nw-rm__words">
      <div class="nw-rm__lead">
       <TbText v-if="shows(`items.${index}.title`, room.title)" :data="data" :field="`items.${index}.title`" tag="h3" class="nw-rm__title" />
       <TbText v-if="shows(`items.${index}.summary`, room.summary)" :data="data" :field="`items.${index}.summary`" tag="p" class="nw-rm__summary" />
      </div>
      <ul v-if="shown.length" class="nw-rm__facts" role="list">
       <li v-for="f in shown" :key="f" class="nw-rm__fact">
        <TbText v-if="shows(`items.${index}.facts.${f}.value`, room.facts[f].value)" :data="data" :field="`items.${index}.facts.${f}.value`" tag="strong" class="nw-rm__fact-value" />
        <TbText v-if="shows(`items.${index}.facts.${f}.label`, room.facts[f].label)" :data="data" :field="`items.${index}.facts.${f}.label`" tag="span" class="nw-rm__fact-label" />
       </li>
      </ul>
     </div>
    </li>
   </ul>
   <TbRich v-if="rooms.length && shows('note', data.note)" :data="data" field="note" class="nw-rm__note" />
  </div>
 </section>
</template>

<style>
 .nw-rm {
  --nw-rm-gap: clamp(20px, 2.6vw, 40px);
 }

 .nw-rm[hidden] {
  display: none;
 }

 .nw-rm__head {
  margin-bottom: clamp(28px, 4vw, 48px);
 }

 .nw-rm__headline {
  font-size: calc(clamp(32px, 3.6vw, 52px) * var(--site-heading-scale));
 }

 .nw-rm__hint {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-rm__rooms {
  display: grid;
  grid-template-columns: repeat(var(--nw-rm-across, 3), minmax(0, 1fr));
  gap: var(--nw-rm-gap);
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-rm__rooms--1 { --nw-rm-across: 1; }
 .nw-rm__rooms--2 { --nw-rm-across: 2; }
 .nw-rm__rooms--3 { --nw-rm-across: 3; }
 .nw-rm__rooms--4 { --nw-rm-across: 4; }

 .nw-rm__room {
  position: relative;
  min-width: 0;
  overflow-wrap: break-word;
 }

 .nw-rm__photo {
  position: relative;
  overflow: hidden;
  border-radius: var(--site-radius);
 }

 .nw-rm .nw-rm__image {
  display: block;
  width: 100%;
  height: auto;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 /* The size: a number with a small unit after it, in the display face. */
 .nw-rm__size {
  display: flex;
  align-items: baseline;
  gap: 0 4px;
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(24px, 1vw + 18px, 32px);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1;
 }

 .nw-rm__unit {
  font-size: 0.52em;
  font-weight: 600;
 }

 .nw-rm__title {
  margin: 0;
  font-family: var(--site-font-display);
  font-size: clamp(21px, 0.6vw + 18px, 26px);
  font-weight: var(--site-heading-weight);
  line-height: 1.15;
  color: var(--site-heading);
 }

 .nw-rm__summary {
  margin: 8px 0 0;
  font-size: 16px;
  line-height: 1.5;
  color: var(--site-body);
 }

 .nw-rm__facts {
  display: grid;
  align-content: start;
  gap: 6px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
  font-size: 15.5px;
  line-height: 1.35;
  color: var(--site-body);
 }

 .nw-rm__fact-value {
  font-weight: var(--site-heading-weight);
  color: var(--site-heading);
 }

 .nw-rm__fact-value + .nw-rm__fact-label::before {
  content: ' ';
 }

 .nw-rm__note {
  margin-top: clamp(28px, 3vw, 40px);
  font-size: 15.5px;
  line-height: 1.5;
  color: var(--site-muted);
 }

 .nw-rm__note p {
  margin: 0;
 }

 .nw-rm__note p + p {
  margin-top: 4px;
 }

 /* ── Floor plan: the photos side by side, each as wide as its room. ── */
 .nw-rm--plan .nw-rm__rooms {
  grid-template-columns: var(--nw-rm-plan, repeat(var(--nw-rm-across, 3), minmax(0, 1fr)));
  gap: 6px;
 }

 /* Each room spans three rows shared across the row (photo; name and
    summary; facts), so every room's facts start on one line however long
    the name and summary above them run. */
 .nw-rm--plan .nw-rm__rooms {
  grid-auto-rows: auto;
  row-gap: 0;
 }

 .nw-rm--plan .nw-rm__room {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  align-content: start;
 }

 /* The words step aside, so their name-and-summary and their facts sit in
    the room's own rows. */
 .nw-rm--plan .nw-rm__words {
  display: contents;
 }

 .nw-rm--plan .nw-rm__photo {
  height: clamp(240px, 24vw, 340px);
 }

 .nw-rm--plan .nw-rm__photo .nw-rm__image,
 .nw-rm--panels .nw-rm__photo .nw-rm__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
 }

 .nw-rm--plan .nw-rm__photo::after,
 .nw-rm--panels .nw-rm__photo::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(180deg, color-mix(in srgb, var(--site-dark) 0%, transparent) 55%, color-mix(in srgb, var(--site-dark) 82%, transparent));
 }

 .nw-rm--plan .nw-rm__photo .nw-rm__size {
  position: absolute;
  left: 20px;
  bottom: 16px;
  z-index: 1;
  color: var(--site-dark-ink);
 }

 .nw-rm--plan .nw-rm__lead {
  padding: 24px 22px 0 0;
 }

 /* A plan's narrow room keeps its name on one line where it can. */
 .nw-rm--plan .nw-rm__title {
  font-size: clamp(19px, 0.4vw + 16px, 22px);
 }

 .nw-rm--plan .nw-rm__facts {
  padding-right: 22px;
 }

 /* ── Panels: tall photos, the words on them. ── */
 .nw-rm--panels .nw-rm__room {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: clamp(420px, 42vw, 600px);
  padding: 28px;
  color: var(--site-dark-ink);
 }

 .nw-rm--panels .nw-rm__photo {
  position: absolute;
  inset: 0;
 }

 .nw-rm--panels .nw-rm__photo::after {
  background: linear-gradient(180deg, color-mix(in srgb, var(--site-dark) 62%, transparent) 0%, color-mix(in srgb, var(--site-dark) 0%, transparent) 28%, color-mix(in srgb, var(--site-dark) 0%, transparent) 40%, color-mix(in srgb, var(--site-dark) 94%, transparent) 78%);
 }

 .nw-rm--panels .nw-rm__photo .nw-rm__size {
  position: absolute;
  top: 28px;
  left: 28px;
  z-index: 1;
  font-size: clamp(30px, 1.4vw + 20px, 40px);
  color: var(--site-dark-ink);
 }

 .nw-rm--panels .nw-rm__words {
  position: relative;
  z-index: 1;
  margin-top: auto;
 }

 .nw-rm--panels :is(.nw-rm__title, .nw-rm__fact-value) {
  color: var(--site-dark-ink);
 }

 .nw-rm--panels :is(.nw-rm__summary, .nw-rm__facts) {
  color: color-mix(in srgb, var(--site-dark-ink) 86%, transparent);
 }


 /* ── A phone: the rooms stack, each photo full width. ── */
 @media (max-width: 759px) {
  .nw-rm .nw-rm__rooms,
  .nw-rm--plan .nw-rm__rooms {
   grid-template-columns: minmax(0, 1fr);
   gap: 36px;
  }

  .nw-rm--plan .nw-rm__photo {
   height: auto;
   aspect-ratio: 16 / 10;
  }

  .nw-rm--plan .nw-rm__lead {
   padding: 18px 0 0;
  }

  .nw-rm--plan .nw-rm__rooms {
   row-gap: 0;
  }

  .nw-rm--plan .nw-rm__room + .nw-rm__room {
   margin-top: 36px;
  }

  .nw-rm--panels .nw-rm__room {
   min-height: 0;
   aspect-ratio: 4 / 5;
  }
 }
</style>
