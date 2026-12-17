// The comment overlay on a dev or staging address (app/review; the studio's
// docs/preview-comments.md). The server marks the address's note
// (server/plugins/preview-banner.js) only there, on the site's own pages; on
// a live site there's no note, so nothing loads: the overlay's code is a
// separate chunk only these addresses ever fetch.
export default defineNuxtPlugin((nuxtApp) => {
 const note = document.getElementById('timbrr-preview');
 if (!note?.dataset.review) return;
 nuxtApp.hook('app:mounted', () => {
  import('../review/mount.js').then(({ mountReview }) => mountReview({ note, router: nuxtApp.$router, studioOrigin: nuxtApp.$config.public.studioOrigin })).catch((error) => console.error('[review] the comment overlay did not start:', error));
 });
});
