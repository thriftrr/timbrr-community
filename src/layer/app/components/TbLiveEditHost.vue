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
 import { labelFor, toolsFor } from '../utils/canvas-fields.js';
 import { editLiveField, liveEdit, redoLiveEdit, takeLiveBlocks, undoLiveEdit } from '../composables/live-edit.js';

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
 const drawn = computed(() => liveEdit.blocks ?? props.blocks);

 function onClick(event) {
  const block = event.target.closest?.('[data-block-id]');
  if (event.target.closest?.('a[href], button, [role="button"], input, select, form')) {
   if (!event.target.isContentEditable) event.preventDefault();
  }
  if (block) pick(block.dataset.blockId);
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
 <div class="tb-live-edit" data-live-edit @click.capture="onClick">
  <TbBlocks :blocks="drawn" />
 </div>
</template>
