import { defineEventHandler } from 'h3';
import { recordingRoute } from '../../../utils/recording-route.js';

// /__timbrr/rec: the recorder (app/recordings/record.js) asking to start a
// session recording, { path, w, h, consent }. It goes on to the studio, which
// answers { id, flushMs, maxMs, notice }, { ask: 'consent' } or no, and that
// answer comes back as it is (docs/recordings.md). A request that is never
// recorded (a dev or staging address, the site's own team, a bot, DNT or GPC,
// another site's page) is a 204 and goes nowhere; server/utils/recordings.js
// says it all.
export default defineEventHandler((event) => recordingRoute(event, ''));
