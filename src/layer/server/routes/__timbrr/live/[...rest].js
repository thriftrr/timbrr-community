import { defineEventHandler, getRouterParam } from 'h3';
import { relayLive } from '../../../utils/live.js';

// /__timbrr/live/<…>: live edit and the preview bar's steps on a dev or
// staging address (utils/live-routes.js has the list). Anywhere else, a 404.
export default defineEventHandler((event) => relayLive(event, String(getRouterParam(event, 'rest') ?? '')));
