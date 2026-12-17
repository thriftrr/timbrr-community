// Paths the Timbrr studio serves on the same host (the studio's wrangler.jsonc
// routes on timbrr.app: /forestrr, /auth, /oauth, /mcp, /_studio,
// /.well-known). A link to one from a site page is a NuxtLink like any other
// "/…" address, so the router tried to draw it here and showed a 404 until a
// reload reached the studio (FB-234: the header's Sign in). Load those as a
// whole page instead. On any other site these addresses aren't pages, so a
// full load changes nothing.
const STUDIO_PATHS = /^\/(forestrr|auth|oauth|mcp|_studio|\.well-known)(\/|$)/;

export default defineNuxtPlugin((nuxtApp) => {
 const router = useRouter();
 router.beforeEach((to) => {
  if (nuxtApp.isHydrating || !STUDIO_PATHS.test(to.path)) return;
  window.location.assign(to.fullPath);
  return false;
 });
});
