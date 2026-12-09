import { reactive } from 'vue';

// The overlay's extension points, for what comes after comments on the same
// toolbar (the studio's TIM-81 live edit, TIM-82/83 environments and rules):
//
// - registerReviewMode({ key, label, shortcut?, enter?(), leave?() }): another
//   mode beside View and Comment. The toolbar draws it as a third choice;
//   picking it calls `enter`, leaving it `leave`. Only one mode is on at a time.
// - setReviewStatus({ text, tone?, action?: { label, run(), disabled?, why? } }):
//   the right end of the toolbar, for a gate or a save state ("Saved · draft",
//   "Needs 1 approval", "Promote to staging"). null clears it.
//
// They're on window.__review too, so a module loaded on its own can reach them.
export const review = reactive({ modes: [], status: null, mode: 'view' });

export function registerReviewMode(mode) {
 if (!mode?.key || review.modes.some((each) => each.key === mode.key)) return;
 review.modes.push({ key: mode.key, label: mode.label ?? mode.key, shortcut: mode.shortcut ?? '', enter: mode.enter, leave: mode.leave });
}

export function setReviewStatus(status) {
 review.status = status ?? null;
}

export function setReviewMode(key) {
 if (review.mode === key) return;
 review.modes.find((each) => each.key === review.mode)?.leave?.();
 review.mode = key;
 review.modes.find((each) => each.key === key)?.enter?.();
}
