// Session recordings, the browser's side (docs/recordings.md): what the
// studio's `recordings` answer says, tidied, and the small decisions the
// recorder (app/recordings/record.js) makes from it. Plain functions, checked
// by scripts/check-recordings.mjs.

export const RECORDING_ID = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_SKIP = 200; // paths in the skip list
const MAX_PATH = 300;

// The studio's { on, maskText, skip }, or anything else (an older studio
// sends nothing): null unless `on` is true and the rest is the right shape.
// A malformed answer is off, never a guess.
export function recordingSettings(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value) || value.on !== true) return null;
 if (value.maskText !== undefined && typeof value.maskText !== 'boolean') return null;
 if (value.skip !== undefined && !Array.isArray(value.skip)) return null;
 const skip = value.skip ?? [];
 if (skip.length > MAX_SKIP || skip.some((path) => typeof path !== 'string' || !path.startsWith('/') || path.length > MAX_PATH)) return null;
 return { on: true, maskText: value.maskText === true, skip };
}

// The address as the skip list compares it: no trailing slash but the
// home page's, and no query or hash.
const plain = (path) => {
 const bare = String(path ?? '').split(/[?#]/)[0] || '/';
 return bare.length > 1 ? bare.replace(/\/+$/, '') || '/' : bare;
};

// Whether the page at `path` is one the owner said not to record. An entry
// ending in `*` covers every address that starts with what comes before it
// (`/members*` is /members, /members/ and /members/anything); any other entry
// is that one page.
export function recordingSkipped(path, skip = []) {
 const here = plain(path);
 return skip.some((entry) => (entry.endsWith('*') ? here.startsWith(entry.slice(0, -1)) || `${here}/` === entry.slice(0, -1) : here === plain(entry)));
}

// The studio's answer to a start, { id, flushMs, maxMs }, tidied, or null
// when it isn't one. Missing or odd timings take the defaults.
export function recordingStart(value) {
 if (!value || typeof value !== 'object' || typeof value.id !== 'string' || !RECORDING_ID.test(value.id)) return null;
 const within = (n, min, max, fallback) => (Number.isFinite(n) && n >= min && n <= max ? n : fallback);
 return { id: value.id, flushMs: within(value.flushMs, 1000, 120_000, 10_000), maxMs: within(value.maxMs, 10_000, 4 * 3600_000, 30 * 60_000) };
}

// One console line as it's kept, the way the studio keeps its own (the
// studio's shared/utils/recordings.js): its level and its words, cut to 500
// characters. Anything that isn't text is said plainly rather than
// serialized: an object in the console can hold anything.
export function recordingConsoleLine(level, parts) {
 const text = parts
  .map((part) => {
   if (typeof part === 'string') return part;
   if (part instanceof Error) return `${part.name}: ${part.message}`;
   if (part == null || typeof part === 'number' || typeof part === 'boolean') return String(part);
   return Array.isArray(part) ? '[list]' : '[object]';
  })
  .join(' ')
  .replace(/\s+/g, ' ')
  .trim();
 return { level: level === 'warn' ? 'warn' : 'error', text: text.slice(0, 500) };
}

// An address with its query and hash taken off, for rrweb's Meta event: a
// query can carry a sign-in code or a visitor's email.
export function recordingHref(href) {
 try {
  const url = new URL(href);
  return `${url.origin}${url.pathname}`;
 } catch {
  return '';
 }
}
