# Timbrr Analytics: what a site does

Cookieless counting on a client site. The studio's side (the owner's picks, the
nightly rollup, the screens) is in the studio's `docs/adr/0023-web-analytics.md`;
this is the site's half: a script, a route and a binding.

## The pieces

- **`/__timbrr/a.js`**: the page script, under 3 KB gzipped. Source in
  `src/layer/analytics/a.src.js`, minified by `node layer/scripts/build-analytics.mjs`
  into `server/utils/analytics-script.js` (committed; `make check` fails when it
  is out of date). It stores nothing on the device and sends events with
  `navigator.sendBeacon`. A browser with Do Not Track (`navigator.doNotTrack`
  or `window.doNotTrack` is `'1'`) or Global Privacy Control
  (`navigator.globalPrivacyControl === true`) gets a script that returns
  before anything else: no listeners, no beacon, not one request.
- **`/__timbrr/hit`**: takes the script's events and writes one Workers
  Analytics Engine data point each. Always `204`, whatever was or wasn't
  counted; `400` for a body that isn't one the script sends. Never sets a cookie.
- **`TIMBRR_HITS`**: the Analytics Engine binding (dataset `timbrr_hits`),
  declared in `src/starter/wrangler.jsonc`. A Worker without it serves pages as
  before and `hit` does nothing, so a site that hasn't been redeployed simply
  doesn't count. A Worker that has the binding and `NUXT_RELAY_SECRET` sends
  the secret as `x-timbrr-relay` on its epoch read; that is how the studio
  learns the site can count (no secret sent, the studio shows "Needs an update"
  and turning analytics on only asks for the update).

## What turns it on

The page. The studio's page route answers `{ site, page, analytics }`, where
`analytics` is `{ on, events, fields, id }`. `events` is the kinds the owner picked
(`view`, `leave`, `seen`, `click`, `heat`, `event`). `fields` is the optional
details their questions need (`referrer`, `utm`, `country`, `device`, `agent`);
the hit route writes every other detail empty, whatever the script sent, and a
studio that sends no `fields` gets none of them. `useTimbrrPage` loads the
script only when `on` is true and `events` isn't empty, and tells it what to
send through two attributes on `<html>`:

```html
<html data-tb-a="view,leave,seen" data-tb-p="/about 3f9c…">
```

`data-tb-p` is the page's address and its id. The attributes change when a
client-side move lands on another page; that change ends one view (`leave`) and
starts the next (`view`). An older studio sends no `analytics`, a dev or
staging address never loads the script, and the canvas never does.

On a live page every block's root element carries `data-block-id` (the block's
id). That is how the script knows which block was seen or clicked. A block with
more than one root element doesn't get it and isn't tracked.

## What is sent

One event per beacon entry; a beacon is a JSON array of up to 10.

| Event | Fields |
|---|---|
| `view` | `r` referrer host, `us`/`um`/`uc` UTM, `w` window width |
| `leave` | `s` seconds, `d` scroll depth in bands of 10 |
| `seen` | `b` block id |
| `click` | `b` block id, `i` index of the link or button within the block, `k` `link` or `button`, `h` destination host, `w` window width (only to name the device) |
| `heat` | `b` block id, `x` and `y` as 0 to 100 of the block's box, `w` window width |
| `event` | `n` one of `form_sent`, `shop_handoff`, `video_play`, `booking_open`, `outbound`, `file_download`, `phone_tap`, `email_tap` |
| `location_chosen` | `l` the location's id, `k` how it was picked: `list`, `nearest` or `page` (below, § Locations) |

A `view`, `click` or `event` may also carry `l`, the location picked this visit.

