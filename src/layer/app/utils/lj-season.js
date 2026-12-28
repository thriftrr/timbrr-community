// Lake Julian Trout Farm: is the farm open right now? Worked out in Central
// time (the farm's), whatever the visitor's clock says, from a block's
// `season` (schema/lj.js): the season's first and last day, the days of the
// week it opens, the hours, and days it's closed (07-04 every year, or a full
// date). `?now=2027-06-12T10:30` on the address pretends it is then, so the
// family can see an in-season day in December.
//
// Answers { state, text, count, tone }: state is 'open', 'later' (an open
// day, before the gate opens), 'closed' (a closed day or after hours in
// season) or 'off' (between seasons); tone is 'go' while open, else 'wait'.

const TZ = 'America/Chicago';
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const SHORT = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
const ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// The wall clock in Cary for a moment: { date: 'YYYY-MM-DD', day: 'thu', minutes }.
export function ljCentral(at = new Date()) {
 const parts = Object.fromEntries(
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
   .formatToParts(at)
   .map((part) => [part.type, part.value]),
 );
 return {
  date: `${parts.year}-${parts.month}-${parts.day}`,
  day: String(parts.weekday).slice(0, 3).toLowerCase(),
  minutes: Number(parts.hour) * 60 + Number(parts.minute),
 };
}

// `?now=2027-06-12T10:30`: a wall-clock time in Cary, read as given.
export function ljPretend(value) {
 const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(value ?? '').trim());
 if (!match) return null;
 const [, y, m, d, hh = '12', mm = '00'] = match;
 const noon = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12));
 return { date: `${y}-${m}-${d}`, day: DAY_KEYS[noon.getUTCDay()], minutes: Number(hh) * 60 + Number(mm) };
}

const minutesOf = (value) => {
 const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? ''));
 return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ''));

// 8:00 → "8 AM", 16:30 → "4:30 PM".
export function ljTime(value) {
 const total = minutesOf(value);
 if (total == null) return '';
 const h = Math.floor(total / 60);
 const m = total % 60;
 const hour = h % 12 || 12;
 return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

// "2027-04-03" → "Saturday, April 3".
export function ljDate(value, withYear = false) {
 if (!isDate(value)) return '';
 const [y, m, d] = value.split('-').map(Number);
 return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

// ['thu','fri','sat','sun'] → "Thu–Sun"; a gap → "Mon, Wed & Fri".
export function ljDays(days) {
 const on = ORDER.filter((day) => (days ?? []).includes(day));
 if (!on.length) return '';
 if (on.length === 7) return 'every day';
 const first = ORDER.indexOf(on[0]);
 const run = on.every((day, index) => ORDER.indexOf(day) === first + index);
 if (run && on.length > 2) return `${SHORT[on[0]]}–${SHORT[on.at(-1)]}`;
 const names = on.map((day) => SHORT[day]);
 return names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names[0];
}

function daysBetween(from, to) {
 const a = Date.UTC(...from.split('-').map((v, i) => Number(v) - (i === 1 ? 1 : 0)));
 const b = Date.UTC(...to.split('-').map((v, i) => Number(v) - (i === 1 ? 1 : 0)));
 return Math.round((b - a) / 86400000);
}

function closedOn(season, date) {
 return String(season?.closed_on ?? '')
  .split(/[\s,]+/)
  .filter(Boolean)
  .some((entry) => entry === date || entry === date.slice(5));
}

const fill = (template, values) => String(template ?? '').replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

export function ljStatus(season, words, now) {
 const s = season ?? {};
 const w = words ?? {};
 const days = s.days ?? [];
 const open = minutesOf(s.open);
 const close = minutesOf(s.close);
 const values = { days: ljDays(days), time: '', date: '', n: '' };
 const inSeason = (!isDate(s.opens) || now.date >= s.opens) && (!isDate(s.closes) || now.date <= s.closes);

 if (!inSeason) {
  // Before this year's opening day: count down to it. After the season's
  // last day the next one isn't set yet, so it's "next spring".
  const ahead = isDate(s.opens) && now.date < s.opens;
  const n = ahead ? daysBetween(now.date, s.opens) : 0;
  values.date = ahead ? ljDate(s.opens).replace(/^\w+, /, '') : 'next spring';
  values.n = String(n);
  const count = n > 0 && w.count ? fill(w.count, values).replace(/\b1 days\b/, '1 day') : '';
  return { state: 'off', tone: 'wait', text: fill(w.off, values), count };
 }

 const openDay = days.includes(now.day) && !closedOn(s, now.date) && open != null && close != null;
 if (openDay && now.minutes >= open && now.minutes < close) {
  values.time = ljTime(s.close);
  return { state: 'open', tone: 'go', text: fill(w.open, values), count: '' };
 }
 if (openDay && now.minutes < open) {
  values.time = ljTime(s.open);
  return { state: 'later', tone: 'wait', text: fill(w.later, values), count: '' };
 }
 return { state: 'closed', tone: 'wait', text: fill(w.closed, values), count: '' };
}

// In a component: the status, worked out once the page is in the browser
// (the server and a cached page can't know the visitor's moment), and again
// each minute. Until then it's null, and the block draws its quiet fallback.
export function useLjStatus(source) {
 const route = useRoute();
 const status = ref(null);
 let timer = null;
 const work = () => {
  const { season, status: words } = toValue(source) ?? {};
  const now = ljPretend(route.query.now) ?? ljCentral();
  status.value = ljStatus(season, words, now);
 };
 onMounted(() => {
  work();
  timer = setInterval(work, 60000);
 });
 onBeforeUnmount(() => clearInterval(timer));
 watch(() => [toValue(source), route.query.now], () => import.meta.client && work(), { deep: true });
 return status;
}
