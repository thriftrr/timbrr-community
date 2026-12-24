import { shallowRef } from 'vue';

// The header and footer schemas (schema/frames.js, which brings zod), loaded
// only where a header or footer isn't already filled by the site's server:
// the canvas, live edit, a draft (docs/serving.md, "Less script up front").
// Once loaded they stay, so later reads are synchronous.
const loaded = shallowRef(null);
let loading = null;

export const frameParsers = () => loaded.value;

export function loadFrameParsers() {
 loading ??= import('../../schema/frames.js').then((module) => (loaded.value = module));
 return loading;
}