Every event also has `p` (the page's address, no query) and `g` (its page id).
Never text, form answers or selectors.

**Blocks fire an `event` themselves** with
`window.dispatchEvent(new CustomEvent('timbrr:event', { detail: 'form_sent' }))`.
The script sends it only if `event` was picked and a page is being counted.

Who fires what:

- `form_sent`: `TbForm`, once the studio has taken the answers (also before a redirect). `TbFormLegacy` sends nothing, so it fires nothing.
- `shop_handoff`: `TbShopBuy` (Product and Product grid), when the buyer is sent to Shopify's checkout.
- `video_play`: Media's own `<video>`, the first time it plays.
- `booking_open`: Book's buttons and calendar, which carry `data-tb-event="booking_open"`. The script takes that over the guess below, so the link isn't also an `outbound`.
- `phone_tap`, `email_tap`, `file_download`, `outbound`: `a.js` reads any link on a counted page from its address alone: `tel:`, `mailto:`, a known file ending or the `download` attribute, another host. The number, address and file are never sent.

Not fired: a video from YouTube or Vimeo and the Rock Gym Pro frame play inside another site's iframe, which the page can't see into without loading their scripts. The Northwall video hero autoplays as a backdrop, which isn't a visitor pressing play. Both are left alone on purpose.

## How a visitor is told apart

`SHA-256(salt + site + IP + user agent)`, first 128 bits, in the Worker. The salt
is the studio's daily one (`GET /api/public/analytics/salt` with the relay
secret `NUXT_TIMBRR_RELAY_SECRET`, no new secret), kept in `caches.default`
under a made-up address until 00:00 UTC. No salt, no count: there is no weaker
fallback. The IP and user agent are only ever the hash's input.

Not counted: dev and staging addresses, the canvas, a request with the draft
cookie (`timbrr-preview`), a known bot (user agent, or Cloudflare's verified-bot
category), `Sec-GPC: 1`, `DNT: 1`, a request whose `Origin` isn't the site's own.

## The data point

`index1` is the site's id (the studio sends it in the `analytics` answer, `{ on, events, fields, id }`). Blobs, in order: `event`, `visitor`, `path`, `page`,
`block`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `country`,
`device`, `browser`, `os`, `width`, `kind`, `dest`, `name`, `exp1`, `exp2`,
`exp3` (A/B tests, below). Doubles: `seconds`,
`depth`, `x`, `y`, `button`, and `loc` (§ Locations): a point with no location
is written with the first five only, exactly as before. The names are `BLOBS` and `DOUBLES` in
`server/utils/analytics.js`; the studio's nightly task reads by these positions.

## How this site counts visits (`/how-we-count`)

Every site with analytics on has `/how-we-count`, drawn by the layer
(`app/pages/how-we-count.vue`) in the site's own header, footer and look, from
the home page's read, as `/search` is. A site with analytics off answers 404.
It lists only what this site collects, from the `events` and `fields` the
studio already sends (`countedLines` in `app/utils/how-we-count.js`), what is
never counted, that Do Not Track and Global Privacy Control send nothing, how
long it is kept and who counts. It is indexable (it follows the home page's
robots) and never in site search, whose index holds only the studio's pages
and entries. A page the site publishes at that address is shadowed by it.

What the layer reads from the studio's `analytics` answer
(`analyticsSettings`), beside `{ on, events, fields, id }`:

