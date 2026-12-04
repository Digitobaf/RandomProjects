# Lara in Casey’s Room

Lara is an independent desktop-pet module in `assets/apps/lara-pet.js` and `lara-pet.css`. `lara-manifest.json` retains Pollux’s corrected v2 data, with local hashed artwork URLs. No main HTML file is changed, including `CASEY'S ROOM MAIN.html`. The only existing runtime edit is the small additive registration in `assets/runtime/asset-loader.js`; it loads the module only in the top-level Casey desktop after DOM readiness.

The program has its own desktop icon, Start entry, task button, overlay, pie menu and `caseysRoomLara:v1` storage key. Its listeners and CSS are scoped to its own elements. Casey’s window positions are read from `.win`, `.aim-window`, `[data-lara-surface]` and visible dialog frames; the module does not change other programs’ code, window positions or save data. The overlay is transparent and ignores pointer events except for the current sprite’s alpha silhouette and menu buttons.

## Artwork and installation

Use **the corrected `lara-pet-for-codex-small.zip`**, supplied after the initial pack. It adds back-view ledge/wall/monkey/push sheets and authoritative `gripAnchor.per_frame` coordinates. The original outfit remains pale blue-grey. The display scale is **0.65**, 30% larger than the initial 0.5-scale preview.

The sprite sheets and sounds are local-import assets, excluded from Git under `assets/lara/`. The public code kit contains no game artwork or sound clips. Its installer selects only the 72 referenced sheets/MP3s from Pollux’s ZIP, validates their hashes before writing app code, and copies them to local hash names. Existing files and media records are preserved. The local shared manifest receives the imported records; the repository shared manifest lists the app code but does not redistribute the local media.

Build the small kit with `python tools/lara-pet/build.py`. It validates the locally imported media against `tools/lara-pet/media.json` and packages code, configuration and the selective installer. Existing PCs extract `Caseys-Room-Lara.zip` into Casey’s folder, run **Add Lara to Casey.cmd**, choose Pollux’s corrected ZIP if asked, then reload Casey. The Windows picker uses PowerShell/.NET ZIP support, selecting only known entries. For local development/testing, pass an extracted pack folder as the installer’s second argument. No helper restart or HTML replacement is needed.

## Animation and edge placement

A single accumulator runs the manifest at 15 fps. Parts retain their first-frame offsets, per-frame root motion, one-shot/loop behavior, end displacement and sound events. Air parts use the supplied game-frame gravity and horizontal physics; falling selects the first crossed visible surface or taskbar floor. Images are loaded on demand, with idle/walk pinned and a bounded decoded-image cache.

Grounded poses use `anchor_px`. Held poses use the current frame’s `gripAnchor.per_frame`, with a mirrored transform that maps that exact point to the grabbed world coordinate. A steady back-view hang uses **[100.1, 26.0]**. The ledge is the outer frame’s `getBoundingClientRect().top`, converted to Casey desktop coordinates. Lara is painted in front of the window; she is never appended inside or clipped by the window.

Handstand, pull-up and ladder-top moves keep the per-frame hands on the edge during contact. Because the source’s hands lift away near the end, the player releases the hand lock when the second-half hand point rises clearly out of the contact region, retaining the corresponding feet origin. On completion it applies the supplied horizontal end displacement, places the feet at the ledge, and cuts to front-view idle. There is no cross-fade between front and back sheets. Ladders use the per-frame hand positions on the wall until reaching the top, then cut to the back-view hang.

Standing/hanging Lara follows a supported window’s movement. Hidden/closed windows release her into the front-view fall/landing sequence. Navigation requested during a fall or pull-up is queued until she is grounded, so it cannot cancel a landing or reverse the intended facing. Window edges with insufficient headroom can be hung from; the user can move the window down before pulling up.

## Controls and lifecycle

Click: hop reaction when idle. Right-click: pie menu with movement, acrobatics, floor, climbing and pistols categories, plus Mute, Pause and Close. Drag: raise hands under the cursor; drop near a window top to hang, elsewhere to fall. Up from a hang performs the handstand, Left/Right shimmy, Down drops. Double-click unoccupied desktop space to navigate, or a window top to approach/climb/pull up. The task button hides/reopens the pet. Sounds use manifest frame events at low volume and honor Mute; Close and hidden browser tabs stop the pet’s sounds. Reduced motion disables autonomous wandering while retaining explicitly requested moves.

## Validation

`tools/lara-pet/test-installer.py <extracted-corrected-pack>` checks local import, preservation of all HTML/private/other-app files, append-only loader integration, manifest merging, media hashes, payload refusal, rollback, idempotence and refusal to overwrite newer Lara code. `test-interactions.py`, `test-anchors.py`, `test-climb.py` and `test-sheets.py` use Casey’s actual public asset server. They require the imported local artwork and accept `--report-dir`. The anchor tests measure the rendered hand transform against the outer window edge for both facings and multiple shimmy/handstand frames.
