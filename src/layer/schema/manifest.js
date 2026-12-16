import { z } from 'zod';
import { CATEGORIES, CHOICE_WIDGETS, WIDGETS, WYS_TOOLS } from './define.js';
import { whenProblem, whenTerms } from '../app/utils/when.js';
import { collectionHookFlags, collectionHookList } from './collection-hooks.js';
import { SITE_LOADS, THIRD_PARTIES, cookieProblem, thirdPartiesForManifest } from './third-parties.js';

// The manifest: everything a studio needs to edit this site's blocks without
// holding any of their code. Contract: docs/manifest.md. `version` changes
// only when the shape breaks.
export const MANIFEST_VERSION = 1;

const TYPE = /^[a-z][a-z0-9_]{0,47}$/;

// hero → BlocksHero, buroak_hours → BlocksBuroakHours (Nuxt's name for
// app/components/blocks/BuroakHours.global.vue).
export function componentName(type) {
 return `Blocks${type
  .split('_')
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join('')}`;
}

// A `when` (app/utils/when.js) has to be one the studio can read, about keys
// the block has, compared to values those keys can hold: a mistyped one
// would hide a field for good. A key reads the row it's in, or the block.
function checkWhen(when, shape, root, where) {
 if (when === undefined) return;
 const problem = whenProblem(when);
 if (problem) throw new Error(`${where}: when: ${problem}`);
 for (const { key, values } of whenTerms(when)) {
  const name = key.replace(/^\^/, '');
  const from = key.startsWith('^') || !Object.hasOwn(shape, name) ? root : shape;
  if (!Object.hasOwn(from, name)) throw new Error(`${where}: when reads "${key}", which isn't in the schema`);
  // A list (checks) is asked about what it can hold.
  const outer = bare(from[name]);
  const holds = outer?.type === 'array' ? bare(outer.element) : outer;
  const allowed = holds?.type === 'enum' ? holds.options.map(String) : holds?.type === 'boolean' ? ['true', 'false'] : null;
  const stray = allowed && values.map(String).find((value) => !allowed.includes(value));
  if (stray !== undefined && stray !== null) throw new Error(`${where}: when compares "${key}" to "${stray}", which it never is`);
 }
}

// Every field, a list's row fields included, has to be in the schema: a
// mistyped key would save where the block never reads it.
function checkFields(fields, shape, where, root = shape) {
 if (!Array.isArray(fields)) throw new Error(`${where}: fields must be a list`);
 for (const field of fields) {
  if (!WIDGETS.includes(field.widget)) throw new Error(`${where}.${field.key}: unknown widget "${field.widget}"`);
  if (!Object.hasOwn(shape, field.key)) throw new Error(`${where}.${field.key}: not in the schema`);
  checkWhen(field.when, shape, root, `${where}.${field.key}`);
  for (const option of field.options ?? []) checkWhen(option.when, shape, root, `${where}.${field.key}`);
  if (field.widget === 'items') {
   const list = bare(shape[field.key]);
   const row = list?.type === 'array' ? bare(list.element) : null;
   if (row?.type !== 'object') throw new Error(`${where}.${field.key}: the schema must be a list of objects`);
   checkFields(field.subfields ?? [], row.shape, `${where}.${field.key}`, root);
  }
  if (field.widget === 'group') {
   const group = bare(shape[field.key]);
   if (group?.type !== 'object') throw new Error(`${where}.${field.key}: the schema must be an object`);
   checkFields(field.subfields ?? [], group.shape, `${where}.${field.key}`, root);
  }
  if (field.widget === 'nav') {
   const value = bare(shape[field.key]);
   const row = !field.single && value?.type === 'array' ? bare(value.element) : value;
   if (row?.type !== 'object') throw new Error(`${where}.${field.key}: the schema must be ${field.single ? 'an object' : 'a list of objects'}`);
  }
  if (CHOICE_WIDGETS.includes(field.widget) && !field.options?.length) {
   throw new Error(`${where}.${field.key}: needs options`);
  }
  // An icon the studio can't draw would be a blank tile: every choice but
  // "none" brings its paths.
  if (field.widget === 'icon' && field.options.some((option) => option.value !== '' && !option.paths?.length)) {
   throw new Error(`${where}.${field.key}: an icon option has no paths`);
  }
  // Tags are a list of words, or, with `of`, rows that hold one under that key.
  if (field.widget === 'tags') {
   const list = bare(shape[field.key]);
   const each = list?.type === 'array' ? bare(list.element) : null;
   const fits = field.of ? each?.type === 'object' && bare(each.shape[field.of])?.type === 'string' : each?.type === 'string';
   if (!fits) throw new Error(`${where}.${field.key}: the schema must list ${field.of ? `objects with a text "${field.of}"` : 'text'}`);
  }
  // A table is `tableSchema`: an object that holds its rows.
  if (field.widget === 'table') {
   const table = bare(shape[field.key]);
   if (table?.type !== 'object' || bare(table.shape.rows)?.type !== 'array') throw new Error(`${where}.${field.key}: the schema must be tableSchema`);
  }
  // A Location source is locationSourceSchema: { source, slug, before }.
  if (field.widget === 'location') {
   const value = bare(shape[field.key]);
   if (value?.type !== 'object' || !value.shape.source || !value.shape.slug) throw new Error(`${where}.${field.key}: the schema must be locationSourceSchema`);
  }
  // `blocks` holds a list of columns, each a list of blocks.
  if (field.widget === 'blocks') {
   const columns = bare(shape[field.key]);
   if (columns?.type !== 'array' || bare(columns.element)?.type !== 'array') throw new Error(`${where}.${field.key}: the schema must be a list of lists of blocks`);
  }
  if (field.format !== undefined && !(field.widget === 'text' && ['email', 'tel', 'url'].includes(field.format))) {
   throw new Error(`${where}.${field.key}: format is email, tel or url, on a text field`);
  }
 }
}

