import { defineEventHandler } from 'h3';
import { servePageFromCache } from '../utils/page-cache.js';

// A published page straight from the edge when it's kept there
// (server/utils/page-cache.js). Runs after hosted.js, which names the site.
export default defineEventHandler((event) => servePageFromCache(event));
