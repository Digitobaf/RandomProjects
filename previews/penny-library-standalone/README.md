# The Penny Library

A calm standalone typing game for a one-person lending booth. Its HTML, code, artwork, fonts, sounds and lists live together in this folder. Casey integration remains separate.

## Open it

Keep `assets` beside **The-Penny-Library.html**. On Windows, **Open Penny Library.cmd** uses the existing Node.js installation and opens `http://127.0.0.1:43210/`. Keep its console open while playing. There is no build step or internet dependency during play. The local launcher serves only this program and its assets; Casey's server, address and storage are independent.

The Cloud browser blocks file URLs by administrator policy, so the verified route is the local launcher or HTTP preview. No browser policy was changed.

## Play

A patron brings a floating request card. Drag the paper itself to move it; close it with × or Escape. The brass bell rings and reopens the card. **Request slip** also reopens it. The paper is half its previous width and height and has no title bar.

Type the title exactly as written and press Enter. Type the card number, including leading zeroes, and press Enter. The terminal then accepts:

- **APPROVED:** click the pictured brass stamp. The supplied blue approval seal lands at a random angle inside the card's stamp box, accompanied by `deeper.mp3`. A penny is collected.
- **DENIED:** press Enter. The next supplied denial clip plays, the patron leaves, and a replacement joins the day's queue. The paper receives no denial stamp and no penny is collected.

The day ends after **ten approvals**, including incorrect approvals. Denials do not consume the ten approval slots: two denials followed by ten approvals means twelve visitors. The summary shows actual visitors served, correct decisions and pennies collected. A wrong decision changes only the correctness count; there are no deadlines, punishment, upgrades or shop.

A decision is correct when an available book and valid card is approved, or any other request is denied. Books are **AVAILABLE**, **CHECKED OUT**, or **NOT IN CATALOG**. Cards are **VALID**, **EXPIRED**, or **NOT VALID**. There is no restricted status. Copy misspelled titles exactly as written; they will not be in the catalog.

On small screens, tap the terminal glass to enlarge its controls. Completing APPROVED returns to the booth so you can click the stamp. DENIED stays ready for Enter. The typing box highlight is removed and the caret remains visible.

## Books, authors and handwriting

`assets/real-books.js` is the active new-request catalog: 1,001 title/author records from the CC0 Temporal Communities dataset for the 2012 edition of *1001 Books You Must Read Before You Die*. The source CSVs, license and provenance are in `assets/catalog/`. This is mainly a literary-fiction canon, not an importance ranking.

About half of newly generated requests include the known author; the rest leave the optional field blank. This choice is stored with the request and survives reloads. Unknown titles have no invented author. Authors are informational and do not add a typing or eligibility check.

Each patron has a consistent handwriting profile based on their identity: one of six locally bundled handwriting fonts, plus individual size, slant, spacing, ink shade and letter variation. The style remains consistent across visits. All font licenses are included in `assets/fonts/`.

`assets/data.js` contains editable patron names, checked-out titles, card numbers, expired cards, unknown requests, greetings and optional author overrides. Its original fictional titles remain accepted for saved requests. New slips draw from `assets/real-books.js`. Keep titles and card numbers as quoted strings. No AI or network service generates content at runtime.

## Booth and portraits

The supplied booth PNG is unchanged at `assets/art/booth-original/tamp (4).png`, with its original proportions and object placements. The four supplied outside views remain unchanged in `assets/art/outside/`. A fitted vector opening puts scenery and patrons behind the foreground monitor and bell.

The view progresses with approvals, not elapsed time: 0–2 approvals is early morning, 3–4 noon, 5–7 late afternoon, and 8–10 evening. Denials hold the current time of day. The next day starts in early morning. Views crossfade once loaded; reduced motion makes the change immediate.

The first 25 original named customer PNGs are in `assets/art/patrons-original/Character Sprites/`. Names are paired with their portraits, with individual visible heights in `assets/config.js → patronLayout`. Transparent padding is accounted for, original aspect ratios remain, and visible lower edges meet the counter. Children have lower eye lines and adults vary too. `review/patron-height-review.html` compares all 25 in the same booth.

The roster is shuffled without repeats until everyone has been used. If many denials require more visitors than the roster contains, characters become available again. Future batches can be appended to the artwork and name lists. Existing drafts, completed decisions and totals survive the artwork upgrade.

Alex Foster's opaque RGB source uses a fitted SVG display clip; the original drawing and PNG remain untouched. The other portraits retain their supplied alpha. Portraits reveal after loading, and the next visitor preloads while the current request is open.

## Artwork and audio settings

All runtime image and audio filenames are in **assets/config.js**. `art.slipPaper` points to the original 1182 × 802 `card.png`; handwriting uses matching logical coordinates. `art.approvalInk` points to the supplied 1254 × 1254 `Approved.png`. Printed labels, borders, ornaments and the blue seal are the original artwork.

The sound slots are `key`, `stamp`, `penny`, `bell`, and the ordered `denied` array. Typing and pennies use quiet synthesized sounds until files are supplied. The six original denial MP3s play in timestamp order, wrap to the first clip, and retain their place across reloads and new days. Muting stops active voices and does not queue them for later. The volume setting applies to all sound.

`approvalsPerDay` sets the approval target; `authorProbability` defaults to 0.5. Handwriting families are listed in `handwritingFonts`. Original placeholder files and inactive artwork slots are retained.

## Saving and verification

Progress remains under `thePennyLibrary.standalone.v1`. Its data format is migrated in place for the approval target and replacement queue. Partly typed titles/cards, old completed days, recorded decisions, pennies and sound preferences are retained. Decisions and randomized stamp poses are saved before presentation; reloading during a stamp, voice or coin cannot record the same decision twice.

Run `python verify.py` with the standalone server on port 3000 for the full rules, media and layout checks. Additional checks are `verify-patrons.py`, `verify-booth.py`, and `verify-outside-views.py`. Reports are in `review/`; test browser contexts are separate from the user's browser data.

Casey's main HTML, other programs, shared loader, desktop menus, server and storage have not been changed. Hooking this standalone program into Casey still requires the user's approval.