// Ways to start a block. Each one's data goes over the block's defaults,
// and the whole has to fit: a preset that didn't would add a broken block.
function checkPresets(def, where) {
 if (def.presets === undefined) return;
 if (!Array.isArray(def.presets)) throw new Error(`${where}: presets must be a list`);
 const keys = new Set();
 for (const preset of def.presets) {
  if (typeof preset?.key !== 'string' || typeof preset.label !== 'string') throw new Error(`${where}: a preset has no key or label`);
  if (keys.has(preset.key)) throw new Error(`${where}: preset "${preset.key}" is repeated`);
  keys.add(preset.key);
  if (!def.schema.safeParse({ ...def.defaults, ...preset.data }).success) throw new Error(`${where}: preset "${preset.key}" doesn't fit the schema`);
 }
}

// What a block says it can load (`loads`, docs/manifest.md § Third parties)
// has to be in the list of third parties, each with a cookie statement a
// privacy policy can use. A mistyped id would hide a service from the site's
// own "What this site collects" list.
function checkLoads(loads, where) {
 if (loads === undefined) return;
 if (!Array.isArray(loads)) throw new Error(`${where}: loads must be a list`);
 for (const id of loads) {
  const entry = THIRD_PARTIES.find((one) => one.id === id);
  if (!entry) throw new Error(`${where}: loads "${id}", which isn't in schema/third-parties.js`);
  const problem = cookieProblem(entry.cookies);
  if (problem) throw new Error(`${where}: ${id}: ${problem}`);
 }
}

// Where a block comes from, for the studio's tray: a site's own blocks are
// private; shared ones are Timbrr's base library unless a brand owns them
// (commissioned by one site, shared with every site: the community shelf).
export function tierOf(def, layer) {
 if (layer.tier === 'private') return 'private';
 return def.owner ? 'community' : 'base';
}

