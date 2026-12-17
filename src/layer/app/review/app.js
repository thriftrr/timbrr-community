// How an address is opened, and the studio's phone app around it (the
// studio's docs/phone.md, "The Site tab", TIM-129).
//
// - `?edit=1` (or `#edit`) opens the page already in Edit, for someone the
//   studio's gate says may edit here (live.js checks; anyone else sees the
//   page as before). Nothing else reads it, and the overlay never loads on a
//   live site, so it does nothing there.
// - `?app=1`, framed by the studio: its phone app's Site tab. The studio
//   draws the draft count, Publish and its tab bar around the frame; the
//   overlay draws only the editing (registry.js `review.app`) and tells the
//   studio how it's going with postMessage, to the studio's origin only.
//   The studio may ask for what's typed to be saved now (`app:flush`) and
//   says how much of the frame's foot its controls cover (`app:inset`).
//   Messages from anyone else are ignored.
//
// Messages: from here { source: 'preview-site', type: 'app:state', … }; from
// the studio { source: 'preview-studio', type: 'app:flush' | 'app:inset', … }.

const LOCAL = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|[a-z0-9.-]+\.localhost)(?::\d+)?$/i;

export function openFlags(location = window.location) {
 const query = new URLSearchParams(location.search);
 const on = (value) => value === '' || value === '1' || value === 'true';
 return {
  edit: on(query.get('edit')) || /^#edit$/i.test(location.hash),
  app: on(query.get('app')),
 };
}

// The studio framing this page, as an origin, or '' when it isn't framed by
// the one studio this site trusts. `studioOrigin` is the site's own setting
// (NUXT_PUBLIC_STUDIO_ORIGIN, the same one frame-ancestors allows); without
// it, in development, only a studio on localhost counts, as there.
export function studioFraming(studioOrigin, win = window) {
 if (win.parent === win) return '';
 const want = String(studioOrigin ?? '').replace(/\/+$/, '');
 const parent = win.location.ancestorOrigins?.[0] ?? '';
 if (want) return !parent || parent === want ? want : '';
 return LOCAL.test(parent) ? parent : '';
}

// The line to the studio: send(type, data) and on(type, handler).
export function connectStudio(origin, win = window) {
 const handlers = new Map();
 win.addEventListener('message', (event) => {
  if (event.origin !== origin || event.source !== win.parent) return;
  const data = event.data;
  if (!data || data.source !== 'preview-studio' || typeof data.type !== 'string') return;
  handlers.get(data.type)?.(data);
 });
 return {
  send: (type, data = {}) => win.parent.postMessage({ ...data, source: 'preview-site', type }, origin),
  on: (type, handler) => handlers.set(type, handler),
 };
}
