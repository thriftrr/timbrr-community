// MILK (LUCI): what's picked on the Studio page, shared by milk_services (the
// tiles) and milk_brief (YOU PICKED), and what was sent, for milk_brief_sent.
// Picks are the Hire form's option labels ("Mixing"), kept in sessionStorage
// and announced with the window event `milk:brief:needs` { needs }.
export const MILK_NEEDS_KEY = 'milk:brief:needs';
export const MILK_NEEDS_EVENT = 'milk:brief:needs';
export const MILK_SENT_KEY = 'milk:brief:sent';

function session() {
 try {
  return typeof window === 'undefined' ? null : window.sessionStorage;
 } catch {
  return null;
 }
}

function readJson(key) {
 try {
  const raw = session()?.getItem(key);
  return raw ? JSON.parse(raw) : null;
 } catch {
  return null;
 }
}

const clean = (list) => [...new Set((Array.isArray(list) ? list : []).filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim()))].slice(0, 20);

export function readNeeds() {
 return clean(readJson(MILK_NEEDS_KEY));
}

// Keep the picks and tell the other blocks. `from` is the block that sent it,
// so it can ignore its own echo.
export function writeNeeds(needs, from = '') {
 const list = clean(needs);
 try {
  session()?.setItem(MILK_NEEDS_KEY, JSON.stringify(list));
 } catch {
  // private mode: the event still carries them
 }
 if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(MILK_NEEDS_EVENT, { detail: { needs: list, from } }));
 return list;
}

// ?need=Mixing,Mastering → the known ones, in the order given. Unknown values
// are dropped when `known` (the labels the page offers) is given.
export function needsFromQuery(value, known = null) {
 const words = String(Array.isArray(value) ? value.join(',') : (value ?? ''))
  .split(',')
  .map((word) => word.trim())
  .filter(Boolean);
 if (!known) return clean(words);
 const lower = new Map(known.map((label) => [label.toLowerCase(), label]));
 return clean(words.map((word) => lower.get(word.toLowerCase())).filter(Boolean));
}

export function readBriefSent() {
 const sent = readJson(MILK_SENT_KEY);
 return sent && typeof sent === 'object' && !Array.isArray(sent) ? sent : null;
}

export function saveBriefSent(sent) {
 try {
  session()?.setItem(MILK_SENT_KEY, JSON.stringify(sent));
 } catch {
  // nothing to keep it in: the sent page shows its words without the ticket
 }
}
