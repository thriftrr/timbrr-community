<script setup>
 // MILK (LUCI): a beat tape (blocks/milk_tape.js). Feature is the boxed
 // "Latest tape" on Beats, whose Buy button goes to the tape's page; page is
 // the top of that page, with the pick-your-price "Digital tape" panel that
 // puts the tape in the bag (utils/milk-bag.js) as a digital line.
 //
 // The bar plays the block's `now` track through the shared player. While a
 // row of a track list on the page is playing, the bar shows that row
 // instead (and its button pauses it), so the page has one "now playing".
 const props = defineProps({ data: { type: Object, required: true } });
 const shows = useFieldShown();
 const scope = useBlockScope();
 useMilkClaim(scope);
 const canvas = useCanvas();
 const audio = useMilkAudio();
 const headingTag = useHeadingTag();
 const NuxtLink = resolveComponent('NuxtLink');

 const page = computed(() => props.data.layout === 'page');
 const tags = computed(() => (Array.isArray(props.data.tags) ? props.data.tags : []));

 const now = computed(() => ({ ...(props.data.now ?? {}), id: milkTrackId(scope, 'now') }));
 const row = computed(() => (audio.current?.kind === 'row' ? { ...audio.current, elapsed: '0:00' } : null));
 const shown = computed(() => row.value ?? now.value);

 function linkOf(to, newTab) {
  const href = safeHref(to);
  if (!href) return { is: 'span', attrs: {} };
  if (/^\/(?![/\\])/.test(href)) return { is: NuxtLink, attrs: { to: href } };
  return { is: 'a', attrs: { href, ...tabAttrs(href, newTab) } };
 }

 // ── The price the visitor picks (page) ──
 const min = computed(() => Math.max(0, Math.floor(Number(props.data.price_min) || 0)));
 const price = ref(String(Math.max(min.value, Math.floor(Number(props.data.price_default) || min.value))));
 watch(
  () => [props.data.price_default, props.data.price_min],
  () => {
   price.value = String(Math.max(min.value, Math.floor(Number(props.data.price_default) || min.value)));
  },
 );
 const error = ref('');
 const added = ref(false);
 const errorId = computed(() => `milk-tape-${scope?.id ?? 'x'}-error`);

 function addTape() {
  error.value = '';
  added.value = false;
  if (canvas) return;
  const amount = Number(String(price.value).replace(/[$,\s]/g, ''));
  if (!Number.isInteger(amount) || amount < min.value) {
   error.value = `Pick a whole number of dollars, ${milkMoney(min.value)} or more.`;
   return;
  }
  const line = addToBag({
   id: props.data.product_id || 'tape',
   name: props.data.title || 'Beat tape',
   option: 'Digital tape (MP3 + WAV)',
   qty: 1,
   price: amount,
   kind: 'tape',
   digital: true,
   thumb: safeSrc(props.data.cover?.src) ? { src: props.data.cover.src, alt: props.data.cover.alt || '' } : null,
   art: { kind: props.data.art_kind, tone: 'red', print: '' },
   to: typeof window === 'undefined' ? '' : window.location.pathname,
  }, { replace: true }); // one copy: adding it again at a new price changes the price
  added.value = Boolean(line);
 }

 // ── Share (page) ──
 const shared = ref('');
 async function share() {
  if (canvas || typeof window === 'undefined') return;
  const url = window.location.href;
  try {
   if (navigator.share) {
    await navigator.share({ title: props.data.title || document.title, url });
    return;
   }
   await navigator.clipboard.writeText(url);
   shared.value = 'Link copied';
  } catch (problem) {
   if (problem?.name === 'AbortError') return;
   shared.value = 'Copy the address bar to share';
  }
  setTimeout(() => (shared.value = ''), 2400);
 }
</script>

