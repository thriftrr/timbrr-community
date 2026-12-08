// The plain parts of North Wall's events (northwall_events): Rock Gym Pro's
// public iCal feed read into what the block draws. No Vue, so
// scripts/check-northwall-events.mjs can check them, and the server route
// (server/routes/__timbrr/rgp-events.js) uses the same reader.
//
// The feed is what Rock Gym Pro's calendar widget shows: every session of a
// class as its own event ("Winter Teen Club 3/8"), and the days the gym is
// shut ("GYM CLOSED!"). The block folds each class's sessions into one row
// (its name without the "3/8"), pulls the closed days out into a strip, and
// reads the ages ("For Ages 13-17") and the class's own words out of the
// description. Times are the gym's (the site's time zone).

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const GUID = /^[a-f0-9]{32}$/;

// The calendar's id (32 hex characters) from whatever was pasted: the
// widget's address (…?widget_guid=…), its iCal link (/ical/public/…), the
// whole embed code, or the id itself. Only Rock Gym Pro addresses count.
export function nwRgpCalendar(text) {
 const s = String(text ?? '').trim();
 if (GUID.test(s.toLowerCase())) return s.toLowerCase();
 const hosts = s.match(/https:\/\/app\.rockgympro\.com\/[^\s"'<>]*/gi) ?? [];
 for (const address of hosts) {
  const m = /[?&](?:amp;)?widget_guid=([a-f0-9]{32})(?![a-f0-9])/i.exec(address) ?? /\/ical\/public\/([a-f0-9]{32})(?![a-f0-9])/i.exec(address);
  if (m) return m[1].toLowerCase();
 }
 return '';
}

export const nwIcalAddress = (calendar) => (GUID.test(calendar) ? `https://app.rockgympro.com/ical/public/${calendar}` : '');
// What a calendar app subscribes to (Apple Calendar, Outlook), and Google's "add by URL".
export const nwWebcal = (calendar) => nwIcalAddress(calendar).replace(/^https:/, 'webcal:');
export const nwGoogleAdd = (calendar) => (GUID.test(calendar) ? `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(nwWebcal(calendar))}` : '');

// Entities, as the feed double-encodes them ("&amp;nbsp;", "&amp;#39;").
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
function decode(text) {
 let s = String(text ?? '');
 for (let i = 0; i < 3 && /&(#\d+|#x[\da-f]+|[a-z]+);/i.test(s); i++) {
  s = s.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (all, code) => {
   if (code[0] === '#') {
    const n = code[1] === 'x' || code[1] === 'X' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
   }
   return NAMED[code.toLowerCase()] ?? all;
  });
 }
 return s;
}

// iCal text values: \n, \, and \; escapes.
const unescapeText = (v) => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

// A DTSTART/DTEND as an instant (ms), or for a date-only value the day.
// A time with no Z and no TZID is read as the gym's own time.
function readTime(params, value, timeZone) {
 const v = String(value ?? '').trim();
 let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
 if (m || /VALUE=DATE(?!-)/i.test(params)) {
  m ??= /^(\d{4})(\d{2})(\d{2})/.exec(v);
  return m ? { day: `${m[1]}-${m[2]}-${m[3]}` } : null;
 }
 m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
 if (!m) return null;
 const [, y, mo, d, h, mi, s, z] = m;
 const utc = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
 if (z) return { at: utc };
 const tz = /TZID=([^;:]+)/i.exec(params)?.[1] || timeZone;
 return { at: utc - offsetAt(tz, utc) };
}

// How far a time zone is ahead of UTC at about that instant, in ms.
function offsetAt(timeZone, utc) {
 try {
  const parts = Object.fromEntries(
   new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(new Date(utc))
    .map((p) => [p.type, p.value]),
  );
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second) - utc;
 } catch {
  return 0;
 }
}

// Every VEVENT in an iCal file: { uid, start, end, allDay, summary, description, url }.
// start/end are ms for timed events, 'YYYY-MM-DD' for all-day ones.
export function nwParseIcal(text, timeZone = 'America/Chicago') {
 const lines = String(text ?? '')
  .replace(/\r\n?/g, '\n')
  .replace(/\n[ \t]/g, '')
  .split('\n');
 const events = [];
 let one = null;
 for (const line of lines) {
  if (line === 'BEGIN:VEVENT') one = {};
  else if (line === 'END:VEVENT') {
   if (one?.start && one.summary) events.push(one);
   one = null;
  } else if (one) {
   const m = /^([A-Z][A-Z0-9-]*)((?:;[^:]*)?):(.*)$/.exec(line);
   if (!m) continue;
   const [, key, params, value] = m;
   if (key === 'DTSTART' || key === 'DTEND') {
    const t = readTime(params, value, timeZone);
    if (!t) continue;
    if (t.day) one.allDay = true;
    one[key === 'DTSTART' ? 'start' : 'end'] = t.day ?? t.at;
   } else if (key === 'SUMMARY') one.summary = decode(unescapeText(value)).replace(/\s+/g, ' ').trim().slice(0, 160);
   else if (key === 'DESCRIPTION') one.description = unescapeText(value).slice(0, 4000);
   else if (key === 'URL') one.url = decode(value.trim());
   else if (key === 'UID') one.uid = value.trim().slice(0, 200);
  }
 }
 return events;
}

// ── Reading one event ─────────────────────────────────────────────────────

// "Winter Teen Club 3/8" → "Winter Teen Club".
export const nwSeriesName = (summary) =>
 String(summary ?? '')
  .replace(/\s*\(?\b\d{1,2}\s*(?:\/|of)\s*\d{1,2}\)?\s*$/i, '')
  .trim();

// "GYM CLOSED!", "Closed for Christmas", "Gym closed early": the gym shut, not
// a class that mentions the word ("Closed-door comp" or "Doors closed at 9" aren't).
export const nwIsClosure = (summary) => /^\W*(?:the\s+)?(?:gym\s+(?:is\s+)?)?closed\b(?!-)/i.test(String(summary ?? '').trim());

// The description as plain text: tags out, entities read, spaces tidied.
export function nwPlain(html) {
 return decode(
  String(html ?? '')
   .replace(/<\s*br\s*\/?>/gi, '\n')
   .replace(/<\/(p|div|li)>/gi, '\n')
   .replace(/<[^>]*>/g, ''),
 )
  .replace(/[ \t ]+/g, ' ')
  .replace(/\s*\n\s*/g, '\n')
  .trim();
}

// "Ages 13–17", "Ages 14+", or '' from the description's "For Ages 13-17".
export function nwEventAges(text) {
 const s = nwPlain(text);
 let m = /\bages?\s*(\d{1,2})\s*(?:-|–|—|to)\s*(\d{1,2})(?!\d)/i.exec(s);
 if (m) return `Ages ${Math.min(+m[1], +m[2])}–${Math.max(+m[1], +m[2])}`;
 m = /\bages?\s*(\d{1,2})\s*(?:\+|and up|and older)/i.exec(s);
 return m ? `Ages ${m[1]}+` : '';
}

// The class's own words: the description up to where its facts start
// ("For Ages", the weekday times, "Session dates"), which the block draws
// itself. Whole sentences only, at most `max` characters.
export function nwEventStory(text, max = 420) {
 let s = nwPlain(text).replace(/\n+/g, ' ');
 const cut = s.search(/\bfor ages?\b|\bages?\s*\d|\bsession dates?\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?['’]?s?\s+from\b|\*\*/i);
 if (cut > 0) s = s.slice(0, cut);
 s = s.replace(/\ba(?=\s+\d+-week\b)/gi, 'an').replace(/\s+/g, ' ').trim();
 if (s.length > max) s = s.slice(0, max).replace(/\s+\S*$/, '');
 const end = Math.max(s.lastIndexOf('. '), s.endsWith('.') ? s.length - 1 : -1, s.lastIndexOf('! '), s.lastIndexOf('? '));
 return end > 0 ? s.slice(0, end + 1).trim() : s;
}

// ── Time, in the gym's zone ───────────────────────────────────────────────

function local(at, timeZone) {
 try {
  const p = Object.fromEntries(
   new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short' })
    .formatToParts(new Date(at))
    .map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, dow: DAYS.indexOf(p.weekday) };
 } catch {
  const d = new Date(at);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), dow: d.getUTCDay() };
 }
}

const pad = (n) => String(n).padStart(2, '0');
const dayOf = (t) => `${t.y}-${pad(t.m)}-${pad(t.d)}`;
function dayParts(day) {
 const [y, m, d] = day.split('-').map(Number);
 return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

// "4:30" / "6" and its half of the day.
const clock = (t) => ({ text: `${t.h % 12 || 12}${t.mi ? `:${pad(t.mi)}` : ''}`, pm: t.h >= 12 });
// "4:30–6 pm", "11 am–1 pm", "noon–3 pm", "9 am".
export function nwTimeRange(a, b) {
 const word = (t) => (t.h === 12 && !t.mi ? 'noon' : null);
 const ca = clock(a);
 if (!b) return word(a) ?? `${ca.text} ${ca.pm ? 'pm' : 'am'}`;
 const cb = clock(b);
 const left = word(a) ?? (ca.pm === cb.pm && !word(b) ? ca.text : `${ca.text} ${ca.pm ? 'pm' : 'am'}`);
 const right = word(b) ?? `${cb.text} ${cb.pm ? 'pm' : 'am'}`;
 return `${left}–${right}`;
}

export const nwMonthDay = (day) => {
 const p = dayParts(day);
 return `${MONTHS[p.m - 1]} ${p.d}`;
};
export const nwDayLabel = (day) => `${DAYS[dayParts(day).dow]} ${nwMonthDay(day)}`;

// ── The whole feed, folded ────────────────────────────────────────────────

// What the block draws, from the feed's events:
//   closures: [{ day, label }] for the days the gym is shut, in order;
//   months:   [{ key, name, rows }] each row one class (its sessions folded):
//     { id, name, ages, story, url, next: { day, dow, date, month }, time,
//       weekday, count, more, skipped, dates: ['Jan 11', …], started }.
// Only what hasn't ended yet: closures within `days` from now, and classes
// whose next session is (with every later date of theirs).
export function nwFold(events, { timeZone = 'America/Chicago', now = Date.now(), days = 92, closures = true } = {}) {
 const until = now + days * 86400000;
 const today = dayOf(local(now, timeZone));
 const lastDay = dayOf(local(until, timeZone));
 const closed = new Map();
 const series = new Map();
 for (const e of Array.isArray(events) ? events : []) {
  const allDay = typeof e.start === 'string';
  const startDay = allDay ? e.start : dayOf(local(e.start, timeZone));
  const ended = allDay ? (e.end && e.end > e.start ? e.end <= today : startDay < today) : (e.end ?? e.start) <= now;
  if (ended) continue;
  if (nwIsClosure(e.summary)) {
   if (startDay > lastDay || !closures || closed.has(startDay)) continue;
   // All day, or most of it (Rock Gym Pro's "GYM CLOSED!" runs noon to 10 pm),
   // is the day; a shorter one says when it starts ("from 3 pm").
   const short = !allDay && e.end && e.end - e.start < 8 * 3600000;
   closed.set(startDay, { day: startDay, label: nwDayLabel(startDay) + (short ? ` from ${nwTimeRange(local(e.start, timeZone))}` : '') });
   continue;
  }
  const name = nwSeriesName(e.summary);
  if (!name) continue;
  const start = allDay ? null : local(e.start, timeZone);
  const end = allDay || !e.end ? null : local(e.end, timeZone);
  // One class a time slot: the same name at another time is its own row.
  const key = `${name.toLowerCase()}|${start ? nwTimeRange(start, end) : ''}`;
  if (!series.has(key)) series.set(key, { name, sessions: [], description: '' });
  const one = series.get(key);
  const of = /(\d{1,2})\s*(?:\/|of)\s*(\d{1,2})\)?\s*$/.exec(String(e.summary));
  one.sessions.push({ startDay, start, end, url: e.url || '', n: of ? +of[1] : null, of: of ? +of[2] : null });
  if (!one.description && e.description) one.description = e.description;
 }

 const rows = [];
 for (const [key, one] of series) {
  const all = one.sessions.sort((a, b) => (a.startDay < b.startDay ? -1 : a.startDay > b.startDay ? 1 : 0));
  // The same class run again later (spring after winter) is a run of its own:
  // a gap of more than three weeks, or its "1/8" counting again, starts one.
  const runs = [];
  for (const s of all) {
   const last = runs.at(-1)?.at(-1);
   const gap = last ? (Date.parse(`${s.startDay}T00:00:00Z`) - Date.parse(`${last.startDay}T00:00:00Z`)) / 86400000 : 0;
   if (!last || gap > 21 || (s.n !== null && last.n !== null && s.n <= last.n)) runs.push([s]);
   else runs.at(-1).push(s);
  }
  for (const [r, sessions] of runs.entries()) {
  const first = sessions[0];
  // A run shows when its next session is within reach; all its dates come with it.
  if (first.startDay > lastDay) continue;
  // The lowest "3/8" still to come says whether it has begun.
  const numbers = sessions.map((s) => s.n).filter((n) => n !== null);
  const dows = new Set(sessions.map((s) => dayParts(s.startDay).dow));
  const times = new Set(sessions.map((s) => (s.start ? nwTimeRange(s.start, s.end) : '')));
  const weekday = dows.size === 1 ? [...dows][0] : null;
  const count = sessions.length;
  const started = numbers.length > 0 && Math.min(...numbers) > 1;
  // Weeks a weekly class skips ("no class Jan 18, Feb 15"), only when every
  // session is the same weekday and the gaps are whole weeks.
  const skipped = [];
  if (weekday !== null && count > 1) {
   for (let i = 1; i < count; i++) {
    const a = Date.parse(`${sessions[i - 1].startDay}T00:00:00Z`);
    const b = Date.parse(`${sessions[i].startDay}T00:00:00Z`);
    for (let t = a + 7 * 86400000; t < b; t += 7 * 86400000) skipped.push(new Date(t).toISOString().slice(0, 10));
   }
  }
  const np = dayParts(first.startDay);
  rows.push({
   id: `${key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${r}`,
   name: one.name,
   ages: nwEventAges(one.description),
   story: nwEventStory(one.description),
   url: safeRgp(first.url) || safeRgp(sessions.find((s) => s.url)?.url),
   next: { day: first.startDay, dow: DAYS[np.dow], date: np.d, month: MONTHS[np.m - 1] },
   time: times.size === 1 ? [...times][0] : first.start ? nwTimeRange(first.start, first.end) : '',
   weekday: weekday === null ? '' : DAY_NAMES[weekday],
   count,
   started,
   skipped: skipped.length <= 4 ? skipped.map(nwMonthDay) : [],
   dates: sessions.map((s) => nwMonthDay(s.startDay)),
   // Each session's day and its place in the run ("Class 3 of 8"), for the month view.
   sessions: sessions.map((s) => ({ day: s.startDay, n: s.n, of: s.of })),
  });
  }
 }
 rows.sort((a, b) => (a.next.day === b.next.day ? a.name.localeCompare(b.name) : a.next.day < b.next.day ? -1 : 1));

 const months = [];
 for (const row of rows) {
  const p = dayParts(row.next.day);
  const key = `${p.y}-${pad(p.m)}`;
  if (months.at(-1)?.key !== key) months.push({ key, name: `${MONTH_NAMES[p.m - 1]} ${p.y}`, rows: [] });
  months.at(-1).rows.push(row);
 }
 return { closures: [...closed.values()].sort((a, b) => (a.day < b.day ? -1 : 1)), months, count: rows.length, today };
}

// ── The month view ────────────────────────────────────────────────────────

const monthOf = (day) => day.slice(0, 7);
function addMonths(key, n) {
 const [y, m] = key.split('-').map(Number);
 const d = new Date(Date.UTC(y, m - 1 + n, 1));
 return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
export const nwMonthName = (key) => {
 const [y, m] = key.split('-').map(Number);
 return `${MONTH_NAMES[m - 1]} ${y}`;
};
export const nwMonthShort = (key) => MONTHS[Number(key.slice(5, 7)) - 1];

// Which months the month view can show, from a folded feed: from this month
// to the last one with a class or a closed day in it. It opens on this month
// if a class is in it, else on the month of the next class.
export function nwMonthRange(folded) {
 const today = folded?.today ?? new Date().toISOString().slice(0, 10);
 const first = monthOf(today);
 const days = [...(folded?.months ?? []).flatMap((m) => m.rows.flatMap((r) => r.sessions.map((s) => s.day))), ...(folded?.closures ?? []).map((c) => c.day)].filter((d) => d >= today).sort();
 const last = days.length ? [monthOf(days.at(-1)), first].sort().at(-1) : first;
 const classDays = (folded?.months ?? []).flatMap((m) => m.rows.flatMap((r) => r.sessions.map((s) => s.day))).filter((d) => d >= today).sort();
 const opens = classDays.length && monthOf(classDays[0]) > first && !classDays.some((d) => monthOf(d) === first) ? monthOf(classDays[0]) : first;
 return { first, last, opens };
}

// A month to show: asked for ("2027-01") if it's in range, else where it opens.
export function nwPickMonth(asked, range) {
 return /^\d{4}-\d{2}$/.test(String(asked ?? '')) && asked >= range.first && asked <= range.last ? asked : range.opens;
}

// The month as weeks of seven days, Sunday first. Each day: { day, date,
// inMonth, today, past, closed, items: [{ row, n, of }] }. A closed day shows
// as closed even if a class falls on it.
export function nwMonthGrid(folded, key) {
 const today = folded?.today ?? '';
 const closed = new Set((folded?.closures ?? []).map((c) => c.day));
 const byDay = new Map();
 for (const row of (folded?.months ?? []).flatMap((m) => m.rows)) {
  for (const s of row.sessions) {
   if (!byDay.has(s.day)) byDay.set(s.day, []);
   byDay.get(s.day).push({ row, n: s.n, of: s.of });
  }
 }
 for (const list of byDay.values()) list.sort((a, b) => (a.row.time || '').localeCompare(b.row.time || '', 'en', { numeric: true }) || a.row.name.localeCompare(b.row.name));
 const [y, m] = key.split('-').map(Number);
 const startDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
 const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
 const cells = Math.ceil((startDow + daysIn) / 7) * 7;
 const weeks = [];
 for (let i = 0; i < cells; i++) {
  const d = new Date(Date.UTC(y, m - 1, 1 - startDow + i));
  const day = d.toISOString().slice(0, 10);
  const isClosed = closed.has(day);
  const cell = { day, date: d.getUTCDate(), inMonth: d.getUTCMonth() === m - 1, today: day === today, past: day < today, closed: isClosed, items: isClosed ? [] : (byDay.get(day) ?? []) };
  if (i % 7 === 0) weeks.push([]);
  weeks.at(-1).push(cell);
 }
 return { key, name: nwMonthName(key), weeks, prev: addMonths(key, -1), next: addMonths(key, 1) };
}

// "Monday, January 11" for a day.
export const nwLongDay = (day) => {
 const p = dayParts(day);
 return `${DAY_NAMES[p.dow]}, ${MONTH_NAMES[p.m - 1]} ${p.d}`;
};

// The row's one line under its name: "Ages 13–17 · 4:30–6 pm · 8 Mondays · no class Jan 18, Feb 15".
export const nwRowMeta = (row, opts) => nwRowMetaParts(row, opts).join(' · ');
// The same, as its parts, so a page can keep each one on a line of its own.
export function nwRowMetaParts(row, { ages = true } = {}) {
 const plural = row.weekday ? `${row.weekday}s` : row.count === 1 ? 'session' : 'sessions';
 const many = row.count === 1 ? (row.weekday ? 'One ' + row.weekday : 'One session') : `${row.count} ${row.started ? 'more ' : ''}${plural}`;
 return [ages && row.ages, row.time, many, row.skipped.length ? `no class ${row.skipped.join(', ')}` : ''].filter(Boolean);
}

// Only a Rock Gym Pro https address leaves the page from a row's sheet.
function safeRgp(url) {
 const s = String(url ?? '').trim();
 return /^https:\/\/app\.rockgympro\.com\/[^\s"'<>]*$/i.test(s) ? s : '';
}
