// MILK (LUCI): sending one of the site's Forms from a block that draws its own
// fields (milk_brief, milk_signup; SPEC §2.6). The block keeps its answers by
// the form field's `key`; this maps them to the form's field ids and posts
// them as TbForm does: the signed ticket, the time it took, the honeypot and,
// when the studio asks for one (428), a Cloudflare Turnstile token, drawn
// into `checkEl`. A 422 comes back as errors by key, so the block shows them
// on its own fields. Anything else that isn't OK throws with what to say.

// The form's fields by their key ('email' → { id, type, … }).
export function milkFormKeys(form) {
 const out = {};
 for (const field of form?.fields ?? []) if (field?.key && field?.id) out[field.key] = field;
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

const TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadTurnstile() {
 if (window.turnstile) return Promise.resolve(window.turnstile);
 return new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = TURNSTILE;
  script.async = true;
  const fail = () => {
   clearTimeout(timer);
   script.remove();
   reject(new Error("Couldn't load the human check. Try again."));
  };
  const timer = setTimeout(fail, 12000);
  script.onload = () => {
   clearTimeout(timer);
   window.turnstile ? resolve(window.turnstile) : fail();
  };
  script.onerror = fail;
  document.head.append(script);
 });
}

async function humanToken(siteKey, el) {
 const turnstile = await loadTurnstile();
 return new Promise((resolve, reject) => {
  el.textContent = '';
  turnstile.render(el, { sitekey: siteKey, callback: resolve, 'error-callback': () => reject(new Error('The human check failed. Try again.')), 'timeout-callback': () => reject(new Error('The human check ran out of time. Try again.')) });
 });
}

// Sends. Resolves { ok: true } or { errors: { key: message } }; throws an
// Error whose message is what to show by the Send button.
export async function milkPostForm({ form, values, opened, trap = '', checkEl }) {
 const answers = milkAnswers(form, values);
 const byId = Object.fromEntries(Object.values(milkFormKeys(form)).map((field) => [field.id, field.key]));
 const send = async (token = '') => {
  const res = await fetch(`/__timbrr/forms/${encodeURIComponent(form.id)}`, {
   method: 'POST',
   headers: { 'content-type': 'application/json' },
   body: JSON.stringify({ answers, page: window.location.pathname, ticket: form.ticket, elapsed: Date.now() - (opened || Date.now()), trap, token }),
  });
  const answer = await res.json().catch(() => null);
  if (res.status === 428 && answer?.siteKey && !token && checkEl) return send(await humanToken(answer.siteKey, checkEl));
  if (res.status === 422 && answer?.errors) {
   const errors = {};
   for (const [id, message] of Object.entries(answer.errors)) errors[byId[id] ?? '_'] = String(message);
   return { errors };
  }
  if (!res.ok || !answer?.ok) throw new Error(answer?.message ?? { 413: 'That is too much to send in one go.', 429: 'Lots of sends right now. Try again in a minute.' }[res.status] ?? "Couldn't send that. Try again in a minute.");
  return { ok: true };
 };
 return send();
}
