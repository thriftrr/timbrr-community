# Dev and staging addresses

Every site has private addresses that show its drafts,
`<slug>.dev.timbrr.app` and `<slug>.staging.timbrr.app`. What they show and
who gets in is the studio's call (its `docs/sites.md`, "Dev and staging
addresses"); this is what the layer does.

- **`server/middleware/preview.js`** runs first on every request. On one of
  these addresses it sets the site from the hostname on that request's copy of
  the runtime config, marks the answer `noindex` and `no-store`, and asks the
  studio whether the visitor's token still opens the site. Anyone else is sent
  to the studio's gate. If the studio can't be asked, nothing is served. On any
  other host it does nothing.
- **`server/routes/__timbrr/enter.get.js`** is where the gate sends someone it
  let through: it swaps the one-time code for a token, server to server, and
  keeps it in an HttpOnly cookie on that host.
- **`server/utils/studio.js`** reads drafts instead of published pages on these
  addresses, with the token, and never keeps a copy.
- **`server/plugins/preview-banner.js`** adds the note saying it's a draft
  ("Preview, not live"), and " · new branding" while the branding that address
  draws isn't the live one (`brandNotLive` in the studio's answer; the
  studio's docs/sites.md, "Branding by stage"). The dev address draws the
  draft branding and the staging address Preview's; nothing here picks one,
  the studio's answer carries it.
- **Live.** On these addresses a page the studio serves follows its draft:
  `useTimbrrPage` asks `/__timbrr/stamp?path=` every two seconds while the tab
  is showing, less often while nothing changes (4, 8, then every 15 seconds;
  back to two on a change or when the tab is shown again) (`server/routes/__timbrr/stamp.get.js`, which asks the studio
  with the visitor's token) and reads the page again only when the stamp
  changed, then writes the time into the note. The first answer is followed
  by one more read, since a save can land while the page loads or its tab is
  hidden. A read that fails keeps the page on screen and isn't counted as
  seen, so the next tick tries again (a 401 reloads, onto the studio's
  gate). It stops at a 401 or after 15 failures in a row. Off these addresses the route is a 404 and nothing asks.

- **Comments** (the studio's docs/preview-comments.md). On a site's own pages
  (not `/__timbrr/…`) the note carries `data-review`, and `app/plugins/review.client.js`
  loads `app/review/` (a chunk a live site never fetches) into a shadow root:
  the toolbar (View · Comment, the count, the pins), pins, the composer, a thread
  and the list. Its words are all in `review/words.js` and name no product.
  `review/registry.js` is how later modes and a status join the toolbar
  (`registerReviewMode`, `setReviewStatus`, also on `window.__review`).
  `server/routes/__timbrr/comments/` passes its calls to the studio with the
  token from the cookie (`server/utils/comments.js`), only the paths in
  `server/utils/comment-routes.js`, writes only from this same origin, 64 KB
  (4 MB for a picture) at most; anywhere else it's a 404. The gate lets these
  paths through, as the studio checks the token on each. `scripts/check-review.mjs`.

The layer holds no secret and decides nothing: the studio checks the token on
every read.

**The shared Worker.** `make deploy-preview` ships the starter as
`timbrr-preview`, on the routes `*.dev.timbrr.app/*` and
`*.staging.timbrr.app/*`, with no `NUXT_PUBLIC_SITE`, so one Worker answers for
every site without code of its own.

**A site with its own code** adds its two hostnames to its own routes, which
win over those wildcards:

```jsonc
"routes": [
 { "pattern": "fernhill.com", "custom_domain": true },
 { "pattern": "fern-hill.dev.timbrr.app/*", "zone_name": "timbrr.app" },
 { "pattern": "fern-hill.staging.timbrr.app/*", "zone_name": "timbrr.app" }
]
```

With `NUXT_PUBLIC_SITE` set, a Worker answers only for that slug. A site's own
pages are behind the gate too. What's in `public/` and the built files aren't:
they're code, not content, so don't put anything private there.

`NUXT_TIMBRR_PREVIEW_DOMAIN` changes the domain, `localhost` in development.
