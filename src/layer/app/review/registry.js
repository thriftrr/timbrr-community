import { markRaw, reactive } from 'vue';

// The overlay's extension points, for what comes after comments on the same
// toolbar (the studio's TIM-81 live edit, TIM-82/83 environments and rules):
//
// - registerReviewMode({ key, label, shortcut?, enter?(), leave?() }): another
//   mode beside View and Comment. The toolbar draws it as a third choice;
//   picking it calls `enter`, leaving it `leave`. Only one mode is on at a time.
// - setReviewStatus({ text, tone?, action?, actions? }): the right end of the
//   toolbar, for a gate or a save state ("Saved · draft", "Needs 1 approval",
//   "Send to Preview"). An action is { label, run(), disabled?, why?,
//   quiet? }; `actions` holds several (`action`, one, still works). null clears it.
// - setReviewPanel({ component, props?, peek? }): one panel over the page,
//   above the toolbar (a sheet on a phone), drawn inside the overlay's shadow
//   root: live edit's block fields, Ask someone, Request changes. With
//   `peek`, a phone's sheet opens showing only its head (the component gets
//   `peek` and emits `expand`), so the page under it stays free. null
//   closes it.
//
// They're on window.__review too, so a module loaded on its own can reach them.
//
// `app` is set when a studio's phone app frames this address with ?app=1
// (app.js, TIM-129): the studio draws the draft count, Publish and its tab
// bar around the page, so the overlay draws only the editing, no bar and no
// pins. `app.inset` is how much of the frame's foot the studio covers.
export const review = reactive({ modes: [], status: null, mode: 'view', panel: null, app: null });

export function registerReviewMode(mode) {
 if (!mode?.key || review.modes.some((each) => each.key === mode.key)) return;
 review.modes.push({ key: mode.key, label: mode.label ?? mode.key, shortcut: mode.shortcut ?? '', enter: mode.enter, leave: mode.leave });
}

export function setReviewStatus(status) {
 review.status = status ?? null;
}

export function setReviewPanel(panel) {
 review.panel = panel?.component ? { component: markRaw(panel.component), props: panel.props ?? {}, peek: Boolean(panel.peek) } : null;
}

export function setReviewMode(key) {
 if (review.mode === key) return;
 review.modes.find((each) => each.key === review.mode)?.leave?.();
 review.mode = key;
 review.modes.find((each) => each.key === key)?.enter?.();
}