<template>
 <MilkKitBlock class="milk-tape" :class="`milk-tape--${page ? 'page' : 'feature'}`">
  <div v-if="page && shows('back_label', data.back_label)" class="milk-k-wrap milk-tape__back">
   <component :is="linkOf(data.back_to, data.back_to_new_tab).is" v-bind="linkOf(data.back_to, data.back_to_new_tab).attrs" class="milk-tape__backlink"><TbText :data="data" field="back_label" /></component>
  </div>

  <div class="milk-k-wrap milk-tape__grid">
   <div class="milk-tape__cover">
    <MilkKitArt :image="data.cover" field="cover" :kind="data.art_kind" tone="red" ratio="1x1" :caption="data.art_caption" :alt="data.title" sizes="(min-width: 1120px) 500px, 100vw" eager />
    <div v-if="!page && tags.length" class="milk-tape__tags">
     <MilkKitTag v-for="(tag, index) in tags" :key="index" :tone="tag.tone" :data="data" :field="`tags.${index}.text`" />
    </div>
    <div v-if="page && (shows('date_line', data.date_line) || shows('share_label', data.share_label))" class="milk-tape__date">
     <TbText v-if="shows('date_line', data.date_line)" :data="data" field="date_line" class="milk-tape__label" />
     <button v-if="shows('share_label', data.share_label)" type="button" class="milk-tape__share" @click="share">
      <TbText :data="data" field="share_label" />
     </button>
     <span class="milk-k-sr" aria-live="polite">{{ shared }}</span>
     <span v-if="shared" class="milk-tape__shared" aria-hidden="true">{{ shared }}</span>
    </div>
   </div>

   <div class="milk-tape__main">
    <div class="milk-tape__head">
     <MilkKitEyebrow :data="data" field="eyebrow" />
     <TbText v-if="shows('title', data.title)" :data="data" field="title" :tag="page ? headingTag : 'h2'" class="milk-k-h milk-tape__title" />
     <p v-if="shows('artist', data.artist) || shows('byline', data.byline)" class="milk-tape__by">
      <template v-if="shows('artist', data.artist)">by <TbText :data="data" field="artist" tag="b" /></template>
      <template v-if="shows('byline', data.byline)">
       <template v-if="shows('artist', data.artist)"> · </template>
       <TbText :data="data" field="byline" />
      </template>
     </p>
    </div>

    <MilkSoundBar :track="shown" :data="row ? null : data" :path="row ? '' : 'now'" />

    <template v-if="!page">
     <div class="milk-tape__buy">
      <MilkKitButton :to="data.tape_to" :new-tab="data.tape_to_new_tab ?? null" :data="data" field="buy_label" />
      <span v-if="shows('price_label', data.price_label)" class="milk-tape__price">
       <TbText :data="data" field="price_label" />
       <template v-if="shows('price_note', data.price_note)">
        {{ ' ' }}<TbText :data="data" field="price_note" class="milk-tape__note" />
       </template>
      </span>
     </div>
     <TbText v-if="shows('small', data.small)" :data="data" field="small" tag="p" class="milk-tape__small" />
     <component :is="linkOf(data.link_to, data.link_to_new_tab).is" v-if="shows('link_label', data.link_label)" v-bind="linkOf(data.link_to, data.link_to_new_tab).attrs" class="milk-k-link milk-tape__link">
      <TbText :data="data" field="link_label" />
     </component>
    </template>

    <MilkKitPaper v-else :tilt="-0.4" tape="top" class="milk-tape__panel">
     <div class="milk-tape__panelhead">
      <TbText :data="data" field="panel_title" tag="h3" class="milk-k-h milk-tape__paneltitle" />
      <span v-if="shows('price_label', data.price_label)" class="milk-tape__panelprice">
       <TbText :data="data" field="price_label" />
       <template v-if="shows('panel_note', data.panel_note)">
        {{ ' ' }}<TbText :data="data" field="panel_note" class="milk-tape__note" />
       </template>
      </span>
     </div>
     <TbText v-if="shows('panel_text', data.panel_text)" :data="data" field="panel_text" tag="p" class="milk-tape__paneltext" />
     <form class="milk-tape__pick" novalidate @submit.prevent="addTape">
      <label class="milk-tape__amount" :class="{ 'milk-tape__amount--error': error }">
       <span aria-hidden="true">$</span>
       <span class="milk-k-sr">Your price, in dollars ({{ milkMoney(min) }} or more)</span>
       <input
        v-model="price"
        type="number"
        inputmode="numeric"
        :min="min"
        step="1"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? errorId : undefined"
        @input="error = ''; added = false"
       />
      </label>
      <MilkKitButton type="submit" tone="ink" :data="data" field="add_label" />
     </form>
     <p v-if="error" :id="errorId" class="milk-tape__error" role="alert">{{ error }}</p>
     <p v-else-if="added" class="milk-tape__added" role="status">In the stash.</p>
     <TbText v-if="shows('panel_small', data.panel_small)" :data="data" field="panel_small" tag="p" class="milk-tape__panelsmall" />
    </MilkKitPaper>
   </div>
  </div>
 </MilkKitBlock>
</template>