- `retentionDays`: a whole number of days. Missing (today's studio), the page
  says 90.
- `howWeCountLink`: `true` puts "How we count visits" at the end of the
  footer's small-print links, in every footer layout. Missing or anything but
  `true` (or analytics off), no link. A footer turned off (`frame.footer:
  false`) has no link either.

## What isn't counted, counted

For the studio's Checks screen: a hit dropped because it is the site's own
team (the draft cookie), a dev or staging address, or a bot is written as one
data point of its own, in the same dataset (`timbrr_hits`), when the body is
one the script sends and the site has analytics on. One per request, however
many events it carried:

| Position | Holds |
|---|---|
| `index1` | the site's id (as for events) |
| `blob1` | `'skipped'`, the marker: no event is ever called that |
| `blob2` | the reason: `team`, `preview` or `bot` |
| `double1` | how many events the request carried |
| `double2` | how many of them were views |

Nothing else: no visitor hash, path, page, IP or user agent. The day is the
data point's own `timestamp`; count with `SUM(_sample_interval)` (requests)
or `SUM(_sample_interval * double2)` (views). A query for events
(`WHERE blob1 = 'view'`, …) never meets one. `SKIPPED`, `SKIP_REASONS` and
`skippedPoint` in `server/utils/analytics.js`; `handleHit` writes it only with
`tally: true`, which `/__timbrr/hit` passes.

Not tallied: Do Not Track and Global Privacy Control (the script sends
nothing, so there is nothing to count; the route's `DNT`/`Sec-GPC` check stays
as a second line and writes nothing), another site posting here, the canvas,
and a body the script never sends.

## A/B tests

Two versions of one block, A (now) and B (new), shown to visitors on the live
page (the studio's `docs/ab-tests.md` is the contract, its
`docs/adr/0025-ab-testing.md` the decisions). Only a Worker that counts (the
`TIMBRR_HITS` binding and the relay secret) takes part; any other serves A, as
before. The code is `server/utils/tests.js`.

- **Which version.** The epoch read, sent with the relay secret, names the
  running tests, `[{ id, key, split }]` (`siteTests`). A visitor's version of
  a test is `SHA-256(key + "\0" + IP + "\0" + user agent)`, its first 32 bits
  `mod 100 < split` → B (`testArm`). The same device and network keep the same
  version for the whole test, on any day. Bots, `Sec-GPC: 1`, `DNT: 1` and a
  request with no address always get A.
- **The page route** (`/__timbrr/page`) reads the published page with
  `&tests=1`, so the studio sends both versions of each running test's block,
  each marked `test: { id, arm }`; the flag is part of the address, so the
  edge keeps that copy apart. After the members and show-window steps it keeps
  the visitor's version of each, keeps A of a test that isn't running, and
  removes the marks (`applyTests`). A page that had a test block answers
  `Cache-Control: private, max-age=60`, never `public`. The first load gets
  the same version: the page's server render asks this route through Nitro's
  `event.$fetch`, which passes the visitor's `cf-connecting-ip` and
  `user-agent` along (`make check` runs `check-tests.mjs`, which checks it). A
  dev or staging address reads the draft, where B stays hidden, and is left
  alone.
- **The hit route** works the versions out again from the same request and
  writes them on every counted data point: blobs 18 to 20, `exp1..exp3`, each
  `<test id>=<arm>` for the running tests in id order, `''` when fewer run.
  The script sends nothing about tests, and a skipped point carries none.

**Privacy.** Each test has its own random key, which the studio deletes when
the test ends; after that nobody, us included, can work out who saw which
version. The key reaches only this Worker, on the epoch read made with the
relay secret, and is kept in its memory and in a five-second edge copy under a
made-up address, never the studio's. Nothing is stored on the device: no
cookie, no storage, no mark in the page. The IP and user agent are only read,
as for counting, and never written.

## Locations

A site with two or more locations whose owner picked the "locations" question
(the studio sends `location_chosen` in `events` and `location` in `fields`)
counts which location visitors pick (TIM-103; the studio's docs/analytics.md
"Locations").

- **The pick.** The location runtime (`app/locations/runtime.js`) fires
  `timbrr:location` with `source: 'choose'` and `how`: `nearest` from the
  picker after "Use my location" or the "Nearest" hint's Set, `page` from the
  Location page block, `list` for every other row (the picker, Visit,
  Your location, Locations). `a.js` sends `location_chosen` at once.
- **The views after it.** While that pick is in the page's memory, `a.js` adds
  `l` to each `view`, `click` and `event`. Forget, or the location going,
  ends it; Undo puts it back.
- **Never the cookie.** A location remembered from an earlier visit (`tb_loc`,
  set only after the visitor tapped Remember) is not read for counting: the
  visitor agreed to be remembered, not to be counted by it. `a.js` never reads
  a cookie; it only hears this page load's picks. Nothing new is stored on the
  device, and where the visitor is never leaves the browser.
- **As a number.** Every one of the 20 blobs is taken, so the location is
  double6 `loc`: the first 48 bits of its id (`locationKey`), exact in a
  double. The studio makes the same number to read it back
  (`shared/utils/analytics-locations.js`). How it was picked is blob `kind`.
- **Only when asked.** The Worker writes `loc` only with `location` in
  `fields`; without it the point is exactly what it was.
- `/how-we-count` adds "Which of our locations you pick" for a site that counts it.
- Checked by `layer/scripts/check-location-analytics.mjs` (CI).

## Deploy order

Studio first (salt route, then the rest), then this layer, then each site
Worker, which gets the binding from its `wrangler.jsonc`. Analytics Engine has
to be turned on for the Cloudflare account once.
