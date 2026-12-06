<script setup>
 // North Wall's gallery preview: a few photos under a heading and one button
 // to the full gallery. The look (`look`) only moves those parts:
 //  mosaic  the first photo large, the next four two by two beside it
 //  strip   up to five tall photos from edge to edge of the page
 // No captions or lightbox: the button is the way into the gallery. A photo
 // with no picture is left out on the site; with none at all, and no words,
 // the block is hidden (the canvas says what to add).
 // Photos come typed in (`from` typed) or from a collection (`from`
 // collection, app/utils/northwall-gallery.js): lead photos, then the newest.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();

 const fromCollection = computed(() => props.data.from === 'collection');
 const source = () => (fromCollection.value ? { ...nwSource(props.data.source, NW_GALLERY_FIELDS), limit: 5 } : {});
 const { entries, total, standIn } = await useEntries(source, { field: 'source' });
 // Lead photos on their own, so one older than the newest five still shows (not on the canvas: the studio sends one list).
 const leadList = canvas ? null : await useEntries(() => (fromCollection.value ? { ...source(), filters: [{ field: 'lead', op: 'eq', value: 'true' }] } : {}), { field: 'leads' });
 const collected = computed(() => (fromCollection.value ? nwPhotos([...(leadList?.entries.value ?? []), ...entries.value]).filter((photo, i, all) => all.findIndex((one) => one.id === photo.id) === i).slice(0, 5) : []));

 const LOOKS = ['mosaic', 'strip'];
 const look = computed(() => (LOOKS.includes(props.data.look) ? props.data.look : 'mosaic'));
 // A mosaic needs three photos to be one; with fewer, only the words show.
 // Each photo as { image, field } (field: where the canvas edits it, typed-in ones only).
 const photos = computed(() => {
  // A collection with too few published photos yet (three for the mosaic) falls back to the typed-in ones.
  const enough = collected.value.length >= (look.value === 'mosaic' ? 3 : 1);
  const list = fromCollection.value && (enough || canvas)
   ? collected.value.map((photo) => ({ key: photo.id, image: photo.image, field: undefined }))
   : (props.data.items ?? []).flatMap((item, index) => (canvas || item.image?.src ? [{ key: index, image: item.image, field: `items.${index}.image` }] : [])).slice(0, 5);
  return look.value === 'mosaic' && list.length < 3 && !canvas ? [] : list;
 });
 // The button with {count} filled in on the site; the canvas keeps the token to type into.
 const buttonData = computed(() => {
  if (canvas || !fromCollection.value || collected.value.length < (look.value === 'mosaic' ? 3 : 1)) return { ...props.data, buttons: (props.data.buttons ?? []).map((b, i) => (i || canvas ? b : { ...b, label: nwCountLabel(b.label, NaN) })) };
  const [first, ...rest] = props.data.buttons ?? [];
  return first ? { ...props.data, buttons: [{ ...first, label: nwCountLabel(first.label, total.value) }, ...rest] } : props.data;
 });
 const waiting = computed(() => fromCollection.value && standIn.value);
 const button = computed(() => {
  const b = (props.data.buttons ?? [])[0];
  return Boolean(b && shows('buttons.0.label', b.label));
 });
 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const nothing = computed(() => !photos.value.length && !hasHead.value);
 // A ratio, not 'auto', so the canvas lets each photo be cropped (TbImage
 // only offers it to a picture its box crops); the CSS fills the tile.
 const ratio = (i) => (look.value === 'mosaic' && i === 0 ? '4 / 5' : '4 / 3');
 const sizes = (i) => (look.value === 'mosaic' && i === 0 ? '(min-width: 760px) 50vw, 100vw' : '(min-width: 760px) 25vw, 50vw');
</script>

