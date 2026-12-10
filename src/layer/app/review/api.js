// The overlay's calls, all to this same address (server/routes/__timbrr/comments),
// which passes them on with the visitor's token. Each answers the JSON, or
// throws an Error with the studio's message and `status`.
async function call(method, path, body, { raw = false } = {}) {
 const res = await fetch(`/__timbrr/comments${path}`, {
  method,
  credentials: 'same-origin',
  headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': raw ? 'application/octet-stream' : 'application/json' },
  body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
  const error = new Error(typeof data?.message === 'string' ? data.message : '');
  error.status = res.status;
  error.field = data?.data?.field ?? '';
  throw error;
 }
 return data;
}

export const readComments = (path) => call('GET', `?path=${encodeURIComponent(path)}`);
export const sendComment = (body) => call('POST', '', body);
export const setName = (name) => call('PUT', '/name', { name });
export const editComment = (id, body) => call('PATCH', `/${id}`, { body });
export const deleteComment = (id) => call('DELETE', `/${id}`);
export const resolveThread = (id, resolved) => call('POST', `/${id}/resolve`, { resolved });
export const uploadPicture = (blob) => call('POST', '/files', blob, { raw: true });
export const pictureUrl = (name) => `/__timbrr/comments/files/${encodeURIComponent(name)}`;

// A picture of the window as it is, without the overlay, as a JPEG blob, or
// null when it can't be drawn in a few seconds. Never holds a comment up.
export async function screenPicture(host) {
 try {
  const { toBlob } = await import('html-to-image');
  const drawn = toBlob(document.body, {
   type: 'image/jpeg',
   quality: 0.72,
   pixelRatio: 1,
   width: window.innerWidth,
   height: window.innerHeight,
   backgroundColor: getComputedStyle(document.body).backgroundColor,
   style: { transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`, transformOrigin: 'top left', width: `${document.documentElement.scrollWidth}px`, height: `${document.documentElement.scrollHeight}px` },
   filter: (node) => node !== host && !(node instanceof Element && node.id === 'timbrr-preview'),
  });
  const blob = await Promise.race([drawn, new Promise((resolve) => setTimeout(() => resolve(null), 5000))]);
  return blob && blob.size < 4 * 1024 * 1024 ? blob : null;
 } catch {
  return null;
 }
}

// Live edit and the bar's steps (live.js): /__timbrr/live/<…> on this same
// address (server/utils/live.js), passed on with the visitor's own pass.
async function live(method, sub, body) {
 const res = await fetch(`/__timbrr/live/${sub}`, {
  method,
  credentials: 'same-origin',
  headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
  const error = new Error(typeof data?.message === 'string' ? data.message : '');
  error.status = res.status;
  throw error;
 }
 return data;
}

export const readGate = (path) => live('GET', `gate?path=${encodeURIComponent(path)}`);
export const approvePage = (path, version) => live('POST', 'approve', { path, version });
export const stepPage = (path, version, override = false) => live('POST', 'step', { path, version, override });
export const readReviewers = () => live('GET', 'reviewers');
export const askReview = (path, version, reviewers, note) => live('POST', 'review', { path, version, reviewers, note });
export const askChanges = (path, version, note) => live('POST', 'decision', { path, version, note });

// Where the bar sits for this person (TIM-90, bar.js): a 403 for a guest,
// whose browser keeps it instead.
export const readBar = () => live('GET', 'bar');
export const saveBar = (place) => live('PUT', 'bar', place);
