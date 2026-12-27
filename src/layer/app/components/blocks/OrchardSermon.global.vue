<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const { entries } = await useEntries(() => props.data.source);

 const field = (entry, ...keys) => entry?.fields?.find((one) => keys.includes(one.key));
 const words = (one) => (typeof one?.text === 'string' && one.text ? one.text : typeof one?.value === 'string' ? one.value : '');
 const latest = computed(() => {
  const entry = entries.value?.[0];
  if (!entry) return null;
  const picture = entry.fields?.find((one) => one.kind === 'image')?.value;
  const video = words(field(entry, 'video', 'video_link', 'link', 'watch'));
  return {
   title: entry.title,
   date: words(field(entry, 'date', 'preached', 'sunday')),
   speaker: words(field(entry, 'speaker', 'preacher')),
   photo: picture && typeof picture === 'object' && picture.src ? picture : null,
   to: safeHref(video) || entry.path || '',
  };
 });
 const href = computed(() => latest.value?.to || safeHref(props.data.tile_to));
</script>

<template>
 <OrchardKitBlock class="or-sec or-sermon" data-tone="dark">
  <div class="or-wrap or-sermon__in">
   <OrchardHead :data="data">
    <OrchardButtons :data="data" />
   </OrchardHead>
   <component :is="href ? 'a' : 'div'" :href="href || undefined" class="or-sermon__tile" :target="href && !href.startsWith('/') ? '_blank' : undefined" :rel="href && !href.startsWith('/') ? 'noopener' : undefined">
    <div class="or-sermon__photo">
     <TbImage v-if="latest?.photo" :image="latest.photo" ratio="16 / 10" sizes="(min-width: 1200px) 540px, 100vw" />
     <TbImage v-else :image="data.tile_photo" field="tile_photo" ratio="16 / 10" sizes="(min-width: 1200px) 540px, 100vw" />
    </div>
    <span class="or-sermon__shade" aria-hidden="true"></span>
    <span class="or-sermon__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span>
    <span class="or-sermon__cap">
     <span>
      <span class="or-sermon__label"><TbText :data="data" field="tile_label" /><template v-if="latest?.date"> · {{ latest.date }}</template></span>
      <span class="or-sermon__title"><template v-if="latest">{{ latest.title }}</template><TbText v-else :data="data" field="tile_title" /></span>
     </span>
     <span v-if="latest?.speaker" class="or-sermon__who">{{ latest.speaker }}</span>
     <TbText v-else-if="!latest && shows('tile_meta', data.tile_meta)" :data="data" field="tile_meta" class="or-sermon__who" />
    </span>
   </component>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-sermon__in {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: clamp(36px, 6vw, 80px);
  align-items: center;
 }

 .or-sermon .or-lead { max-width: 36ch; }

 .or-sermon__tile {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 16 / 10;
  border-radius: var(--radius-lg);
  color: var(--color-on-dark);
  text-decoration: none;
  background: var(--color-veil);
 }

 .or-sermon__photo,
 .or-sermon__photo > * { position: absolute; inset: 0; width: 100%; height: 100%; }
 .or-sermon__photo img { width: 100%; height: 100%; object-fit: cover; }

 .or-sermon__shade { position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--color-leaf-deep) 0%, transparent) 40%, color-mix(in srgb, var(--color-leaf-deep) 88%, transparent)); }

 .or-sermon__play {
  position: absolute;
  left: 50%;
  top: 44%;
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: var(--color-honey);
  box-shadow: var(--or-lift);
  transform: translate(-50%, -50%);
  transition: transform 0.2s;
 }

 .or-sermon__play svg { width: 30px; height: 30px; fill: var(--color-ink); margin-left: 3px; }
 a.or-sermon__tile:hover .or-sermon__play { transform: translate(-50%, -50%) scale(1.06); }

 .or-sermon__cap { position: absolute; left: 28px; right: 28px; bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
 .or-sermon__cap > span:first-child { display: flex; flex-direction: column; gap: 4px; }
 .or-sermon__label { font-family: var(--font-label); font-size: calc(12 * var(--or-u)); font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-honey); }
 .or-sermon__title { font-family: var(--font-display); font-weight: var(--or-heading-weight); font-size: calc(26 * var(--or-hu)); line-height: 1.2; }
 .or-sermon__who { font-size: calc(14 * var(--or-u)); opacity: 0.9; text-align: right; }

 @media (max-width: 900px) {
  .or-sermon__in { grid-template-columns: 1fr; }
 }

 @media (max-width: 560px) {
  .or-sermon__play { width: 64px; height: 64px; }
  .or-sermon__cap { left: 18px; right: 18px; bottom: 16px; }
  .or-sermon__title { font-size: calc(21 * var(--or-hu)); }
  .or-sermon__who { display: none; }
 }
</style>
