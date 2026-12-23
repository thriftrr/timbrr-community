<script setup>
 // Bar Pool Tables' tables for sale (blocks/bpt_table_list.js): every table in
 // a collection, sorted into the block's size groups. Each group is a band
 // across the page (page ground, then sunk, in turn) opened by a heading that
 // says the size once; each table is a card that links to its own page.
 //
 // The chips narrow the list to one group. They are links to the group's id,
 // so with scripts off they jump to it; with scripts on a press shows that
 // group alone. The pick is kept here, not in the address.
 //
 // On a phone the first card of a group is stacked (a 4:3 photo over the
 // words) and the rest are compact rows with the photo on the left. From
 // 640px every card is stacked, two across, and from 900px three across.
 //
 // The entry's fields are read by app/utils/bpt-table-list.js, as text: never
 // as markup. In the studio's editor, stand-in cards hold the block's place
 // until its list arrives.
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const canvas = useCanvas();
 const Link = resolveComponent('NuxtLink');
 const navId = `bpt-tl-${useId()}`;

 const { entries, pending, standIn } = await useEntries(() => bptTlSource(props.data.source, props.data.read), { field: 'source' });

 const tables = computed(() => (standIn.value ? bptTlStandIns(props.data.groups) : bptTlTables(entries.value, props.data.read, { sold: props.data.sold_value, hold: props.data.hold_value })));
 const groups = computed(() => bptTlGroups(tables.value, props.data.groups));

 // The chip that's on: a group's anchor, '' for all.
 const picked = ref('');
 const shown = computed(() => bptTlPicked(groups.value, picked.value));
 const on = computed(() => (shown.value.length === 1 && groups.value.length > 1 ? shown.value[0].anchor : ''));
 function pick(anchor, event) {
  // A new tab or window (ctrl/cmd/shift/alt or a middle click) leaves this one as it is.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  picked.value = anchor;
 }

 const hasHead = computed(() => shows('tagline', props.data.tagline) || shows('headline', props.data.headline));
 const chips = computed(() => props.data.chips !== false && groups.value.length > 1);
 const nothing = computed(() => !groups.value.length && !pending.value);
 // Under the block's own headline the sizes are a level down.
 const sizeTag = computed(() => (shows('headline', props.data.headline) ? 'h3' : 'h2'));
 const nameTag = computed(() => (sizeTag.value === 'h3' ? 'h4' : 'h3'));
 const sizes = (first) => `(min-width: 900px) 33vw, (min-width: 640px) 50vw, ${first ? '100vw' : '136px'}`;
</script>

<template>
 <BptKitBlock pad="none" class="bpt-tl" :hidden="nothing && !hasHead && !shows('empty', data.empty) && !canvas ? true : undefined">
  <div v-if="hasHead" class="bpt-tl-head">
   <div class="bpt-wrap bpt-tl-head__in">
    <TbText v-if="shows('tagline', data.tagline)" :data="data" field="tagline" tag="p" class="bpt-eb" />
    <TbText v-if="shows('headline', data.headline)" :data="data" field="headline" tag="h2" class="bpt-h2" />
   </div>
  </div>

  <nav v-if="chips" :id="navId" class="bpt-tl-chips" aria-label="Filter by size">
   <div class="bpt-wrap bpt-tl-chips__row">
    <a class="bpt-tl-chip" :href="`#${navId}`" :aria-current="on === '' ? 'true' : undefined" @click="pick('', $event)">
     <span>All</span><span class="bpt-tl-chip__n">{{ tables.length }}</span>
    </a>
    <a v-for="group in groups" :key="group.anchor" class="bpt-tl-chip" :href="`#${group.anchor}`" :aria-current="on === group.anchor ? 'true' : undefined" @click="pick(group.anchor, $event)">
     <span>{{ group.label }}</span><span class="bpt-tl-chip__n">{{ group.tables.length }}</span>
    </a>
   </div>
  </nav>

  <section v-for="(group, at) in shown" :id="group.anchor" :key="group.anchor" class="bpt-tl-group" :class="{ 'bpt-tl-group--sunk': at % 2 === 1 }" :aria-busy="pending ? 'true' : undefined">
   <div class="bpt-wrap bpt-tl-group__in">
    <header class="bpt-tl-sz">
     <TbText v-if="group.index >= 0 && shows(`groups.${group.index}.title`, data.groups[group.index]?.title)" :data="data" :field="`groups.${group.index}.title`" :tag="sizeTag" class="bpt-tl-sz__t" />
     <component :is="sizeTag" v-else class="bpt-tl-sz__t">{{ group.title }}</component>
     <TbText v-if="group.index >= 0 && shows(`groups.${group.index}.detail`, data.groups[group.index]?.detail)" :data="data" :field="`groups.${group.index}.detail`" tag="p" class="bpt-tl-sz__d" />
    </header>
    <ul class="bpt-tl-cards" role="list">
     <li v-for="(table, n) in group.tables" :key="table.id" class="bpt-tl-item" :class="{ 'bpt-tl-item--rest': n > 0 }">
      <component :is="safeHref(table.path) ? Link : 'div'" :to="safeHref(table.path)" class="bpt-card bpt-tl-card" :class="`bpt-tl-card--${table.status}`">
       <div class="bpt-tl-card__img">
        <TbImage v-if="table.image" :image="table.image" ratio="4 / 3" :sizes="sizes(n === 0)" />
        <span class="bpt-badge bpt-tl-card__badge" :class="{ 'bpt-badge--hold': table.status === 'hold' }">{{ table.badge }}</span>
        <span v-if="data.pill" class="bpt-tl-card__pill">{{ data.pill }}</span>
       </div>
       <div class="bpt-tl-card__body">
        <div class="bpt-tl-card__words">
         <div class="bpt-tl-card__top">
          <component :is="nameTag" class="bpt-tl-card__name">{{ table.title }}</component>
          <p v-if="table.price" class="bpt-tl-card__price">{{ table.price }}</p>
         </div>
         <p v-if="table.note" class="bpt-tl-card__note">{{ table.note }}</p>
        </div>
        <div class="bpt-tl-card__foot">
         <span class="bpt-tl-card__num"><template v-if="table.number">Table {{ table.number }}</template></span>
         <span v-if="safeHref(table.path) || standIn" class="bpt-tl-card__go">
          <span class="bpt-tl-card__golabel">{{ data.link_label || 'View table' }}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
         </span>
        </div>
       </div>
      </component>
     </li>
    </ul>
   </div>
  </section>

  <div v-if="nothing && (shows('empty', data.empty) || canvas)" class="bpt-tl-group">
   <div class="bpt-wrap">
    <TbText v-if="shows('empty', data.empty)" :data="data" field="empty" tag="p" class="bpt-lede bpt-tl-empty" />
    <p v-else class="bpt-tl-empty bpt-tl-empty--hint">No tables for sale in the collection. Publish one and it shows here.</p>
   </div>
  </div>
 </BptKitBlock>
