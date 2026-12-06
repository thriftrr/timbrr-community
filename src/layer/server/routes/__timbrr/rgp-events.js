import { defineEventHandler, getQuery, setResponseHeaders, setResponseStatus } from 'h3';
import { nwIcalAddress, nwParseIcal } from '../../../app/utils/northwall-events.js';

// /__timbrr/rgp-events?cal=<32 hex>: a Rock Gym Pro calendar's events, read
// from its public iCal feed (app.rockgympro.com/ical/public/<cal>) here on
// the server, for North Wall's Events block (northwall_events). Only that
// address is ever fetched: `cal` must be the calendar's 32-character id.
// Nothing about the visitor goes to Rock Gym Pro; the request is ours.
//
// Kept 15 minutes, here and at the edge, so a busy page asks Rock Gym Pro
// about four times an hour. Rock Gym Pro failing, or slow past 8 seconds, is
// a 502 the block turns into a link to the calendar.
const KEEP = 15 * 60 * 1000;
const kept = new Map();
const startMs = (e) => (typeof e.start === 'string' ? Date.parse(`${e.start}T00:00:00Z`) : e.start);

export default defineEventHandler(async (event) => {
 const cal = String(getQuery(event).cal ?? '').toLowerCase();
 const address = nwIcalAddress(cal);
 if (!address) {
  setResponseStatus(event, 404);
  return { statusCode: 404, message: 'No such calendar.' };
 }
 const now = Date.now();
 let hit = kept.get(cal);
 if (!hit || now - hit.at > KEEP) {
  try {
   const res = await fetch(address, { headers: { accept: 'text/calendar' }, signal: AbortSignal.timeout(8000) });
   if (!res.ok) throw new Error(`Rock Gym Pro said ${res.status}`);
   const text = (await res.text()).slice(0, 2_000_000);
   if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Not a calendar');
   hit = { at: now, events: nwParseIcal(text) };
   if (kept.size > 20) kept.clear();
   kept.set(cal, hit);
  } catch {
   if (!hit) {
    setResponseHeaders(event, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    setResponseStatus(event, 502);
    return { statusCode: 502, message: "Couldn't read the calendar from Rock Gym Pro." };
   }
  }
 }
 // What hasn't ended (a day's grace), soonest first, at most 400.
 const since = now - 86400000;
 const events = hit.events
  .filter((e) => (typeof e.start === 'string' ? Date.parse(`${e.end || e.start}T23:59:59Z`) : (e.end ?? e.start)) >= since)
  .sort((a, b) => startMs(a) - startMs(b))
  .slice(0, 400)
  .map(({ uid, start, end, allDay, summary, description, url }) => ({ uid, start, end, allDay, summary, description, url }));
 setResponseHeaders(event, { 'Cache-Control': 'public, max-age=900', 'X-Robots-Tag': 'noindex' });
 return { events };
});
