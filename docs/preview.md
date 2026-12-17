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

## Where the bar sits

TIM-90, `app/review/bar.js`. The bar starts folded to a small pill at the
bottom middle. Dragged, it snaps to the nearest side of the window; the arrow
keys on its grip move it along that side, Shift and an arrow to another side;
Esc folds it. Its place, `{ edge, offset, collapsed }` for a desk and for a
phone, is read and saved through `/__timbrr/live/bar` (`utils/live-routes.js`),
which passes it to the studio's `/api/preview/sites/:slug/bar` with the
visitor's pass: it's kept on the person, so it's the same on every site and
device. A guest (403 there) keeps it in this browser (`localStorage`
`review:bar`). Everyone keeps a copy there, so the bar shows in place at once
and the account's answer only corrects it. It's hidden until then, it waits
at the bottom middle while the list or a panel is open, it always fits on
screen when it opens (`cornerFor`), and it glides only when the browser
doesn't ask for reduced motion.

## On a phone

TIM-91. On a phone (600px wide or less) the bar opened is one short row: the
modes, the open comment count, **More** and fold. More is a sheet holding what
the bar's right end holds on a desk (the save, the page's next step and its
rule) and the pins switch. Everything else is a sheet from the bottom too: the
composer, a thread, the list, and a panel a mode opened. Each has a handle (a
drag down closes it, a tap closes it too), is at most three quarters of the
part of the window that shows, scrolls inside, and keeps the page under it
still. The bar steps aside while one is up.

Sheets and the bar are placed in what `visualViewport` says shows, so Safari's
own bars and the keyboard never cover them (`--rv-below` is what's hidden
under the bottom, `--rv-vh` the height that shows), and above the home bar's
safe area. Fields are 16px so Safari doesn't zoom in on focus.

Live edit's panel opens as a **peek** (`setReviewPanel({ peek: true })`): just
the block's name with Details and Done, and the save and next step in its foot,
so the page stays free to type on. Details, or a drag up, opens the rest:
content first, a file by its file name (changed in the builder), the style
choices folded under Style as on the builder's own tab. Done, or a drag down,
lets the block go.

## Editing on the page (Edit)

The studio's `docs/preview-edit.md` (TIM-81). On the address where a site's
working copy is changed, someone signed in who can change pages picks **Edit**
on the bar (or presses E), and the page's own blocks become editable in place:

- **`app/components/TbLiveEditHost.vue`** draws the page's blocks while Edit is
  on (`pages/[...slug].vue` swaps it in for `TbBlocks`). It provides the same
  canvas context the builder's canvas does (`composables/canvas.js`; field
  names and tools from `utils/canvas-fields.js`, shared with
  `pages/__timbrr/canvas.vue`), so `TbText` and `TbRich` are typed into and
  each block draws its frame and tab. Nothing is dragged or dropped; a block
  from the Library stays locked and its tab opens the builder at it. Links and
  buttons do nothing while editing; a click picks the block.
- **`app/composables/live-edit.js`** holds the copy drawn there and the edits
  waiting to go, and sends them 0.8 seconds after the last one to
  `POST /__timbrr/live/edits`, with the page's version. A 409 stops saving
  until a reload. ⌘Z / ⇧⌘Z undo and redo outside a field.
- **`app/review/live.js`** (the overlay) reads the studio's gate for the page
  (`/__timbrr/live/gate`), registers Edit only when the studio says this person
  can edit here ("Edit on Workshop ↗" one address up), opens the block panel
  (`LiveFields.vue`), and fills the bar's right end: the save, then the next
  step under the site's rules ("Send to Preview", "Make it live"), Ask
  someone (`LiveAsk.vue`), Approve, Request changes (`LiveChanges.vue`) and
  Override. The overlay gained `setReviewPanel` and `actions` on
  `setReviewStatus` (`registry.js`).
- **`app/review/names.js`** holds what each address is called on the bar. The
  studio's gate sends them (`names: { dev, staging, production }`, its
  `SPACE_NAMES`: Workshop, Preview, Live; TIM-85), so the bar says what the
  studio's own screens say. Until the gate answers, or from a studio too old
  to send them, the bar falls back to the plain words in `words.js` (Dev,
  Staging, Live). The overlay hard-codes no product's names.
- **`server/utils/live.js`** passes `/__timbrr/live/<name>` on to the studio's
  `/api/preview/sites/<slug>/<name>` with the visitor's token, only for the
  names in `server/utils/live-routes.js`, only on these addresses (a 404
  anywhere else), and writes only from a page on the same address.

## Opened in Edit, and a studio's phone app

TIM-129 (the studio's docs/phone.md, "The Site tab"). `app/review/app.js`.

- **`?edit=1`** (or `#edit`) opens a page with Edit already on, once the
  studio's gate says this person may edit at this address (`viewer.canEdit`
  and `viewer.working`); anyone else sees the page as before. The overlay only
  loads on a dev or staging address, so it does nothing on a live site. On a
  desk it's the same bar and Edit as ever.
- **`?app=1`**, framed by the studio the site trusts (`NUXT_PUBLIC_STUDIO_ORIGIN`,
  the one `frame-ancestors` allows; without one, in development, a studio on
  localhost), is the studio's phone app around the page. The overlay then
  draws only the editing: no bar, no pins, no comments, "Tap anything to
  change it" until something is tapped, and the tapped thing's sheet. Plain
  words are typed in the sheet (TbText draws them as on the site, picked by a
  tap and outlined with their name: `liveEdit.sheetText`, `liveEdit.field`),
  rich text on the page where its formatting is. The sheet says where it
  lives ("Lives in: Home page · Hero", the page's title from the gate and the
  block's label), folds the block's other settings under "Style and more",
  and ends in Undo (back to how it was when tapped) and Done. The block tabs,
  the hover outline and the Style menu are the builder's and don't show.
- **The studio around it** hears how it's going and may ask two things, by
  `postMessage`, each side checking the other's origin and window (never
  `'*'`): from here `app:state` { path, page: { id, title, version }, save,
  problem, editing, canEdit } on every change; from the studio `app:flush`
  (save what's typed now) and `app:inset` { bottom } (how much of the frame's
  foot its own controls cover). Publishing and Undo are the studio's own.

`scripts/check-review.mjs` checks the flags, who the overlay talks to, that
Edit starts on its own only for an editor at this address, and the sheet.
