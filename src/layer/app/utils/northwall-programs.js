// The plain parts of North Wall's programs (northwall_program_index and
// northwall_program_schedule): an entry of the `programs` collection read into
// what the blocks draw, the ages line, which sessions are still to come and
// the "next session" line. No Vue, so scripts/check-northwall-programs.mjs can
// check them.
//
// The fields are the collection's own keys (studio: Collections › Programs):
// featured_image, summary, audience (a sorting dimension: Kids, Teens,
// Adults), ages_from, ages_to, when, price_line, is_deal, sessions (rows of
// name, starts, ends, detail), prices (rows of label, amount, note),
// cta_label, cta_link, partner (name, link) and sort. A field an entry leaves
// empty draws nothing.

// The fields each block draws. A list that names none gets each entry's
// first three fields only (the studio's shownEntries), so every block asks
// for its own, up to the studio's twelve.
export const NW_INDEX_FIELDS = ['featured_image', 'summary', 'audience', 'ages_from', 'ages_to', 'when', 'price_line', 'is_deal', 'sessions', 'sort'];
export const NW_SHEET_FIELDS = ['body', 'price_line', 'prices', 'audience', 'ages_from', 'ages_to', 'when', 'sessions', 'partner', 'cta_label', 'cta_link'];
export const NW_SCHEDULE_FIELDS = ['when', 'sessions', 'prices', 'partner', 'cta_label', 'cta_link'];

