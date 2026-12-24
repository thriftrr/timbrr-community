import { definitions } from '#timbrr/blocks';
import { blockData } from '../../schema/render.js';
import { checkOwnBlock, ownBlockDef } from '../../schema/own-block.js';
import { footerData, footerFromSite, headerData, headerFromSite } from '../../schema/frames.js';

// A published page's blocks with their data filled in here, on the site's
// server, the way the renderer would fill it (blockData), each marked
// `filled` (docs/serving.md, "Less script up front"). The live site's script
// then draws them as they come, with no block definitions or schema library
// in it at all. Blocks inside blocks (a section's, a column's, the header's
// and footer's) are filled too. A site's own blocks are checked here as
// TbBlocks would check them, and only the ones that pass are sent on.
// Never for a dev or staging address: live edit writes data back, and must
// write what the owner set, not the defaults.
const byType = new Map(definitions.map(({ def }) => [def.type, def]));
const MAX_DEPTH = 40;

export function liveBlocks(data) {
 const page = data?.page;
 if (!page || typeof page !== 'object') return data;
 const own = new Map();
 const ownBlocks = {};
 for (const [type, doc] of Object.entries(page.ownBlocks && typeof page.ownBlocks === 'object' ? page.ownBlocks : {})) {
  const checked = checkOwnBlock(doc, { pro: true });
  if (checked.ok && checked.doc.type === type) {
   own.set(type, ownBlockDef(checked.doc));
   ownBlocks[type] = checked.doc;
  }
 }
 const defOf = (type) => byType.get(type) ?? own.get(type) ?? null;
 const filled = walk({ ...page, ownBlocks: undefined }, defOf, 0);
 if (filled.frame && typeof filled.frame === 'object') filled.frame = fillFrame(filled.frame, data.site);
 return { ...data, page: { ...filled, ...(page.ownBlocks ? { ownBlocks } : {}) } };
}

// The header and footer as TbSiteHeader and TbSiteFooter draw them, marked
// `filled`: `false` stays false (none); anything else is the Library's
// frame, or the site's own menu when there's none. The site as the page's
// composable hands it over (composables/page.js): only its menu.
function fillFrame(frame, site) {
 const own = { nav: Array.isArray(site?.nav) ? site.nav : [] };
 const fill = (value, data, fromSite) => (value === false ? false : { ...data(value && typeof value === 'object' ? value : fromSite(own)), filled: true });
 return { ...frame, header: fill(frame.header, headerData, headerFromSite), footer: fill(frame.footer, footerData, footerFromSite) };
}

const isBlock = (value) => value && typeof value === 'object' && !Array.isArray(value) && typeof value.type === 'string' && typeof value.id === 'string' && 'data' in value;

function walk(value, defOf, depth) {
 if (depth > MAX_DEPTH || !value || typeof value !== 'object') return value;
 if (Array.isArray(value)) return value.map((item) => (isBlock(item) ? fill(item, defOf, depth) : walk(item, defOf, depth + 1)));
 const out = {};
 for (const [key, item] of Object.entries(value)) {
  if (item === undefined) continue;
  out[key] = walk(item, defOf, depth + 1);
 }
 return out;
}

function fill(block, defOf, depth) {
 const def = defOf(block.type);
 if (!def) return block; // unknown here: the renderer says so, as it would
 return { ...block, data: walk(blockData(def, block.data), defOf, depth + 1), filled: true };
}
