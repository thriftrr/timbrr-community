# The visitor's location

A site with two or more locations (the studio's docs/locations.md: the
Locations add-on, TIM-92) lets each visitor pick theirs, like a store's "My
store". This is the runtime under that (TIM-97): the list, the saved choice,
open-now on each location's clock, and the nearest. The header bar and
picker that use it are TIM-98; Visit, the spotlight, the Locations list and
each location's page are TIM-99 (§ The blocks); lists, cards and forms that
follow the visitor are TIM-100 (§ Filtered lists, § Forms).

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
`choose` also carries `how`: `choose(slug, how)` takes `list` (the default),
`nearest` (the picker after "Use my location", the "Nearest" hint's Set) or
`page` (the Location page block). Timbrr Analytics counts picks from it
(docs/analytics.md § Locations, TIM-103).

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

## The blocks

TIM-99, on a site with two or more locations (designs: Doop `HE0wM4iGcv`).
Every one of them draws the page the same for everyone on the server
(cacheable, crawlable: nobody chosen) and fills the visitor's choice in
after load, in room it kept from the start, so nothing moves (CLS 0). The
canvas always shows nobody chosen.

- **Visit, Location source** (`location`: `{ source, slug, before }`, the
  `location` widget; `locationSource` reads it). None, or `'site'`, is the
  site's own details exactly as before: every block saved before, and every
  block on a one-location site. Visit hands over to `TbVisitLocations` (a
  global component named by a string, so a plain Visit's page carries none
  of its code or styles) only with a source and 2+ locations.
  - `one`: that location, all on the server (the primary if it's gone).
  - `all`: every location as a short list (its page, address, open now,
    phone) and one drawn map with every pin.
  - `visitor`: the server draws `before` (`ask`: every location with
    Choose, the soft "Nearest" tag; `primary`: the primary, "Showing … ·
    Change"), and the browser draws the chosen one over it in the same cell
    of a grid. The one underneath stays there, hidden, so the block keeps
    its height. A remembered visitor (`<html data-loc>` from the head check)
    sees quiet bones, not the list, until the choice is drawn.
- **Your location** (`your_location`, the spotlight): the same three states
  in one cell (nobody chosen: "Pick your {word}", Choose, the nearest hint
  on a line kept for it; loading; chosen: photo, open now, address, phone,
  the week with today on its own line, amenities, its page and Directions).
  The heading keeps room for the longest name. Its words take `{word}`.
- **Locations list** (`locations`): cards or rows, the owner's order, a real
  link to each location's page, open now and today's line in lines kept for
  them, "Set as my {word}". Theirs is an outline and a tag (nothing that
  takes room); "Theirs first" moves it to the front with CSS `order`, one rule
  per location keyed on `<html data-loc>`, so a remembered visitor's list is
  in order from the first paint. "Sort by nearest" asks the browser on a tap.
- **The location page** (`location_page`, `builtin`): what the studio
  serves at `/locations/<slug>` (its docs/locations.md § The location page).
  On the server: the name (the page's h1), city and region, address, phone
  and email, amenities, photo, the week with each day's note, special days
  in the next 60 days, a map, all on the location's own clock with its zone
  named once. In the browser: open now, today marked, "Make Denver my
  {word}" (or "Your {word}") and "Your {word} is Evanston."
- **The footer's phone** is the chosen location's once the browser knows it
  (when it has one), else the primary's. It listens for `timbrr:location`
  and imports nothing. The header's phone is TIM-98's.

**Room kept.** `locationRoom(list)` works out, from every location, the most
hours lines (each day could be today), the lines with a note (a phone puts
a note on its own line) and amenity rows; the blocks turn that into a
min-height, on phones too. Everything that comes in later is colour or
words in a line that's already there: today's band, open now, "Your gym".

**Asking the picker (TIM-98).** The blocks never draw a picker or the
Remember step. They send cancelable events on `document`, and the picker
calls `preventDefault()` to take them:

- `timbrr:location-picker` (`detail: { from }`): "Choose your {word}",
  "Change {word}". Untaken, the spotlight lists the locations in its own box
  and Visit's Change goes back to the list.
- `timbrr:location-remember` (`detail: { slug, location, from }`): after a
  block's Choose when `choose()` answered `{ ask: true }`. Untaken, the
  choice lasts this visit only: nothing is written.

Helpers: `locationOpenPicker`, `locationAskRemember`, `locationPick`
(app/utils/location-blocks.js).

**Photos** come in the studio's list as a block's picture (`photo`: `{ id,
src, alt, width, height, placeholder, focal }`); `locationList` keeps the
public fields only, so the blocks read them from the raw list
(`locationPhotos`). Without one, a panel in the brand's colours.

**Single-location proof.** A build of main and of this branch served side
by side against the same stand-in studio: every page with a Visit on a
one-location site (no source, and each source), a page that isn't there,
and a source-less Visit on a 4-location site are the same HTML once asset
names, the build id and the port are taken out.

## Search engines

TIM-102. Everything here comes from `site.locations`, which the studio sends
only for a site with two or more locations and the add-on on, so a
one-location site's structured data, sitemap and addresses are exactly what
they were (`check-listing.mjs` compares them with a gold copy made by the
layer before TIM-102).

**Structured data** (`app/utils/listing.js`, wired in `useTimbrrPage` as before):

- **Home page, and any page with a Visit block:** the business is an
  `Organization` (`@id` `/#business`, name, url, logo, picture, social
  links), with every location as a `subOrganization`: its kind (the site's
  type, e.g. `ExerciseGym`), `@id` `/locations/<slug>#business`, name,
  page, address and phone. The address, phone, hours and price range are
  each location's, so the Organization carries none. `WebSite` as before.
- **Each location's page** (`/locations/<slug>`, the page whose Location page
  block names it): a full LocalBusiness of the site's kind (an Organization
  or NGO site's locations are `LocalBusiness`): name, page, logo, picture
  (the location's photo, else the page's), phone, email, `PostalAddress`,
  `geo` when it has a map point, `openingHoursSpecification` (the notes are
  for people and stay out), `specialOpeningHoursSpecification` from the
  location's special days and holiday rules, worked out on **the location's
  own clock**, the business's `priceRange`, and `parentOrganization`
  pointing at the home page's `/#business`. Then the BreadcrumbList.
- **Why `subOrganization`, not `department`.** Google's local business
  guidelines document `department` for a department inside one store
  ("{store name} {department name}", a pharmacy in a supermarket) and say
  to describe each location as its own `LocalBusiness` with its own url.
  They document neither `subOrganization` nor `parentOrganization`, but
  those are schema.org's words for one business's branches
  (`parentOrganization` replaced `branchOf`), so a gym chain's gyms are
  `subOrganization`s, each in full on its own page. The home node is an
  `Organization`, not the primary's LocalBusiness: one gym's address and
  hours on the home page would say the chain is that gym, and a
  LocalBusiness without an address fails Google's required fields.

**Temporary moves.** The studio answers a location page whose location is
kept but not shown (the add-on off, or in the Trash) with a 302 to the
primary's page or home; `server/utils/studio.js` and `useTimbrrPage` pass
that 302 on as a 302. Every other move is still a 301.

## Filtered lists

TIM-100 (designs: Doop `HE0wM4iGcv`, Home with a gym chosen `O_3wWT4Wt6`,
builder Cards `GU6YQgZFk-`). A collection can have a **Location** field (the
studio's docs/collections.md): its entries say which location(s) they're at,
and an entry set to none is at every one. A Collection list, Cards from a
collection (and a site's own block through `useEntries`) can follow a
location (a Repeat, drawn by the studio as the page is served, only a fixed
one): `source.location`, `{ source, slug, field }`, set in the
studio's Show panel. It has no widget of its own (the `collection` widget
edits it), so a studio from before takes the manifest as it is; the schema
only gains an optional key.
It's optional with no default, so every list saved before reads exactly as
it did.

- **`'one'`:** that location, on the server: `/__timbrr/collections` passes
  `loc=<slug>` (and `lf=<field>`) to the studio, which keeps the entries at
  that location and the ones set to none.
- **`'visitor'`:** the server draws every entry (the page is the same for
  everyone, and crawlers see it all). In the browser, `useEntries` reads
  `window.timbrrLocation.chosen` and the `timbrr:location` event (it
  imports nothing of the runtime, so a one-location site's code is what it
  was) and asks again with `loc`. A list keeps to its `limit` either
  way, so a location never ends up with too few because the server's list was
  cut short: that's why it's asked again rather than filtered here.
- **Room kept (CLS 0).** Collection list and Cards mark themselves
  `data-tb-follow="wait|done"` only while following. They keep the height
  their first list took as their least (a location's list is never longer:
  same limit), Cards keep their columns, and under `<html data-loc>` (a
  remembered visitor, from the head check) the first list is hidden, not
  removed, until theirs comes, so they never see it flash. A runtime that
  says nothing in 4 seconds shows the first list after all.
  Those few styles go in the page's head (`LOCATION_FOLLOW_CSS`, from
  composables/page.js) only on a page that has such a list, on a site with
  two or more locations; no other page's HTML changes.
- **The line** over a Collection list that follows the visitor, on a site
  with two or more: "Every gym · Choose yours" (Choose asks the bar's picker,
  `timbrr:location-picker`), "Evanston and every-gym events · See all gyms",
  and back with "Only Evanston". A row of its own under the heading (two
  lines on a phone), kept from the start, so its words change nothing else.
- **Times** come from the studio already on the entry's own clock, with the
  zone where it isn't the site's ("Sun, Jan 10, 10:00 am MT").
- On a one-location site (or with the add-on off) `loc` is ignored by the
  studio and the line isn't drawn: every entry, as before.

Helpers in `app/utils/location-lists.js` (no imports): `locationFollow`,
`locationListParams`, `locationFollowLine`, `locationPluralWord`,
`formLocationAnswer`, `formLocationShown`.

## Forms

A form can ask **Location** (`type: 'location'`, the studio's docs/forms.md):
a dropdown of the site's locations, sent by the studio as
`options: [{ l: name, v: 0, s: slug }]` on a site with two or more (`[]`
and not required otherwise, and then it isn't drawn). TbForm draws it as a
dropdown and fills in the visitor's chosen location once the browser knows
it (on load and on `timbrr:location`), until they pick for themselves, never
over an answer kept in the browser or filled from the link. A line kept
under it from the start says "From your gym. Change it if it’s somewhere
else." once it's filled in (Doop `Yrs3xAIXfx`). The answer sent is the
location's name, as a dropdown's is; required and show-when rules read it
as a dropdown.

## Checks

`node layer/scripts/check-location-bar.mjs` (in `make check`): the header bar and
picker (see above). `node layer/scripts/check-locations.mjs` (in `make check`): the list, the
cookie and consent (nothing before Remember, Forget, Undo, stale cookies,
http vs https, no storage), the head check, open-now across zones (a Denver
location beside Chicago ones, a members-only note, special hours, a closed
day, closes soon), the nearest (haversine, the edge hint, Use my location),
both endpoints' shape and caching headers, and that a one-location site gets
no list, head script or runtime.

`node layer/scripts/check-location-lists.mjs` (in `make check` and CI): a
list's location source (none parses as before; one, visitor, all; `lf`), the
route passing `loc` and `lf`, useEntries following through the event only,
the blocks' room, the line's words, and the form's Location field.

`node layer/scripts/check-location-blocks.mjs` (in `make check` and CI):
where a block's location comes from, the week, notes, today and special
days on each clock, the words, pins and room, the picker and Remember
events (untaken is a no, nothing stored), the manifest (Visit's source
first with no default, `needs`, `builtin`), and that one-location sites'
Visit and footer are as they were.

`node layer/scripts/check-listing.mjs` (CI): the structured data. A
six-gym fixture (one in Denver, special days around the date line between
the two zones, a holiday said out loud, gyms with and without a map point)
is checked against Google's required and recommended local business fields
and schema.org's shapes, and the one-location fixtures must match
`scripts/fixtures/listing-single.gold.json` byte for byte.
