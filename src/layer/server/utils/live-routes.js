// The paths live edit and the preview bar's steps may call under
// /__timbrr/live (server/utils/live.js passes only these on to the studio,
// under /api/preview/sites/<slug>/), with their methods. Here on their own,
// so scripts/check-review.mjs can read them with no Nuxt.
export const LIVE_ROUTES = [
 { path: 'gate', methods: ['GET'], query: true }, // who's looking, the page's version and its next step
 { path: 'approve', methods: ['POST'] },
 { path: 'edits', methods: ['POST'] }, // live edit's field edits to the working copy
 { path: 'step', methods: ['POST'] }, // Promote / Make it live, under the site's rules
 { path: 'reviewers', methods: ['GET'] },
 { path: 'review', methods: ['POST'] }, // Ask someone
 { path: 'decision', methods: ['POST'] }, // Request changes
 { path: 'bar', methods: ['GET', 'PUT'] }, // where this person keeps the bar (TIM-90)
];

export const liveRoute = (sub) => LIVE_ROUTES.find((each) => each.path === sub);