<style>
 /* Feature: 24px above (it sits right under the page's opener), the usual
    room below. Page: the back link 28px under the header. */
 .milk-tape.milk-k-block {
  padding-top: var(--site-space-above, 24px);
 }

 .milk-tape--page.milk-k-block {
  padding-top: var(--site-space-above, 28px);
 }

 .milk-tape__back {
  margin-bottom: 32px;
 }

 .milk-tape__backlink {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--site-muted);
 }

 .milk-tape__backlink:hover {
  color: var(--site-heading);
 }

 .milk-tape__grid {
  display: grid;
  grid-template-columns: 440px minmax(0, 1fr);
  gap: 48px;
  align-items: start;
 }

 .milk-tape--feature .milk-tape__grid {
  padding: 40px;
  border: 1px solid var(--site-border);
  background: var(--site-surface);
 }

 .milk-tape--page .milk-tape__grid {
  grid-template-columns: 500px minmax(0, 1fr);
  gap: 56px;
 }

 .milk-tape__cover {
  display: flex;
  flex-direction: column;
  gap: 14px;
 }

 .milk-tape--page .milk-tape__cover {
  gap: 16px;
 }

 .milk-tape__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
 }

 .milk-tape__date {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
 }

 .milk-tape__label {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-tape__share {
  min-height: 44px;
  margin: -12px 0 -12px auto;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--site-heading);
  cursor: pointer;
 }

 .milk-tape__share:hover {
  color: var(--milk-red-text);
 }

 .milk-tape__shared {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 6px;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  color: var(--milk-red-text);
 }

 .milk-tape__main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
 }

 .milk-tape--page .milk-tape__main {
  gap: 28px;
 }

 .milk-tape__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
 }

 .milk-tape__head .milk-k-eyebrow {
  margin: 0;
 }

 .milk-tape .milk-tape__title {
  font-size: clamp(40px, 5vw, 64px);
  line-height: 0.9;
 }

 .milk-tape--page .milk-tape__title {
  font-size: var(--milk-t-h1);
 }

 .milk-tape__by {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-small);
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--site-muted);
 }

 .milk-tape--page .milk-tape__by b {
  color: var(--site-heading);
 }

 .milk-tape--feature .milk-tape__by b {
  font-weight: inherit;
 }

 .milk-tape__buy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
 }

 .milk-tape__price {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-lead);
  line-height: 1.5;
  color: var(--site-heading);
 }

 .milk-tape__note {
  font-weight: 400;
  font-size: var(--milk-t-small);
  color: var(--site-muted);
 }

 .milk-tape__small {
  max-width: 430px;
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--site-muted);
 }

 .milk-tape__link {
  align-self: flex-start;
 }

 /* The taped paper panel (page). */
 .milk-tape__panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 28px;
  box-shadow: 0 14px 28px -12px rgba(0, 0, 0, 0.8);
 }

 .milk-tape__panel .milk-k-paper__tape {
  left: 40px;
  height: 22px;
  transform: rotate(-3deg);
 }

 .milk-tape__panelhead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
 }

 .milk-tape .milk-tape__paneltitle {
  font-size: 28px;
  line-height: 0.9;
  color: var(--milk-paper-ink);
 }

 .milk-tape__panelprice {
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: 28px;
  line-height: 1.5;
  white-space: nowrap;
  color: var(--milk-paper-ink);
 }

 .milk-tape__panelprice .milk-tape__note {
  color: var(--milk-paper-muted);
 }

 .milk-tape__paneltext {
  max-width: 470px;
  margin: 0;
  font-size: var(--milk-t-small);
  line-height: 1.5;
  color: var(--milk-paper-muted);
 }

 .milk-tape__pick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 0;
 }

 .milk-tape__amount {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 130px;
  padding: 12px 14px;
  border: 2px solid var(--milk-paper-ink);
  background: var(--milk-paper-field);
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-body);
  line-height: 1.5;
  color: var(--milk-paper-ink);
  cursor: text;
 }

 .milk-tape__amount--error {
  border-color: var(--milk-paper-red);
 }

 .milk-tape__amount:focus-within {
  outline: 2px solid var(--milk-paper-red);
  outline-offset: 2px;
 }

 .milk-tape__amount input {
  width: 4.5em;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  appearance: textfield;
  -moz-appearance: textfield;
 }

 .milk-tape__amount input:focus {
  outline: none;
 }

 .milk-tape__amount input::-webkit-inner-spin-button,
 .milk-tape__amount input::-webkit-outer-spin-button {
  margin: 0;
  -webkit-appearance: none;
 }

 .milk-tape__error,
 .milk-tape__added {
  margin: -6px 0 0;
  font-family: var(--site-font-mono);
  font-weight: 700;
  font-size: var(--milk-t-label);
  letter-spacing: 0.06em;
  color: var(--milk-paper-red);
 }

 .milk-tape__added {
  color: var(--milk-paper-ink);
 }

 .milk-tape__panelsmall {
  margin: 0;
  font-family: var(--site-font-mono);
  font-size: var(--milk-t-label);
  line-height: 1.5;
  letter-spacing: 0.06em;
  color: var(--milk-paper-muted);
 }

 @media (max-width: 1100px) {
  .milk-tape__grid,
  .milk-tape--page .milk-tape__grid {
   grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
   gap: 40px;
  }
 }

 /* Stacked, the cover first (SPEC: no frame at 390). */
 @media (max-width: 760px) {
  .milk-tape__grid,
  .milk-tape--page .milk-tape__grid {
   grid-template-columns: minmax(0, 1fr);
   gap: 28px;
  }

  .milk-tape--feature .milk-tape__grid {
   padding: 20px;
  }

  .milk-tape__panel {
   padding: 22px 20px;
  }

  .milk-tape__panelhead {
   flex-wrap: wrap;
  }
 }
</style>
