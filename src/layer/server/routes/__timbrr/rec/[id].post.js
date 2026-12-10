import { defineEventHandler, getRouterParam } from 'h3';
import { recordingRoute } from '../../../utils/recording-route.js';

// /__timbrr/rec/:id: one piece of a session recording, { seq, path, events },
// on to the studio and its answer back (docs/recordings.md). The same checks
// as a start (rec/index.post.js), with room for up to a megabyte of events.
export default defineEventHandler((event) => recordingRoute(event, String(getRouterParam(event, 'id') ?? '')));
