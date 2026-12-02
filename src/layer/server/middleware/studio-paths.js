import { defineEventHandler, getRequestURL, sendRedirect, setResponseHeader } from 'h3';
import { useRuntimeConfig } from '#imports';

// The studio's old public addresses on timbrr.app, sent on to where they live
// now. Only the Timbrr marketing site (NUXT_PUBLIC_SITE=timbrr) shares its
// host with the studio, so only it answers these; every other site keeps its
// own pages at these paths.
//
// /pick/<slug>/<token>: a booking's "Pick a new time" link. Only the paths
// the studio's routes name reach the studio Worker, so this one fell through
// to here and 404'd; the studio now serves it at /forestrr/pick/… and the
// links already in inboxes come here (the studio's TIM-2, docs/bookings.md).
const PICK = /^\/pick\/([a-z0-9-]{1,80})\/([A-Za-z0-9_-]{8,128})\/?$/;

export default defineEventHandler((event) => {
 if (String(useRuntimeConfig(event).public.site ?? '').trim() !== 'timbrr') return;
 const url = getRequestURL(event);
 const pick = PICK.exec(url.pathname);
 if (!pick) return;
 setResponseHeader(event, 'cache-control', 'public, max-age=3600');
 return sendRedirect(event, `/forestrr/pick/${pick[1]}/${pick[2]}${url.search}`, 301);
});
