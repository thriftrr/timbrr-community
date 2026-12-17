# Block manifest and canvas — contract v1

The wire contract between a site built on `@timbrr/community` and a Timbrr
studio. A studio refuses a manifest whose `version` it doesn't read; adding
fields doesn't change the version, breaking the shape does.

## 1. A block definition

```js
// blocks/hours.js (shortened)
import { z } from 'zod';
import { defineBlock, headlineField, richText, richTextSchema } from '#timbrr/define';

export default defineBlock({
 type: 'hours',               // a-z, 0-9, _; site blocks carry a prefix
 label: 'Hours',
 description: 'From settings, open-now indicator',
 category: 'dynamic',         // content | common | layout | dynamic | cta
 icon: 'hours',               // a name in the studio's icon set; Timbrr's own blocks use their type
 schema: z.object({
  headline: z.string().max(160).default(''),
  items: z.array(z.object({ title: z.string().max(40).default(''), body: z.string().max(60).default('') })).max(10).default([]),
  note: richTextSchema.default(richText('')),
 }),
 fields: [
  headlineField,              // { key: 'headline', label: 'Headline', widget: 'text', inline: true, ai: 'generate' }
  { key: 'items', label: 'Days', widget: 'items', itemLabel: 'title', max: 10, subfields: [
   { key: 'title', label: 'Days', widget: 'text', inline: true },
   { key: 'body', label: 'Hours', widget: 'text', inline: true },
  ] },
  { key: 'note', label: 'Holiday note', widget: 'html', inline: true },
 ],
 defaults: { headline: 'Come by', items: [{ title: 'Mon – Fri', body: '8:00 am – 6:00 pm' }], note: richText('Closed Dec 25.') },
 wys: { headline: [], 'items.*.title': [], 'items.*.body': [], note: ['italic'] },
});
```

**Widgets** (fixed; a manifest can't invent one): `text` · `textarea` ·
`html` (rich text) · `select` · `buttons` (segmented choice) · `items` (a
list of rows with `subfields`; `itemLabel` names the subfield that labels a
row, `max` caps it) · `image` (`{ src, alt }`, plus what the studio's media
library knows when the picture came from there, below) · `nav` (a list of
NavItems, one level of children, `max` caps a level; `navListSchema` in
`schema/define.js`. With `single: true` it holds one `{ label, to }`, a
button: an object, not a list, with no children) · `switch` (a boolean, on
or off) · `form` (a form from the site's Forms, by id: the studio's own
picker) · `group` (one object's keys, with `subfields`, folded away until
they're wanted) · `stepper` (a small whole number between `min` and `max`).

A field inside a `group` may carry `follows: 'phone' | 'email' | 'address' |
'hours'` (Visit's "From site settings"): the studio shows what Site details
holds for it, read-only, with an "Override on this block" switch. Off, the field
is empty and the block draws the site's value; on, the field's own input
appears and what it holds wins. Nothing extra is stored: a field with a value
already has the switch on. A studio that doesn't know `follows` shows the
field as a plain one, so the layer can ship before it.

For a particular kind of value:

| Widget | Holds | Reads |
| --- | --- | --- |
| `number` | a figure: a number, or its text where the schema is text | `min`, `max`, `step`, `unit` (shown beside it, not saved) |
| `range` | the same, set with a slider | `min` (0), `max` (100), `step` (1), `unit` |
| `date` | `YYYY-MM-DD`, or `''` | `min`, `max` |
| `time` | `HH:MM`, 24-hour, or `''` | `step`, in minutes |
| `checks` | any of a set: a list of the checked values, in the options' order | `options` (each may carry `help`) |
| `color` | one of a set, drawn as swatches | `options`, each with `swatch`: the brand color it's filled with (`bg`, `surface`, `accent`, `dark`…, the studio's brand color keys). Never a free color |
| `icon` | one of a set, drawn as icons | `options`, each with `paths`: the `d` of each path on a 24 × 24 grid, drawn as a 2px stroke. A `''` value is "none" and needs no paths |
| `tags` | a few short words: a list of text. With `of: 'title'`, rows that hold the word under that key (`[{ title }]`) | `max`, `placeholder`, `of` |
| `code` | a pasted snippet, as text | `placeholder` |
| `hours` | a week of opening hours, as the site's details keep them: seven rows, Monday first, each `{ closed, open, close }`; `[]` while unset | |
| `table` | a grid of cells: `{ align, rows, header_row, header_col }` (`tableSchema` in `schema/define.js`; below) | |
| `blocks` | a Split's columns: a list of lists of blocks, `[[{ id, type, data }]]` (docs/sub-blocks.md). The studio draws what each column holds, to open, reorder or remove; blocks go in by dragging onto the page. The schema must be a list of lists. A Section (`container`, 2026-12-06) keeps its blocks the same way with exactly one list: the studio draws it as "Blocks inside" with Add a block inside | |
| `shop_product` | a product in the site's connected Shopify store: its handle, `''` while unset. The studio's picker searches the store | |
| `shop_collection` | a Shopify collection in that store: its handle, `''` while unset, picked the same way | |
| `map` | the Visit block's map: `{ look: 'drawn' \| 'street' \| 'satellite', zoom: 1..5 }`, three picture tiles and a five-step zoom | studio Dec 6 or later |
| `location` | which of the site's locations a block shows: `{ source: 'site' \| 'visitor' \| 'one' \| 'all', slug, before: 'ask' \| 'primary' }` (`locationSourceSchema`; docs/locations.md § The blocks). The studio offers it only on a site with two or more locations, as Visitor's choice / One gym / All gyms in the site's word | studio with TIM-99 or later |

A field may also say where the studio's inspector puts it (Dec 6, FB-218): `tab: 'content' | 'style'` (left out, a `buttons`, `select`, `switch`, `color` or `range` field is Style, in the block's "extras" fold; the rest Content), `section: 'What it shows'`, the Content fold it goes in, and on the look fields every block gets, `look: 'colours' | 'width' | 'spacing'`. A `switch` with `follows: 'social'` gets the site's socials from Site settings listed under it.

**A table** keeps `rows` top to bottom, each a list of cells left to right
with one for every column: `{ text, colspan?, rowspan? }`. A merged cell is
the top-left one of its box and says how far it reaches; the cells it covers
stay in their rows, empty, so a cell is always found by its row and column
(the canvas types into `table.rows.2.1.text`). `align` lines each column up
`left`, `center` or `right`. `header_row` makes the first row the column
headings and `header_col` makes the first column name the rows; a heading
never merges into the body. At most 12 columns, 60 rows and 500 characters
a cell (`TABLE_LIMITS`). Cells are plain text. `tableLayout`
(`app/utils/blocks.js`) answers what to draw, and puts right whatever
doesn't fit rather than draw it broken. The schema must be `tableSchema`.
The studio's editor is a grid in the inspector; it reads those limits from
the manifest's JSON Schema. **`table` is a new widget (2026-11-16): a studio
that doesn't know it refuses the whole manifest, so the studio deploys
first.**

A `text` field may say what it holds with `format`: `email`, `tel` or `url`.
The studio then checks it as it's typed (a warning only; what's typed is
still saved) and phones show the right keyboard.

