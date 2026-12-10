# Session recordings: what a site does

Recordings of visitors on a live site, for the owner to watch in the studio
(the Session recordings add-on). The studio's side (turning it on, the
allowance, storage, the player) is in the studio's docs; this is the site's
half: a plugin, a recorder and two relay routes. The studio's own staff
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
Privacy Control on. Then, once the app is mounted, it loads the recorder
(`app/recordings/record.js`), a chunk of its own; the recorder loads rrweb, a
chunk of its own too, once the first page that isn't skipped is shown. A site
with recordings off downloads neither.

## The recorder

1. **Start**: `POST /__timbrr/rec` with `{ path, w, h }` (`location.pathname`,
   `innerWidth`, `innerHeight`). A 200 `{ id, flushMs, maxMs }` starts rrweb;
   anything else and nothing more happens this page load. `flushMs` defaults to
   10 s and `maxMs` to 30 minutes.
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

## The relay

`POST /__timbrr/rec` (start) and `POST /__timbrr/rec/<id>` (a piece), in
`src/layer/server/routes/__timbrr/rec/`. The decisions are
`relayRecording` in `server/utils/recordings.js`, which needs no h3 and is
checked by `node layer/scripts/check-recordings.mjs` (part of `make check`).

- An id that isn't `^[A-Za-z0-9_-]{8,64}$`: 404.
- Never recorded, a 204 with no body and nothing relayed (the reasons
  analytics uses, `notCounted`): a dev or staging address, the studio's draft
  cookie (the site's own team), a bot (user agent or Cloudflare's verified-bot
  category), `Sec-GPC: 1`, `DNT: 1`, an `Origin` that isn't this site, or no
  site set. A Worker with no relay secret also answers 204 and relays nothing.
- Bodies: a start over 2 KB, a piece over 1 MB (by `content-length` and by
  what was read) is a 413; an empty one a 400.
- On to `POST {api}/api/public/sites/<slug>/recordings[/<id>]` (the slug is
  `config.public.site`), with `x-timbrr-relay`, `x-timbrr-visitor` (the
  visitor's address, an IPv6 /64), `x-timbrr-country` (`cf.country`, two
  letters, `''` when unknown) and `x-timbrr-agent` (the user agent, at most 300
  characters). The studio's status and body come back as they are; a studio
  that times out or can't be reached is a 503.
- Always `Cache-Control: no-store` and `X-Robots-Tag: noindex`; never a cookie.
