<script setup>
 // MILK (LUCI): the footer (Doop "Site footer"): four columns of links with a
 // red typed name over each (a link itself when the column has `to`, like the
 // header's Wear, Art, Sound), a framed "Pay me direct" box beside them, the
 // huge LUCI under them (as wide as it can be, cut by its own line height)
 // and the small print. On phones the columns go two by two and the box
 // runs the whole width. Its Background is Dark by default; the red stays
 // red on it (--milk-red-text, pinned by the kit).
 defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const NuxtLink = resolveComponent('NuxtLink');
 const isLink = (to) => Boolean(safeHref(to));
 function linkTo(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span' };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, to: href };
  return { is: 'a', href, ...tabAttrs(href, newTab) };
 }
</script>

<template>
 <MilkKitBlock tag="footer" pad="none" :wall="false" class="milk-footer">
  <div class="milk-footer__wrap">
   <div class="milk-footer__top">
    <div class="milk-footer__cols">
     <nav v-for="(column, c) in data.columns" :key="c" class="milk-footer__col" :aria-label="column.eyebrow || undefined">
      <h2 class="milk-footer__h">
       <component :is="linkTo(column.to, column.to_new_tab).is" v-bind="linkTo(column.to, column.to_new_tab)" :class="{ 'milk-footer__hl': isLink(column.to) }"><TbText :data="data" :field="`columns.${c}.eyebrow`" /></component>
      </h2>
      <component :is="linkTo(link.to, link.to_new_tab).is" v-for="(link, l) in column.links" :key="l" v-bind="linkTo(link.to, link.to_new_tab)" class="milk-footer__a">
       <TbText :data="data" :field="`columns.${c}.links.${l}.label`" />
      </component>
     </nav>
    </div>
    <div class="milk-footer__pay">
     <TbText v-if="shows('pay_eyebrow', data.pay_eyebrow)" class="milk-footer__h" tag="h2" :data="data" field="pay_eyebrow" />
     <TbText v-if="shows('handle', data.handle)" class="milk-footer__handle" tag="p" :data="data" field="handle" />
     <TbText v-if="shows('pay_text', data.pay_text)" class="milk-footer__text" tag="p" :data="data" field="pay_text" />
     <p v-if="data.pay_links?.length" class="milk-footer__so">
      <template v-for="(link, l) in data.pay_links" :key="l"><template v-if="l"> · </template><component :is="linkTo(link.to, link.to_new_tab).is" v-bind="linkTo(link.to, link.to_new_tab)" class="milk-footer__a"><TbText :data="data" :field="`pay_links.${l}.label`" /></component></template>
     </p>
    </div>
   </div>
   <TbText v-if="shows('wordmark', data.wordmark)" class="milk-footer__big" tag="div" :data="data" field="wordmark" aria-hidden="true" />
   <div class="milk-footer__sm">
    <TbText v-if="shows('small_left', data.small_left)" :data="data" field="small_left" />
    <TbText v-if="shows('small_right', data.small_right)" :data="data" field="small_right" />
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 .milk-k-block.milk-footer {
  padding: 72px 0 28px;
  overflow: hidden;
  color: var(--site-heading);
 }

 .milk-footer__wrap {
  width: min(100% - 96px, var(--site-max));
  margin-inline: auto;
 }

 .milk-footer__top {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 48px;
  align-items: start;
 }

 .milk-footer__cols {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
 }

 .milk-footer__col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
 }

 .milk-footer .milk-footer__h {
  margin: 0 0 6px;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--milk-red-text);
 }

 /* A column name that's a link: same red caps, underlined on hover. */
 .milk-footer .milk-footer__hl {
  color: inherit;
  text-decoration: none;
 }

 .milk-footer .milk-footer__hl:hover,
 .milk-footer .milk-footer__hl:focus-visible {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .milk-footer .milk-footer__a {
  font-family: var(--site-font-body);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-heading);
  text-decoration: none;
 }

 .milk-footer .milk-footer__a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
 }

 .milk-footer__pay {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 22px;
  border: 2px solid var(--site-border);
  border-radius: var(--site-radius);
 }

 .milk-footer__pay p,
 .milk-footer__pay .milk-footer__h {
  margin: 0;
 }

 .milk-footer__handle {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--site-heading);
 }

 .milk-footer__text,
 .milk-footer__so {
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-body);
 }

 .milk-footer__big {
  margin: 56px 0 0;
  font-family: var(--site-font-display);
  font-weight: var(--site-heading-weight);
  font-size: min(26vw, 330px);
  line-height: 0.78;
  letter-spacing: -0.03em;
  text-align: center;
  text-transform: uppercase;
  color: var(--site-heading);
  white-space: nowrap;
 }

 .milk-footer__sm {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--site-border);
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  color: var(--site-muted);
 }

 @media (max-width: 700px) {
  .milk-k-block.milk-footer {
   padding: 48px 0 22px;
  }

  .milk-footer__wrap {
   width: calc(100% - 40px);
  }

  .milk-footer__top {
   grid-template-columns: 1fr;
  }

  .milk-footer__cols {
   grid-template-columns: 1fr 1fr;
  }

  .milk-footer__sm {
   flex-direction: column;
  }
 }
</style>