The build checks that `checks`, `color`, `icon`, `select` and `buttons` have
options, that every icon option but "none" has paths, and that a `tags`
field's schema is a list of text (or, with `of`, of objects with that key).

A new widget ships in the studio first: a studio refuses a manifest with a
widget it doesn't have. **`blocks` is new (2026-11-19, the Split block), so the
studio deploys first.**

**In a column** (`docs/sub-blocks.md`). A definition says `inside: true`, or
`inside: 'wide'` for a block that only goes in a column that is half the page
or more, or nothing: a block opts in, and says what its compact form is. It may
also list `insideWithout`, keys of fields the studio leaves out of its inspector
in a column (a layout that needs the page's width). The look fields
(Background, Space above and below, Line above) are never offered there. In a
column a block's root gets `tb-in-column` (and `tb-in-column--wide`) in place of
its look classes, and `useBlockPlace()` says `'page'`, `'column'` or
`'column-wide'`. Both keys are in the manifest, left out unless set; a build
refuses a frame or retired block with `inside`, or an `insideWithout` naming a
field it doesn't have. A `buttons` option may carry `bars`, a list of shares
(`[35, 65]`), which the studio draws as little bars (the Split's ratio).

**Items that arrive one after another** (motion's stagger, the studio's
docs/motion.md). A block that marks its list items with `data-motion-item`
says `has_items: true`; the manifest carries it, left out unless set, and the
studio's `hasMotionItems` (`schema/motion.js`) reads it for the Motion tab and
get_block_type's `has_items`. Built-in blocks are listed in `MOTION_ITEM_TYPES`
instead. A build refuses anything but `true`.

**An image** is `{ src, alt }` at least: `src` is an https address or a
path on the site, `alt` what it shows. One picked from the studio's media
library also carries, all optional (`imageSchema` in `schema/define.js`):
`id` (the library's 16-character file id), `width` and `height` (the
pixels of the file `src` points at, 1 to 12,000), `placeholder` (its
ThumbHash, base64, at most 64 characters) and `focal` (`{ x, y }`, each
0 to 1, where the subject is). `<TbImage>` draws more with each key it
finds: `width` and `height` go on the element so the page doesn't shift
while it loads; a `srcset` is built from the address (the library keeps
WebPs at 480, 960 and 1600 wide beside the master, each only when it's
narrower than the master, so the rule is `mediaSrcset` in
`app/utils/timbrr.js`); the placeholder is decoded in the browser and
drawn behind the photo until it's in; and `focal` becomes
`object-position`, so the crop keeps the subject. A pasted address has
none of them and draws as before, and a site on a layer older than these
keys parses them away and ignores them.

`zoom` (1 to 4, optional) is one placement's own: the photo is scaled about
its focal point inside a box that keeps the block's shape. Without it, or at
1, the picture is the single `<img>` it always was (`scripts/check-image.mjs`).

`optimize` (`false`, optional) is one placement's own: the inspector's
Optimize switch turned off. The picture is then the uploaded file alone, with
no `srcset`, neither the stored widths nor Cloudflare's resizing. Absent means
on.

`altFrom` (`'library'` | `'page'`, optional) says whose alt text it is. The
studio writes `'library'` when a photo is picked and `'page'` once someone
types this page's own. The layer only parses it: the studio's public answer
already puts the library's current alt into a `'library'` value (and into an
older value with no `altFrom` and no alt), so pages pick up alt written in
the media library within a few minutes, without a publish. Any other value
is refused.

`from` (a field key, optional) is only in a collection's page design: the
entry's picture field this image comes from (README § Collections, "A
collection's page design"). The studio fills `src` and `alt` from it as it
serves each entry's page; the layer only parses it.

**Image delivery.** When the site answer's `site` carries `delivery`
(`{ origin, widths, quality }`, set up by the Timbrr team; the key is left
out when it's off), `mediaSrcset` lists Cloudflare resizing addresses
instead of the stored WebPs: one per `widths` entry under the picture's
width, then the picture's own width capped at the largest entry, each
`<origin>/cdn-cgi/image/width=<w>,quality=<q>,format=auto,fit=scale-down,metadata=none/<id>/<version>/master.webp`.
`src` stays the master, and a pasted address or a non-master `src` gets no
srcset either way. `mediaDeliveryUrl` in `app/utils/timbrr.js` is a hand
copy of the studio's; keep the two in step.

**Field flags:** `inline` (drawn through `<TbText>` or `<TbRich>`, so it's
typed into on the canvas), `link` (a text field that holds an address, like
a button's `to`: the studio offers this site's pages or an outside
address; the shared `buttonsField` has it), `ai` (`generate` | `improve` |
`write`, for the studio's writing help, which isn't built yet), `help`,
`placeholder`, `options` (`[{ label, value }]` for `select` and
`buttons`), `single` (for `nav`, above). `select` and `buttons` fields are
the block's style choices: the studio's inspector puts them on its Style
tab.

**Opening in a new tab.** `defineBlock` gives every `link` field, in item
rows and groups too (a button's `to` among them), a companion
`<key>_new_tab` in the schema (`to_new_tab`, `button_to_new_tab`), and a
field for it right after the link: a `switch` labelled "Open in a new tab"
carrying `newTabOf: '<key>'`, shown once the link holds something. It's
true or false when someone chose, left out when nobody did, and left out a
link to another site (`http(s)://`) opens in a new tab and anything else in
place (`opensNewTab` / `tabAttrs` in `app/utils/new-tab.js`; draw every
link through them). The studio draws the field as a box ticked by that rule
until it's clicked, with "Back to automatic" to leave it out again; a studio
that doesn't know `newTabOf` shows a plain switch. The header's and
footer's links keep the same `to_new_tab`, a rich-text link keeps its
choice in its `target` (`_blank`, `_self`, or none) and a collection
Link field in its `newTab`.

### Conditional fields

A field, a list row's field, or one option of a choice may carry `when`: the
studio shows it only while the block's data matches, and the block must not
draw what it hides. A hidden field keeps its data. The question is asked by
one piece of code, `app/utils/when.js`, which is the same file as the
studio's `shared/utils/when.js` (the studio's `scripts/check-when.mjs` fails
when they differ): `fieldApplies(when, data, root)` and
`fieldsThatApply(fields, data, root)`.

```
when  := { key: cond, …, any?: [when, …] }   every key must hold; `any` holds
                                              when one of its whens does
cond  := value | [value, …]                  equals; one of
       | { not: cond }                       the opposite
       | { filled: true | false }            has something in it, or nothing
key   := 'layout'                            in a list row or a group: the row's
                                              own key if it has one, else the block's
       | '^layout'                           the block's, always
```

- Values compare as text: a stepper's `3` matches `'3'`, a switch's `true`
  matches `'true'`. A key that holds a list (`checks`, `tags`) equals a value
  when the list has it: `{ show: 'phone' }`.
- `filled` reads rich text by its words, a picture by its address, a list by
  its rows.
- Two fields may share a key with opposite `when`s, to ask for the same value
  under another name: a button's `label` is "Label", or "Name, read aloud"
  with the icon style; Media's `image` is "Image", or "Poster" for a video.
- An option's `when` takes it out of its list. The option chosen now always
  stays.
- The build (`schema/manifest.js`, and `scripts/check-blocks.mjs` without a
  build) turns down a `when` it can't read, one about a key the block doesn't
  have, and one that compares a choice or a switch to a value it never holds.
  The studio turns the whole manifest down for the first two; its inspector,
  given one anyway, shows the field.
- A studio from before 2026-11-16 reads only `{ key: value | [values] }` and
  reads a row's key from the block, so it hides a field with `not`, `filled`
  or `^`. **The studio deploys first.**

A `buttons` field may say `draws: 'button'` (the shared `buttonsField`'s
`style` does): the studio then lists its options as the buttons they make,
in the site's brand, instead of a row of segments. A studio that doesn't
know it draws the segments.

A button (`buttonSchema`) has a `style` of `solid`, `outline`, `text` (the
words alone with an arrow) or `icon` (a round button that shows only its
icon; the label is still read out), and an `icon`: a key of `BUTTON_ICONS`
(`app/utils/button-icons.js`), `''`, or `{ name, paths }` (`iconDrawing`):
any icon from the studio's full set, carried with the paths that draw it.
`TbButton` draws the icon beside the label, and alone for the icon style (an
arrow when none is picked).

An `icon` field may say `any: true` (the shared `buttonsField`'s does): the
studio then searches every icon it has, not just the field's options, and
saves an icon from beyond them as `{ name, paths }`. So the schema behind an
`any` field must take that shape too. A studio that doesn't know it offers
the options alone. **The layer that sends `any` needs a schema that takes
`{ name, paths }`; the studio can deploy before or after it.**

A definition may list `without: [...]`: look fields (`background`,
`above`, `below`, `divider`) the block has no use for. The key stays in its data;
the inspector doesn't offer it.

The header's `menuAt` (`left` | `center` | `right`) is where the menu sits on
the bar when `layout` is `left`: after the logo, in the middle of the room
between the logo and the buttons, or on the right, straight before the
buttons, with the icons moved after them (FB-140). Phones are unchanged.

In the canvas, a block's tab names how it's set (its `layout`, and its
`background` when that isn't the first option), and on the selected block a
Style button opens the block's top-level `buttons` fields (up to four) as
pills on the page. A pick goes to the studio as `timbrr:edit` with the
field's key and the option's value, so those values must be strings.

**`frame: true`** on a definition marks a site's header or footer
(`site_header`, `site_footer`; § 4, Header and footer). The studio keeps
them in its Library, one block to an item, and never offers them in the
tray. Their `fields` are empty: the studio edits them with panels of its
own, chosen by block type.

**`advanced: true`** marks a block the tray offers only on sites staff
turned it on for; the rest of the time a search finds it, off. That's about
keeping the tray short: it's checked in the tray, never on a save, and
turning one off leaves the blocks already on pages alone.

**`needs: 'locations'`** offers a block in the tray only on a site with two
or more locations (Your location, Locations list), and **`builtin: true`**
never: it's drawn by a page the studio makes itself (the location page's
`location_page`). Older studios ignore both.

**`retired: true`** marks a block a Core block has replaced. It's never in
the tray, and pages that still hold one keep drawing and saving until
they're converted. A block can't be both. `defineBlock` adds the settings
every block has (`background`, `spacing`, `above`, `below`, `divider`) to
everything except a frame or a retired block. `above` and `below` (Space
above, Space below) are unset until someone picks one; until then each draws
as `spacing`, and the studio shows `spacing` in its place (a field's
`fallback` names the key it shows while unset). A block's own padding reads
`--site-space-above` and `--site-space-below`, each falling back to
`--site-space`.

**`presets`** is a list of ways to start a block, `[{ key, label,
description?, data }]`. A preset's `data` goes over the block's `defaults`,
and the build fails if the result doesn't fit the schema. **`keywords`** is
a list of more words the tray's search finds the block by. The manifest
passes all four through as they are, and leaves out what a block doesn't
set.

**wys** lists the formatting tools a rich field allows: `bold italic
underline link h2 h3 ul ol clear`. A field in a list is named with `*` for
the row (`'items.*.body'`). Unlisted rich fields get bold and italic; plain
text fields never take formatting (`[]` says so).

**Rich text** is stored as a document tree, never HTML:
`{ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text',
text, marks: [{ type: 'bold' }] }] }] }` (TipTap's JSON). `<TbRich>` draws
paragraphs, headings (2, 3), lists, blockquotes and line breaks, with bold,
italic, underline and links; links pass `safeHref()` (http(s), mailto, tel,
same-site paths). Nothing a page holds becomes markup.

## 2. The manifest

`GET /__timbrr/manifest.json`, prerendered into static builds, CORS open.

```jsonc
{
 "version": 1,
 "generatedAt": "2026-10-27T18:00:00.000Z",
 "site": "bur-oak",                              // NUXT_PUBLIC_SITE
 "layers": [
  { "name": "bur-oak-site", "version": "0.0.0", "tier": "private" },
  { "name": "@timbrr/community", "version": "0.1.0", "tier": "community" }
 ],
 "widgets": ["text", "textarea", "html", "select", "buttons", "items", "image", "nav", "switch", "group", "form", "stepper", "number", "range", "date", "time", "checks", "color", "icon", "tags", "code", "hours", "table", "blocks", "collection", "collection_field", "story_slot", "quick_facts", "shop_product", "shop_collection", "map", "content", "content_field"],
 "blocks": [
  {
   "type": "hours", "tier": "base", "owner": null, "layer": "@timbrr/community",
   "component": "BlocksHours", "label": "Hours", "description": "From settings, open-now indicator",
   "category": "dynamic", "icon": "hours",
   // "frame": true on a site_header or site_footer; "advanced": true, "retired": true, "needs": "locations", "builtin": true,
   // "presets": [ ... ], "keywords": [ ... ], "loads": ["youtube", ...], "inside": true | "wide", "insideWithout": [ ... ] and "has_items": true the same way: left out unless set
   "fields": [ /* as defined */ ],
   "defaults": { /* parsed through the schema: every key present */ },
   "wys": { "headline": [], "items.*.title": [], "items.*.body": [], "note": ["italic"] },
   "schema": { /* JSON Schema 2020-12, from z.toJSONSchema (input side) */ }
  }
 ],
 "thirdParties": [ /* every service a block can load, below */ ],
 "siteLoads": ["timbrr_hosting", "timbrr_analytics", "timbrr_draft", "google_fonts"], // loaded by every page
 "collectionHooks": { "format": false, "editor": true, "list": [ /* one per hook file, below */ ] } // which kinds of collection hook the site's code has
}
```

### Third parties

`thirdParties` is the list the studio builds a site's "What this site
collects" from (the studio's `docs/adr/0023-web-analytics.md` § 8). It comes
from `schema/third-parties.js`; a block says which ones it can load with
`loads: ['youtube']` in `defineBlock`, and `siteLoads` is what every page
loads whatever its blocks. A site's list is its blocks' `loads` (the ones on
its pages) plus `siteLoads`.

```jsonc
{
 "id": "vimeo", "name": "Vimeo",
 "kind": "load",                       // own | load (the page fetches it) | link (a click goes there)
 "origins": ["player.vimeo.com"],      // "*.x.com" covers subdomains; "anyOrigin": true for an address the owner pastes
 "what": "…", "collects": "…",         // plain words
 "processor": "Vimeo.com, Inc.",       // who receives it; no country is stated
 "cookies": ["vuid", "player", "…"],   // 'none' | a list of names | 'to-be-verified'
 "source": "https://…"                 // where the cookie statement comes from, and when (see the file)
}
```

Every entry says one definite thing about `cookies`: `'none'`, the names the
service's own documentation lists, or `'to-be-verified'` (the studio shows
"Cookie list to be verified" and leaves the row out of the policy text).
`'none'` is allowed only for our own entries (`kind: 'own'`). "May set
cookies" is refused, because it can't go in a policy. A statement about a
service we don't run is looked up in its official documentation, with the
address and date in `source`, never written from memory.

`node layer/scripts/check-embed.mjs` fails the build when an address in the
layer's code isn't listed, when a block's components can load a service the
block doesn't declare (by address, or through `embedSrc`, `embedFrame`,
`useShopRead` or a `Tb*` component the entry names in `via`), when a listed
service has no cookie statement, and when an address used on every page isn't
in `siteLoads`. Adding a service is a new entry first. A block the check can't
see through (a component that reaches an address by a helper that isn't in
`via`) has to be declared by hand.

`collectionHooks` says whether the site's `collection-hooks/` files (docs/collection-hooks.md)
format field values and adjust the entry editor. With `editor: true` the
studio asks the site's `POST /__timbrr/collection-fields` before its entry
editor draws a collection's form. A manifest without it is read as neither; one
whose `collectionHooks` isn't two booleans is refused whole, like any other
shape the studio doesn't read.

`collectionHooks.list` is one entry per hook file, for the studio's Editor
hooks screen. It is read when the site builds (`modules/collection-hooks.js`),
from the site's `collection-hooks/` files and nothing else; a site with none has `[]`.
Adding it doesn't change the manifest version, and a studio that doesn't
know it ignores it.

```jsonc
{
 "file": "collection-hooks/class-price.js", // from the layer's root; the site's own files come first
 "collection": "classes",
 "field": "price",       // or null: `kind` or every field
 "kind": null,           // or "date", "number"…
 "format": false,        // has a format function
 "editor": true,         // has an editor function
 "description": "…",     // the hook's own words, up to 300 characters; "" when it gives none
 "source": "…",          // the file's text, the first 8000 characters, cut with no marker
 "cut": true             // only there when the text was cut
}
```

A layer's tier is its `package.json` → `timbrr.tier`; anything undeclared
is `private`. A block's tier, which picks its shelf in the studio's tray,
follows from that and the definition's `owner` (the brand that
commissioned it):

- `private`: the block comes from a private layer (the site's own code).
- `community`: a shared layer's block with an `owner`, commissioned by one
  site and shared with every site.
- `base`: a shared layer's block with no owner, Timbrr's own library. Every
  block in `@timbrr/community` is `base` today.

A type defined twice, an unknown category or widget, a field the schema
doesn't have (a list's row fields included), an `items` or `nav` field
whose schema isn't a list of objects (an object, for a `single` one), or
defaults that don't parse fail the build.

## 3. What the studio does with it

The studio fetches the manifest from the site's canvas origin, caches it,
and builds the block tray and the inspector from it. Every save is checked
against it: a block type the site doesn't have, or data that doesn't fit
the block's `schema`, is refused (422). The site re-checks on render: a
value that doesn't fit (an older shape, a hand edit) shows its field's
default, and only that value, field by field and row by row, so the rest
of the block stays as it is. Data that isn't the block's at all falls back
to the block's defaults rather than breaking the page. The canvas stops
typing at a text field's `max`, as the inspector does, so a field can't
be typed past what the studio will save.

## 4. The canvas

`/__timbrr/canvas` is client-rendered, `noindex`, and framable only by
`NUXT_PUBLIC_STUDIO_ORIGIN` (any localhost in development, when it's
unset). The frame rule is read per request, so the variable is a runtime
one: no rebuild when it changes. It draws nothing until the studio speaks. It never fetches content
and never holds a token: the studio sends the page.

Every message is `{ v: 1, type, … }`. The canvas only takes messages from
its parent window at the allowed origin, and only sends to the origin that
first wrote to it; the studio only takes messages from its frame, at the
site's origin.

Studio → canvas

| type | payload |
|---|---|
| `timbrr:doc` | `blocks` (`[{ id, type, hidden, data, classes?, anchor?, motion?, show?, lock? }]`; `show` is a show window (README § Show windows): the canvas draws the block anyway, with a chip on its top edge, and outside it a quiet hatch and a "Hidden now" label over full-strength text, never faded; `motion` is how a page's own block arrives (`schema/motion.js`, the studio's docs/motion.md): the canvas draws its class and properties but never hides it; `classes` and `anchor` are the Pro tools' own, cleaned by `blockClasses` / `blockAnchor` and set on the block's root (the anchor only on the live site, as its `id`); `lock` below), `theme` (`{ accent }`), `site` (`{ name, domain, nav, cta?, details?, frame? }` — what the site's header and footer draw; below), `forms` (`{ [id]: form }`, what Form blocks and a footer draw, § Forms), `ownBlocks` (`{ [type]: definition }`, the site's own blocks' live definitions, drawn by `TbOwnBlock`: the studio's docs/own-blocks.md; missing when the site has none), `collections` (`{ lists: { [block id]: list }, raw: { [block id]: data } }`, the entries its collection blocks draw and the kept words of a block whose `{{ tokens }}` the studio filled, docs/README.md § Collections; missing from an older studio, and the blocks draw stand-ins), `mode` (`render`: the page between the site's header and footer; `full`, or missing: the blocks alone), `editable` (`false` when the person can only look: nothing is typed into, dragged or dropped; missing means `true`), `library` (`false` when the person can't open the Library: no Edit in Library pill, and a double-click does nothing; missing means `true`), `endZone` (`false` when the document takes no more blocks, like a Library header, which holds one: no dashed zone after the last block; missing means `true`), `stage` (`true` only for a Library header or footer: the first block goes on the stage instead of the page, below; missing means `false`), `sheet` (`system`: draw the site's design system instead of a page, `TbDesignSystem.vue`, for the Branding editor's preview; blocks are ignored; missing means a page), `changed` (`{ [block id]: [field paths] }`, for a reviewer: each block named gets a gold dashed edge and a Changed tab, and `<TbText>` fields on a changed path a soft mark; missing means none) — the whole page, on every change |
| `timbrr:comments` | `counts` (`{ [block id]: n }`, open comment threads on the page's dev or staging address, the studio's docs/preview-comments.md), `on` (the Comments panel is open: the badges go pine) — a small count in each such block's top-right corner, drawn by `utils/comments-canvas.js`, never taking a click. An empty `counts` takes them away. Ignored on a preview. A canvas that doesn't know it draws nothing |
| `timbrr:replay` | `id`: play that block's motion once (Motion tab's Replay), with the same CSS the live page uses; nothing when the site's Intensity is Off |
| `timbrr:select` | `id` or null. A placement's id selects all of its blocks. `ids`, when more blocks are picked with it (shift, Cmd or Ctrl), lists them: each is outlined too, and the canvas answers with `timbrr:chosen`. Missing means none |
| `timbrr:view` | `scale` — how far the studio scales the frame down to fit; the canvas draws its outlines, tabs and drop zone up by as much, so they read at their real size |
| `timbrr:record` | nothing — the studio is recording this session (rrweb) and can't see into the frame: the canvas loads rrweb and passes what happens on it up to the studio's recorder. Sent again, the canvas sends its whole page afresh, because the studio has taken a new snapshot of its own. Nothing loads until it's asked |
| `timbrr:insights` | `on` — Insights is showing (false takes it all away; nothing is drawn or measured until it's true). With `on: true`: `mode` (`seen`, `heat` or `scroll`), `selected` (the block's id or null), `colors` (`{ best, middle, lowest }`), `blocks` (`[{ id, name, state, since?, hasRow, seen, clicked, rate, rank, reach }]`: `state` is `live`, `new` (not published yet) or `changed`; `rank` is `best`, `middle`, `lowest` or null; `reach` is 0..1, how many of a page's views saw the block), `buttons` (the selected block's `[{ index, clicks }]`, in the order the page's script counts them) and `heat` (`{ <block id>: { size, cells, max } }`, a 20 x 20 grid for the device the canvas is sized to). The canvas draws a veil and a badge per block, the buttons' counts, the heat, or the lines where `reach` crosses 75, 50 and 25 percent. It sits over the page and takes no clicks. The header and footer have no block id and are drawn as "Not tracked". Only numbers and names the studio read go in; the canvas never reads text from a visitor |
| `timbrr:format` | `tool` (`bold` `italic` `underline` `link` `h2` `h3` `ul` `ol` `clear`), with `href` for `link` (empty takes the link off) — applied to the open rich-text field if it allows that tool, ignored otherwise |
| `timbrr:release` | nothing — the studio's keyboard went somewhere other than the format bar (the inspector, the tray): an open rich-text field goes back to text |
| `timbrr:dragover` | `y` (and `x`, across, and `blockType`, what's dragged, when the studio knows) — a block from the studio's tray is over the page, `y` px from its top in the page's own pixels (before any scaling): the canvas puts its drop line where the block would go. A browser lets a drag drop only into documents of the origin it started in, so the studio takes the drop over the frame and says where it is |
| `timbrr:dragleave` | nothing — it left the page; the line goes |
| `timbrr:drop` | `y`, `x`, `blockType` — it was let go there; the canvas answers with its own `timbrr:drop` (`kind: add`, `index`), as for a native drop |

Canvas → studio

| type | payload |
|---|---|
| `timbrr:ready` | `manifestVersion` — repeated every 250 ms until the first `timbrr:doc` |
| `timbrr:size` | `height` — the page's height (the page's own, not the window's, so it goes down as well as up), measured again after every `timbrr:doc` and sent when it changed; the studio sizes the frame to it. With `window: true` (a window preview, `&window=1`) the frame keeps its size and the page scrolls in it. Never sent from the stage, whose frame has a fixed height |
| `timbrr:click` | `id` of the block clicked, or null (a locked block's own `<placement id>.<block id>`); also sent when the caret goes into a field of another block. A click on the site's header or footer in Render view has a null `id` and `side`, `header` or `footer`. A click on an image a block drew with `field`, on an editable canvas, adds `field`, its path (`items.0.image`), and the studio opens that field in its inspector. With shift, Cmd or Ctrl held, or as the third click of a triple-click (`event.detail >= 3`), it also carries `pick: true` and the studio opens the Media library for that field; a triple-click drops the crop its double-click opened (nothing kept). A studio that doesn't know `field` or `pick` just selects the block, and a click without them always does. A click on a link adds `href`, its address as written, and on a link or a button `control: true` and `label` (its words, up to 60 characters; the studio's funnel walk in Analytics makes a step of it); both are ignored by a studio that doesn't know them. With shift, Cmd or Ctrl held on a block other than the selected one, it's only `{ id, extend: true }`: the studio adds that block to what's picked (or takes it out) and answers with `timbrr:select`; the canvas doesn't select it itself. An older studio takes it as a plain click |
| `timbrr:part` | On the stage, a click on the header: `id` (the block's) and `part`, one of `announce`, `logo`, `menu`, `buttons`, `look`. On a menu item it adds `item` (its place in the menu), on a main or second button `button` (`primary` or `secondary`), and on those, the logo or the announcement `rect` (`{ x, y, width, height }` in the frame). The studio opens that section of the header's panel, and a small box beside what was clicked |
| `timbrr:edit` | `id`, `field` (a path: `items.0.title`), `value` — a string for a text field, a rich-text document (`{ type: 'doc', content: […] }`) for an `html` one. The studio takes nothing else |
| `timbrr:focus` | `id`, `field`, `kind` (`text` or `rich`), `label` (the field's name from its definition: `Description`, or `Cards 2 · Title` in a list), `tools` (what the field allows: its `wys` for rich text, none for plain), `active` (the tools on at the caret), `href` (the link at the caret, or null) — when the caret arrives, and again whenever any of it changes |
| `timbrr:blur` | nothing — the caret left the field |
| `timbrr:drop` | `index`, `kind`: `add` (a block from the studio's tray: answering the studio's `timbrr:drop`, or, on a canvas at the studio's own origin, dropped natively as `application/x-timbrr-block`, then with `blockType`) or `move` (with `id`, dragged by the block's tab as `application/x-timbrr-move`). `index` counts the blocks as drawn, and is never inside a locked chunk. Over a Split's column (`[data-split-column]`) the drop goes in the column: `into: { id, column }` is added and `index` counts that column's blocks; a column that won't take the block (`inside`, docs/sub-blocks.md) lights red with the reason and answers nothing |
| `timbrr:dragat` | `y` — while a block is dragged by its tab inside the page, where the pointer is, in px from the page's top in the page's own pixels; `null` when the drag ends or leaves. The page never scrolls itself, so the studio scrolls its room when that's near the room's top or bottom. A studio that doesn't know it ignores it |
| `timbrr:open` | `id` — the placement: Edit in Library was pressed on it, or it was double-clicked. Sent whether or not the canvas is editable |
| `timbrr:chosen` | `top` and `bottom` — where the picked blocks (`timbrr:select`'s `id` and `ids`) are, together, in this frame's pixels, for the studio's bar above them. Sent after each `timbrr:select` with `ids`. A studio that doesn't know it drops it |
| `timbrr:locked` | `id` — the placement: a printable key (no Ctrl or Meta, not held down) other than those `timbrr:flag` and `timbrr:key` carry was pressed while it was selected, on an editable canvas, with no field open. The studio says why nothing happened. A studio too old for `timbrr:key` says nothing for those; the studio deploys first, so no site should meet one |
| `timbrr:flag` | Nothing else: F was pressed in the frame (no Ctrl, Meta, Alt or Shift) with no field open. Keys pressed here never reach the studio, so this is how it opens its Flag something panel. Goes first: such a key doesn't also send `timbrr:locked` |
| `timbrr:key` | `key` (`Delete`, `Backspace`, `n`, `d` or `h`; `ArrowUp` or `ArrowDown`, bare with a block selected to select its neighbor, or with `alt: true` to move it), `alt` — a key for the selected block was pressed in the frame on an editable canvas, with no field open, not on the stage and not held down, with no other modifier. The studio decides what it does, and may ignore it; a studio that doesn't know the message drops it, and a canvas that doesn't send it just has no keys. Such a key doesn't also send `timbrr:locked`. With `mod: true` the key is `z` or `y` pressed with ⌘ or Ctrl (`ctrl: true` for Ctrl, `shift` for Shift), no field open: undo or redo, for the studio's History |
| `timbrr:buttons` | `id`, `labels` — while Insights shows a block's buttons (`timbrr:insights` with `selected`): the words on each of that block's buttons and links, in the order the page's script counts them (`a[href], button`, leaving out the canvas's own tab and Style menu), cut to 60 characters. They are the person's own words, sent so the inspector's numbers can name them. Sent when they change |
| `timbrr:crop` | `id`, `field` (an image's path) and either `focal` (`{ x, y }`, 0..1) and `zoom` (1..4), or `reset: true` — a picture was cropped by hand: a double-click on one its box crops (not `ratio="auto"`, not in a locked block) on an editable canvas opens the crop (a shift, Cmd or Ctrl double-click doesn't: that is `pick`, on `timbrr:click`); drag moves the photo, the wheel or the bar's slider zooms, arrows nudge, Enter or a press elsewhere keeps it, Escape cancels, Reset asks for the library's own. The canvas draws it at once; the studio writes it into the image value and sends the page back. A studio that doesn't know the message drops it |

In the canvas each block sits in a frame (`.tb-frame`): a quiet outline
under the pointer, and when it's selected a pine outline and a tab in the
corner naming it, which is what you drag it by. Both are drawn over the
block, never around it, so the layout is the site's own. Hidden blocks show
faded with their tab always up, saying so; the live site skips them. While
something is dragged over the page, a pine line marks where it will land,
and a dashed zone after the last block ("Drop a block here") takes it last,
unless the studio turned it off with `endZone: false`; on an empty page that
zone is the page. Links don't navigate, and forms
don't send.

**Render and Full.** With `mode: 'render'` and a `site` that has a name
(or at least an address), the page sits between the site's own header and
footer (`<TbSiteHeader>` and `<TbSiteFooter>`, the same components a
site's layout uses; README § Header and footer). They're locked on the
canvas: they carry no block id, can't be selected, typed into or dropped
on, and under the pointer they shade a little and a note says where they
come from ("Header comes from your pages", or "… from the Library" when
the page has a frame, below), adding "· click to open" unless `library` is
`false`. A click on either tells the studio which, with `side` on
`timbrr:click`; the note is a button, so Tab and Enter do the same. A side
the page turned off draws neither. A
drop over the header lands first, over the footer last. With `mode:
'full'` the blocks are drawn alone.

`site` is plain data: `name`, `domain` (the site's address), `nav` (menu
items, NavItems: `{ label, kind: 'page' | 'external' | 'none', to,
to_new_tab?, children?, layout?: 'link' | 'dropdown' | 'mega', desc?, group? }`, one
level of children), an optional `cta` (one NavItem, the header's button) and
an optional `details` (Site details: `{ phone, email, street, city, region,
postal, timezone, note, hours: [{ closed, open, close }], closedDays: [{ from,
to, note, open?, close? }], notice, country, priceRange }`, null from an
older studio). The canvas keeps only strings and items of that shape, at
most 40 a level, and at most seven rows of hours; every link goes through
`safeHref()`.

**NavItem `layout`** says how an item opens: `link` draws no menu (its
children are kept, not drawn, so switching to a link and back loses
nothing), `dropdown` a list under it, `mega` a big menu. Missing is a
dropdown with children and a link without. **`group`**, on a child, is its
column in a big menu. Children without one go in a column headed "More" when
any sibling has one; with none at all they run in three flat columns.

**Header and footer.** `site.frame` is `{ header, footer }`, what this page
has from the studio's Library. Each side is a frame's data (below), `null`
or missing (draw from `nav` and `cta`, as above) or `false` (the page has
none: draw nothing). The canvas brings frame data down to what its schema
holds, and never merges it into `nav` or `cta`. `<TbSiteHeader>` and
`<TbSiteFooter>` read it, on the canvas and on a published page alike, where
it comes from `page.frame` (`useTimbrrPage` puts it on `site`). An answer
without it behaves like `null`, and a site with no frame becomes header data
with the defaults (`headerFromSite`), so there's one way of drawing them.

`headerSchema` and `footerSchema` are in `schema/frames.js`:

```js
// site_header
{
 layout: 'left',                       // 'left' | 'center' | 'button'
 logo: { src: '', alt: '' },           // an image field; empty draws the site's name
 announce: { on: false, text: '', to: '' },  // text 200
 utility: { on: false, links: [] },    // NavEntry[] (a NavItem without children), 6 at most
 menu: [],                             // NavItem[]
 primary: { label: '', to: '' },
 secondary: { label: '', to: '' },
 icons: {
  search: { on: false, to: '' },
  account: { on: false, to: '' },
  cart: { on: false, to: '' },
  phone: { on: false },                // the number from site.details
  language: { on: false, to: '', label: '' },  // label empty reads EN
 },
 look: {                               // all from the site's own colors
  background: 'light',                 // 'light' | 'brand' | 'dark'
  height: 'regular',                   // 'compact' | 'regular' | 'roomy'
  edge: 'line',                        // 'none' | 'line' | 'shadow'
  button: 'filled',                    // 'filled' | 'outline'
  logo: 'medium',                      // 'small' | 'medium' | 'large'
  colors: { bg: '', ink: '', button: '', buttonInk: '' },  // Branding palette keys (utils/brand.js
                                       // BRAND_COLORS: 'accent', 'dark', 'surface'…); '' keeps `background`'s
  font: '',                            // '' | 'display' | 'body': one of the brand's two text fonts
  width: 'page',                       // 'page' (Branding's page width) | 'full' (edge to edge)
  logoPx: {},                          // { desk?, phone? }: a logo height in px, 24–96; unset follows `logo`.
                                       // With one, the bar is the logo plus 8/16/24px (height) above and below
  menuText: { case: 'typed', size: 'm' },  // 'typed' | 'upper' (the bar only, never the phone menu); 's' | 'm' | 'l'
  current: 'none',                     // the page being looked at: 'none' | 'faded' | 'brand' | 'underline'
 },
 showSocial: false,                    // the site's social icons, from site.details.social
 start: '',                            // the studio's starting look; the site ignores it
 sticky: 'never',                      // 'never' | 'always' | 'up'
 phone: {
  style: 'accordion',                  // 'accordion' | 'drill' | 'full' | 'drawer' (a panel from the right)
  pins: { button: false, phone: false, cart: false },
  toggle: 'label',                     // the menu button: 'label' (☰ Menu) | 'icon' (☰ alone)
  buttonAt: 'bottom',                  // the main button in the open menu: 'bottom' | 'top'
  extras: { contact: false, social: false },  // phone and email, social icons, from site.details, in the open menu
 },
}

// site_footer
{
 layout: 'columns',                    // 'columns' | 'centered' | 'slim' | 'row' (every link in one centered row)
 brand: 'name',                        // what stands for the site: 'name' | 'logo' (Branding's) | 'none'
 columns: [],                          // NavItem[]: an item with children is a headed column
 newsletter: { on: false, headline: '', label: '', to: '' },  // words and a link, not a form
 contact: { hours: false, address: false, phone: false },     // from site.details
 showSocial: true,                     // the site's social icons from site.details.social; missing on
                                       // a footer not converted yet, which follows `social`
 look: {
  colors: { bg: '', ink: '' }, font: '',  // palette keys and a brand font, as the header's
  edge: 'none',                        // above the footer: 'none' | 'line' | 'shadow'
  links: { case: 'typed', size: 'm' },  // as the header's menuText, for the footer's links
  current: 'none',                     // as the header's
  social: { size: 'small', color: '' },  // 'small' | 'large'; a palette key, '' the footer's own
  legal: 'quiet',                      // 'quiet' | 'bold'
 },
 social: [],                           // retired: the footer's own list [{ network, to }]. Still drawn, with
                                       // site.details.social's, until convert-blocks folds it into Site details
 legal: '',                            // 300; empty draws "© year name"
 legal_links: [],                      // NavEntry[], 4 at most
 floating: { on: false, label: '', to: '', style: 'plain', color: '' },  // one button fixed in the corner;
                                       // style 'plain' | 'offset' (a white edge and a block of `color`, '' the eyebrow color)
}

Every one of these defaults is how the header and footer drew before it
existed, so a saved frame doesn't move until someone picks something.
```

A frame saved in the shape before this one (`style`, `cta`, `bar`; a
footer's `style`) still draws: the components read everything through
`upgradeHeader` and `upgradeFooter`, pure functions that return the new
shape and hand new-shape data back untouched. `layout` is what marks the new
shape. The see-through header was removed (FB-137): `headerSchema` drops a
stored `transparent`, so a header saved with it draws solid.

The two blocks draw through those same components, so what's built in the
Library is what a page shows. They read the site's name and details from
`TIMBRR_SITE_KEY` (`useTimbrrSite()`), which the canvas provides in every
mode; with no site to read, as on the starter's block shelf, the name is
"Your site". Nothing in them is typed in place.

**The stage.** A Library header or footer is previewed, not edited on the
canvas, so with `stage: true` the first block (a `site_header` or
`site_footer`; anything else draws as usual) goes on a stand-in page instead
of the blocks. A header gets a striped hero and placeholder rows, tall
enough to scroll; a footer gets only a short "end of a page" above it, so it
is in view when the stage opens, and a footer taller than the frame starts
scrolled to the bottom (the studio's FB-158: under the whole stand-in page it
was a screen and a half down, and the stage looked empty). The frame is drawn
by `<TbFrameStage>` through the same component a page
uses. Its `site` is the one sent, with `frame: { [side]: <the block's data> }`. There are no block frames, no selection, no typing and no drops, and
clicking never sends `timbrr:click`, so the studio's panel stays open. A
click on a header sends `timbrr:part` instead, with the block's `id` and
`part`, the panel section it belongs to: `announce` (the announcement or
small links), `logo`, `menu`, `buttons` (buttons and icons) or `look`
(the bar itself). The phone menu's toggle sends nothing. The
header's own controls work and links still don't go anywhere. The frame's
document scrolls, so sticky and slide-away run as on a live
page, which is why the studio gives this frame a fixed height, and why the
canvas sends no `timbrr:size` here. Its width is what the header's phone
menu goes by, under 860px.

**Locked blocks.** A block of a global block or global template has an id of
`<placement id>.<block id>` and carries
`lock: { id, itemId, kind, name, index, count, pages? }`: `id` its placement,
`itemId` the Library item, `kind` the item's kind, `name` its saved name,
`index` and `count` its place among the placement's drawn blocks, and
`pages` how many pages hold it, when the studio knows. A dot
can't appear in a stored id, so `id.split('.')[0]` is always the placement.
Adding `lock` doesn't change the manifest version.

- It draws as the site does: `TbBlockScope` re-provides the canvas to what's
  inside it with `editable` false, so nothing is typed into, and blocks that
  change their drawing for editing don't.
- All of a placement's blocks are one piece, a chunk. Its frames carry
  `data-lock-id`. Any id in the chunk selects all of it, whether that's a
  block's own id from a click or the placement's from `timbrr:select`. One
  ink outline runs around the chunk.
- The first block carries the ink tab: the saved name, "shared", and "on 3
  pages" when `pages` is there ("Wedding tasting · shared · on 1 page"), a
  link glyph and an Edit in the Library pill on hover, with the pointer
  anywhere over the chunk.
  It stays up, and it's what the whole chunk is dragged by, sending the
  first block's id as `move`, unless the canvas isn't editable.
- No drop slot goes inside a chunk: an edge there moves to the
  chunk's nearer end, and that's the `index` sent.
- `kind: 'design'` is a part of a collection's page design around an entry's
  story, in the studio's story editor (README § Collections, "A collection's
  page design"). It's locked the same way and says so all the time, never
  by fading: the design's text at full strength under a warm tint
  (multiplied, so dark ink stays dark), a dashed outline round the chunk
  that darkens under the pointer, and on its first block a pill, "From the
  Program page design", with an Edit design button always showing, which
  asks the studio to open the design (`timbrr:open`, as Edit in the
  Library does).

**Drop slots.** While a drag is on (either kind), the canvas draws a slot on
every edge the block could land on and lights the one it would land on now
(`dropTargets` in `app/utils/blocks.js`): the top half of a block picks the
edge above it, the bottom half the one below. The edges beside the block
being moved are no slot, and letting go there sends nothing. The studio's
`timbrr:drop` over such an edge is answered with nothing too.
- A preview draws locked blocks like any others.

**Preview.** `/__timbrr/canvas?preview=1` draws the page exactly as the
site does, for the studio's previews (the tray's hover preview, the
builder's Preview): no frames, tabs, outlines, notes, typing, drop line or
end zone, and hidden blocks are left out. It provides no canvas context,
so blocks see what they see on the site (`useCanvas()` is null). It takes
`timbrr:doc` (honoring `mode` and `site`; `editable` is ignored) and
nothing else, answers every doc with `timbrr:size` (even an unchanged
one: the frame it's in may have shrunk to measure it), never sends
`timbrr:click`, `timbrr:edit`, `timbrr:focus` or `timbrr:drop`, and its
links don't navigate. It still says `timbrr:ready` until the first doc,
and shows nothing until then.

The studio uses it twice, each with a frame of its own. The tray's hover
preview sends one block, `{ id: 'preview', type, hidden: false, data }`
with the block's defaults, and `mode: 'full'`, in one frame it keeps for
the page view; before each new block it shrinks the frame to measure the
next one, so blocks mustn't size themselves by the viewport (`vh`, `svh`,
`dvh`). A block that should be a screen tall uses `var(--tb-screen, 100svh)`
instead: the site leaves `--tb-screen` unset, so it's the window's height
there, and every canvas whose frame follows its page (not a window
preview) sets it to 800px (site.css), so the page can't grow its own
frame without end. The
builder's Preview sends the page without its hidden blocks, the `site`
(with the page's `frame`), `mode: 'render'` and `editable: false`. It
asks for `?preview=1&window=1`: its frame is a fixed window (the device's
size, or the room there is), so the canvas marks `<html>` with
`data-timbrr-window` and the page scrolls inside it, as on a visitor's
screen, and `timbrr:size` adds `window: true`. A studio that gets a
`timbrr:size` without it (an older canvas, which can't scroll) sizes the
frame to the page instead. Plain `?preview=1` is unchanged.

## 5. Inline editing

`<TbText :data="data" field="items.0.title" tag="h3" />` draws plain text on
the site and a `contenteditable` (plain text only) in the canvas. Each
keystroke goes to the studio as `timbrr:edit`; the studio's copy comes back
in the next `timbrr:doc`, and is left alone while the field has the caret
so it doesn't jump. Single-line fields end on Enter; `multiline` ones keep
line breaks; a paste comes in as text.

`<TbRich :data="data" field="body" />` draws a rich field, static on the
site. In the canvas it's a text box you can click or tab to, which swaps in
`<TbRichEditor>`: TipTap, on an element with the same class and the same
tags, so nothing on the page moves. TipTap only ever loads there; the site
never fetches it. The editor holds every node and mark TbRich draws, so
formatting a page already has stays, but only the field's own tools work:
its `wys` decides the format bar, the keyboard shortcuts (⌘B, ⌘I, ⌘U),
typed shortcuts (`**bold**`, `- ` for a list, `## ` for a heading) and what
survives a paste. A field without headings or lists ends on Enter
(Shift+Enter breaks the line); one with them takes new paragraphs. Escape
ends either. Every change goes to the studio as a document; a string value
(older pages) becomes one on the first edit.

One field has the caret at a time. It tells the studio with `timbrr:focus`
(the studio's format bar names the block and field and lights its tools)
and `timbrr:blur` when it leaves. The bar's tools come back as
`timbrr:format`; the studio hands the keyboard back to the frame first, so
the caret is where it was. Focus leaving a rich field doesn't close it —
a press on the format bar takes focus for a moment, and the tool comes
straight back — so it stays open until a press or the keyboard moves
somewhere else on the canvas, Escape, or `timbrr:release` from the studio. A new value from
the studio (the inspector) is taken whenever the field doesn't have the
caret.

On the canvas a field with nothing in it shows "Type here", so there's
still something to click. Blocks leave an empty optional field out, as on
the site, except the one being typed into (`useFieldShown()`, from the
`active` field above), so clearing a field to start over doesn't take it
away. Blocks that draw text without `<TbText>` or `<TbRich>` are edited in
the inspector only.

`<TbImage :image="data.image" field="image" />` is the same for a picture:
`field` is its path (`` `items.${index}.image` `` in a list). On an editable
canvas it goes on the element as `data-image-field`, with a dashed outline
under the pointer, and a click sends it in `timbrr:click`. The studio does
the rest. On the site, in a preview and in a locked block it adds nothing,
and an image without `field` still selects its block. Anything a block lays
over its photo has to let the click through on the canvas (a full-bleed
Hero's column does, with `.tb-frame` rules), and a block that takes the
pointer on a photo has to leave a plain click alone (Before / after moves
its line only once the pointer has moved).

## 7. Forms

A Form block holds a form's id, in `form`, and a footer's newsletter can too.
The form itself is the studio's (its `docs/forms.md`). The studio sends each
form a page shows in `page.forms`, `{ [id]: form }`, on the page answers, and
`forms` on `timbrr:doc` in the canvas. `useTimbrrForms()` keeps them and
`TbForm` draws one. A form in there is only what a visitor may see: fields,
button words and whether the Human check runs. A studio or a page that sends
none draws nothing for the block.

The browser posts to the site's own `POST /__timbrr/forms/:id`, as JSON
`{ answers, page, elapsed, trap, token }`, or multipart with that as `payload`
and each upload as `file:<fieldId>`. It's relayed to the studio as it came, with
the visitor's address in `x-timbrr-visitor`, and the answer comes back unchanged:

| Status | Body | Means |
|---|---|---|
| 200 | `{ ok, after: 'message', message }` | Taken: show the rich-text `message` |
| 200 | `{ ok, after: 'redirect', to }` | Taken: go to the page at `to` |
| 422 | `{ errors: { [fieldId]: words }, gone? }` | An answer is wrong; `gone` (`{ [fieldId]: [words] }`) names From a collection choices that sold or were taken down while the form was open |
| 428 | `{ challenge, siteKey }` | Pass Turnstile, then send again with `token` |
| 404 | `{ statusCode, message }` | No such form here |

`app/utils/forms.js` is a copy of the rules a visitor sees, so mistakes show
without waiting. The studio's `scripts/check-forms.mjs` holds it to the studio's
own, so change them together.

### From a collection questions

TIM-121 (the studio's docs/forms.md; Doop `HguwIrpp_Y`). A field of type
`entries` offers a collection's entries, read by the studio as it serves the
form: published ones only, everywhere (a preview too: a draft is never offered), at most 50.
It comes as `{ look, card, options: [{ l, v: 0, e?, s?, c?, x? }] }`: `look`
is `select` (a dropdown, words only), `radio` or `checkbox` (several); `l`
is what's sent and kept, as a dropdown's or checkboxes' answer; `e` and `s`
are the entry's id and slug; `c` (`{ img, title, line, meta }`, tokens
filled) is the card the owner designed, drawn by `TbFormEntryOption` in
`card.layout` `row` (thumbnail), `tile` (big photo) or `compact` (a chip);
`x` marks a fixed extra choice ("Not sure yet"), drawn plain with a dashed
edge. With no options it isn't drawn and is never needed.

A link's `?param=` picks the choice whose words, slug or entry id it names
(`formEntryAnswer`). On a 422 with `gone`, TbForm strikes those choices
through and switches them off (a "Gone" pill on a card; the dropdown leaves
them out), clears only those picks, draws a 1px alert border and tint round
the field with the studio's words, and keeps every other answer, with "Not
sent yet. Everything you wrote is still here." over Send. Kept answers
(`utils/form-keep.js`) leave its choices out of the form's fingerprint, so
an entry selling isn't a changed form. Checked by
`node layer/scripts/check-form-entries.mjs` (CI and `make check`).

A block's old `purpose` and words stay in its schema until a later release, for
pages not yet converted, and draw through `TbFormLegacy`.

## Since manifest version 1: the header

`headerSchema` gained `mark` (`logo` or `wordmark`) and `wordmark` (the
words, the site's name when empty). A menu item of layout `mega` may carry
`feature` (`{ image, heading, text, to }`) and `button` (`{ label, to }`). A
dropdown's own `to` is no longer drawn: its label opens the list. Search,
Sign in, Cart and Language arrive switched off unless the studio's feature
flag for each is on for the site.

The site's copies of what it reads from the studio are keyed by the site's
cache epoch (`server/utils/studio.js`), asked for at most every five
seconds per isolate and kept five seconds at the edge, so a page or a site
taken down in the studio is gone from the site within seconds. Behind each
minute's copy stands a day-long copy without the epoch: when the minute's
copy is gone (it ran out, or the epoch moved) the day-long one is served
while one refresh runs after the response, so a studio that's down for a
while takes no page down and a publish on a busy site costs the studio one
call per isolate, not one per visitor.
