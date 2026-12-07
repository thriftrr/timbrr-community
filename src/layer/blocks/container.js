import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { SECTION_BLOCKS } from '../app/utils/split.js';

// A Section (the studio's FB-217): a holding ground for any number of
// ordinary blocks, at the page's full width. What's set on the Section (its
// look, Members only, Show from and until) goes for every block in it, so a
// part of the page for members is locked once. Its blocks are kept the way a
// Split keeps a column (docs/sub-blocks.md): `columns`, with exactly one list,
// each child { id, type, data }, ids unique across the page. Not `section`:
// that's the retired band, which the studio still converts away.
const child = z.object({
 id: z.string().max(64),
 type: z.string().max(48),
 data: z.record(z.string(), z.unknown()).default({}),
});

export default defineBlock({
 type: 'container',
 label: 'Section',
 description: 'Holds blocks, so they can be set together',
 category: 'layout',
 icon: 'layers',
 keywords: ['section', 'container', 'group', 'wrapper', 'members', 'members only', 'hold blocks'],
 schema: z.object({
  name: z.string().max(60).default(''),
  columns: z.array(z.array(child).max(SECTION_BLOCKS)).length(1).default([[]]),
 }),
 fields: [
  { key: 'name', label: 'Name', widget: 'text', placeholder: "Members' corner", help: 'Only you see it, in the studio, on the Section’s tag.' },
  { key: 'columns', label: 'Blocks inside', widget: 'blocks' },
 ],
 defaults: { name: '', columns: [[]] },
});
