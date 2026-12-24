import { keepRenderedPage } from '../utils/page-cache.js';

// Keep each page drawn for the page cache (server/utils/page-cache.js) when
// it's the same for every visitor.
export default defineNitroPlugin((nitroApp) => {
 nitroApp.hooks.hook('render:response', (response, { event }) => keepRenderedPage(event, response));
});
