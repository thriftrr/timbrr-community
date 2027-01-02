// MILK (LUCI): sending one of the site's Forms from a block that draws its own
// fields (milk_brief, milk_signup; SPEC §2.6). The block keeps its answers by
// the form field's `key` (milkFormKeys, which also finds the fields the
// studio sends without one); this maps them to the form's field ids and posts
// them as TbForm does: the signed ticket, the time it took, the honeypot and,
// when the studio asks for one (428), a Cloudflare Turnstile token, drawn
// into `checkEl`. A 422 comes back as errors by key, so the block shows them
// on its own fields. Anything else that isn't OK throws with what to say.

import { turnstileToken } from './turnstile.js';

// The form's fields by the name the block keeps each answer under
// ('email' → { id, type, … }). The studio's public copy of a form (what a
// site gets, publicFormDoc) leaves field `key`s out, so a field is matched,
// most sure first: its own `key` when one is sent (an older or future
// studio); the key the studio would give its label ("Your name" →
// your_name); then by what it asks, its type and label (an Email field, a
// label with "Venmo" in it, a Pick one offering Ship it / Pick up). Each field
// answers one key and each key takes one field, the surest pair first, then
// the earlier field. Keys no field fits are left out, as before.
const MILK_FIELD_HINTS = {
 order_number: { label: /\border\b.*\b(number|no|#|id|ref)|^(order|ref(erence)?) ?(number|no|#)?$/i, types: ['text', 'hidden'] },
 your_name: { types: ['name'], label: /\bname\b/i, not: /\b(user ?name|handle|order|venmo|song|track|project|ship(ping)?|recipient)\b/i },
 email: { types: ['email'], label: /e-?mail/i },
 phone: { types: ['phone'], label: /\b(phone|mobile|cell)\b/i },
 delivery: { types: ['radio', 'select'], label: /how .*(want|get)|deliver|shipping method|ship or|pick ?up/i, options: /ship|pick ?up|digital|deliver/i },
 address: { types: ['textarea', 'text'], label: /address|where .*\b(go|send|ship)/i, not: /e-?mail|line ?[12]|\b(apt|suite|unit)\b/i },
 // The shipping address in parts, when the form asks for them one by one.
 ship_to: { types: ['text', 'name'], label: /ship(ping)? to|ship(ping)? name|recipient|name for shipping/i },
 address_line_1: { types: ['text'], label: /address line ?1|street|line 1/i },
 address_line_2: { types: ['text'], label: /address line ?2|line 2|\b(apt|suite|unit)\b/i },
 city: { types: ['text'], label: /\b(city|town)\b/i },
 state: { types: ['text', 'select'], label: /\b(state|province)\b/i },
 zip: { types: ['text', 'number'], label: /\b(zip|postal|post ?code)\b/i },
 venmo: { types: ['text'], label: /venmo|pay(ment)? (handle|user)/i },
 notes: { types: ['textarea', 'text'], label: /\bnotes?\b|anything else|message|comments?/i },
 bag: { types: ['textarea', 'text', 'hidden'], label: /\b(bag|items?|basket|cart|order(ed)? (lines|items))\b/i },
 total: { types: ['text', 'number', 'calc', 'hidden'], label: /\b(total|amount)\b/i },
 needs: { types: ['checkbox'], label: /\bneed|services?|help with/i },
 have: { types: ['radio', 'select'], label: /\bhave\b|so far|stage/i },
 songs: { types: ['number', 'text'], label: /\b(songs?|tracks?)\b|how many/i },
 details: { types: ['textarea'], label: /tell|about|details?|describe|project/i },
 references: { types: ['textarea', 'text'], label: /references?|links?|examples?/i },
 deadline: { types: ['date', 'text'], label: /\bwhen\b|deadline|need it by|due|date/i },
 files: { types: ['text', 'textarea', 'file'], label: /\bfiles?\b|stems|upload|dropbox|drive/i },
};

// The studio's key for a label (formFieldKey in the studio's forms.js).
export function milkLabelKey(label) {
 return String(label ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^[^a-z]+/, '')
  .slice(0, 40)
  .replace(/_+$/, '');
}

function hintScore(hint, field) {
 const label = String(field.label ?? '').trim();
 if (hint.not?.test(label)) return 0;
 const typed = !hint.types || hint.types.includes(field.type);
 const named = hint.label?.test(label) ?? false;
 const offers = hint.options ? (field.options ?? []).some((option) => hint.options.test(String(option?.l ?? option?.label ?? option ?? ''))) : false;
 if (typed && named) return offers ? 4 : 3;
 if (typed && offers) return 3;
 // A field type only one key asks for (Email, Name, Phone, Checkboxes) is
 // enough on its own; a label alone is not, on a type the key doesn't take.
 if (typed && hint.types?.length === 1 && ['email', 'name', 'phone', 'checkbox'].includes(field.type)) return 2;
 return 0;
}

export function milkFormKeys(form) {
 const fields = (form?.fields ?? []).filter((field) => field?.id && field.type !== 'page');
 const out = {};
 const taken = new Set();
 // 1. The field's own key, when the studio sends it.
 for (const field of fields) {
  if (field.key && !out[field.key]) {
   out[field.key] = field;
   taken.add(field.id);
  }
 }
 // 2. The studio's key from the label, 3. what the field asks.
 const pairs = [];
 fields.forEach((field, index) => {
  if (taken.has(field.id)) return;
  const own = milkLabelKey(field.label);
  for (const [key, hint] of Object.entries(MILK_FIELD_HINTS)) {
   if (out[key]) continue;
   const score = own === key ? 10 : hintScore(hint, field);
   if (score) pairs.push({ key, field, score, index });
  }
  // Any other field keeps the studio's key from its label, last.
  if (own && !MILK_FIELD_HINTS[own] && !out[own]) pairs.push({ key: own, field, score: 1, index });
 });
 pairs.sort((a, b) => b.score - a.score || a.index - b.index);
 for (const { key, field } of pairs) {
  if (out[key] || taken.has(field.id)) continue;
  out[key] = field;
  taken.add(field.id);
 }
 return out;
}

// { key: value } → { fieldId: value }, in the shape each field takes: a radio
// or select its option label, a checkbox a list of labels, a number a number.
// Empty answers and keys the form doesn't have are left out.
export function milkAnswers(form, values) {
 const byKey = milkFormKeys(form);
 const answers = {};
 for (const [key, raw] of Object.entries(values ?? {})) {
  const field = byKey[key];
  if (!field) continue;
  let value = raw;
  if (field.type === 'checkbox') value = (Array.isArray(raw) ? raw : raw ? [raw] : []).map(String).filter(Boolean);
  else if (field.type === 'number') value = raw === '' || raw === null || raw === undefined || Number.isNaN(Number(raw)) ? undefined : Number(raw);
  else value = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
  if (value === undefined || value === '' || (Array.isArray(value) && !value.length)) continue;
  answers[field.id] = value;
 }
 return answers;
}

// Sends answers already keyed by the form's field ids ({ fieldId: value }).
// Resolves { ok: true } or { errors: { fieldId: message } }; throws an Error
// whose message is what to show by the Send button, or '' where the block's
// own words fit better (a dropped connection, a server error). A send still
// going after `timeout` is stopped, so Send isn't left busy, and says
// `tooLong` (a block can name who to call). Shared with blocks that match
// their own fields (bpt_builder, bpt_cart, milk_bag). TbForm sends files, so
// it keeps its own send with no time limit.
export async function formSendAnswers({ form, answers, opened, trap = '', checkEl, timeout = 20000, tooLong }) {
 const send = async (token = '') => {
  const control = new AbortController();
  const timer = timeout ? setTimeout(() => control.abort(), timeout) : 0;
  let res;
  let answer;
  try {
   res = await fetch(`/__timbrr/forms/${encodeURIComponent(form.id)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ answers, page: window.location.pathname, ticket: form.ticket, elapsed: Date.now() - (opened || Date.now()), trap, token }),
    signal: control.signal,
   });
   answer = await res.json().catch(() => null);
  } catch {
   // Not the browser's own words ("Failed to fetch", "Load failed").
   throw new Error(control.signal.aborted ? (tooLong ?? 'That took too long. Check your connection and try again.') : '');
  } finally {
   clearTimeout(timer);
  }
  if (res.status === 428 && answer?.siteKey && !token && checkEl) return send(await turnstileToken(answer.siteKey, checkEl));
  if (res.status === 422 && answer?.errors) return { errors: Object.fromEntries(Object.entries(answer.errors).map(([id, message]) => [id, String(message)])) };
  if (!res.ok || !answer?.ok) throw new Error(answer?.message ?? { 413: 'That is too much to send in one go.', 429: 'Lots of sends right now. Try again in a minute.' }[res.status] ?? '');
  return { ok: true };
 };
 return send();
}

// A 422's errors by field id → the ones a block shows on its own boxes
// ({ box: message }) and the rest, to say by the Send button. `fields` is the
// block's { key: field } map; placeOf(key) names the box for a key, or
// nothing.
export function placeFormErrors(errorsById, fields, placeOf) {
 const keyOf = Object.fromEntries(Object.entries(fields ?? {}).map(([key, field]) => [field.id, key]));
 const placed = {};
 const rest = [];
 for (const [id, message] of Object.entries(errorsById ?? {})) {
  const own = placeOf(keyOf[id]);
  if (own) placed[own] = message;
  else if (message) rest.push(message);
 }
 return { placed, rest };
}

// Sends. Resolves { ok: true } or { errors: { key: message } }; throws an
// Error whose message is what to show by the Send button ('' for the block's
// own words), as formSendAnswers.
export async function milkPostForm({ form, values, opened, trap = '', checkEl }) {
 const answers = milkAnswers(form, values);
 const byId = Object.fromEntries(Object.entries(milkFormKeys(form)).map(([key, field]) => [field.id, key]));
 const result = await formSendAnswers({ form, answers, opened, trap, checkEl });
 if (!result.errors) return result;
 const errors = {};
 for (const [id, message] of Object.entries(result.errors)) errors[byId[id] ?? '_'] = message;
 return { errors };
}
