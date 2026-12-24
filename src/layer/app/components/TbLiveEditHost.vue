<script setup>
 // The page's blocks while Edit is on, on a dev or staging address (the
 // studio's docs/preview-edit.md, TIM-81). It plays the part the builder plays
 // for its canvas: it provides the canvas context (composables/canvas.js), so
 // every block draws its frame and tab and its text is typed into in place,
 // and it owns the page: a change lands in the copy drawn here
 // (composables/live-edit.js) and goes to the studio from there. Nothing is
 // dragged or dropped here, and a block from the Library stays locked: its
 // tab opens the builder at it.
 //
 // A click picks a block (the overlay's panel shows its other fields) and
 // goes nowhere else: links don't open and buttons don't press while editing.
 //
 // In a studio's phone app (`liveEdit.sheetText`, TIM-129) a tap also says
 // which words in the block it was on (`liveEdit.field`): plain words are
 // then typed in the sheet (TbText draws them as on the site, outlined while
 // picked); rich text is still typed here, where its formatting is.
 import { definitions } from '#timbrr/blocks';
 import { checkOwnBlock, ownBlockDef } from '../../schema/own-block.js';
 // The blocks here draw unfilled data, so they get the full definitions (TbBlocks).
 provide(BLOCK_DEFS_KEY, { definitions, checkOwnBlock, ownBlockDef });
 import { labelFor, toolsFor } from '../utils/canvas-fields.js';
 import { editLiveField, liveBlock, liveEdit, redoLiveEdit, takeLiveBlocks, undoLiveEdit } from '../composables/live-edit.js';

 const byType = new Map(definitions.map(({ def }) => [def.type, def]));

 const props = defineProps({
  blocks: { type: Array, required: true },
 });

 const selected = ref(null);
 const chosen = ref([]);
 const dragging = ref(null);
 const hovered = ref(null);
 const editable = ref(true);
 const library = ref(true);
 const active = shallowRef(null);
 const editor = shallowRef(null);
 const crop = ref(null);
 const dropColumn = ref(null);
 const changed = ref({});

 const pick = (id) => {
  selected.value = id;
  liveEdit.selected = id;
 };

 provide(CANVAS_KEY, {
  onPage: true, // no studio panel beside it (settingsPlace)
  get sheetText() {
   return liveEdit.sheetText;
  },
  picked: computed(() => liveEdit.field),
  selected,
  chosen,
  dragging,
  hovered,
  editable,
  library,
  active,
  editor,
  crop,
  dropColumn,
  changed,
  activate: (field) => (active.value = field),
  release: (id, field) => {
   if (active.value?.id === id && active.value?.field === field) active.value = null;
  },
  edit: (id, field, value) => editLiveField(id, field, value),
  focus: ({ id }) => pick(id),
  blur: () => {},
  open: (id) => {
   if (liveEdit.builder) window.open(`${liveEdit.builder}?block=${encodeURIComponent(String(id).split('.')[0])}`, '_blank', 'noopener');
  },
  toolsFor,
  labelFor,
 });

 watch(() => props.blocks, (blocks) => takeLiveBlocks(blocks), { immediate: true });
 // The overlay lets a block go (Done, the sheet dragged away): its outline goes too.
 watch(
  () => liveEdit.selected,
  (id) => {
   if (selected.value !== id) selected.value = id;
  },
 );
 const drawn = computed(() => liveEdit.blocks ?? props.blocks);

 function onClick(event) {
  const block = event.target.closest?.('[data-block-id]');
  if (event.target.closest?.('a[href], button, [role="button"], input, select, form')) {
   if (!event.target.isContentEditable) event.preventDefault();
  }
  if (!block) return;
  const id = block.dataset.blockId;
  const at = event.target.closest?.('[data-field]');
  liveEdit.field =
   at && block.contains(at) && at.closest('[data-block-id]') === block
    ? { id, field: at.dataset.field, kind: at.classList.contains('tb-rich') || at.isContentEditable ? 'rich' : 'text', label: labelFor(byType.get(liveBlock(id)?.type), at.dataset.field) }
    : null;
  pick(id);
 }

 // ⌘Z / ⇧⌘Z (Ctrl off a Mac) when the caret isn't in a field: a field keeps
 // its own undo while it's being typed into.
 function onKey(event) {
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z' || event.target?.isContentEditable) return;
  if (['INPUT', 'TEXTAREA'].includes(event.target?.tagName)) return;
  event.preventDefault();
  if (event.shiftKey) redoLiveEdit();
  else undoLiveEdit();
 }
 onMounted(() => window.addEventListener('keydown', onKey));
 onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
 <div class="tb-live-edit" :class="{ 'is-app': liveEdit.sheetText, 'has-field': Boolean(liveEdit.field) }" data-live-edit @click.capture="onClick">
  <TbBlocks :blocks="drawn" />
 </div>
</template>

<style>
 /* In a studio's phone app (TIM-129) the page is the owner's site, not the
    builder: no block tabs, no hover outline, no Style menu (a tap's sheet
    holds all of it). A picked block keeps its outline, unless it's words
    that were picked: those carry their own. */
 .tb-live-edit.is-app .tb-frame > .tb-frame__tab,
 .tb-live-edit.is-app .tb-frame > .tb-frame__menu {
  display: none;
 }

 .tb-live-edit.is-app .tb-frame:not(.is-selected):hover,
 .tb-live-edit.is-app.has-field .tb-frame.is-selected {
  outline-color: transparent;
 }

 .tb-live-edit.is-app.has-field .tb-frame.is-selected::after {
  display: none;
 }

 /* The words picked in a studio's phone app: the edit outline's green, and
    their name above them, as the builder's canvas names a field. */
 .tb-live-edit .tb-text-picked {
  position: relative;
  border-radius: 2px;
  outline: 2px solid #4f9a72;
  outline-offset: 4px;
 }

 .tb-live-edit .tb-text-picked[data-label]::before {
  content: attr(data-label);
  position: absolute;
  bottom: calc(100% + 10px);
  left: -4px;
  border-radius: 4px;
  padding: 4px 7px;
  background: #4f9a72;
  color: #fff;
  font: 600 11px/1 system-ui, -apple-system, 'Segoe UI', sans-serif;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
 }
</style>
