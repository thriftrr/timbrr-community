import { createApp } from 'vue';
import Review from './Review.vue';
import css from './review.css?inline';
import { registerReviewMode, review, setReviewMode, setReviewPanel, setReviewStatus } from './registry.js';
import { setupLive } from './live.js';

// Mount the overlay in a shadow root of its own, so the site's styles can't
// reach in and its own can't leak out. The address's note (the "Preview,
// not live" pill) moves into the toolbar through a slot, still the same
// element, so whatever writes into it keeps working.
export function mountReview({ note, router }) {
 if (document.getElementById('timbrr-review')) return;
 const host = document.createElement('div');
 host.id = 'timbrr-review';
 host.setAttribute('data-review-ui', '');
 document.body.appendChild(host);
 const root = host.attachShadow({ mode: 'open' });
 const style = document.createElement('style');
 style.textContent = css;
 root.appendChild(style);
 const mountAt = document.createElement('div');
 root.appendChild(mountAt);
 note.setAttribute('slot', 'note');
 note.removeAttribute('style');
 note.removeAttribute('role');
 host.appendChild(note);
 window.__review = { registerReviewMode, setReviewStatus, setReviewMode, setReviewPanel, state: review };
 createApp(Review, { host, router, kind: note.dataset.kind === 'staging' ? 'staging' : 'dev' }).mount(mountAt);
 // Edit and the page's next step (live.js): only for someone signed in, as the studio says.
 setupLive({
  router,
  currentPath: () => {
   const clean = String(router?.currentRoute?.value?.path ?? window.location.pathname ?? '/').toLowerCase().replace(/\/+$/, '');
   return clean || '/';
  },
 });
}
