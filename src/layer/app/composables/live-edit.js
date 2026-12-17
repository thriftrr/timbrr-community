import { reactive, toRaw } from 'vue';
import { findBlockDeep } from '../utils/split.js';
import { valueAt } from '../utils/timbrr.js';

// Live edit on a dev or staging address (the studio's docs/preview-edit.md,
// TIM-81): Edit on the preview bar, then type on the page itself. The page's
// own blocks become editable in place, exactly as on the builder's canvas
// (TbText, TbRich, the block tabs), with this page as their host instead of
// the studio: each change lands in the copy drawn here at once, and goes to
// the studio as a field edit 0.8 seconds after the last one, through
// /__timbrr/live/edits (server/utils/live.js) with the visitor's own pass.
// The studio checks it all again: who they are, their role, the version.
//
// One shared state, read by the page (TbLiveEditHost) and the overlay
// (review/live.js), which owns the mode and the bar. Off everywhere but a
// dev or staging address, and off there until someone picks Edit.
export const liveEdit = reactive({
 on: false, // Edit is the bar's mode
 path: '/', // the page being edited
 version: null, // its working copy's version, as the studio last said
 blocks: null, // the page's blocks as drawn here, edits applied
 selected: null, // the block picked on the page
 field: null, // in a studio's phone app, what in it was tapped: { id, field, kind: 'text' | 'rich', label }
 sheetText: false, // in a studio's phone app, plain words are typed in the sheet, not on the page
 queue: [], // edits waiting to go: [{ id, field, value }]
 save: 'saved', // saved | pending | saving | error | conflict
 problem: '',
 undo: [], // [{ id, field, before, after }]
 redo: [],
 builder: '', // the page in the studio's builder, for Open in builder
 onSaved: null, // the overlay's hook, (answer) => void
});

const SAVE_AFTER_MS = 800;
const HISTORY_MOST = 100;
let timer = 0;

// The block drawn here by its id (a Split's or Section's column too).
export function liveBlock(id) {
 return liveEdit.blocks ? findBlockDeep(liveEdit.blocks, id) : null;
}

// Take the page as the studio last sent it, unless something typed here is
// still on its way: then what's here is newer.
export function takeLiveBlocks(blocks) {
 if (liveEdit.queue.length || liveEdit.save === 'saving' || liveEdit.save === 'pending') return;
 liveEdit.blocks = structuredClone(toRaw(blocks ?? []));
}

function put(id, field, value) {
 const block = liveBlock(id);
 if (!block || String(id).includes('.')) return false;
 const keys = String(field).split('.');
 block.data ??= {};
 let target = block.data;
 for (const key of keys.slice(0, -1)) {
  if (target[key] == null || typeof target[key] !== 'object') return false;
  target = target[key];
 }
 target[keys.at(-1)] = value;
 return true;
}

function queue(id, field, value) {
 const at = liveEdit.queue.findIndex((each) => each.id === id && each.field === field);
 if (at >= 0) liveEdit.queue.splice(at, 1);
 liveEdit.queue.push({ id, field, value: structuredClone(toRaw(value)) });
 if (liveEdit.save !== 'conflict') liveEdit.save = 'pending';
 clearTimeout(timer);
 timer = setTimeout(flushLiveEdits, SAVE_AFTER_MS);
}

// One field changed on the page: text, a rich-text document, a picture's
// crop, or a field from the panel. Drawn at once, saved shortly.
export function editLiveField(id, field, value, { history = true } = {}) {
 if (liveEdit.save === 'conflict') return;
 const before = valueAt(liveBlock(id)?.data, field);
 if (JSON.stringify(before) === JSON.stringify(value)) return;
 if (!put(id, field, value)) return;
 if (history) {
  liveEdit.undo.push({ id, field, before: structuredClone(toRaw(before ?? '')), after: structuredClone(toRaw(value)) });
  if (liveEdit.undo.length > HISTORY_MOST) liveEdit.undo.shift();
  liveEdit.redo = [];
 }
 queue(id, field, value);
}

export function undoLiveEdit() {
 const step = liveEdit.undo.pop();
 if (!step) return;
 liveEdit.redo.push(step);
 editLiveField(step.id, step.field, step.before, { history: false });
}

export function redoLiveEdit() {
 const step = liveEdit.redo.pop();
 if (!step) return;
 liveEdit.undo.push(step);
 editLiveField(step.id, step.field, step.after, { history: false });
}

// Send what's waiting. A 409 stops saving here until a reload: someone else
// changed the page, and typing on would only lose one or the other.
export async function flushLiveEdits() {
 clearTimeout(timer);
 if (!liveEdit.queue.length || liveEdit.save === 'saving' || liveEdit.save === 'conflict' || !liveEdit.version) return;
 const edits = liveEdit.queue.splice(0);
 liveEdit.save = 'saving';
 try {
  const res = await fetch('/__timbrr/live/edits', {
   method: 'POST',
   credentials: 'same-origin',
   headers: { accept: 'application/json', 'content-type': 'application/json' },
   body: JSON.stringify({ path: liveEdit.path, version: liveEdit.version, edits }),
  });
  const answer = await res.json().catch(() => ({}));
  if (res.status === 409) {
   liveEdit.save = 'conflict';
   liveEdit.problem = answer?.message ?? '';
   return;
  }
  if (!res.ok) {
   liveEdit.queue.unshift(...edits.filter((edit) => !liveEdit.queue.some((each) => each.id === edit.id && each.field === edit.field)));
   liveEdit.save = 'error';
   liveEdit.problem = typeof answer?.message === 'string' ? answer.message : '';
   return;
  }
  liveEdit.version = answer.version;
  liveEdit.problem = '';
  liveEdit.save = liveEdit.queue.length ? 'pending' : 'saved';
  liveEdit.onSaved?.(answer);
  if (liveEdit.queue.length) flushLiveEdits();
 } catch {
  liveEdit.queue.unshift(...edits);
  liveEdit.save = 'error';
  liveEdit.problem = '';
 }
}