// A block's `source` asking for those fields (and keeping any it names itself, up to twelve).
export function nwSource(source, keys) {
 const s = source && typeof source === 'object' ? source : {};
 return { ...s, show: [...new Set([...keys, ...(Array.isArray(s.show) ? s.show : [])])].slice(0, 12) };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const fieldOf = (entry, key) => (entry?.fields ?? []).find((field) => field.key === key);
const textOf = (entry, key) => String(fieldOf(entry, key)?.text ?? '').trim();
const numberOf = (entry, key) => {
 const value = fieldOf(entry, key)?.value;
 const n = typeof value === 'number' ? value : Number.parseFloat(value);
 return Number.isFinite(n) ? n : null;
};

// A date field's value ("2027-01-11", or an ISO date-time) as a day, or null.
export function nwDay(value) {
 const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
 return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

// "Jan 11"; with `year`, "Jan 11, 2027".
export function nwShortDate(day, { year = false } = {}) {
 const d = nwDay(day);
 if (!d) return '';
 const [y, m, dd] = d.split('-').map(Number);
 return `${MONTHS[m - 1]} ${dd}${year ? `, ${y}` : ''}`;
}

// "Ages 7–12", "Ages 14+", "Up to age 6", or '' when neither is set.
export function nwAges(from, to) {
 const a = Number.isFinite(from) ? from : null;
 const b = Number.isFinite(to) ? to : null;
 if (a !== null && b !== null) return a === b ? `Age ${a}` : `Ages ${Math.min(a, b)}–${Math.max(a, b)}`;
 if (a !== null) return `Ages ${a}+`;
 if (b !== null) return `Up to age ${b}`;
 return '';
}

// Rows of a repeater as { key: text } objects.
function rowsOf(entry, key) {
 const field = fieldOf(entry, key);
 if (Array.isArray(field?.rows)) return field.rows.map((row) => Object.fromEntries(row.map((cell) => [cell.key, cell.kind === 'date' ? (nwDay(cell.value) ?? '') : String(cell.text ?? cell.value ?? '').trim()])));
 // Typed straight in (a stand-in, or an older shape): an array of objects.
 if (Array.isArray(field?.value)) return field.value.map((row) => Object.fromEntries(Object.entries(row ?? {}).map(([k, v]) => [k, String(v ?? '').trim()])));
 return [];
}

// The sessions that haven't ended by `today` ("2026-12-04"), soonest first.
// A session with no dates is kept (it's "based on demand"), after the dated ones.
export function nwUpcoming(sessions, today) {
 const keep = sessions.filter((session) => {
  const end = nwDay(session.ends) ?? nwDay(session.starts);
  return !end || end >= today;
 });
 return keep
  .map((session, index) => ({ session, index }))
  .sort((a, b) => (nwDay(a.session.starts) ?? '9999').localeCompare(nwDay(b.session.starts) ?? '9999') || a.index - b.index)
  .map(({ session }) => session);
}

// The line under "when": the next session, the one running, or, when every
// session has ended, that new dates are coming. '' for a program with no sessions.
export function nwNextLine(sessions, today) {
 if (!sessions.length) return '';
 const upcoming = nwUpcoming(sessions, today).filter((session) => nwDay(session.starts) || nwDay(session.ends));
 if (!upcoming.length) return sessions.some((session) => nwDay(session.starts) || nwDay(session.ends)) ? 'New dates coming soon' : '';
 const next = upcoming[0];
 const name = next.name || 'Next session';
 const starts = nwDay(next.starts);
 if (starts && starts > today) return `${name} starts ${nwShortDate(starts)}`;
 const ends = nwDay(next.ends);
 return ends ? `${name} runs to ${nwShortDate(ends)}` : '';
}

// Today in the gym's time zone, as "2026-12-04".
export function nwToday(timeZone = 'America/Chicago', now = new Date()) {
 try {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
 } catch {
  return now.toISOString().slice(0, 10);
 }
}

// One entry read into what the blocks draw.
export function nwProgram(entry, today) {
 const picture = fieldOf(entry, 'featured_image')?.value ?? (entry?.fields ?? []).find((field) => field.kind === 'image')?.value ?? null;
 const audience = fieldOf(entry, 'audience');
 const sessions = rowsOf(entry, 'sessions');
 const partner = fieldOf(entry, 'partner');
 const partnerOf = (key) => String(partner?.fields?.find((field) => field.key === key)?.text ?? partner?.value?.[key] ?? '').trim();
 const deal = fieldOf(entry, 'is_deal');
 return {
  id: entry?.id ?? '',
  title: String(entry?.title ?? '').trim(),
  path: entry?.path ?? '',
  image: picture?.src ? picture : null,
  pitch: textOf(entry, 'summary'),
  ages: nwAges(numberOf(entry, 'ages_from'), numberOf(entry, 'ages_to')),
  when: textOf(entry, 'when'),
  price: textOf(entry, 'price_line'),
  deal: deal?.value === true || deal?.value === 'true',
  // Audience values by slug ("kids"), with their names.
  audience: (Array.isArray(audience?.value) ? audience.value : []).map((value) => (typeof value === 'object' ? { slug: value.slug ?? '', name: value.name ?? '' } : { slug: String(value), name: String(value) })).filter((value) => value.slug),
  next: nwNextLine(sessions, today),
  sessions: nwUpcoming(sessions, today),
  prices: rowsOf(entry, 'prices').filter((row) => row.label || row.amount),
  cta: { label: textOf(entry, 'cta_label'), href: textOf(entry, 'cta_link') },
  partner: { name: partnerOf('name'), href: partnerOf('link') },
  sort: numberOf(entry, 'sort'),
  // The entry's own blocks (its Page builder field, `body`), for the sheet.
  story: (Array.isArray(fieldOf(entry, 'body')?.value) ? fieldOf(entry, 'body').value : []).filter((block) => block && typeof block === 'object' && typeof block.type === 'string' && block.hidden !== true),
  // The audience names, for a "Who" line when there are no ages: "Teens & adults".
  who: nwWho((Array.isArray(audience?.value) ? audience.value : []).map((value) => (typeof value === 'object' ? value.name : String(value))).filter(Boolean)),
 };
}

// The audience chips: every value any program has, in the order first seen
// across `order` (the dimension's own order when given), each with a count.
export function nwAudiences(programs, order = []) {
 const seen = new Map();
 for (const program of programs) for (const value of program.audience) seen.set(value.slug, { slug: value.slug, name: value.name, count: (seen.get(value.slug)?.count ?? 0) + 1 });
 const rank = (slug) => {
  const at = order.indexOf(slug);
  return at === -1 ? order.length : at;
 };
 return [...seen.values()].sort((a, b) => rank(a.slug) - rank(b.slug));
}

// The programs a visitor's pick leaves (`who` is an audience slug, '' for all),
// in the collection's Order, then by title.
export function nwPicked(programs, who) {
 const list = who ? programs.filter((program) => program.audience.some((value) => value.slug === who)) : programs;
 return [...list].sort((a, b) => (a.sort ?? 1e9) - (b.sort ?? 1e9) || a.title.localeCompare(b.title));
}

// Whether two lines say the same, whatever their spaces, dashes and dots.
export function nwSameWords(a, b) {
 const norm = (text) => String(text ?? '').toLowerCase().replace(/[\s·.,–—-]+/g, '');
 return norm(a) !== '' && norm(a) === norm(b);
}

// A "when" line cut at its " · " joins, so a time range never breaks inside.
export function nwWhenParts(text) {
 return String(text ?? '').split(/\s+·\s+/).filter(Boolean);
}

// Audience names as one line: "Kids", "Teens & adults", "Kids, teens & adults".
export function nwWho(names) {
 const list = names.map((name, i) => (i ? String(name).toLowerCase() : String(name)));
 if (list.length < 2) return list[0] ?? '';
 return `${list.slice(0, -1).join(', ')} & ${list.at(-1)}`;
}
