# How a site is served fast

A published page should reach a visitor's screen as if it were a static file.
On a phone over a slow connection, Lighthouse should score it in the 90s. Three
things make that happen. Each one only skips work, so a page drawn the slow
way looks exactly the same.

## The page cache

`server/utils/page-cache.js`, with `server/middleware/page-cache.js` and
`server/plugins/page-cache.js`.

A published page's whole HTML is kept at the edge, in Cloudflare's
`caches.default` in the data center that drew it. Most visits are then answered
without drawing anything or asking the studio. It keeps two copies, like the
page reads underneath it (`server/utils/studio.js`):

- **The minute's copy.** It's keyed by the site's epoch and served as it is.
- **The week's copy.** Once the minute's copy runs out, this one is served at
  once, and the page is drawn again after the response. The Worker asks itself
  for the page with a header only this isolate knows, and that render is kept.

A deploy starts over, because the build id is in every key.

Only what's the same for every visitor is kept:

- a `GET` or `HEAD` with no query string, or one of nothing but campaign tags
  (`utm_*`, `gclid`, `fbclid` and the like);
- with no member, gift or preview cookie;
- on the live site, never a dev or staging address;
- answered `200`, as HTML, with no cookie set;
- drawn by a route that says it may be kept (`useKeepablePage()`: the published
  page routes, `[...slug].vue` and the home page; never `/booking/<token>`,
  `/pay/<token>`, a member's pages or a page a site adds of its own);
- and nothing the page read marked as one visitor's. `/__timbrr/page` sends
  `X-Timbrr-Private: 1` for an A/B tested page, members-only content or a 502,
  and `app/composables/page.js` notes it on the request.

A 404 is drawn every time, so the studio hears about each miss.

The marketing site's script policy names a nonce per response
(`modules/runtime/canvas-headers.js`). A kept page carries the nonce it was
drawn with, and each answer swaps in its own. A kept page skips the rest of the
middleware, so the cache sets the site's headers itself. Each answer says
`x-timbrr-cache: hit` or `stale`.

### Taking something down

The epoch read is off the visitor's path. Once an epoch is known, in the
isolate or in its day-long edge copy, a visit uses it at once and the fresh one
is asked for after the response. So after a take down, the first visitor or
two may still see the page. Everyone after them doesn't. Only a data center that
has never seen the site waits for the studio. That trade was the owner's call,
2026-12-24.

## Nothing in the way of the first paint

`server/utils/inline-head.js` and `server/plugins/inline-head.js`.

Each drawn page puts what it needs before it can paint into the page itself:

- **The site's own stylesheets go inline**, read once per isolate from the
  `ASSETS` binding.
- **Google Fonts are served from the site's own address.** Their `@font-face`
  rules are fetched with a modern browser's user agent, so they're woff2 with
  `unicode-range` subsets. The rules are put inline, with every file pointed at
  `/__timbrr/fonts/…`. That route serves the file from `fonts.gstatic.com`,
  kept a year at the edge and by the browser.
- **Connect to the image origin early.** The page connects at once to the
  origin of its first images (the media library's).
- **Scripts go after the images.** Nuxt's script preloads are marked
  `fetchpriority="low"`. The page is drawn by its server, so its script only
  makes it interactive, and the hero image is what the visitor is waiting for.

This runs on the drawn HTML, so the page cache keeps the result and it costs
nothing per visit. In development (plain Node, no `ASSETS`) the links stay as
they are.

## Less script up front

- **The server fills in the blocks** (`server/utils/live-blocks.js`). A
  published page's blocks, the ones inside other blocks too, have their data
  filled in on the site's server, the way `blockData` would. Each is marked
  `filled`, and so are the header and footer (`frame.header`, `frame.footer`).
  The live site's script then draws them as they come. It holds no block
  definitions and no zod.
- **`TbBlocks` knows a block by its type alone**, from `#timbrr/block-types`, a
  list of the layers' block file names. `check-blocks.mjs` holds every file to
  being named for its type. The canvas, live edit and a preview link provide the
  full definitions (`BLOCK_DEFS_KEY`).
- **Anything unfilled still renders exactly as before.** A list with any
  unfilled block is drawn by `TbBlockFull`, which loads the definitions only
  then. A header or footer that isn't filled loads `schema/frames.js` first
  (`app/utils/frame-parsers.js`).
- **The zod-free halves.** `schema/render.js` (`blockData`, `componentName`,
  `textLimit`) and `schema/frame-render.js` (the header's and footer's small
  sums) need no schema library. `schema/manifest.js` and `schema/frames.js`
  re-export them.

Delaying the hydration of blocks below the fold was tried and left out. A
block that hydrates after the page has finished hydrating reads its data
again, since Nuxt only reuses the server's data while the page first hydrates.
It can then draw differently from what the server sent.

## Measuring

Lighthouse in mobile mode, from `~/.cache/ms-playwright/chromium-*`. On a local
build, run `wrangler dev --config .output/server/wrangler.json --env timbrr`.
The page cache needs Workers' cache, so plain `nuxt dev` shows none of this.
