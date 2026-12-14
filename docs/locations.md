# The visitor's location

A site with two or more locations (the studio's docs/locations.md: the
Locations add-on, TIM-92) lets each visitor pick theirs, like a store's "My
store". This is the runtime under that (TIM-97): the list, the saved choice,
open-now on each location's clock, and the nearest. The header bar and
picker that use it are TIM-98; Visit, the spotlight and filtered lists are
TIM-99/100.

**A one-location site gets none of it**: its page answer has no `locations`,
so there's no head script, no attribute, no extra JS and no request. Its
HTML is the same as before.

## Where the list comes from

- **On a page:** the studio's page answer carries `site.locations` (two or
  more, public fields only, the primary first), `site.locationWord` and
  `site.locationNearest`. `useTimbrrPage` keeps them on the site every block
  reads (`locations` is `[]` otherwise). No extra request.
- **`GET /__timbrr/locations`:** `{ locations, word, nearest }` for anything
  without a page. Read from the studio's `/api/public/sites/:slug/locations`
  through `fetchPublished`, so it's kept a minute at the edge and keyed by the
  site's cache epoch: the studio moves the epoch on every location change,
  so an hours change shows within seconds. `Cache-Control: public,
  max-age=60`; `no-store` on a dev or staging address or when the studio
  fails. `locations: []` for one location.
- **`GET /__timbrr/locations/nearest`:** `{ nearest: { id, slug, name, km,
  mi, city } | null }`, the location nearest to where Cloudflare guesses the
  visitor is (`request.cf` latitude, longitude and city). `private,
  no-store`. It sets nothing and keeps nothing. `null` when the owner turned
  "Suggest the nearest" off, for one location, or with no guess.

