import { locationList, locationNearestHint, locationWord } from '../../app/utils/locations.js';

// The site's locations from its own server (docs/locations.md): what the
// /__timbrr/locations routes answer, decided here from the studio's answer
// (fetchPublished's { status, data }) so scripts/check-locations.mjs can
// check it with no Worker. Each returns { status, headers, body }.

// /__timbrr/locations: the studio's GET /api/public/sites/:slug/locations,
// tidied to the public fields (app/utils/locations.js), kept a minute at the
// edge like a page (the studio moves the site's cache epoch when a location
// changes, so a change is seen within seconds). `locations` is [] on a
// one-location site. A dev or staging address is never kept; the studio
// failing is a 502, never kept.
export function locationsReply(answer, { preview = false } = {}) {
 const status = answer?.status === 200 ? 200 : answer?.status === 404 || answer?.status === 401 ? answer.status : 502;
 const headers = { 'Cache-Control': status === 502 || preview ? 'no-store' : 'public, max-age=60', 'X-Robots-Tag': 'noindex' };
 if (status !== 200) {
  const message = status === 404 ? "This site doesn't have locations." : status === 401 ? 'Sign in to see this site.' : "Couldn't get the locations from the studio. Try again in a minute.";
  return { status, headers, body: { statusCode: status, message } };
 }
 const data = answer.data ?? {};
 return { status, headers, body: { locations: locationList(data.locations), word: locationWord(data.word), nearest: data.nearest !== false } };
}

// /__timbrr/locations/nearest: the soft "Nearest: …" hint from where the
// edge guesses the visitor is (request.cf), never kept by anyone: it's this
// visitor's alone. { nearest: { id, slug, name, km, mi, city } | null }.
// It sets nothing, no cookie and no choice; the guess isn't kept or sent on.
export function nearestReply(answer, cf) {
 const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
 const data = answer?.status === 200 ? (answer.data ?? {}) : {};
 return { status: 200, headers, body: { nearest: locationNearestHint(data.locations, cf, { on: data.nearest !== false }) } };
}
