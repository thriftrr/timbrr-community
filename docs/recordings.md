# Session recordings: what a site does

Recordings of visitors on a live site, for the owner to watch in the studio
(the Session recordings add-on). The studio's side (turning it on, the
allowance, storage, the player) is in the studio's docs; this is the site's
half: a plugin, a recorder, two banners and three relay routes. The studio's own staff
recorder (its `app/composables/recorder.js`) is the model for the recorder;
the builder canvas's `timbrr:record` (docs/manifest.md) is something else,
the studio recording its own team.

## What turns it on

The page. The studio's page answer (`GET /api/public/sites/:slug/page`,
passed through `/__timbrr/page`) carries, next to `analytics`:

```
recordings: { on: true, maskText: boolean, skip: string[] }
```

or `{ on: false }`, or nothing (an older studio). `skip` is the pages never
recorded: an entry ending in `*` is a prefix (`/members*` is `/members`,
`/members/…` and `/membership`), any other is that one page; a trailing slash,
query or hash makes no difference. Anything malformed is off
(`recordingSettings` in `src/layer/app/utils/recordings.js`).

`useTimbrrPage` (`app/composables/page.js`) puts the tidied settings on
`<html>` as JSON in `data-tb-r`, never on a dev or staging address, a
preview link (`source`) or a `quiet` page. `plugins/recordings.client.js`
reads it and does nothing more unless it's there, the page isn't in a frame,
isn't under `/__timbrr/` (the builder canvas), isn't a preview, and the
visitor has neither Do Not Track (`navigator.doNotTrack === '1'`) nor Global
Privacy Control on, nor said no to a banner (the `timbrr_rec` cookie, below).
Then, once the app is mounted, it loads the recorder
(`app/recordings/record.js`), a chunk of its own; the recorder loads rrweb, a
chunk of its own too, once the studio has said to record. A site with
recordings off downloads neither.

## The recorder

1. **Start**: `POST /__timbrr/rec` with `{ path, w, h, consent }`
   (`location.pathname`, `innerWidth`, `innerHeight`, and `'yes'` when the
   `timbrr_rec` cookie says yes, else `''`), once the first page that isn't
   skipped is shown. The studio decides who is recorded and answers:
   - a 200 `{ id, flushMs, maxMs, notice }`: rrweb is fetched and starts.
     `flushMs` defaults to 10 s and `maxMs` to 30 minutes. With
     `notice: true` the notice banner shows too (below), unless the cookie
     already says yes.
   - a 200 `{ ask: 'consent' }`: the visitor must say yes first. Nothing is
     recorded and rrweb isn't fetched; the consent banner asks. Asked again
     after a yes, it stops instead of asking twice.
   - anything else (a 204 when the visitor isn't recorded): nothing more
     happens this page load.

   `recordingStart` in `app/utils/recordings.js` reads both shapes; anything
   else is nothing.
2. **rrweb**: `maskAllInputs: true`, `maskTextSelector: '*'` when `maskText`,
   `blockClass: 'rr-block'`, `blockSelector: '[data-tb-private], .tb-chat'`,
   `sampling: { mousemove: 100, scroll: 150, input: 'last' }`,
   `checkoutEveryNms: 5 min`, and no canvas, fonts or inlined images. The
   site chat (`TbSiteChat`) and the members' sign-in, join and account column
   (`TbMembersPage`) carry `data-tb-private`, so a recording shows them as
   blank boxes. Mark anything else private the same way. The Meta event's
   address loses its query and hash.
3. **Custom events**: `page` `{ path }` on each start or restart and on each
   recorded page change; `console` `{ level, text }` for console errors and
   warnings, `window.onerror` and unhandled rejections: text only, cut to 500
   characters, objects as `[object]` (never serialized), at most 30 a minute.
4. **Send**: every `flushMs`, or sooner once ~400 KB is waiting,
   `POST /__timbrr/rec/<id>` with `{ seq, path, events }`; `seq` starts at 0
   and goes up with each send that lands. Nothing is sent when nothing
   happened. A network failure or a 5xx is retried next tick; five in a row
   stops recording. Any 4xx (403, 404, 409, 410, 413, 429) stops it for this
   page load. On `pagehide` or the tab going hidden, what's waiting goes with
   `keepalive` when it's under 60 KB.
5. **Skipped pages**: moving into one stops rrweb before it is drawn (what
   was waiting from the page before still goes). Moving out of one starts rrweb
   again once the new page is drawn (`page:finish`), with a fresh snapshot, in
   the same recording, `seq` carrying on.
6. **The end**: `maxMs` after the start, what's waiting is sent and recording
   stops for good. Everything is in try/catch; the recorder's own errors go to
   the console with a `[recordings]` prefix and never break the page.

## The banners

`app/recordings/banner.js`, a chunk of its own the recorder fetches only to
show one. A fixed bar at the bottom of the page, centred, at most 560px wide
with 16px clear at the sides on a phone, in the site's brand variables
(`--site-bg`, `--site-ink`, `--site-border`, `--site-radius`,
`--site-accent` and `--site-accent-ink` for the main button,
`--site-font-body`, `--site-shadow`) with plain fallbacks. Buttons are at
least 44px tall with 16px text. It is `role="region"` with
`aria-label="Recording notice"`: not a dialog, it never takes focus or blocks
the page. It carries `rr-block` and `data-tb-private`, so it is never in a
recording. With the site chat's button on the page (`.tb-chat__open`, 16px
from the bottom right) it sits 76px up, above it. It slides in unless the
visitor prefers reduced motion, and it never throws.

