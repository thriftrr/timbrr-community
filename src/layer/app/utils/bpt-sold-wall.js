// The plain parts of Bar Pool Tables' sold wall (bpt_sold_wall): each bar's
// share of the whole, the tiles a picked bar leaves, the count line and the
// line under a tile opened large. No Vue, so they can be run under node.

// Words made comparable: case, spacing and the look of a quote mark don't
// count, so a tile's group typed 7' matches the bar labelled 7′.
export function bptSwNorm(text) {
 return String(text ?? '')
  .normalize('NFKC')
  .replace(/[′’‘ʹ]/g, "'")
  .replace(/[″”“ʺ]/g, '"')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();
}

// A count as a whole number, 0 for anything that isn't one. "1,204" counts.
export function bptSwCount(value) {
 const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? '').replace(/,/g, ''));
 return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

// "1204" → "1,204".
export function bptSwWritten(n) {
 return String(bptSwCount(n)).replace(/\B(?=(\d{3})+$)/g, ',');
}

// The bars with their shares: each count over the sum of them all. `share`
// is the rounded percent that's written, `width` the bar's own (to a tenth,
// so 27.95% isn't drawn as 28). With nothing counted every share is 0.
export function bptSwBars(bars) {
 const list = (Array.isArray(bars) ? bars : []).map((bar, index) => ({ index, label: String(bar?.label ?? '').trim(), key: bptSwNorm(bar?.label), count: bptSwCount(bar?.count) }));
 const total = list.reduce((sum, bar) => sum + bar.count, 0);
 return list.map((bar) => ({ ...bar, written: bptSwWritten(bar.count), share: total ? Math.round((bar.count / total) * 100) : 0, width: total ? Math.round((bar.count / total) * 1000) / 10 : 0 }));
}

// The tiles a picked bar leaves, each with its place in the block's `tiles`
// (`picked` is a bar's label, '' for all). A pick no bar has shows them all.
export function bptSwShown(tiles, picked, bars = []) {
 const list = (Array.isArray(tiles) ? tiles : []).map((tile, index) => ({ tile, index }));
 const key = bptSwNorm(picked);
 if (!key || !bars.some((bar) => bptSwNorm(bar?.label) === key)) return list;
 return list.filter(({ tile }) => bptSwNorm(tile?.group) === key);
}

// A line with its {n}, {total} and {group} filled in. A name it doesn't know
// stays as typed.
export function bptSwFill(template, values) {
 return String(template ?? '')
  .replace(/\{(\w+)\}/g, (all, name) => (Object.hasOwn(values ?? {}, name) ? String(values[name]) : all))
  .replace(/\s+/g, ' ')
  .trim();
}

// The line over the wall: every tile, or how many of them a picked bar leaves.
export function bptSwCountLine({ all, some }, { shown, total, group }) {
 return group ? bptSwFill(some || '{n} of the {total} are {group} tables', { n: shown, total, group }) : bptSwFill(all || '{n} tables, newest first', { n: total, total, group: '' });
}

// Under a tile opened large: "Table 033024A · Listed Mar 2024 · $1,900",
// each part only when the tile has it.
export function bptSwLine(tile) {
 const number = String(tile?.number ?? '').trim();
 const meta = String(tile?.meta ?? '').trim();
 return [number ? `Table ${number}` : '', meta ? `Listed ${meta}` : ''].filter(Boolean).join(' · ');
}
