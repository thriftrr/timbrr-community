// MILK (LUCI): a milk_* block's entries from one of the site's collections
// (app/utils/milk-collections.js has the keys and what they become).
//
// `source` is the block's `collection` field (a getter: null or no
// collection asks for nothing). The studio sends at most twelve fields of an
// entry per list, so the site asks a second time for the rest and the two
// answers are joined by entry; the canvas has the studio's list (the first
// twelve, in the block's `source.show`) and draws with those.
export async function useMilkEntries(source, keys, { field = 'source' } = {}) {
 const canvas = useCanvas();
 const sent = useTimbrrCollections();
 const first = keys.slice(0, 12);
 const rest = keys.slice(12, 24);
 const ask = (show) => () => {
  const kept = toValue(source);
  return kept?.collection ? { ...kept, show } : {};
 };
 // Both asked before either is awaited: a composable can't run after an
 // await outside the component's own setup (Nuxt's context is gone by then).
 const [main, more] = await Promise.all([useEntries(ask(first), { field }), rest.length && !canvas && !sent.value ? useEntries(ask(rest), { field: `${field}-more` }) : null]);
 const entries = computed(() => {
  const list = main.entries.value ?? [];
  if (!more) return list;
  const extra = new Map((more.entries.value ?? []).map((entry) => [entry.id, entry.fields ?? []]));
  return list.map((entry) => (extra.has(entry.id) ? { ...entry, fields: [...(entry.fields ?? []), ...extra.get(entry.id).filter((one) => !(entry.fields ?? []).some((had) => had.key === one.key))] } : entry));
 });
 return { entries, standIn: main.standIn, pending: main.pending, total: main.total };
}

// The block's words drawn from a collection can't be typed into on the
// canvas (they'd land in the block's own typed copy, unseen): with `on`, the
// block's children get a canvas that isn't editable. The block's own fields
// stay editable in the inspector.
export function useMilkReadOnly(on) {
 const canvas = useCanvas();
 if (!canvas) return;
 provide(CANVAS_KEY, { ...canvas, editable: computed(() => (toValue(on) ? false : Boolean(canvas.editable?.value))) });
}