- **Consent** (`{ ask: 'consent' }`): "This site would like to record your
  visit, the pages, scrolling and clicks but never what you type, to see where
  people get stuck." **Allow** keeps yes in the cookie and starts again with
  `consent: 'yes'`, then carries on as any recording does. **No thanks** keeps
  no in the cookie and stops for this page load.
- **Notice** (`notice: true`): "This site records visits, the pages,
  scrolling and clicks but never what you type, to see where people get
  stuck." Recording is already under way. **OK** keeps yes in the cookie.
  **Don't record me** keeps no, stops for good (rrweb, the console hooks, the
  timers; what was waiting is dropped, nothing more is sent), and once any
  send under way is done asks `POST /__timbrr/rec/<id>/forget` with `{}`
  (`keepalive`), so the studio deletes what it already has.

Either way the banner goes. **The cookie** `timbrr_rec` is `yes` or `no`,
set from the browser: `Path=/`, `Max-Age` 180 days, `SameSite=Lax`, and
`Secure` on https. It holds only the answer. With `no` the plugin loads
nothing at all, not even the recorder; with `yes` each start says
`consent: 'yes'`. `recordingCookie` and `recordingCookieLine` in
`app/utils/recordings.js` read and write it.

## The relay

`POST /__timbrr/rec` (start), `POST /__timbrr/rec/<id>` (a piece) and
`POST /__timbrr/rec/<id>/forget` (the visitor's "Don't record me"), in
`src/layer/server/routes/__timbrr/rec/`. The decisions are
`relayRecording` in `server/utils/recordings.js`, which needs no h3 and is
checked by `node layer/scripts/check-recordings.mjs` (part of `make check`).

- An id that isn't `^[A-Za-z0-9_-]{8,64}$`: 404.
- Never recorded, a 204 with no body and nothing relayed (the reasons
  analytics uses, `notCounted`): a dev or staging address, the studio's draft
  cookie (the site's own team), a bot (user agent or Cloudflare's verified-bot
  category), `Sec-GPC: 1`, `DNT: 1`, an `Origin` that isn't this site, or no
  site set. A Worker with no relay secret also answers 204 and relays nothing.
- Bodies: a start over 2 KB, a piece over 1 MB, a forget over 1 KB (by `content-length` and by
  what was read) is a 413; an empty one a 400.
- On to `POST {api}/api/public/sites/<slug>/recordings[/<id>[/forget]]` (the
  slug is `config.public.site`); the body goes as it is, with `x-timbrr-relay`, `x-timbrr-visitor` (the
  visitor's address, an IPv6 /64), `x-timbrr-country` (`cf.country`, two
  letters, `''` when unknown) and `x-timbrr-agent` (the user agent, at most 300
  characters). The studio's status and body come back as they are; a studio
  that times out or can't be reached is a 503.
- Always `Cache-Control: no-store` and `X-Robots-Tag: noindex`; never a cookie.
