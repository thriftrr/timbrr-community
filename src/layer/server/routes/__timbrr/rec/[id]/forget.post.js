import { defineEventHandler, getRouterParam } from 'h3';
import { recordingRoute } from '../../../../utils/recording-route.js';

// /__timbrr/rec/:id/forget: the visitor said "Don't record me" on the notice
// banner (app/recordings/banner.js), so the studio deletes what it already
// has of this recording (docs/recordings.md). The same checks as a piece
// (rec/[id].post.js), with a body of {} and room for no more than a kilobyte.
export default defineEventHandler((event) => recordingRoute(event, String(getRouterParam(event, 'id') ?? ''), { forget: true }));