<template>
 <section
  class="tb-section nw-mo"
  :class="[`nw-mo--${look}`, `nw-mo--n${photos.length}`]"
  :hidden="nothing && !canvas ? true : undefined"
 >
  <div class="tb-wrap nw-mo__wrap">
   <p v-if="nothing" class="nw-mo__hint">{{ fromCollection ? (waiting ? 'Loading photos…' : 'No photos in the collection yet. Publish a few and they show here.') : 'Add a few photos and a button to the full gallery.' }}</p>
   <template v-else>
    <div v-if="hasHead || button" class="nw-mo__head">
     <div v-if="hasHead">
      <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="tb-eyebrow" />
      <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="tb-heading nw-mo__headline" />
     </div>
     <div v-if="button && look !== 'strip'" class="tb-buttons nw-mo__buttons">
      <TbButton :data="buttonData" field="buttons.0" />
     </div>
    </div>
    <ul v-if="photos.length" class="nw-mo__photos" role="list">
     <li v-for="(photo, i) in photos" :key="photo.key" class="nw-mo__photo">
      <TbImage :image="photo.image" :field="photo.field" :ratio="ratio(i)" :sizes="sizes(i)" class="nw-mo__image" />
     </li>
    </ul>
    <div v-if="button && look === 'strip'" class="tb-buttons nw-mo__buttons nw-mo__buttons--under">
     <TbButton :data="buttonData" field="buttons.0" />
    </div>
   </template>
  </div>
 </section>
</template>

<style>
 .nw-mo[hidden] {
  display: none;
 }

 .nw-mo__hint {
  margin: 0;
  font-size: 14.5px;
  color: var(--site-muted);
 }

 .nw-mo__headline {
  font-size: calc(clamp(30px, 3.2vw, 46px) * var(--site-heading-scale));
 }

 .nw-mo__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px 40px;
  margin-bottom: clamp(24px, 3vw, 36px);
 }

 .nw-mo__buttons {
  margin: 0;
 }

 .nw-mo__photos {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .nw-mo__photo {
  position: relative;
  min-width: 0;
  overflow: hidden;
  border-radius: var(--site-radius);
  background: var(--site-surface);
 }

 .nw-mo .nw-mo__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  border: 0;
  border-radius: 0;
  object-fit: cover;
 }

 /* ── Mosaic: the first photo large, four beside it two by two. ── */
 .nw-mo--mosaic .nw-mo__photos {
  grid-template-columns: 2fr 1fr 1fr;
  grid-auto-rows: clamp(150px, 16.5vw, 240px);
 }

 .nw-mo--mosaic .nw-mo__photo:first-child {
  grid-row: span 2;
 }

 /* Fewer than five: three are the large one and two beside it; four are
    two by two, all the same size. */
 .nw-mo--mosaic.nw-mo--n3 .nw-mo__photos { grid-template-columns: 2fr 1fr; }
 .nw-mo--mosaic.nw-mo--n4 .nw-mo__photos { grid-template-columns: 1fr 1fr; }
 .nw-mo--mosaic.nw-mo--n4 .nw-mo__photo:first-child { grid-row: auto; }

 /* ── Strip: tall photos from edge to edge, words centered. ── */
 .nw-mo--strip .nw-mo__wrap {
  width: 100%;
 }

 .nw-mo--strip .nw-mo__head {
  justify-content: center;
  text-align: center;
  padding-inline: var(--site-gutter);
 }

 .nw-mo--strip .nw-mo__photos {
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  height: clamp(260px, 30vw, 440px);
 }

 .nw-mo__buttons--under {
  justify-content: center;
  margin-top: clamp(28px, 3vw, 40px);
 }

 /* ── A phone: the large photo on top, the rest two by two. ── */
 @media (max-width: 759px) {
  .nw-mo--mosaic .nw-mo__photos,
  .nw-mo--mosaic[class*='nw-mo--n'] .nw-mo__photos {
   grid-template-columns: 1fr 1fr;
   grid-auto-rows: 34vw;
  }

  .nw-mo--mosaic .nw-mo__photo:first-child {
   grid-row: span 1;
   grid-column: 1 / -1;
   aspect-ratio: auto;
  }

  .nw-mo--strip .nw-mo__photos {
   grid-auto-flow: row;
   grid-template-columns: 1fr 1fr;
   grid-auto-rows: 48vw;
   height: auto;
  }

  .nw-mo--strip .nw-mo__photo:first-child {
   grid-column: 1 / -1;
  }
 }
</style>