Each location: `id, slug, name, primary, street, city, region, postal,
country, phone, email, timezone, hours` (seven days, Monday first, `{ closed,
open, close, note? }`, wall-clock in the location's own zone), `closedDays`
(closed spans and special hours, holiday rules already turned into days),
`lat, lng, amenities`.

## The visitor's choice and consent

Decided in TIM-92 (consent at the pick, no banner):

- Picking a location keeps it **in page memory** only: across the site's
  pages in that tab, gone on a reload. No localStorage, no sessionStorage.
- The site then asks "Remember {name} on this device?" with **Remember** and
  **Just this visit** (equal buttons).
- Only **Remember** writes `tb_loc=<slug>`: first-party, `Path=/`, 6 months
  (`Max-Age=15552000`), `SameSite=Lax`, `Secure` on https. It holds the slug
  and nothing else. The server could read it later; today only the page does.
- Picking another location while remembered updates the cookie without
  asking again. After "Just this visit", picking again asks again.
- **Forget** (always in the picker) deletes `tb_loc` and goes back to nobody
  chosen; it hands back an undo for the 10-second Undo toast.
- A cookie naming a location that's gone (removed, or the add-on went off)
  is deleted, and nobody is chosen.
- "Use my location" asks the browser only on a tap, sorts the list by
  distance, and never chooses. The position isn't kept or sent.
- The IP hint is a soft "Nearest: … · Set": never set silently.

Privacy page: `tb_loc` needs a line in each site's privacy wording ("If you
ask us to remember your location, we keep its name in a cookie, tb_loc, on
your device for 6 months. Forget in the location picker deletes it."). The
community repo has no cookie list of its own.

## Before the first paint

Pages render the same for everyone (cacheable, crawlable): nobody chosen. On
a site with two or more locations the page's head carries a tiny script
(`locationHeadScript`) that reads `tb_loc` and, when it names one of the
site's locations, sets `<html data-loc="<slug>">` before anything is drawn.
CSS can then show the chosen state from the first frame
(`:root[data-loc] .bar-choose { display: none }`). Everything personal fills
in after load, in space the block reserved, so CLS stays 0.

## The runtime

`app/locations/runtime.js`, its own chunk, loaded by `useTimbrrPage` once
the page is up (`app/locations/load.js`) and only with two or more
locations. It is `window.timbrrLocation` for code that isn't a Vue component.

| | |
|---|---|
| `locations`, `word`, `chosen`, `remembered`, `suggestNearest` | as they are now |
| `status(location)` | `{ open, soon, until, opens, label, today }`: `openNow` from utils/hours.js on the location's own clock; `soon` within the hour (label "Closes soon · 4:00 pm"); `today` is `{ date, closed, open, close, note, special, line }`, line "Today 6 am – 10 pm · Members only 6–9am" |
| `choose(slug)` | → `{ ask, location }`: ask "Remember …?" when `ask` |
| `remember()`, `justThisVisit()` | the two answers |
| `forget()` | → `undo()` |
| `useMyLocation()` | → `{ ok: true, sorted: [{ location, km }] }` or `{ ok: false, reason: 'denied' \| 'unavailable' \| 'unsupported' }` |
| `nearestHint()` | → `{ location, km, mi, city }` or null; asked once a page load |
| `on(listener)` | → unsubscribe |
| `fill()` | fill the marked parts again |

Events: `timbrr:location` on `document`, `detail: { slug, location,
remembered, source }`, source one of `init, choose, remember, visit, forget,
undo, gone, tick`. `tick` comes once a minute while the page shows, so
open-now stays true.

**Marked parts.** Any element with `data-loc="name" | "status" | "today" |
"address" | "phone" | "word"` is filled with the chosen location's value;
its own words come back when nobody is chosen. `status` parts also get
`data-open="yes|soon|no"`; a `phone` link gets its `tel:`. Filled parts carry
`data-loc-set="<slug>"`. (On `<html>`, `data-loc` is the chosen slug itself.)

**Vue blocks** use `useTimbrrLocation()` (app/composables/locations.js):
the same as above as refs (`locations`, `word`, `chosen`, `remembered`,
`ready`, `now`), plus `status(location)`, `zoneWords(location)` ("Mountain
time" where it isn't the site's zone) and the actions. It renders nobody
chosen on the server and on the first browser render (`ready` false), so
hydration matches; reserve the chosen state's space.

Plain helpers in `app/utils/locations.js` (auto-imported):
`locationList`, `locationStatus`, `locationToday`, `locationZoneWords`,
`locationAddressLine`, `locationsByDistance`, `locationDistanceWords` ("3 mi"
in the US, "5 km" elsewhere), `locationNearestHint`, `locationCookie`,
`locationCookieLine`.

## The header bar

TIM-98, `app/components/loc/` (📚 Library: Location bar, Location picker,
Location picker row, Remember prompt, Open status). A 40px bar above the
header's rows on every page of a site with two or more locations, unless
the header's **Location bar** switch is off (`locationBar` in
headerSchema, on by default; the studio's header panel has the switch).

- **Nobody chosen:** "Choose your gym", and on the right either the soft
  "Nearest: Evanston · Set" (`nearestHint()`, never chosen for them) or
  "4 gyms". **Chosen:** "Your gym North Wall Evanston", open now and
  today's line on its own clock, its zone where it isn't the site's, and
  "Change gym". Phones (≤ 859px, the header's own) show the short name
  (the words every name shares left off) and the zone as "MT".
- **The picker** is one modal `<dialog>`: a popover under the bar on wider
  screens, a bottom sheet on phones. Every location live, in the owner's
  order; the edge's guess only tags "Nearest"; "Use my location" asks the
  browser on that tap and then sorts by distance. Arrow keys move between
  rows, Enter or a tap picks. Picking asks "Remember … on this device?"
  with two equal buttons; Esc or a tap outside at that point is Just this
  visit. Forget (once something is chosen) gives a 10-second Undo.
- **No layout shift:** the server sends nobody chosen; a remembered visitor's
  `<html data-loc>` (the head check) shows a quiet placeholder in the same
  40px until the runtime fills in their gym.
- **A one-location site loads none of it.** The header doesn't import the
  bar: `useTimbrrPage` provides it (`LOCATION_BAR`), as an async component
  in the browser and loaded outright on the server (an async component
  renders nothing there). So nothing a one-location page draws points at the
  bar's chunk: no preload, no prefetch, and its HTML is byte-identical to
  before (checked on a build for TIM-98). The bar doesn't use
  `useTimbrrLocation` for the same reason (that would split
  `locations/load.js` out of the page's chunk); it wraps the runtime that
  `start` hands it.
- **Blocks ask, the bar answers.** The location blocks (TIM-99) send
  `timbrr:location-picker` (`{ from }`) and, after their own `choose()`
  answers `{ ask: true }`, `timbrr:location-remember` (`{ slug, location,
  from }`) on `document`, both cancelable. The bar takes them
  (`preventDefault`) and opens the picker or the Remember step. With the bar
  switched off nobody takes them and the blocks fall back.
- Theme: only `--site-*` tokens, so any Branding keeps its contrast (axe
  clean on the starter look, a dark brand and an orange accent).

## Checks

`node layer/scripts/check-location-bar.mjs` (in `make check`): the header bar and
picker (see above). `node layer/scripts/check-locations.mjs` (in `make check`): the list, the
cookie and consent (nothing before Remember, Forget, Undo, stale cookies,
http vs https, no storage), the head check, open-now across zones (a Denver
location beside Chicago ones, a members-only note, special hours, a closed
day, closes soon), the nearest (haversine, the edge hint, Use my location),
both endpoints' shape and caching headers, and that a one-location site gets
no list, head script or runtime.
