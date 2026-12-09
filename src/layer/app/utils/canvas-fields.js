// A field's formatting tools and its name, from its block's definition: the
// builder's canvas (pages/__timbrr/canvas.vue) and live edit on a dev or
// staging address (composables/live-edit.js) both ask.
import { WYS_TOOLS } from '#timbrr/define';
const DEFAULT_TOOLS = ['bold', 'italic'];

// A rich field's tools: the block's `wys` for its path (an item's field
// as 'items.*.body'), or bold and italic when it doesn't say.
export function toolsFor(def, path) {
 const wys = def?.wys ?? {};
 const pattern = String(path).replace(/\.\d+(?=\.|$)/g, '.*');
 const tools = wys[path] ?? wys[pattern] ?? DEFAULT_TOOLS;
 return WYS_TOOLS.filter((tool) => tools.includes(tool));
}

// A field's name for the studio: 'Description', or for a field in a list
// the row and the field, 'Cards 2 · Title'.
export function labelFor(def, path) {
 const keys = String(path).split('.');
 const parts = [];
 let fields = def?.fields ?? [];
 for (let i = 0; i < keys.length; i += 1) {
  const field = fields.find((entry) => entry.key === keys[i]);
  if (!field) break;
  if (field.widget === 'items' && /^\d+$/.test(keys[i + 1] ?? '')) {
   parts.push(`${field.label} ${Number(keys[i + 1]) + 1}`);
   i += 1;
  } else parts.push(field.label);
  fields = field.subfields ?? [];
 }
 return parts.join(' · ') || keys.at(-1);
}