// Checks every definition and turns it into its manifest entry. A broken
// definition is a build error that names the block, never a quiet skip.
// `collectionHooks` are the site's defineCollectionHook files (#timbrr/collection-hooks):
// the manifest says only which kinds it has, so the studio knows whether to
// ask /__timbrr/collection-fields before its entry editor draws. `hookSources`
// (the generated module's collectionHookSources) adds `collectionHooks.list`,
// one entry per file with its description and text, for the studio's Editor hooks screen.
export function buildManifest(site, layers, definitions, collectionHooks = [], hookSources = []) {
 const seen = new Map();
 const blocks = definitions.map(({ def, layer }) => {
  const where = `block "${def?.type}" (${layer.name})`;
  if (!TYPE.test(def?.type ?? '')) throw new Error(`${where}: type must be lowercase letters, digits and _`);
  if (seen.has(def.type)) throw new Error(`${where}: type already defined by ${seen.get(def.type)}`);
  seen.set(def.type, layer.name);
  if (!CATEGORIES.includes(def.category)) throw new Error(`${where}: unknown category "${def.category}"`);
  if (!(def.schema instanceof z.ZodObject)) throw new Error(`${where}: schema must be a z.object`);
  checkFields(def.fields, def.schema.shape, where);
  for (const [key, tools] of Object.entries(def.wys ?? {})) {
   const bad = tools.find((tool) => !WYS_TOOLS.includes(tool));
   if (bad) throw new Error(`${where}: wys.${key} has unknown tool "${bad}"`);
  }
  if (def.advanced && def.retired) throw new Error(`${where}: a block can't be advanced and retired`);
  if (def.needs !== undefined && def.needs !== 'locations') throw new Error(`${where}: needs is 'locations' or nothing`);
  if (def.builtin !== undefined && def.builtin !== true) throw new Error(`${where}: builtin is true or nothing`);
  if (def.inside !== undefined && def.inside !== true && def.inside !== 'wide') throw new Error(`${where}: inside is true or 'wide'`);
  if (def.insideWithout !== undefined && (!Array.isArray(def.insideWithout) || def.insideWithout.some((key) => !def.fields.some((field) => field.key === key)))) throw new Error(`${where}: insideWithout names fields the block doesn't have`);
  if (def.inside && (def.frame || def.retired)) throw new Error(`${where}: a frame or retired block can't go inside a column`);
  if (def.has_items !== undefined && def.has_items !== true) throw new Error(`${where}: has_items is true or nothing`);
  checkPresets(def, where);
  checkLoads(def.loads, where);
  const defaults = def.schema.parse(def.defaults ?? {});
  return {
   type: def.type,
   tier: tierOf(def, layer),
   owner: def.owner ?? null,
   layer: layer.name,
   component: componentName(def.type),
   label: def.label,
   description: def.description ?? '',
   category: def.category,
   icon: def.icon ?? 'square',
   ...(def.frame === true ? { frame: true } : {}),
   ...(def.advanced === true ? { advanced: true } : {}),
   ...(def.retired === true ? { retired: true } : {}),
   ...(def.needs ? { needs: def.needs } : {}),
   ...(def.builtin === true ? { builtin: true } : {}),
   ...(def.presets?.length ? { presets: def.presets } : {}),
   ...(def.keywords?.length ? { keywords: def.keywords } : {}),
   ...(def.loads?.length ? { loads: def.loads } : {}),
   ...(def.inside ? { inside: def.inside } : {}),
   ...(def.insideWithout?.length ? { insideWithout: def.insideWithout } : {}),
   ...(def.has_items === true ? { has_items: true } : {}),
   fields: def.fields,
   defaults,
   wys: def.wys ?? {},
   schema: z.toJSONSchema(def.schema, { io: 'input', unrepresentable: 'throw' }),
  };
 });
 return { version: MANIFEST_VERSION, generatedAt: new Date().toISOString(), site, layers, widgets: WIDGETS, thirdParties: thirdPartiesForManifest(), siteLoads: SITE_LOADS, blocks, collectionHooks: { ...collectionHookFlags(collectionHooks), list: collectionHookList(hookSources) } };
}

// What wraps a field's real shape (a default, a missing value allowed);
// what's inside says what the field holds.
const WRAPPERS = new Set(['default', 'prefault', 'optional', 'nullable', 'nonoptional', 'readonly', 'catch', 'lazy']);

function bare(schema) {
 let inner = schema;
 while (WRAPPERS.has(inner?.type) && typeof inner.unwrap === 'function') inner = inner.unwrap();
 return inner;
}

// The most a text field holds, by its path in a block's data
// ('items.0.title'): its schema's max length, or null when it has none.
// The canvas stops typing there, as the studio's inspector does.
export function textLimit(schema, path) {
 let node = bare(schema);
 for (const key of String(path).split('.')) {
  if (node?.type === 'object' && Object.hasOwn(node.shape, key)) node = bare(node.shape[key]);
  else if (node?.type === 'array' && /^\d+$/.test(key)) node = bare(node.element);
  else return null;
 }
 return node?.type === 'string' ? node.maxLength : null;
}

// A parse that never throws: a value nested deeper than the parser can
// follow (a rich-text document thousands of levels down) just doesn't fit.
function tryParse(schema, value) {
 try {
  return schema.safeParse(value);
 } catch {
  return { success: false };
 }
}

// `value` with every part that doesn't fit `schema` taken out, field by
// field and row by row, so the default shows in its place; undefined when
// none of it can be kept. Rows stay where they are (one that isn't a row at
// all comes back blank), since the canvas edits a row's fields by position.
function mend(schema, value) {
 if (tryParse(schema, value).success) return value;
 const inner = bare(schema);
 let kept;
 if (inner?.type === 'object' && value && typeof value === 'object' && !Array.isArray(value)) {
  kept = Object.fromEntries(Object.entries(inner.shape).map(([key, field]) => [key, mend(field, value[key])]));
 } else if (inner?.type === 'array' && Array.isArray(value)) {
  const blank = bare(inner.element)?.type === 'object' ? {} : undefined;
  kept = value.map((row) => mend(inner.element, row) ?? blank);
 }
 return kept !== undefined && tryParse(schema, kept).success ? kept : undefined;
}

// A block's data with its defaults filled in, for rendering. A value that
// doesn't fit (an older shape, a hand edit, a field past its limit) shows
// its default, and only that value: the rest of the block stays as it is.
// Data that isn't a block's at all falls back to the block's defaults
// rather than breaking the page.
export function blockData(def, data) {
 const parsed = tryParse(def.schema, data ?? {});
 if (parsed.success) return parsed.data;
 const kept = tryParse(def.schema, mend(def.schema, data));
 return kept.success ? kept.data : def.schema.parse(def.defaults ?? {});
}
