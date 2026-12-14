// The visitor's-location runtime (app/locations/runtime.js) is its own chunk,
// fetched only in the browser and only for a site with two or more
// locations: composables/page.js asks once the page is up, and so does
// useTimbrrLocation. Both get the one runtime of this page load.
let loading = null;
export function loadLocations(site, nuxtApp) {
 if (typeof window === 'undefined' || !Array.isArray(site?.locations) || site.locations.length < 2) return Promise.resolve(null);
 loading ??= import('./runtime.js');
 return loading.then(({ startLocations }) => startLocations(site, nuxtApp)).catch((error) => {
  console.error('[locations] the visitor’s location did not start:', error);
  return null;
 });
}
