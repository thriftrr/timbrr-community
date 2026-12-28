# timbrr-community

Timbrr is three pieces:

- **The studio** ([thriftrr/timbrr](https://github.com/thriftrr/timbrr)) —
  the API and the place pages are built. It stores every site's pages and
  holds **no block code**.
- **This repo** — the shared blocks. Each block is defined once here: its
  data shape, how the studio edits it, and the component that draws it.
- **A client site** — a small Nuxt app that extends this layer, adds its
  own theme (and any blocks of its own), and gets its content from the
  studio.

The studio's page builder frames the site's own `/__timbrr/canvas` page and
sends it the draft over `postMessage`. The site draws it with its own
components and stylesheet, so the builder shows exactly what the site will
serve — down to the device width, which is the frame's real width. The
studio learns which blocks a site has, and how to edit them, from the
site's `/__timbrr/manifest.json`. Details: [manifest.md](manifest.md).

## Layout

```
src/layer      @timbrr/community — the Nuxt layer sites extend
  blocks/        one definition per block (defineBlock)
  app/components/blocks/   one component per block (Hero.global.vue …)
  app/components/          TbBlocks (renderer), TbText (inline text),
                           TbRich (rich text; TbRichEditor on the canvas),
                           TbButton, TbImage, TbSiteHeader, TbSiteFooter
  app/pages/__timbrr/canvas.vue   the studio's canvas (and its previews)
  app/assets/site.css      shared styles; --site-* variables theme them
  modules/blocks.js        collects every layer's blocks, serves the manifest
  schema/                  defineBlock, field helpers, manifest builder
src/starter    a plain site on the layer (the template for client sites,
               and the canvas the studio uses in development)
docs/          this, and the manifest contract
makefile       the front door
```

## Quickstart

```
make up        # npm install + the starter on http://localhost:3001
make manifest  # print the manifest the starter serves
```

With no site set up (`NUXT_PUBLIC_SITE`), `/` on the starter shows every
block with its starting content; with one, it's the site's published home
page. The studio (`make up` in thriftrr/timbrr, on :3000) uses
`http://localhost:3001` as its canvas by default
(`NUXT_PUBLIC_CANVAS_ORIGIN`).

## The blocks

Timbrr's own library is 16 Core blocks, 7 Advanced ones a site turns on, the
site's header and footer, and 24 retired blocks on their way out. The type is
the file name in `blocks/` and the block's icon in the studio. Every block can
also set its background, the space above and below it, and a line above it (Section, Spacer and
Divider's old jobs), and a retired block's name is a preset of what replaced
it, so searching the tray still finds it. Why, and how pages move over:
`docs/blocks.md` in the timbrr repo.

**Core**

- `hero` Hero: the page's opener, with its photo beside the words, centered or
  full-bleed behind them.
- `copy` Copy: a headline and formatted text, and nothing else (no picture,
  no buttons, no layout of its own). First in the tray's Content group.
- `text_image` Text & image: words with a photo on either side, or none.
- `media` Media: one image, video or embed link. Its Video address is a
  text field flagged `media: 'video'`, which asks the studio for Choose
  from media beside the box (the studio's media library holds video); a
  pasted link still works, and a studio that doesn't know the flag draws
  the plain box.
- `cards` Cards: 2 to 4 across, as a grid or slider; plain, icon, image, number,
  steps, badge or price.
- `gallery` Gallery: photos in a grid, masonry or slider.
- `logos` Logos: customers, sponsors or brands, in a row or a wall, scrolling or
  still, grouped into tiers.
- `stats` Stats: big numbers with short labels, counting up if you like.
- `quotes` Quotes: one large quote or several.
- `faq` FAQ: questions in one column or two, with topics.
- `pricing` Pricing: plan cards or a price list, with one highlighted.
- `people` People: team, staff or speakers, with a bio and a booking link.
- `feed` Feed: posts, events or jobs, in a grid, list or slider. Items are typed
  into the block; there are no collections yet.
- `visit` Visit: hours, address, map and phone from the site's details, with
  Open now, plus a service area and details of its own. On a site with two or more
  locations, a Location source: the visitor's choice, one, or all
  (docs/locations.md § The blocks).
- `your_location` Your location: the location the visitor chose, its hours,
  address and directions; and `locations` Locations list: every location
  with open now and a link to its page. Offered only on a site with two or
  more locations (`needs: 'locations'`). `location_page` draws each
  location's own page at /locations/<slug> and is never in the tray
  (`builtin`).
- `cta` Call to action: a banner or band with one or two buttons.
- `form` Form: a form from the site's Forms in the studio.
- `signup` Sign-up: an email box that puts visitors on the site's own email
  list (the studio's docs/marketing.md). They confirm from an email first;
  `/__timbrr/signup` relays it to the studio, live site only. Replaces the
  retired `text_club`. "Text me too" keeps a phone number; texts aren't sent yet.
- `donate` Donate: three amounts and Other for a fund, then Stripe Checkout on
  the owner's own account (the studio's docs/payments.md). Needs the Payments
  add-on and a connected bank; without them it draws nothing on the live site.
- `booking` Book a time: services and classes, or (preset Reserve a table) a
  table by party size, then a day and one of the free times, then a name and
  email (the studio's docs/bookings.md). Relayed through `/__timbrr/bookings/*`;
  a deposit goes through Stripe Checkout. The guest's link in every booking
  email is `/booking/<token>`, where they can cancel. Needs the Bookings
  add-on; without it the block draws nothing on the live site, and on a dev
  or staging address booking answers that it opens once the site is live.
- `order` Order: the café's menu with a cart, then pickup or delivery and a
  time (or, from a table code's `?table=` link, to the table), a name and
  email, and Stripe Checkout on the owner's own account (the studio's
  docs/ordering.md). Relayed through `/__timbrr/ordering/*`; the studio prices
  the cart from the menu, the browser sends only ids and counts. Needs the
  Ordering add-on and Payments taking money; without them the block draws
  nothing on the live site, and on a dev or staging address ordering answers
  that it opens once the site is live. Shares its form styles with `booking`
  in `site.css`.
- `table` Table: rows and columns under an optional heading, as real table
  markup. Cells merge across and down, each column lines up left, center or
  right, the first row and the first column can be headings, and it draws
  plain, striped, bordered or compact. Wider than the screen, it scrolls
  sideways in its own box with the row names kept in view. One field holds
  the grid (`widget: 'table'`, docs/manifest.md § Widgets).

**Advanced** (`advanced: true`; staff turn each on per site)

- `before_after` Before / after: two photos and a slider to drag between them.
- `menu` Restaurant menu: items, prices and dietary tags.
- `book` Booking: words and a booking button beside a calendar picture.
- `order_online` Order online: wait time and order buttons.
- `specials` Specials: deal cards with an "Ends" tag (deals come down by hand).
- `reviews` Google reviews: a rating summary and review cards, copied in by hand.
- `instagram` Instagram feed: the handle, a Follow button and tiles you pick,
  not a live feed.
- `studio_demo` Studio demo: a working copy of the Timbrr studio for a page
  that sells it, on a made-up plumber's site. A side rail opens seven rooms:
  the page editor, Collections, Library, Forms, Media, People & access and
  Branding. Visitors add blocks, type, upload, invite and change the brand.
  Nothing leaves the browser and nothing is saved; Start over gives the room
  a fresh copy. The brand chosen in Branding shows in the page editor too.
  "Opens on" picks the first room. On the studio's canvas it holds still, so
  a click selects the block; it runs in Preview and on the site. The studio
  needs no change for it (its icon is `monitor`).

**Community** (`owner` set: commissioned by one brand, on every site's
Community shelf; the type carries the brand's prefix)

North Wall, a climbing gym:

- `northwall_video_hero` Video hero: a headline over a silent, looping
  background video. Words centered, left or bottom left; full screen, tall,
  or a short Banner for an inner page (a picture alone is fine); three
  shades. The picture stands in until the video plays, for anyone who's
  asked for less motion, and on the canvas. There's a pause button.
- `northwall_edge` Ridge edge: the gym's mountain ridge as a block of its
  own. It's pulled up by its own height, so it cuts into the bottom of the
  block above without moving it (not when it's first on the page; a video
  hero above it pads its words and pause button clear). A hero saved with
  the old "Bottom edge: Peaks" still draws that ridge itself until
  `convert-blocks` moves it. Background is the ridge's color (pick the
  block below's), Spacing the room under it; three heights, and the peaks on
  either side. `without: ['divider']` keeps "Line above" out of its inspector.
- `northwall_embed` Embed: another service's page (a booking calendar, a
  schedule, a shop) in a sandboxed frame. Only the address is kept from what's
  pasted, so a pasted script never runs on the site, and only from a listed
  service (`EMBED_HOSTS` in `app/utils/blocks.js`: Rock Gym Pro, Calendly,
  YouTube, Vimeo, Google Calendar and Docs, and a few like them). Anything
  else draws nothing on the site; the Timbrr team adds a service on request.
- `northwall_calculator` Price calculator: how many, tick-box extras, and the
  price they come to. Nothing is charged; its button goes wherever signing up
  happens.
- `northwall_price_groups` Folding price list: prices under group names that
  open and close. Card is the Memberships rate card; Board (the Information
  page) sets the groups side by side as ruled columns of big prices, a group
  with one price as a dark band under them with its badge, then one quiet
  line and link.
- `northwall_prices_visit` Prices & visit: the "Come on out!" section as one
  block. Prices as tiles or a list beside Visit's parts (hours, Open now,
  address, a drawn map, phone and email, from Site details), Visit on either
  side or left out. With no prices and a map (the Information page), the map
  sits left as tall as the details beside it, typed hours tag today's row in
  the browser, and on a phone the map comes last. The prices are typed in, in groups like the price list's,
  or come from a collection through the `collection` picker, grouped by a
  field the owner names (`read`) in the order the picker sorts them. A price
  marked large is drawn across the width under its group, with a badge. The
  plain parts are `app/utils/northwall-prices.js`, checked by
  `node layer/scripts/check-northwall-prices.mjs`.
- `northwall_carousel` Carousel: a row of cards you swipe through, typed in
  or from a collection, the next card peeking in at the edge (the site's
  `.tb-slider`), with one pair of arrows that scroll it by a card and a
  button beside them (All programs). Each card is a tag pill, a line of
  details, a title, three lines of text and a link the whole card follows;
  on hover or focus it takes a dark frame and the gym's hard offset shadow.
  Look: Cards (three across, one on a phone, a picture on top or an icon in
  the corner) or Spotlight (one wide card, picture on one side, words on the
  other). Card color Light, Charcoal or Blue. Nothing moves on its own:
  `autoplay` and `interval` stay in the schema for saved pages but no field
  sets them.
- `northwall_first_visit` First visit: how a newcomer's first visit goes. A
  tagline, headline, a few words and one or two buttons beside numbered step
  cards (three to start with, four at most), each a large number over a title
  and a sentence, in the Prices & visit tiles' look; or the words above and
  the steps under. A small note can sit under the steps. On a phone it all
  stacks, the cards in one column. A step with no title and no body isn't
  drawn, and the numbers count the ones that are.
- `northwall_explore` Explore tiles: the home page's "Explore North Wall"
  section. Two to four tiles across (one on a phone) under a big headline,
  each a framed 4:3 photo with the gym's hard offset shadow over a title, a
  line of summary, a short list of facts (a label, and a bold value at the
  right when there is one) and a text link. The photo and the title go where
  the text link goes; the tile as a whole isn't a link. The tiles are typed
  in (up to four, six facts each), or come from a collection through the
  `collection` picker, each entry read from the fields the owner names
  (`read`: the picture, or the first image field; the summary; the link, or
  the entry's own page; its words, or "Learn more"; a repeating field of
  facts). The plain parts are `app/utils/northwall-explore.js`, checked by
  `node layer/scripts/check-northwall-explore.mjs`.
- `northwall_stats` Stat strip: a few big numbers, each with a small unit after
  it (ft², rooms) and a line saying what it means. A Strip between two thin
  rules, framed Tiles with the gym's hard offset shadow, or a centered Band
  with an icon over each number; "Words beside" puts a headline, an intro
  and a button to the left and the numbers two by two. Numbers are kept as
  `{ value, label }` like Core Stats', so a page's stats carry over, and Count
  up is Core Stats' (words with no digits, like "Weekly", just show).
- `northwall_rooms` Rooms: the Our Gym page's rooms, two to four, each a
  photo, its size (a number and a small unit), a name, a line of summary and
  up to four facts (a bold value, then what it means), with a rich-text note
  of small print under them. No buttons: a room isn't a page. Floor plan
  (the default) sets the photos side by side, each as wide as its room is
  big (to scale from the size's digits, a tiny room at about 15% of the row;
  evenly if any size has no number), and lines every room's facts up on one line.
  Panels puts the words on tall photos and reads best on Dark.
- `northwall_tour` Video & tour: the Our Gym page's "See inside". A YouTube
  or Vimeo video (or a video file) beside a few words and one button, the
  virtual tour. Beside (the default) frames the video with the gym's hard
  offset shadow, the video left or right; Cinema puts it wide under the
  words, for a Dark band. With a poster, the player only opens when its play
  button is pressed (nothing loads from YouTube before then); without one it
  shows straight away. The video title labels the poster and the player.
- `northwall_amenities` Shop & amenities: the Our Gym page's Pro shop. A
  heading and a few words beside a short list of what else is here, each an
  icon, a name and an optional line; no buttons and no links in the list.
  List (the default) puts each icon in a soft square of the link color;
  Photo sets a photo beside the words and a compact list.
- `northwall_faq` FAQ: the Information page's questions in topics, each
  answer a <details> folded until it's opened, one open at a time. Up to 60
  (the core FAQ stops at 30). Index (the default) shows every topic three
  across and turns into chips under 860px; Chips shows one topic at a time.
  Chips are links (?topic=), a #question link opens its answer, and the
  block writes FAQPage structured data for every question.
- `northwall_mosaic` Photo mosaic: a few photos and one button to the full
  gallery. Mosaic (the default) has the first photo large and four beside it
  two by two (four are two by two, three are one large and two, fewer show
  the words alone); Strip runs up to five tall photos edge to edge.

MILK (LUCI, an artist and musician; Micah's site). Every block is drawn
inside `<MilkKitBlock>` (the `.milk` token scope, `components/milk/Kit*.vue`);
the bag lives in the browser (`app/utils/milk-bag.js`, checked by
`node layer/scripts/check-milk-bag.mjs`) and every bar and track row plays
through one shared player (`app/utils/milk-audio.js`). The page's opener
(LUCI title, Page opener, Item, Send order, Order ticket, Brief sent, and
Beat tape's tape page) draws the page's one h1.

MILK's lists can come from the site's collections instead of typed rows
(`from: 'collection'` and a `source`; `milk_item` `from: 'entry'`): Flyer
wall and Item (wear, art), Events (events), Beat list (beats), Beat tape and
Small cards' covers (releases), Pick what you need (services), Rate cards
(rates) and Good to know (faq). Entries are read by fixed field keys
(`app/utils/milk-collections.js`, checked by
`node layer/scripts/check-milk-collections.mjs`); `useMilkEntries` asks for
up to 24 of them (the studio sends twelve a list, so it asks twice), and the
words drawn from a collection aren't editable on the canvas. In a
collection's page design a text field holds `{slug}` (`current`, Item's
`entry_slug`) and the block finds that entry: Item draws it, Flyer wall
leaves it out (`match: 'category'`: its category's others), Events draws it
as the flyer with its About, Beat list keeps the beats whose Release is it,
Beat tape is it, Small cards leave it out. MILK's own placeholders are in
square brackets (`[n]`, `[name]`, `[order]`), since a collection's pages drop
a `{token}` that names nothing; the older curly ones still work elsewhere.
Typed is the default, so saved pages draw as before:

- `milk_header` LUCI header: LUCI's sticky bar (menu button, Wear · Art ·
  Sound, the — LUCI — wordmark, Start a project and the bag with its count)
  with an optional red strip on chosen paths, a full-screen grouped menu with
  a Next up and Pay me direct column, and the bag drawer, which lists the
  visitor's bag and goes on to Send order. Saved once in the Library and
  placed first on every page.
- `milk_footer` LUCI footer: four columns of links, a framed Pay me direct
  box, a huge LUCI and the small print, on the Dark background. Saved once in
  the Library and placed last on every page.
- `milk_bag` Send order: the bag page. "How this works" across the top (the
  four Venmo steps, `app/utils/milk-flow.js`, `MilkPaySteps`), then who it's
  for, Ship it / Pick up (a bag of only beats and tapes has neither: the files
  are emailed), the shipping address as a fieldset (name, two lines, city,
  state, ZIP) for Ship it, their Venmo and notes, beside a paper order ticket
  with the total. Shipping is by boxes (`bagBoxes`: each line's ship size
  counts points, small 1 / medium 3 / large 6, and the points pick the
  smallest box, $10 / $20 / $50, all block fields) or flat. Sends the Order
  request form by field key (the address whole in `address`, and in parts to
  `ship_to`, `address_line_1`, `address_line_2`, `city`, `state`, `zip` when
  the form has them), keeps the order in the browser and goes on to the order
  page. `node layer/scripts/check-milk-bag.mjs` checks the bag store and the
  box maths.
- `milk_ticket` Order ticket: the order page. The exact amount and handle,
  Open Venmo and a QR code of the same pay link (`loads: ['venmo']`; the
  encoder is vendored in `app/utils/milk-qr.js`), the note to copy, what was
  ordered, a live countdown for a 1 of 1 on hold, the next steps and help
  cards. Another device sees "Find your order in your email".
- `milk_hero` LUCI title: the home page's opener, the name huge over a
  painting (or its drawn stand-in) with a caption, and a tagline (a shorter
  one on a phone).
- `milk_intro` Page opener: the top of an inner page. Split, Stack, Hero,
  Giant or Quote, with an eyebrow, a title, a lead, tabs to the page's
  sections, a strip, filter chips (they filter a Flyer wall on the same
  page) and a note card with a button.
- `milk_offers` Offer scroller: big offer panels in a row that scrolls
  sideways past the edge of the page, each a picture, a title, a line and a
  button, with a "01 / 03" counter.
- `milk_flyers` Flyer wall: taped paper flyers in a row or a grid of three
  or four, each a picture, a state tag, a name, a note and a price; prints
  carry size buttons that put that size in the bag. Optional filter chips
  (from a Page opener), facts under the wall and a rich-text foot.
- `milk_item` Item: one product's page. Photos, the name, price, colour and
  size (or a 1 of 1 with its fit), Add to bag, the story and the specs, and
  a sticky add bar on a phone.
- `milk_player` Player: a featured song, or a before/after. Featured centres
  an eyebrow, a big heading and a mono line over the player bar, with
  underlined links under it; Compare labels each track over its bar. Every
  bar and track row on a page plays through one shared player, so starting
  one pauses the rest. A track with no MP3 address still lights up, silently.
- `milk_tape` Beat tape: a tape's cover, player and a way to buy it. The
  feature box sits on another page with a Buy button to the tape's page; the
  tape page has the taped "Digital tape" panel where the visitor picks a
  price (at least the minimum) and puts it in the bag. Share uses the phone's
  share sheet or copies the link.
- `milk_tracks` Track list: beats to play, filter and lease, one row each.
  Mood chips filter the rows, the playing row turns red, rows past a number
  wait behind "Show n more", and Get it opens a small panel to lease (into
  the bag) or ask about an exclusive. A sold-out beat says Gone.
- `milk_rates` Rate cards: three or four prices side by side under a section
  head, each with what's included and a red policy line; one can be featured
  with a red top edge.
- `milk_about` About: who's behind it. Portrait puts a taped photo beside the
  words and three big numbers; Liner notes sets the words, credits and tags
  beside the artist's card.
- `milk_faq` Good to know: a few questions, each answered beside it, all
  open.
- `milk_steps` Steps: two to four numbered steps under a heading with a line
  or link beside it, plain, boxed in a framed panel, or as a band for the
  Soft background.
- `milk_services` Pick what you need: service tiles to tick, each with a
  "from" price; a bar adds up the typical price of what's ticked and links
  down to the brief. Picks are shared with the Studio brief and can be set
  with `?need=`.
- `milk_brief` Studio brief: the project brief: what was picked, what they
  have, how many songs, the details, references, deadline, files and
  contact, sent to the site's Hire form, then on to the Brief sent page.
- `milk_brief_sent` Brief sent: the thank-you page for a brief, with what was
  sent read back on a taped paper ticket in the tab it was sent from.
- `milk_events` Events: dated rows of shows and drops (greyed for past
  ones), with an optional big paper flyer for the next one that adds itself
  to a calendar and links to directions.
- `milk_signup` Drops list: a framed email signup sent to one of the site's
  forms.
- `milk_cta` Flyer band: a taped paper flyer asking people to get in touch,
  a big quote card with red brackets, or a dark band with two buttons and
  ways to reach him.
- `milk_cards` Small cards: a row of dashed cards with little drawn
  wireframes, or square covers that link.

**Bar Pool Tables** (`owner: 'Bar Pool Tables'`; the kit is
`app/components/bpt/KitBlock.vue`: the `.bpt` scope, its `--bpt-*`
variables read from the brand, and the primitives the blocks share)

- `bpt_header` Bar Pool Tables header: a night-felt bar with the logo, the
  pages, the phone number and one button; on phones a Call pill and a
  full-screen menu. An ordinary block, saved once in the Library and placed
  first on every page.
- `bpt_hero` Felt page head: eyebrow, headline, a line, buttons, an optional
  photo with its caption and up to three numbers. Home, Page or Compact.
- `bpt_package` Ready-to-Play Package: the add-on card, with photos, what is
  in it, the price, an optional crossed-out price and offer line, and an
  Added state.
- `bpt_room_fit` Will it fit?: pick a table size and see the room it needs,
  drawn to scale from the inch values, with every size in a table beside it.
- `bpt_table_list` Tables for sale: a collection's entries grouped by a
  field (size), with chips that filter, the first card of a group large on
  phones and the rest as rows.
- `bpt_sold_wall` Sold wall: a big number, bars by size that filter a wall of
  sold tiles, and a viewer that opens a tile large.
- `bpt_action_bar` Phone action bar: Call and one button pinned to the bottom
  of the screen on phones, or a price with the button on a table's page.
- `bpt_table_head` Table page head: the top of one table's page in a
  collection's page design: the entry's photo, status, number, name, a large
  price, two lines of facts and the Ask and Hold buttons. Can own the h1.
- `bpt_sizes` Shop by size: each table size drawn to scale from its inches,
  with a big numeral, how many there are and the room it needs.
- `bpt_steps` Steps: up to six steps numbered with pool balls, on a dotted line.
- `bpt_checks` Checklist: lines with a chalk tick, in one list or titled
  groups, with an optional photo beside them.
- `bpt_letters` Letters: customers' letters as paper notes with a signature
  and a postmark, and one set large on felt.
- `bpt_specs` Specs: label and value rows, with total rows, on the page or
  as a spec sheet.
- `bpt_faq` Questions: a folding list on native details/summary.
- `bpt_figure` Framed photo: one photo whole at its own ratio, matted, with
  its caption; or edge to edge.
- `bpt_form` Framed form: a Timbrr form drawn by TbForm inside a paper sheet or
  a felt card, with a head and a few lines beside it.
- `bpt_gallery` Photo prints: a table's photos as matted prints, one large or
  an even grid, opening large in a viewer.
- `bpt_prose` Story: a few paragraphs of plain words from the page's left
  line, with an optional head.
- `bpt_closing` Closing band: a felt band with a headline, one button and the
  phone number set large.
- `bpt_marquee` Makers strip: a slim line of names in the italic, still or
  drifting.
- `bpt_builder` Order a table: the buyer picks a size, maker, finish (photos
  of tables that sold), cloth and coin box, ticks the package, and sends it
  to the picked form by its questions' words. Links can pre-pick (?size=7′).
- `bpt_marketplace` Marketplace link: the Facebook mark and a brass button
  out to Randy's Facebook Marketplace listings, as a card or a wide band.
- `bpt_kits` Play kits: good, better, best side by side, each a card with a
  pool ball, its rank and name, what's in it and a button; one can be
  featured in felt and brass. A price shows only when one is typed.

The kit also holds the pieces that make the set its own: `.bpt-sights` (the
three diamonds of a rail), `.bpt-head` (a section's opening), `.bpt-em` (the
one italic phrase of a headline; the kit loads that face), `.bpt-ball`,
`.bpt-tag`, `.bpt-well` and `.bpt-more`.

Motion: a bpt block's root gains `.bpt-in` when it scrolls into view, and a
line of script in the head marks the page `html.bpt-js` before first paint
(not for a visitor who asked for less motion). A block marks its pieces
`data-bpt-rise`, `data-bpt-pop`, `data-bpt-draw` (an SVG stroke with
`pathLength="1"`) or `data-bpt-grow` and orders them with `--i`; the kit
holds the CSS and a four-second failsafe, and nothing is hidden without
script or on the studio's canvas.

**Lake Julian Trout Farm** (`owner: 'Lake Julian Trout Farm'`; the kit is
`app/components/lj/KitBlock.vue`: the `.lj` scope, its `--lj-*` variables
read from the brand (trout stripe, spring water, reel brass), paper grain,
the water line and the branded scrollbar; shapes in `schema/lj.js`; "open
now" in Central time from a block's season in `app/utils/lj-season.js`,
with `?now=2027-06-12T10:30` to preview another moment)

- `lj_header` Lake Julian header: an announcement bar on spring water that
  starts with a live "Open now · until 4 PM" / "Off-season · reopening
  April 3 · 96 days to go", then the family's message and a link; under it
  the round badge and name, the pages, a Call button with the number and
  Plan your visit. The announcement scrolls away and the bar sticks; on
  phones a Call pill and a full-screen menu.
- `lj_hero` Lake Julian hero: a big photo with the headline, buttons and
  good-to-know chips held to the page's measure, a handwritten caption, or
  the words beside a tilted framed photo.
- `lj_facts` Lake Julian facts: three to five icon facts on one card that
  can tuck up over the block above.
- `lj_steps` Lake Julian steps: numbered red-and-white bobbers on a dotted
  fishing line, with a handwritten note.
- `lj_ponds` Lake Julian ponds: a card per pond with a paper catch tag on
  its photo and dotted spec rows.
- `lj_story` Lake Julian story: words and a pull quote beside a tilted old
  print with a handwritten caption and a second print tucked on its corner.
- `lj_timeline` Lake Julian timeline: the story decade by decade on a
  stream line, prints swapping sides.
- `lj_then_now` Lake Julian then & now: drag between an old (sepia) and a
  new photo of the same place; a real range input.
- `lj_faq` Lake Julian questions: real `<details>` beside a Still-curious
  card, with topic chips and `#faq-<n>` links that open their answer.
- `lj_panels` Lake Julian invitation panels: one or two big panels (spring
  water, trout or paper), icon chips and buttons; one panel takes a photo.
- `lj_gallery` Lake Julian photo reel: prints that run off the page's edge
  with handwritten captions, arrow buttons and a branded scrollbar.
- `lj_visit` Lake Julian visit: the live status, the week's hours from the
  season with today marked, the address, phone, how to find the gate and
  a map (or a photo).
- `lj_page_hero` Lake Julian page opener: an inner page's heading on spring
  water with a tilted photo and a water line into the page.
- `lj_footer` Lake Julian footer: spring water rising out of the page in a
  wave, a big sign-off with buttons, the badge and a line about the farm,
  the pages, today's status with hours and address, the phone and socials,
  small print and Back to top.

**Retired** (`retired: true`; never in the tray, and they still draw and save
until pages are converted)

`richtext`, `story`, `columns`, `grid`, `services`, `trust_badges`,
`brands_carried`, `testimonials`, `team`, `news`, `events`, `jobs`, `hours`,
`location`, `contact_details`, `service_area`, `call_now`, `gift_cards`,
`announcement`, `request_quote`, `text_club`, `section`, `spacer`, `divider`,
`northwall_table` (North Wall's two-to-five-column table; the Core Table
replaces it).

**Header and footer** (`frame: true`, so never in the tray; below)

- `site_header` Header: three layouts, an announcement and utility row, a
  menu of links, dropdowns and big menus, buttons, icons, and how it behaves
  on a scroll and on a phone.
- `site_footer` Footer: columns, centered or slim, with a newsletter link,
  contact details, social links, small print, and one floating button that
  stays in the corner of every page.

A Form block shows a form from the studio's Forms, and sends for real
(`docs/manifest.md` § Forms). The retired `request_quote` and `text_club` draw
real fields and send nothing until they're converted (Sign-up is
`text_club`'s working replacement). Every block's tray
description is the design's;
a few (hours and contact details "from settings", events "past ones
hide", specials "expire themselves") describe where they're headed, not
what they do today.

## Adding a block

1. `src/layer/blocks/<type>.js` — `defineBlock({ type, label, description,
   category, icon, schema, fields, defaults, wys })`. `schema` is a zod
   object; every field needs a default. `fields` drive the studio's
   inspector, with the fixed widget set in [manifest.md](manifest.md).
2. `src/layer/app/components/blocks/<Type>.global.vue` — gets `data` (the
   block's data with defaults filled in). Draw text through
   `<TbText :data="data" field="headline" tag="h2" />` so it can be edited
   in place on the canvas, rich text through
   `<TbRich :data="data" field="body" />`, links through `<TbButton>` or
   `safeHref()`, images through `<TbImage :image="data.image" field="image" />`
   so a click on the canvas opens them in the inspector. An optional field that's
   empty isn't drawn: gate it with `const shows = useFieldShown()` and
   `v-if="shows('tagline', data.tagline)"` (a row's field by its path,
   `` shows(`items.${index}.body`, item.body) ``). That also keeps the field
   on the canvas while it's being typed into, so clearing it to start over
   doesn't lose the caret.
3. Style it in the component's own `<style>` (not scoped) with `--site-*`
   variables, so every site's theme applies.

A broken definition (unknown widget, a field the schema doesn't have,
defaults that don't fit) fails the build and names the block.

A site's own blocks work the same way: `blocks/` and
`app/components/blocks/` in the site's repo. Give their types a prefix
(`buroak_roast_process`) so they never collide with shared ones; a
collision fails the build.

## A client site

```js
// nuxt.config.js
export default defineNuxtConfig({
 extends: ['github:thriftrr/timbrr-community/src/layer#main'],
});
```

Set `NUXT_PUBLIC_SITE` to the site's slug in the studio,
`NUXT_PUBLIC_STUDIO_ORIGIN` to the studio's origin (only that origin and
the site itself may frame its pages) and, when it isn't `https://timbrr.app`,
`NUXT_TIMBRR_API` to the studio its pages come from. When the studio has a
relay secret (its `NUXT_RELAY_SECRET`), set the same value as the secret
`NUXT_TIMBRR_RELAY_SECRET`, or the studio won't take this site's word for
which visitor sent a form. Theme it by setting
the `--site-*` variables in its own stylesheet. That's a whole site: the
layer serves everything else from what's published in the studio, in the
site's own Worker, so publishing is live within a minute with no rebuild:

- `app/pages/[...slug].vue`: any address. It asks the site's own server
  for the published page there and draws the site's header, the page's
  blocks and the site's footer, exactly as the canvas draws them in Render
  view, with its head tags (title, description, canonical, Open Graph,
  noindex). The page's header and footer from the Library, if it has them,
  come with it as `page.frame`, and `useTimbrrPage` hands them on as
  `site.frame`, so neither this page nor a site's own needs to do anything
  about them. Nothing published there is a 404, drawn by `app/error.vue`
  in the site's own look: the home page's header and footer (read with
  `useTimbrrPage('/', { quiet: true })`, which sets no head tags and loads
  no analytics), "We couldn't find that page", the search box when site
  search is on, the menu's first four pages and the opening hours from
  Site details. Still a 404, still noindex. An old address of a page's
  (it moved, or was deleted while live) comes back from the studio as a
  404 with `data.redirect`, like an entry's, and is a 301 here.
  A site's own page wins for its address, which is why the starter's
  `pages/index.vue` draws the published home page itself once a site is
  set (`useTimbrrPage('/')`), and the block shelf otherwise.
- `GET /__timbrr/page?path=…`: the site's server asking the studio's
  public API (`GET /api/public/sites/:slug/page`, published pages of
  approved sites only) and keeping the answer in Cloudflare's edge cache
  for a minute. The browser never talks to the studio. While an A/B test
  runs on the page, each visitor gets only their version of the tested
  block, privately (docs/analytics.md, "A/B tests").
- `POST /__timbrr/rec` and `POST /__timbrr/rec/<id>`: session recordings
  of visitors, when the owner turned them on, relayed to the studio
  (docs/recordings.md).
- `/f/<slug>` and `GET /__timbrr/share?slug=…`: a form's share page (the
  studio's docs/forms.md, "Share link"). The page shows the site's logo or
  name, the live form (`TbForm`, so it sends, checks and thanks as the Form
  block's does) and a line with the site's name, address and domain; a
  link that is off, or never was, is "This form is closed" with a 404. The
  server asks `GET /api/public/sites/:slug/share/:shareSlug` (a dev or
  staging address, the working copy) and keeps the answer a minute at the
  edge. It is the one route other sites may frame, since it is what the
  embed snippet frames (`frame-ancestors *`, and every other page keeps
  `'self'` and the studio), and it is never indexed. It wins over a site's
  own page at `/f/<something>`. `scripts/check-share.mjs` checks it.
- `GET /sitemap.xml` and `GET /robots.txt`, from the published pages. With
  no `NUXT_PUBLIC_SITE` (the starter, the shared canvas) robots.txt turns
  every crawler away and every page says `X-Robots-Tag: noindex`, since
  Cloudflare's managed robots.txt can put an "Allow: /" in front of ours.
  A site mustn't ship its own `public/robots.txt` or `public/sitemap.xml`,
  which would shadow these.
- `/__timbrr/preview/<token>`: a preview link (the studio's
  docs/publishing.md, "Preview links"): a page's working copy, not live
  yet, for someone the team shared it with, drawn like any page
  (`useTimbrrPage` with `source`) under a slim bar, with comments pinned to
  blocks. `/__timbrr/share/<token>` (GET) and `/__timbrr/share/<token>/comments`
  (POST) pass the read and a comment on to the studio from the site's
  server, the comment with the visitor's address and the relay secret as a
  form send does. Never cached, never indexed; on a dev address these paths
  skip the sign-in gate, since the token is the key. Comment words are
  only ever drawn as text.
- `/__timbrr/canvas` and `/__timbrr/manifest.json`: what the studio edits
  the site through. In the studio, Site settings → Site code is where the
  builder finds them (staff only); a site whose code is deployed sets it to
  the site's own address, so its pages are edited in its own theme.

The starter (`src/starter`) is the smallest one, and Thriftrr
(`thriftrr/thriftrr`, dimensionValue `v2`) the first real one; its
`docs/README.md` walks through running and deploying one.

## The Timbrr site

timbrr.app itself is a site in the studio (slug `timbrr`, built in), and
the starter is its code: `env.timbrr` in `src/starter/wrangler.jsonc`
deploys the same build a second time as the Worker `timbrr-site` on the
route `timbrr.app/*`, with `NUXT_PUBLIC_SITE=timbrr` and the studio as its
API. The studio Worker keeps its own paths (`/forestrr`, `/api`, `/auth`,
`/help`, `/media`, `/oauth`, `/mcp`, `/.well-known`) through more specific
routes in its own config, so a new studio path needs a route there before
it's reachable. `make deploy-timbrr` builds and ships it; `make deploy`
still ships the canvas. Its pages are edited in the studio like any
site's, and until its home page is published `/` is the 404 page.

## Header and footer

Every site gets a default header and footer: `<TbSiteHeader :site="site" />`
(the site's name linking home, its menu, and a button if it has one) and
`<TbSiteFooter :site="site" />` (the name, the menu as a column of links,
and the small print: © year and name). There's one way of drawing each: a
site with no header of its own becomes header data with the defaults. Both
take one `site` object:

```js
{
 name: 'Bur Oak Coffee',
 domain: 'buroak.coffee',
 nav: [
  { label: 'Visit', kind: 'page', to: '/visit' },
  { label: 'Beans', kind: 'none', layout: 'mega', children: [
   { label: 'Single origins', kind: 'page', to: '/shop', desc: 'Rotating lots, roasted weekly' },
  ] },
 ],
 cta: { label: 'Order online', kind: 'external', to: 'https://order.buroak.coffee' }, // optional
 details: { phone: '(815) 555-0142', street: '', city: '', region: '', postal: '', hours: [], closedDays: [], notice: false, country: 'US', priceRange: '' }, // optional: Site details
 listing: { type: 'CafeOrCoffeeShop' }, // optional: the schema.org type for structured data
}
```

Menu items are NavItems: `kind` is `page` (a path on this site),
`external` (a full address) or `none` (a heading with no link of its own);
an item can hold one level of `children`, which the header opens as a list
(`layout: 'dropdown'`) or a big menu with a line each (`'mega'`, the `desc`,
in columns by each child's `group`), or leaves out (`'link'`), and the footer
gives a column of its own. An item with a menu and an address gets an
overview link ("All Tours"), because its opener is a button. Every link goes
through `safeHref()`. Under 860px the header's menu folds behind a Menu
button, a `<details>` with a nested `<details>` per item, so it works without
JavaScript. Both are styled with the `--site-*` variables and nothing else.

A site can also build headers and footers in the studio's Library, and a
page can pick one or none. That arrives as `site.frame = { header, footer }`:
each side is a frame's data (`headerSchema` and `footerSchema` in
`schema/frames.js`; a frame saved in the older shape is read through
`upgradeHeader` and `upgradeFooter`); `false`, and that side draws nothing;
or `null` or missing, and it draws from `nav` as above. Details:
[manifest.md](manifest.md).

The header's classes stay where they were, and `.tb-site-header` is still the
header itself, so a theme's `:root` rules keep reaching it. It sits inside a
new root, `.tb-site-header-shell`, which is what sticks, and layouts and
states add classes: `tb-site-header--left`, `--center`, `--button`,
`--phone-accordion`, `--phone-drill`, `--phone-full`, and `is-open`,
`is-away` and `is-live`. An item with a menu opens from a
`<button class="tb-site-header__link">` now, not a link, so a theme that
styles `a.tb-site-header__link` needs `.tb-site-header__link` for those. The
footer's `tb-site-footer--full` is `tb-site-footer--columns` now.

A theme's `:root` rules outrank a single class and tie with two, and
component styles load in no fixed order. So where these components must beat
a theme, they use three classes or more.

The studio's canvas draws them around the page in its Render view, from the
`site` it sends: the name, the address, and the site's top-level pages after
Home (manifest.md § Render and Full). The layer's published pages draw them
the same way, from the `site` the studio's public API sends and the page's
`frame`. A page of the site's own (one the studio doesn't build) can do the
same in a layout:

```vue
<!-- app/layouts/default.vue -->
<template>
 <TbSiteHeader :site="site" />
 <main><slot /></main>
 <TbSiteFooter :site="site" />
</template>
```

## Languages

A site with the studio's Languages add-on (the studio's docs/languages.md)
serves each other language at `/<code>/...`: the catch-all asks the studio
for that path like any other, and the studio answers with the English page
with its published translation over it, or a 404. The answer then carries:

- `site.language`: the page's language, for `<html lang>` (as before);
- `site.languages`: `[{ code, label, native, href, current, banner }]`, the
  main language first, only languages whose home page is live. Two or more,
  and the header's language icon (`icons.language`) draws one short code a
  language (`aria-current` on this one, `hreflang` and `lang` on each);
  fewer, and it draws nothing. `TbLanguageBanner` shows the first-visit
  line when the browser's language is another live one with a banner: one
  closable line, kept closed in `localStorage`, and it never redirects;
- `page.alternates`: `[{ lang, path }]`, every published version of the
  page, main first. `useTimbrrPage` writes an `hreflang` link for each and
  `x-default` for the first.

All of it is checked on the way in (`app/utils/languages.js`,
`scripts/check-languages.mjs`). An older studio sends none of it, and
nothing changes.

## Site chat

While the studio's Site chat add-on is on and its switch is (the studio's
docs/site-chat.md), the page answer carries `site.chat: { name }` and the
catch-all page loads `TbSiteChat` lazily: a button in the bottom corner and a
native modal dialog. It always says "An assistant. Not a person." The browser
posts to `/__timbrr/chat/ask` and `/__timbrr/chat/handover`, which relay to
the studio with the relay secret and the visitor's address; on a dev or
staging address they answer 404. The chat's id is kept in `sessionStorage`
only. A 410 from the studio (chat turned off since the page was cached) hides
the button. An older studio sends no `chat`, and nothing changes.
`scripts/check-chat.mjs` checks it.

## Members

The studio's Members add-on (its docs/members.md): visitors sign in with
their email, and an owner locks pages, sections and entries to members or
to some paid plans. What the layer does:

- **Locked content never reaches the edge copy.** The studio's public page
  read holds only a locked page's teaser (its first block; an entry's first
  block and a few paragraphs), `page.access` (`{ locked, who, plans,
  preview }`) and, when Members only sections were left out,
  `page.membersSections`. `/__timbrr/page` then asks the studio's uncached
  `members/page` read again for a visitor holding the `tb_member` or
  `tb_gift` cookie, and never lets the browser keep such a page
  (`private, no-store`).
- **The join box.** Under a locked page's teaser, `TbMembersGate` says who
  it's for and links to `/members` (free) or `/join` (plans).
- **Routes.** `/members` (an email, then a link or a 6-digit code; no
  password), `/join` (plans, monthly or yearly at ten months, Stripe
  Checkout on the owner's account), `/account` (plan, Manage billing on
  Stripe's own page, Sign out here or everywhere). An owner's own published
  page at one of these addresses wins, drawn by `TbPublishedPage`.
- **The cookie.** `/__timbrr/members/*` relays to the studio with the relay
  secret and the visitor's address. `verify` answers with a session token,
  which goes into `tb_member` (httpOnly, Secure, SameSite=Lax, 30 days) and
  never to the browser; every later call sends it as `x-timbrr-member`.
  `signout` clears it. A gift link's `?gift=` is spent once and kept in
  `tb_gift` for a day.
- **The header.** With Members on and the owner's header switch on
  (`site.members.header`), the menu ends with Sign in, or Account once
  signed in (`useTimbrrMemberIn`, worked out on the server from the cookie).
- **Dev and staging.** Signing in answers that it opens once the site is
  live; `?as=visitor|member|<plan id>` on the page's address is passed to the
  draft read, which is the studio's Preview as.

## Show windows

A block can carry `show: { from?, until? }`: UTC instants, ISO strings to the
minute (`'2026-12-20T06:00:00.000Z'`), `until` the first minute it no longer
shows. No time zone is involved: the layer compares the instants with now, and
`site.details.timezone` plays no part. Anything else, the old wall-clock form
`'YYYY-MM-DDTHH:mm'` included, is no window (nothing used it in production). It's the
studio's "Show from" and "Show until" (its docs/scheduling.md): holiday hours,
a sale banner. `schema/show.js` reads them and is the same file, byte for
byte, as the studio's `shared/utils/block-show.js`.

- **Decided at each request.** `/__timbrr/page` sends a block on only while
  it's inside its window, read now, so the minute-long edge copy of the
  studio's answer never holds the decision. `TbBlocks` checks again as it
  draws, so a preview or a page drawn some other way agrees.
- **About a minute.** The studio leaves out a block whose window ended or
  opens more than ten minutes ahead, so a copy kept from before that lacks
  it until the copy is fetched again, and the browser keeps
  `/__timbrr/page` for a minute. A window can open or close up to about a
  minute late.
- **The canvas** draws every block, with a chip on its top edge, "Shows Dec 20
  – Dec 26". Outside its window (`.tb-frame.is-outside`) a block is hidden, not
  faded: its text stays at full strength under a quiet hatch, with a "Hidden
  now" label, so the owner can still read and edit it. The chip is in the
  viewer's own time zone, the browser's, set once mounted (the studio's
  docs/times.md: store UTC, format in the viewer's zone on the client).

## Closed days, special hours and not-found reports

Both come from the studio's Business details and the Worker's own 404s.

**Closed days and special hours.** The studio puts `details.closedDays` in
the site's public answers: `{ from, to, note, open?, close? }` spans of
`YYYY-MM-DD` dates (`to` the same as `from` for one day, `note` up to 120
characters), in the site's time zone (`details.timezone`). A span with both
`open` and `close` (`HH:MM`) is special hours: those days open at those
times instead of the week's. Without them the business is shut. Both beat
the weekly hours. In `app/utils/hours.js`:

- `openNow(hours, timezone, now, closedDays)` answers `{ open: false, label:
  'Closed today · Merry Christmas' }` on a closed date (`opens` still says
  when it ends, up to a week out), uses a special day's own times, and the
  "opens Mon 9:00 am" of any other day skips closed dates.
- `upcomingSpecialDays(closedDays, timezone, now, within = 45)` lists both
  kinds covering today or starting within `within` days, soonest first, each
  with its `line`: "Closed Fri Dec 25 (Christmas)", "Thu Dec 24: 9:00 am –
  2:00 pm (Christmas Eve)", "Closed today", "Closed through Sat Dec 26",
  "Today: 9:00 am – 2:00 pm". `upcomingClosures` (closed spans only) stays
  for older callers.
- `closureNotice(closedDays, timezone, now, within = 7, hours)`: the soonest
  closure's line, or `''`. On the closure itself, given the week's `hours`,
  it says when the doors open again, skipping closed days: "Closed today ·
  Open again Sun Dec 27 at 7 am". The header passes `details.hours`.

Where they show:

- **Visit** draws `upcomingSpecialDays` above its hours (45 days), in the
  browser after the page loads, like open now.
- **The footer**, when it shows hours, adds up to three lines for today and
  the next 14 days under them.
- **The header**, when `details.notice` is true (Settings' "Tell visitors
  before a closure"), shows the soonest closure covering today or starting
  in the next 7 days in its announcement line, unlinked. The header's own
  announcement, when on, wins. No new block.

The footer and header work it out by the date in the site's time zone when
the page is drawn (pages are cached for a minute). None of them say
anything without a time zone the browser knows. Check them with `node
layer/scripts/check-hours.mjs`.

**Deploy order.** Every new field is optional, so the layer ships before or
after the studio. But an older layer reads a special-hours span as closed,
so ship the layer first.

**Not-found reports.** When the Worker renders the 404 page for a published
site (`useTimbrrPage`, on the server only), it posts one
`POST {NUXT_TIMBRR_API}/api/public/sites/<slug>/missed` with
`{ "path": "/old-menu" }` (the pathname, no query, at most 300 characters),
answered 204. It goes out through `waitUntil`, so the visitor never waits
for it, errors are swallowed, and nothing is retried: the studio rate limits.
It is only sent for GET requests, and not for a path with a file extension, a
path under `/_nuxt`, `/api`, `/.well-known` or `/__timbrr`, a user agent
matching `bot|crawl|spider|slurp|preview`, or a dev or staging address. The
studio lists what was missed most so its owner can add a redirect. Rules and
request: `app/utils/missed.js`, checked by `node layer/scripts/check-missed.mjs`.

## Structured data (JSON-LD)

Every published page (`useTimbrrPage`, not `quiet`, not noindex) carries one
`<script type="application/ld+json">`, built by `app/utils/listing.js`:

- **The home page, and any page with a Visit block**: the business. Its
  `@type` is `site.listing.type`, a schema.org type the studio picks from the
  site's business type (Bakery, Store, ProfessionalService…). Without one
  (an older studio) it's `LocalBusiness` when Site details has an address, a
  phone or hours, else `Organization`. It has `name`, `url`, `logo` (the
  brand's), `image` (the page's share picture, else the logo), `telephone`,
  `email`, `address` (a `PostalAddress`, `addressCountry` from
  `details.country`), `sameAs` (the social links, as the footer draws them),
  and, not on an Organization, `openingHoursSpecification` (days with the
  same hours share one), `specialOpeningHoursSpecification` (closed days and
  special hours not over yet; closed is `00:00`–`00:00`) and `priceRange`
  (`details.priceRange`, `$` to `$$$$`). A field with nothing in it is left out.
- **The home page** also gets a `WebSite`.
- **Any other page** gets a `BreadcrumbList`: Home, the menu item it sits
  under if there is one, then the page.

It's JSON, never HTML: `jsonLdText` escapes `<`, `>`, `&`, U+2028 and U+2029,
so nothing typed into the studio can close the script. The CSP nonce plugin
marks it like any inline script; browsers don't run it. Check it with `node
layer/scripts/check-listing.mjs`.

## Collections

A site's collections and their entries live in the studio (its
docs/collections.md). The layer has what draws them:

- `collection_list` ("Collection list"): a list of one collection's published entries, as
  cards, a plain list, a table, a grid of pictures or a row that scrolls
  sideways (CSS scroll snap and two arrow buttons, no library). It can draw
  the first one large (`featured`), say how many there are (`count`), page
  by pages, by "Load more" or not at all (`paging`: `pages`, `more`,
  `none`; `true` and `false` as kept before), and show words and a button
  when there are none. Its `source` (`collectionSourceSchema`, `schema/define.js`)
  is picked in the studio with the `collection` widget: the collection, order (any
  field the collection sorts by, title, published, last changed), how many, up to
  five fixed filters (`{ field, op, value }`, op `eq`, `ne`, `gte`, `lte`,
  `in`, `filled`), up to three `choices` a visitor narrows it by (a dropdown
  or buttons above the list, each answer with how many have it, kept in the
  address as `?<block id>.<field>=value`), and `related`: `none`,
  `points_here` (entries whose relation field names the entry the page
  shows), `same_dimension_value` (sharing a dimensionValue of `relatedSet` with it) or
  `linked` (the entries its relation field `relatedField` names). It asks
  the site's own `/__timbrr/collections` through `useEntries`, which asks the
  studio's public `/api/public/sites/:slug/collections` and keeps the answer a
  minute at the edge (the working copies, never cached, on a dev or
  staging address).
- `collection_list` as **Rows with pictures** or **People** (`layout: 'rows'`
  or `'person'`): each entry is drawn from fields the owner names by the name
  the editor shows (or the key): `row_picture` and `row_date` (empty: the
  first of their kind), `row_end` (a time, "10:00 – 14:00"), `row_line` (up to
  four, in a quiet line), `row_price`, `row_places` (a number: "8 places
  left", "Full" at 0, which also drops the button), `row_button` (its words) and
  `row_link` (a link field; empty: the entry's page). The app asks the studio
  for exactly those fields, after one cached look at the collection's field
  names. Rows also have `row_group` (a heading for each month, when the
  list is in date order), the visitor's controls (`TbListFilters`: the first
  `choices` entry set to buttons is a row of pressed buttons, the others menus
  "Level  Any level", `row_sort` an order menu, `row_month` a month menu, the
  count when `count` is on, a Clear link) and `ending` (a closing line,
  `ending_text`, `ending_label`, `ending_to`). A visitor's picks live in the
  address: `?<block id>.<field>=<value>` (a menu, one value; the phone sheet
  can pick several of one field, `a|b`, sent to the studio as an `in`
  filter), `?<block id>._month=2027-01`, `?<block id>._sort=price`; the buttons
  and the Clear link are real links, the menus a GET form, so narrowing works
  without scripts (the phone's sheet needs them). On a phone the controls
  become one "Filter · Bread" button that opens a `<dialog>` bottom sheet
  (chips for every choice, "Any time" and the months, "Show 3 classes", Clear
  all) and the order menu beside it. When nothing is left the list says so in
  the collection's words ("No Beginner Bread classes in January."), what there is
  instead, buttons that take one thing away (only ones that leave something) and
  "The next Beginner Bread class" when another month has one; `empty_label` and
  `empty_to` are the quiet link under them ("Get an email when one's added":
  link a page with a Form block). `row_about` (`{value}`) names a value's page
  topic in those words. `more_label` and `more_to` put a link at the top right
  ("See all Bread classes"). People is a round picture, the name, a quiet line
  and `row_button` as a link ("More about [name]" is their first name). The
  plain parts are `app/utils/collection-rows.js`, checked by
  `node layer/scripts/check-collection-rows.mjs`.
- `collection_summary` ("Entry summary"): the card for an entry's page: a
  price (`price`, `price_before`, `price_after`), rows of an icon and words,
  one of them the places left (a number: "8 places left", "Full" at 0), a
  button, a note and, when full, `full_note` instead of the button. It works for
  any collection because every word can hold the entry's tokens
  (`{price}`, `{starts}`: docs/collections.md in the studio), filled when the
  studio serves the page; tokens are not filled inside a Split's columns, so
  put it on the page itself. With `sticky` on, a phone gets a bar fixed to the
  bottom (price, places, button) and the rows stay in the page.
- `breadcrumb` ("Breadcrumb"): "Classes › Bread", steps of words and an
  address (none: where the visitor is). Words and addresses take tokens;
  an address from a token is kept to lower-case paths
  (`/classes/categories/{category}`).
- `collection_repeat` ("Repeat for each entry"): the blocks after it, up to an
  "End of the repeat" (the same block with `end` on, a preset), drawn once
  for each entry its `source` lists, in `columns` with a `gap`. The
  studio does the repeating as it serves the page: the site gets this block
  alone, its `items` one list of blocks for each entry (at most 20 of 10
  blocks), each bound to its entry, and draws them as a grid of
  `TbBlocks`. On the canvas the area is drawn once under a band. It's what
  the studio's collection blocks (a Library kind) are made of.
- `collection_field` ("Entry field"): one field of an entry. In the Library
  template a collection's entry pages are drawn with, it's the entry the page
  shows; on any other page it names its own (`from: { collection, entry }`).
  Either way the studio sets `entry` (`{ key, label, kind, value, text }`)
  on the block as it serves the page. Its field is picked in the studio with
  the `collection_field` widget, which also sets `kind` and `from`; `kind` only
  decides which of the block's choices the inspector shows (`when`): a
  date's style, a number's format, a picture's shape and size, a link's
  words. The component goes by the kind the value really has. `empty` is
  words for an entry with nothing in the field; `via` (in a collection's
  template) is one of its relation fields: the studio shows that field of the
  first entry it names instead.
- `TbFieldValue` draws a value by its kind, always as text or through
  `TbImage` and `TbRich`: nothing an entry holds is ever markup.
- An entry's page needs nothing here: the studio answers `/__timbrr/page`
  for its address in a page's shape.
- `collection_search` ("Site search"): a search box over the published
  entries of the collections whose "Show in site search" is on in the studio.
  It asks the site's own `/__timbrr/search?q=…&limit=…&p=…`, which tidies
  what was typed, asks the studio's public
  `/api/public/sites/:slug/search` and keeps the answer a minute at the
  edge; each result is a title, an address, its collection's name and a few
  plain words (`results`: a list or cards, `show_collection`: the collection's name
  on each). `within` (`{ collections: [keys] }`, the `collection` widget with
  `pick: 'collections'`) keeps it to some of those collections. What was searched is in the address (`?q=`), so the first
  results come with the page and the form works without scripts. With a
  `to` (a page of this site) the box sends the visitor there, and the
  block on that page shows what's found. One visitor gets 60 searches a
  minute, counted in the Worker's memory (a ceiling for each isolate). The
  block's searches go to the studio with `v=1`, the old shape.
- Site search across every page and entry (the studio's `docs/search.md`):
  with `site.search.on` in the page's answer, the header's search icon opens
  `TbSiteSearch`, a modal `<dialog>` (a full-screen sheet on a phone), and so
  does `/` outside a text box; with `opens: 'page'` the icon is a link to
  `/search` instead. `/search` (`pages/search.vue`) is a built-in page in
  the home page's header and footer, with filters, sort and pages, all in
  its address. Both ask `/__timbrr/search?v=2&q=…` (kind, filters, `sort`,
  `page`, `per`; tidied in `server/utils/site-search.js`). Recent searches
  stay on the device (`localStorage`). Drawn only with `--site-*`
  variables. `node layer/scripts/check-search.mjs` checks the plain parts;
  `layer/scripts/mock-search-studio.mjs` is a stand-in studio for trying it
  locally.
- `content_list`, `content_field` and `content_search` are the same three
  under the names they had before Collections, kept and marked retired so pages
  saved with them still load. On the canvas each draws one line asking to
  convert the page; a live page never gets one, since the studio serves
  them as the new blocks. They go once the studio's convert-blocks has run
  and every site is on this layer.

On the canvas the studio sends the entries with the page, since the canvas
never asks for anything: `timbrr:doc`'s `collections` is `{ lists, raw }`
(`useTimbrrCollections`, `app/composables/collections.js`).

- `lists['<block id>:<field key>']` is the answer for each `collection` field
  of a block (a Collection list's `source`, a repeat's, a site block's own),
  exactly as `/__timbrr/collections` gives it, read by the studio with the
  editor's own access; an older studio sends `lists[<block id>]`, which is
  read too. The block draws it; until one arrives it draws stand-ins.
- An Entry field block arrives with `entry` already set.
- In a collection's template the studio fills `{{ tokens }}` in each block's
  words before it sends the page, and `raw[<block id>]` is that block's data
  as it's kept. `TbText` and `TbRich` draw the filled words and type into
  the kept ones (`useKeptValue`), so a token is never replaced by one
  entry's value.

A studio that sends no `collections` gets the stand-ins for a Collection list and a
Entry field. Site search still draws its stand-in: it has no site to ask.

### Cards from a collection

A collection's own blocks (the studio's collection › Blocks tab, its
docs/collection-blocks.md, "A collection's own blocks"; FB-219) and Carousel and
Cards "From a collection" (FB-213) draw each entry from five keys the studio
writes (`app/utils/collection-cards.js`, drawn by `TbEntryCard`):

- `map_picture`, `map_small`, `map_title`, `map_text`: the fields a card's
  picture (across the top), small line (over the title), title and words
  come from, by key (a name typed by hand is found too). '' is none; the
  title's '' is the entry's own title.
- `map_link`: the words of a link to the entry's own page, "See the program"
  ('' for none: the title links instead). With it the whole card follows it.

Each list asks for those fields beside its `source.show` (`withCardShow`), so the
entries carry them; the studio also writes them into `source.show`, which is
what its canvas lists are read with.

- **Collection list**: on `cards`, `carousel` and `list`, any of the five set
  draws each entry with `TbEntryCard` (a list as a row beside a small
  picture). None set: exactly as before. They are schema keys only, not
  inspector fields: the studio's set-up screen writes them.
- **Carousel** and **Cards** have `from`, `'own'` (what was kept before:
  their typed slides or cards, as they were) or `'collection'`: one slide or
  card for each entry `source` lists (a `collection` field, so the studio's
  canvas sends its list). Their `items` (and Cards' `style`) only apply to
  `own`; `source` and the `map_*` fields only to `collection`. A Carousel's
  slide button opens the entry's page with `map_link`'s words. The studio
  shows its own "Content comes from" picker in place of these fields.

A key the layer doesn't know (a newer studio's) is let through by the
manifest's schema and dropped by the block's own: a page never breaks on it.
`node layer/scripts/check-collection-cards.mjs` checks the plain parts.

### A collection's page design

A collection's entry pages are drawn from its page design, a Library
template the studio calls "<Singular> page" ("Program page"; the studio's
docs/collections.md, "The page design" and "Page builder"; feedback round
eleven D10 to D13). Every entry gets the same design, bound to it by the
studio as it serves the page; the layer has two blocks for it and one key on
an image.

- `story_slot` ("Story slot"): where each entry's own blocks go, its
  collection's Page builder field (`field`; '' is the first). Its settings
  are the studio's `story_slot` widget's: `allow` (`any` or `only`, with
  `only` listing block types), `starters`, `max` (0 is no limit) and `empty`;
  the studio holds each entry's story to them. Served, the studio puts the
  entry's blocks in the slot's place, as the page's own blocks. On the
  canvas it sets `story` to the previewed entry's blocks, which the slot
  draws inside a dashed frame tagged "Story · each entry's own", as the site
  draws them (it provides no canvas to them: nothing in it is selected or
  typed into); with no story, the frame says what goes there. A slot handed
  a `story` on the live site draws it with `TbBlocks`.
- `quick_facts` ("Quick facts"): a strip of `facts` (`[{ key, label, text
  }]`, up to 4), the entry's values for the fields its collection picked,
  set by the studio. None: nothing on the site, a stand-in on the canvas.
  Its `quick_facts` widget is the studio's picker, which saves to the
  collection.
- An image value's `from` (`imageSchema`): the entry's picture field it comes
  from. The studio puts that field's picture and its alt text in `src` and
  `alt`; with no picture `src` is empty and nothing is drawn.
- A block marked `band: 'signup'` (kept beside its data, like its classes)
  is the sign-up band, which the studio leaves out of an entry that turned
  "Show the sign-up band" off. The layer doesn't read it.

In the studio's story editor the design's parts around an entry's story
come as locked blocks with `lock.kind: 'design'` (Locked blocks, in
docs/manifest.md).

### Collection-aware blocks of a site's own

A site's own block can list entries its own way. It's an ordinary
`defineBlock` with a field of the `collection` widget (the studio's picker
comes with it) and any fields of its own, and a component that calls
`useEntries` (`app/composables/collections.js`):

```js
// blocks/acme_team.js
import { z } from 'zod';
import { defineBlock, collectionSourceSchema, headlineField } from '@timbrr/community/schema/define.js';

export default defineBlock({
 type: 'acme_team',
 label: 'Team cards',
 category: 'dynamic',
 schema: z.object({ headline: z.string().max(160).default(''), source: collectionSourceSchema, round: z.boolean().default(true) }),
 fields: [headlineField, { key: 'source', label: 'Who to show', widget: 'collection' }, { key: 'round', label: 'Round photos', widget: 'switch' }],
 defaults: { headline: 'Our team', round: true },
});
```

```vue
<!-- app/components/blocks/AcmeTeam.global.vue -->
<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const { entries, total, pending, more } = await useEntries(() => props.data.source);
 const photo = (entry) => entry.fields.find((field) => field.kind === 'image')?.value;
</script>

<template>
 <section class="tb-section">
  <div class="tb-wrap">
   <h2>{{ data.headline }}</h2>
   <ul :aria-busy="pending ? 'true' : undefined">
    <li v-for="entry in entries" :key="entry.id">
     <TbImage v-if="photo(entry)" :image="photo(entry)" ratio="1 / 1" :class="{ round: data.round }" />
     <NuxtLink v-if="entry.path" :to="entry.path">{{ entry.title }}</NuxtLink>
    </li>
   </ul>
   <button v-if="entries.length < total" type="button" @click="more">Load more</button>
  </div>
 </section>
</template>
```

- `useEntries(source, { field, page, answers, meta })` → `{ entries,
  total, pages, page, facets, collection, fields, pending, refresh, more, standIn,
  following, chosen, everyEntry, waiting, location }`. The last five are for a
  source that follows the visitor's location (`source.location`,
  docs/locations.md § Filtered lists).
  `source` is the field's value (a ref, a getter or a plain object);
  `field` is its key when it isn't `source`; `page` a number or a ref;
  `answers` a ref of `{ field: value }` for the list's choices; `meta` asks
  for the collection's fields too. On a live page it asks `/__timbrr/collections`; on
  the canvas it reads what the studio sent for that block and field, and
  `standIn` says nothing has arrived yet.
- `useCollection(key)` → `{ collection, fields, pending }`: a collection's names and fields
  (what each is, never a password), for a block that lays a collection out
  itself.
- `collectionQuery(source, { page, answers, meta, loc })` is the query either one
  sends, for a site that asks `/__timbrr/collections` itself. A source with a
  `location` adds `loc` (a location's slug) and `lf` (its Location field):
  the entries at that location and those set to none (docs/locations.md
  § Filtered lists). `loc` is the visitor's chosen one, for `'visitor'`.
- What an entry carries is the list's answer: `{ id, title, slug, path,
  publishedAt, fields: [{ key, label, kind, value, text, rows?, fields? }] }`.
  Draw a field with `TbFieldValue`, or its `text`: never as markup.

The same example, as files, is in `docs/examples/collection-cards/` (kept as an
example, not loaded by the layer).

