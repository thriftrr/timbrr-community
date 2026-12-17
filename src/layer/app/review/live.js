import { watch } from 'vue';
import { askChanges, approvePage, readGate, stepPage } from './api.js';
import { registerReviewMode, review, setReviewMode, setReviewPanel, setReviewStatus } from './registry.js';
import { flushLiveEdits, liveEdit, undoLiveEdit } from '../composables/live-edit.js';
import LiveFields from './LiveFields.vue';
import LiveAsk from './LiveAsk.vue';
import LiveChanges from './LiveChanges.vue';
import { WORDS } from './words.js';
import { envName, setEnvNames } from './names.js';

// Live edit and the bar's steps on a dev or staging address (the studio's
// docs/preview-edit.md, TIM-81; Doop nWOT-3JxVy, "Live edit" and "Environments
// & rules"). The studio's gate for this page (GET /__timbrr/live/gate) says
// who is looking and what they may do:
//
// - Edit (E) for someone signed in who can change pages, at the address where
//   the working copy is changed. Anywhere higher it's "Edit on <that> ↗".
//   A guest on the password or a link never sees either.
// - The right end of the bar: how the save is going, then the page's next
//   step and its rule. No rule: the step is right there. A rule not met:
//   "Needs 1 approval", Ask someone, the step shown but off with the reason,
//   and Override for owners and the studio's admins. Someone who can approve:
//   Approve, and Request changes while the page is in review.
//
// The studio enforces all of it again; this only draws it.
//
// `startInEdit` (?edit=1, app.js) turns Edit on as soon as the gate says
// this person may edit here. `studio` is the line to the studio's phone app
// when it frames this page (app.js, TIM-129): the overlay tells it the page,
// its version and how the save is going, and saves at once when it asks.
export function setupLive({ router, currentPath, startInEdit = false, studio = null }) {
 const state = { gate: null, path: currentPath(), busy: false, note: '' };
 let registered = false;
 let started = false;

 async function refresh() {
  try {
   state.gate = await readGate(state.path);
  } catch {
   state.gate = null;
  }
  const viewer = state.gate?.viewer;
  setEnvNames(state.gate?.names);
  if (viewer && !registered) register(viewer);
  if (state.gate && liveEdit.save === 'saved') liveEdit.version = state.gate.page.version;
  if (startInEdit && !started && viewer?.canEdit && viewer.working) {
   started = true;
   setReviewMode('edit');
  }
  draw();
 }

 function register(viewer) {
  if (!viewer.canEdit) return;
  registered = true;
  if (viewer.working) {
   registerReviewMode({
    key: 'edit',
    label: WORDS.editMode,
    shortcut: WORDS.editShortcut,
    enter: () => {
     liveEdit.path = state.path;
     liveEdit.version = state.gate?.page.version ?? null;
     liveEdit.builder = viewer.builder ?? '';
     liveEdit.sheetText = Boolean(review.app);
     liveEdit.on = true;
     // In the studio's app the sheet waits for a tap; "Tap anything" says so.
     if (!review.app) setReviewPanel({ component: LiveFields, peek: true });
    },
    leave: () => {
     flushLiveEdits();
     liveEdit.on = false;
     liveEdit.selected = null;
     liveEdit.field = null;
     setReviewPanel(null);
    },
   });
  } else if (viewer.workingOrigin) {
   const env = envName(viewer.workingKind);
   registerReviewMode({
    key: 'edit-there',
    label: WORDS.editOn(env),
    enter: () => {
     window.location.assign(`${viewer.workingOrigin}${state.path}`);
    },
   });
  }
 }

 // The page's next step from this address.
 function nextStep() {
  const steps = state.gate?.steps ?? {};
  return state.gate?.viewer?.working ? (steps.staging ?? steps.production) : steps.production;
 }

 async function run(work) {
  if (state.busy) return;
  state.busy = true;
  state.note = '';
  try {
   await flushLiveEdits();
   await work();
   state.note = WORDS.stepDone;
  } catch (error) {
   state.note = error.message || WORDS.stepFailed;
  } finally {
   state.busy = false;
   await refresh();
  }
 }

 function draw() {
  drawStatus();
  tellStudio();
 }

 function drawStatus() {
  // A save that went wrong comes first: it's what's at stake.
  if (liveEdit.on && liveEdit.save === 'conflict') {
   return setReviewStatus({ text: liveEdit.problem || WORDS.conflict, tone: 'warn', actions: [{ label: WORDS.reload, run: () => window.location.reload() }] });
  }
  if (liveEdit.on && liveEdit.save === 'error') {
   return setReviewStatus({ text: liveEdit.problem || WORDS.notSaved, tone: 'warn', actions: [{ label: WORDS.retry, run: () => flushLiveEdits() }] });
  }
  const saving = liveEdit.on && (liveEdit.save === 'pending' || liveEdit.save === 'saving');
  const base = liveEdit.on ? (saving ? WORDS.saving : WORDS.savedDraft) : '';
  const gate = state.gate;
  const step = nextStep();
  if (!gate?.viewer?.signedIn || !step || saving) {
   return setReviewStatus(base ? { text: base, actions: liveEdit.undo.length ? [{ label: WORDS.undo, quiet: true, run: undoLiveEdit }] : [] } : null);
  }
  const version = step.step === 'production' && !gate.viewer.working ? (gate.page.stagingVersion ?? gate.page.version) : gate.page.version;
  const label = step.step === 'staging' ? WORDS.sendTo(envName('staging')) : WORDS.makeLive;
  // Their role must allow the step itself: write to go up to staging, publish to go live.
  const mayStep = step.step === 'staging' ? gate.viewer.canEdit : gate.viewer.canPublish;
  const go = (override = false) => run(() => stepPage(state.path, version, override));
  const actions = [];
  const words = [base, state.note].filter(Boolean);
  const short = Math.max(0, (step.needed ?? 0) - (step.have ?? 0));

  if (step.canApprove && !step.approvedByYou && short > 0) {
   words.push(gate.page.status === 'in_review' ? WORDS.asked('') : WORDS.needs(short));
   actions.push({ label: WORDS.approve, run: () => run(() => approvePage(state.path, version)) });
   if (gate.page.status === 'in_review') actions.push({ label: WORDS.requestChanges, quiet: true, run: () => setReviewPanel({ component: LiveChanges, props: { path: state.path, version, done: refresh, send: askChanges } }) });
  } else if (step.canPromote && mayStep) {
   if (short === 0 && step.needed) words.push(WORDS.approvedBy(step.have, step.needed));
   actions.push({ label, run: () => go(false) });
  } else if (short > 0) {
   words.push(WORDS.needs(short));
   if (gate.viewer.canRequest) actions.push({ label: WORDS.askSomeone, quiet: true, run: () => setReviewPanel({ component: LiveAsk, props: { path: state.path, version: gate.page.version, done: refresh } }) });
   if (mayStep) actions.push({ label, disabled: true, why: step.reason || WORDS.needs(short), run: () => {} });
   if (step.canOverride) {
    actions.push({
     label: WORDS.override,
     quiet: true,
     why: WORDS.overrideWhy,
     run: () => {
      if (window.confirm(WORDS.overrideSure)) go(true);
     },
    });
   }
  } else if (step.changesRequested) words.push(WORDS.changesAsked);
  setReviewStatus(words.length || actions.length ? { text: words.join(' · '), actions } : null);
 }

 // ── The studio's phone app (app.js) ──
 // What it draws around the page: the page and its version (it counts the
 // draft's changes and publishes that version), how the save is going, and
 // whether a sheet is up (it steps its own controls aside meanwhile).
 function tellStudio() {
  if (!studio) return;
  const gate = state.gate;
  // "Lives in: Home page · Hero" names the page the way the studio does.
  review.app.page = { path: state.path, title: gate?.page?.title ?? '' };
  studio.send('app:state', {
   path: state.path,
   page: gate?.page ? { id: gate.page.id, title: gate.page.title ?? '', version: liveEdit.version ?? gate.page.version } : null,
   save: liveEdit.save,
   problem: liveEdit.problem || '',
   editing: Boolean(review.panel),
   canEdit: Boolean(gate?.viewer?.canEdit && gate.viewer.working),
  });
 }
 if (studio) {
  studio.on('app:flush', async () => {
   await flushLiveEdits();
   tellStudio();
  });
  studio.on('app:inset', ({ bottom }) => {
   if (review.app) review.app.inset = Math.min(400, Math.max(0, Math.round(Number(bottom) || 0)));
  });
  watch(() => [liveEdit.save, liveEdit.version, liveEdit.problem, Boolean(review.panel), review.mode], tellStudio);
 }

 // Saving moves the version, and an edit after an approval needs a new one:
 // the gate is read again after each save.
 liveEdit.onSaved = () => refresh();
 watch(() => [liveEdit.on, liveEdit.save, liveEdit.problem, liveEdit.undo.length], draw);
 // Picking a block while editing brings its panel back if another was up.
 watch(
  () => liveEdit.selected,
  (id) => {
   if (!id) liveEdit.field = null;
   // In the studio's app it's the whole sheet at once, what was tapped first.
   if (id && liveEdit.on && !review.panel) setReviewPanel({ component: LiveFields, peek: !review.app });
  },
 );
 // The panel closed (Done, or dragged away on a phone): the block is let go,
 // so tapping it again opens it again.
 watch(
  () => review.panel,
  (panel) => {
   if (!panel && liveEdit.on) liveEdit.selected = null;
  },
 );
 watch(
  () => review.mode,
  (mode) => {
   if (mode !== 'edit' && review.panel?.component === LiveFields) setReviewPanel(null);
  },
 );
 router?.afterEach?.(() => {
  const next = currentPath();
  if (next === state.path) return;
  if (liveEdit.on) {
   flushLiveEdits();
   setReviewMode('view');
  }
  state.path = next;
  liveEdit.blocks = null;
  refresh();
 });
 // Leaving with something unsaved: the browser asks.
 window.addEventListener('beforeunload', (event) => {
  if (liveEdit.queue.length || liveEdit.save === 'saving') {
   flushLiveEdits();
   // The studio's app saves before it moves the frame on, and a frame can't ask.
   if (!review.app) event.preventDefault();
  }
 });
 refresh();
}