</template>

<style>
 .bpt-tl {
  --bpt-tl-band: calc(clamp(40px, 6vw, 72px) * var(--site-space-scale, 1));
 }

 .bpt-tl[hidden] {
  display: none;
 }

 .bpt-tl-head {
  padding-block: var(--site-space-above, var(--bpt-tl-band)) 24px;
 }

 .bpt-tl-head__in {
  display: flex;
  flex-direction: column;
  gap: 10px;
 }

 /* ── The chip row: one line that scrolls sideways when it must ── */
 .bpt-tl-chips {
  background: var(--bpt-sunk);
  scroll-margin-top: 80px;
 }

 .bpt-tl-chips__row {
  display: flex;
  gap: 8px;
  padding-block: 12px;
  overflow-x: auto;
  scrollbar-width: none;
 }

 .bpt-tl-chips__row::-webkit-scrollbar {
  display: none;
 }

 .bpt-tl-chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1.5px solid var(--bpt-line-strong);
  background: var(--bpt-card);
  color: var(--bpt-ink);
  font-family: var(--site-font-body);
  font-weight: 700;
  font-size: var(--bpt-t-sm);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
 }

 .bpt-tl-chip__n {
  color: var(--bpt-muted);
 }

 .bpt-tl-chip[aria-current] {
  background: var(--bpt-heading);
  border-color: var(--bpt-heading);
  color: var(--bpt-ground);
 }

 .bpt-tl-chip[aria-current] .bpt-tl-chip__n {
  color: color-mix(in srgb, var(--bpt-ground) 72%, var(--bpt-heading));
 }

 /* The focus ring sits inside the row, which clips what's outside it. */
 .bpt .bpt-tl-chip:focus-visible {
  outline-offset: -3px;
 }

 /* ── A size group: a band across the page ── */
 .bpt-tl-group {
  padding-block: var(--bpt-tl-band);
  scroll-margin-top: 64px;
 }

 .bpt-tl-group--sunk {
  background: var(--bpt-sunk);
 }

 .bpt-tl-group__in {
  display: flex;
  flex-direction: column;
  gap: 16px;
 }

 .bpt-tl-sz {
  display: flex;
  flex-direction: column;
  gap: 8px;
 }

 .bpt-tl-sz__t {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-xl);
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--bpt-heading);
 }

 .bpt-tl-sz__d {
  margin: 0;
  max-width: 60ch;
  font-weight: 500;
  font-size: var(--bpt-t-base);
  line-height: 1.5;
  color: var(--bpt-body);
  text-wrap: balance;
 }

 .bpt-tl-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
 }

 .bpt-tl-item {
  min-width: 0;
 }

 /* ── A table's card: stacked ── */
 .bpt-tl-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  color: inherit;
  text-decoration: none;
 }

 .bpt-tl-card__img {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--bpt-sunk);
 }

 .bpt-tl-group--sunk .bpt-tl-card__img {
  background: color-mix(in srgb, var(--bpt-sunk) 60%, var(--bpt-line));
 }

 .bpt-tl-card__img .tb-image {
  width: 100%;
  height: 100%;
  border-radius: 0;
  object-fit: cover;
 }

 .bpt-tl-card__badge {
  position: absolute;
  left: 12px;
  top: 12px;
 }

 .bpt-tl-card--available .bpt-tl-card__badge {
  background: var(--bpt-card);
 }

 .bpt-tl-card__pill {
  position: absolute;
  right: 12px;
  bottom: 12px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bpt-heading) 82%, transparent);
  color: var(--bpt-ground);
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 26px;
  white-space: nowrap;
 }

 .bpt-tl-card__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 18px 18px 16px;
 }

 /* Takes the room a taller neighbour leaves, so every card's foot lines up. */
 .bpt-tl-card__words {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 16px;
 }

 .bpt-tl-card__top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
 }

 .bpt-tl-card__name,
 .bpt-tl-card__price {
  margin: 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: var(--bpt-t-lg);
  line-height: 1.2;
  color: var(--bpt-heading);
 }

 .bpt-tl-card__name {
  min-width: 0;
  letter-spacing: -0.01em;
  overflow-wrap: break-word;
 }

 .bpt-tl-card__price {
  white-space: nowrap;
 }

 .bpt-tl-card__note {
  margin: 0;
  font-weight: 500;
  font-size: var(--bpt-t-sm);
  line-height: 1.45;
  color: var(--bpt-body);
 }

 .bpt-tl-card__foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--bpt-line);
 }

 .bpt-tl-card__num {
  font-weight: 800;
  font-size: var(--bpt-t-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--bpt-muted);
 }

 .bpt-tl-card__go {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: var(--bpt-t-sm);
  color: var(--bpt-accent);
  white-space: nowrap;
 }

 .bpt-tl-card__go svg {
  flex: none;
 }

 a.bpt-tl-card:hover {
  border-color: var(--bpt-line-strong);
 }

 a.bpt-tl-card:hover .bpt-tl-card__golabel {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 @media (prefers-reduced-motion: no-preference) {
  .bpt-tl-card {
   transition: border-color 0.15s ease;
  }

  .bpt-tl-card__go svg {
   transition: transform 0.15s ease;
  }

  a.bpt-tl-card:hover .bpt-tl-card__go svg {
   transform: translateX(3px);
  }
 }

 .bpt-tl-empty {
  margin: 0;
 }

 .bpt-tl-empty--hint {
  font-size: var(--bpt-t-sm);
  color: var(--bpt-muted);
 }

 /* ── Phones: after a group's first card, compact rows ── */
 @media (max-width: 639.98px) {
  .bpt-tl-item--rest .bpt-tl-card {
   flex-direction: row;
   align-items: center;
   gap: 14px;
   padding: 12px;
  }

  .bpt-tl-item--rest .bpt-tl-card__img {
   flex: 0 0 136px;
   width: 136px;
   border-radius: var(--bpt-r-thumb);
  }

  .bpt-tl-item--rest .bpt-tl-card__badge {
   left: 6px;
   top: 6px;
   height: 24px;
   padding: 0 9px 0 8px;
  }

  .bpt-tl-item--rest .bpt-tl-card--available .bpt-tl-card__badge,
  .bpt-tl-item--rest .bpt-tl-card__pill {
   display: none;
  }

  .bpt-tl-item--rest .bpt-tl-card__body {
   padding: 0;
  }

  .bpt-tl-item--rest .bpt-tl-card__words {
   gap: 4px;
   padding-bottom: 4px;
  }

  .bpt-tl-item--rest .bpt-tl-card__top {
   flex-direction: column;
   align-items: flex-start;
   gap: 4px;
  }

  .bpt-tl-item--rest .bpt-tl-card__name {
   font-size: var(--bpt-t-base);
   line-height: 1.25;
  }

  .bpt-tl-item--rest .bpt-tl-card__foot {
   padding-top: 0;
   border-top: 0;
  }

  /* The words stay for a screen reader; the arrow alone is drawn. */
  .bpt-tl-item--rest .bpt-tl-card__golabel {
   position: absolute;
   width: 1px;
   height: 1px;
   overflow: hidden;
   clip-path: inset(50%);
   white-space: nowrap;
  }
 }

 /* ── Wider: every card stacked, two then three across ── */
 @media (min-width: 640px) {
  .bpt-tl-cards {
   grid-template-columns: repeat(2, minmax(0, 1fr));
   gap: 20px;
  }

  .bpt-tl-group__in {
   gap: 24px;
  }
 }

 @media (min-width: 900px) {
  .bpt-tl-chips__row {
   padding-block: 14px;
  }

  .bpt-tl-cards {
   grid-template-columns: repeat(3, minmax(0, 1fr));
   gap: 24px;
  }

  .bpt-tl-group__in {
   gap: 28px;
  }
 }
</style>
