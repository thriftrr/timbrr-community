import { BRAND_COLORS } from '../app/utils/brand.js';

// The small pure sums <TbSiteHeader> and <TbSiteFooter> draw from, with no
// schema library: the live site's script imports only this (docs/serving.md,
// "Less script up front"); schema/frames.js re-exports it with the schemas.

export const SOCIAL_NETWORKS = ['instagram', 'facebook', 'x', 'youtube', 'linkedin', 'tiktok', 'pinterest'];

function isObject(value) {
 return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// The CSS the palette key stands for, or '' for anything that isn't one.
export function paletteVar(key) {
 const color = BRAND_COLORS.find((entry) => entry.key === key);
 return color ? `var(${color.variable})` : '';
}

export const SOCIAL_MARKS = {
 instagram: {
  label: 'Instagram',
  line: true,
  path: 'M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.25 6.75h.01',
 },
 facebook: {
  label: 'Facebook',
  path: 'M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H8v3h2.5V21z',
 },
 x: {
  label: 'X',
  path: 'M17.5 3h3.1l-6.8 7.8L21.8 21h-6.3l-4.9-6.4L5 21H1.9l7.3-8.3L1.5 3H8l4.4 5.8zm-1.1 16.2h1.7L7 4.7H5.1z',
 },
 youtube: {
  label: 'YouTube',
  path: 'M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.5 12a31 31 0 0 0 .5 3.8 3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-3.8 31 31 0 0 0-.5-3.8zM10 15V9l5.2 3z',
 },
 linkedin: {
  label: 'LinkedIn',
  path: 'M5 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3.3 9h3.4v11.5H3.3zM9 9h3.3v1.6h.1c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.2 2.4 4.2 5.4v6.4h-3.4v-5.7c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3v5.8H9z',
 },
 tiktok: {
  label: 'TikTok',
  path: 'M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v3.1c-1.4.1-2.6-.3-3.9-1.1v5.9c0 3.7-2.7 6.3-6.1 6.3s-6-2.7-6-5.9c0-3.7 3.1-6.4 7-5.8v3.3c-1.9-.4-3.6.7-3.6 2.5 0 1.5 1.1 2.7 2.7 2.7 1.7 0 2.6-1.1 2.6-3V3z',
 },
 pinterest: {
  label: 'Pinterest',
  line: true,
  path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10.2 18l1.5-6.8M9.5 13.5c-.7-2.3.5-4.5 2.9-4.5 1.8 0 3 1.1 3 2.7 0 1.9-1.1 3.2-2.7 3.2-.9 0-1.5-.5-1.7-1.2',
 },
};

// The icons to draw for a site's social links: Site details' addresses
// (`details.social`, already checked by the studio) in the networks' own order,
// then any address a footer still lists that Site details hasn't (`legacy`,
// the old per-footer list, until convert-blocks has folded it in), so nothing
// goes missing in between. Each is { network, label, line, path, href }.
export function socialLinks(details, legacy = []) {
 const own = isObject(details?.social) ? details.social : {};
 const old = Array.isArray(legacy) ? legacy : [];
 return SOCIAL_NETWORKS.flatMap((network) => {
  const href = typeof own[network] === 'string' && own[network] ? own[network] : old.find((row) => row?.network === network && typeof row?.to === 'string')?.to ?? '';
  return href ? [{ network, ...SOCIAL_MARKS[network], href }] : [];
 });
}

// ── Big menus ──
// A big menu's columns, each { title, links }. With a group on any child,
// one column per group in the order they first appear, and children without
// one in a column headed "More". With none, three columns with no heading,
// as even as they'll go; a menu of fewer than three links has fewer.
export function megaColumns(children) {
 const list = Array.isArray(children) ? children : [];
 const groupOf = (child) => (typeof child?.group === 'string' ? child.group.trim() : '');
 if (!list.some(groupOf)) {
  const rest = [...list];
  return [3, 2, 1].map((left) => ({ title: '', links: rest.splice(0, Math.ceil(rest.length / left)) })).filter((column) => column.links.length);
 }
 const columns = [];
 for (const child of list) {
  const title = groupOf(child) || 'More';
  const column = columns.find((entry) => entry.title === title);
  if (column) column.links.push(child);
  else columns.push({ title, links: [child] });
 }
 return columns;
}

// ── From Site details ──

// The number to dial as an address: its digits (and a leading +), less any
// extension. One with words in it (1-800-FLOWERS) gives '', so it stays text
// rather than dial the wrong number, as the Call now block does.
export function telHref(phone) {
 const number = String(phone ?? '').replace(/\s*(?:ext\.?|extension|x)\s*\d+\s*$/i, '');
 if (/[a-z]/i.test(number)) return '';
 const digits = number.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
 return /\d{3}/.test(digits) ? `tel:${digits}` : '';
}

// An address as the lines it reads in: the street, then "Rockford, IL 61101".
export function addressLines(details) {
 const city = [details?.city, [details?.region, details?.postal].filter(Boolean).join(' ')].filter(Boolean).join(', ');
 return [details?.street, city].filter(Boolean);
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// '17:30' → '5:30 pm'; anything else → ''.
function clock(value) {
 const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value ?? ''));
 if (!match) return '';
 const hour = Number(match[1]);
 return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'am' : 'pm'}`;
}

// Days in a row read as a range, the rest as a list: 'Mon – Fri', 'Mon, Wed',
// 'Mon – Wed, Sat'. Two together don't need the dash.
function dayNames(days) {
 const runs = [];
 for (const day of days) {
  const run = runs.at(-1);
  if (run && run[1] === day - 1) run[1] = day;
  else runs.push([day, day]);
 }
 return runs
  .map(([first, last]) => {
   if (first === last) return DAYS[first];
   return last === first + 1 ? `${DAYS[first]}, ${DAYS[last]}` : `${DAYS[first]} – ${DAYS[last]}`;
  })
  .join(', ');
}

// Site details' seven rows (Monday first), with the days that share their
// hours together: [{ days: 'Mon – Fri', hours: '9:00 am – 5:00 pm' },
// { days: 'Sun', hours: 'Closed' }]. A row with no sense in it is left out.
export function groupHours(hours) {
 if (!Array.isArray(hours)) return [];
 const groups = [];
 hours.slice(0, 7).forEach((row, day) => {
  const open = clock(row?.open);
  const close = clock(row?.close);
  const label = row?.closed === true ? 'Closed' : open && close ? `${open} – ${close}` : '';
  if (!label) return;
  const group = groups.find((entry) => entry.hours === label);
  if (group) group.days.push(day);
  else groups.push({ hours: label, days: [day] });
 });
 return groups.map((group) => ({ days: dayNames(group.days), hours: group.hours }));
}
