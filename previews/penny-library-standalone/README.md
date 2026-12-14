# The Penny Library

A calm standalone typing game for a one-person lending booth. Its HTML, code, artwork, fonts, sounds and lists live together in this folder. Casey integration remains separate.

## Open it

Keep `assets` beside **The-Penny-Library.html**. On Windows, **Open Penny Library.cmd** uses the existing Node.js installation and opens `http://127.0.0.1:43210/`. Keep its console open while playing. There is no build step or internet dependency during play. The local launcher serves only this program and its assets; Casey's server, address and storage are independent.

The Cloud browser blocks file URLs by administrator policy, so the verified route is the local launcher or HTTP preview. No browser policy was changed.

## Play

Ring the pictured brass bell, or press **backslash (`\`)**, to bring the next patron. Their floating request card appears only after they finish sliding into place. Holding the shortcut does not repeatedly ring the bell, and it does not type a backslash into the terminal. After each fulfilled request the patron and card leave, and the window waits for the next bell. Drag the paper itself to move it; close it with × or Escape. During an active request, the bell reopens the same card without skipping the patron. **Request slip** also reopens it. The paper is half its previous width and height and has no title bar.

Type the title exactly as written and press Enter. Straight and curly apostrophes/quotation marks are treated as the same punctuation, so the keyboard apostrophe works for titles such as `King Solomon’s Mines`. Spelling and capitalization still have to match. If it is **NOT IN CATALOG** or **CHECKED OUT**, the terminal skips the card check and goes straight to the register. Otherwise, type either the card number (including leading zeroes) or the patron’s full name and press Enter. Both check the same card, so expired or invalid cards keep their proper status. The terminal then accepts:

- **APPROVED:** click the pictured brass stamp or press **Right Shift**. The larger supplied blue approval seal lands at a random angle and can overlap the printed stamp box, accompanied by `deeper.mp3`. A penny is collected with its animation and no extra plink.
- **DENIED:** press Enter. The next supplied denial clip plays, the patron leaves, and a replacement joins the day's queue. The paper receives no denial stamp and no penny is collected.

For an **EXPIRED** card, type **RENEW** and Enter, then type the patron’s exact full name and Enter. The next supplied renewal recording starts immediately after **RENEW + Enter**, while you type the name. Completing the correct full name makes the card **VALID**, without replaying the recording. Then type **APPROVED** and stamp as usual. Renewing alone does not add a loan, penny or approval. You can still decline before renewing.

The day ends after **ten approvals**, including incorrect approvals. Denials do not consume the ten approval slots: two denials followed by ten approvals means twelve visitors. The summary shows actual visitors served, correct decisions and pennies collected. A wrong decision changes only the correctness count; there are no deadlines, punishment, upgrades or shop.

A decision is correct when an available book and valid card is approved, or any other request is denied. Books are **AVAILABLE**, **CHECKED OUT**, or **NOT IN CATALOG**. Cards are **VALID**, **EXPIRED**, or **NOT VALID**. There is no restricted status. Click the patron (or focus them and press Enter/Space) to ask “You sure that’s the title?” The next supplied confirmation recording plays, then a misspelled title is corrected on their request card. The old catalog result is cleared so you can type and check the corrected title. Genuine unknown titles stay unchanged. Corrections and the recording cursor survive reloads; an interrupted question is not automatically replayed.

On small screens, tap the terminal glass to enlarge its controls. Completing APPROVED returns to the booth so you can click the stamp. DENIED stays ready for Enter. The typing box highlight is removed and the caret remains visible.

## Books, authors and handwriting

`assets/real-books.js` is the active new-request catalog: 1,001 title/author records from the CC0 Temporal Communities dataset for the 2012 edition of *1001 Books You Must Read Before You Die*. The source CSVs, license and provenance are in `assets/catalog/`. This is mainly a literary-fiction canon, not an importance ranking.

About 25% of newly generated requests are genuinely absent from the catalog; separately, 10% of the remaining known requests have a correctable typo. The first visitor on the first day remains an available-book introduction. Existing saved requests remain intact. `notInCatalogProbability` and `typoProbability` control these rates.

About half of newly generated requests include the known author; the rest leave the optional field blank. This choice is stored with the request and survives reloads. Unknown titles have no invented author. Authors are informational and do not add a typing or eligibility check.

Each patron has a consistent handwriting profile based on their identity: one of six locally bundled handwriting fonts, plus individual size, slant, spacing, ink shade and letter variation. The style remains consistent across visits. All font licenses are included in `assets/fonts/`.

`assets/data.js` contains editable patron names, checked-out titles, card numbers, expired cards, unknown requests, greetings and optional author overrides. Its original fictional titles remain accepted for saved requests. New slips draw from `assets/real-books.js`. The separate missing-book list now contains 80 real additional titles instead of four placeholders; any title already in the catalog is excluded from that pool. Current-day requests, replacement visitors, and the last 120 reserved request titles are excluded when drawing another title. Correctable typos reserve their original book title too. Completed records and the active request are preserved when repairing duplicate unseen legacy requests. Keep titles and card numbers as quoted strings. No AI or network service generates content at runtime.

## Booth and portraits

The supplied booth PNG is unchanged at `assets/art/booth-original/tamp (4).png`, with its original proportions and object placements. The active outside views are the correctly labeled originals from `WINDOW VIEWS.zip`, unchanged in `assets/art/outside-labeled/`: EARLY MORNING → NOON → AFTERNOON → EVENING. The earlier outside files remain in place as inactive assets. Every new day starts with EARLY MORNING. A fitted vector opening puts scenery and patrons behind the foreground monitor and bell. The radio has been removed from the scene. The original booth is restored; its original PNG remains byte-for-byte unchanged.

The view progresses with approvals, not elapsed time: 0–2 approvals is early morning, 3–4 noon, 5–7 late afternoon, and 8–10 evening. Denials hold the current time of day. The next day starts in early morning. Views blend over four seconds once loaded, with the outgoing scene kept opaque so the transition does not darken; reduced motion makes the change immediate.

The first 25 original named customer PNGs are in `assets/art/patrons-original/Character Sprites/`. Names are paired with their portraits, with individual visible heights in `assets/config.js → patronLayout`. Transparent padding is accounted for, original aspect ratios remain, and visible lower edges meet the counter. Patrons are framed 12% closer to the window while children retain lower eye lines and adults vary too. `review/patron-height-review.html` compares all 25 in the same booth.

The roster is shuffled without repeats until everyone has been used. The first patron of a new day is always different from the last patron of the previous day, including after a reload at the day summary. If many denials require more visitors than the roster contains, characters become available again. Future batches can be appended to the artwork and name lists. Existing drafts, completed decisions and totals survive the artwork upgrade.

Alex Foster's opaque RGB source uses a fitted SVG display clip; the original drawing and PNG remain untouched. The other portraits retain their supplied alpha. Portraits reveal after loading, and the next visitor preloads while the current request is open. A small display clip removes the stray white cutout corner behind the terminal, without editing any patron PNG.

## Artwork and audio settings

All runtime image and audio filenames are in **assets/config.js**. `art.slipPaper` points to the revised 1536 × 1024 transparent loan card at `assets/art/card-revised/card.png`; its wood background is removed. The four handwriting fields match the new printed name, card, title and optional author lines. No signature is drawn. The older card remains in the assets folder. `art.approvalInk` points to the supplied 1254 × 1254 `Approved.png`. The card preserves its printed design and the blue approval seal remains the original supplied artwork. `art.loanBooks` points to the transparent book atlas and the ten individual frame rectangles, in row order (left then right, top to bottom). Each approval puts the next book beside the bell, at twice the pictured bell’s width. The left end sits behind the terminal’s brass support and crank, with a fitted foreground clip obscuring those overlaps. Bell and stamp controls have no rectangular hover or focus highlight. The book is then handed toward the patron and leaves with them, clipped behind the original window foreground. Denials produce no book and do not advance the sequence. The ten-book sequence wraps, and reloading a committed handoff cannot repeat its fee or consume another book. Inactive radio artwork remains in the assets folder.

The sound slots are `key`, `stamp`, `bell`, and the ordered `denied`, `renew`, and `confirm` arrays. The bell, stamp, three renewal clips and three confirmation clips are decoded before play so their sounds start directly on the click or RENEW submission. The stamp has no animation pause before its sound or ink. `soundOffsets.stamp` skips the supplied recording’s 55 ms quiet lead-in without modifying the MP3. Typing uses a quiet synthesized key click until a file is supplied. The coin is silent. The three original renewal MP3s cycle independently, wrapping after the third, and retain their place across reloads and days. The six original denial MP3s play in timestamp order, wrap to the first clip, and retain their place across reloads and new days. Confirmation clips play in timestamp order and wrap, with their own cursor carried across reloads and days. Muting stops active voices and does not queue them for later. The volume setting applies to all sound.

`approvalsPerDay` sets the approval target; `authorProbability` defaults to 0.5. Handwriting families are listed in `handwritingFonts`. Original placeholder files and inactive artwork slots are retained.

## Saving and verification

Progress remains under `thePennyLibrary.standalone.v1`. Its data format is migrated in place for the approval target, bell queue and card renewals. Renewed card numbers remain valid across visits, reloads and new days. Partial renewal names and all sound cursors are saved; reloading during the renewal sound retains the typed-name step and does not replay the recording. The card becomes valid only after the full name is entered. Partly typed titles/cards, old completed days, recorded decisions, pennies and sound preferences are retained. Decisions and randomized stamp poses are saved before presentation; reloading during a stamp, voice or coin cannot record the same decision twice. It resumes at the empty window awaiting the bell.

Run `python verify.py` with the standalone server on port 3000 for the full rules, media and layout checks. Additional checks are `verify-patrons.py`, `verify-booth.py`, `verify-outside-views.py`, `verify-audio-timing.py`, `verify-loan-handoff.py`, `verify-confirmation.py`, `verify-title-typography.py`, `verify-day-boundary.py`, and `verify-request-variety.py`. Reports are in `review/`; test browser contexts are separate from the user's browser data.

Casey's main HTML, other programs, shared loader, desktop menus, server and storage have not been changed. Hooking this standalone program into Casey still requires the user's approval.
