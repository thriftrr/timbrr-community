// Cloudflare Turnstile, the Human check a send draws when the studio answers
// it with 428 and its site key (TbForm, the blocks that send a Form, the
// preview share page's comments). Explicit render:
// https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/
// window and document are only touched inside the functions, so SSR and the
// node checks (check-milk-bag, through milk-form-post.js) can import this.
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

// A check that couldn't load or run isn't a mistake in the answers: TbForm
// offers Try again for it instead of a send error.
export class TurnstileError extends Error {}

// A blocked or stalled script fails after `wait`, instead of leaving Send busy.
export function loadTurnstile(wait = 12000) {
 if (window.turnstile) return Promise.resolve(window.turnstile);
 return new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = SRC;
  script.async = true;
  const fail = () => {
   clearTimeout(timer);
   script.remove(); // a retry loads it afresh
   reject(new TurnstileError("Couldn't load the check. Try again."));
  };
  const timer = setTimeout(fail, wait);
  script.onload = () => {
   clearTimeout(timer);
   window.turnstile ? resolve(window.turnstile) : fail();
  };
  script.onerror = fail;
  document.head.append(script);
 });
}

// Draws the check into `el` (usually needing nothing from anyone) and resolves
// its token. A failed or expired challenge rejects, so Send never waits forever.
export async function turnstileToken(siteKey, el) {
 const turnstile = await loadTurnstile();
 return new Promise((resolve, reject) => {
  el.textContent = '';
  turnstile.render(el, {
   sitekey: siteKey,
   callback: resolve,
   'error-callback': () => reject(new TurnstileError('The check failed. Try again.')),
   'timeout-callback': () => reject(new TurnstileError('The check ran out of time. Try again.')),
  });
 });
}
