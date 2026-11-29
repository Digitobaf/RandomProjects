# SimPom in Casey's Room

Current integration uses the approved original-game v17 UI, including native console pixels, C mode markers, equal 100px attached Buy/Build bands, catalog side arrows and settings border insets. The widget is transparent. The supplied tomato uses the existing 32×32 desktop icon image box. Its closed width is 300px; the open dock extends to 681px. It only scales down if the full widget cannot fit the desktop.

## Sources and boundaries

- `Caseys-Room-with-Mood-Ring.html`: the supplied current installed HTML, including its newer Fridge Poetry edit, plus the isolated `BEGIN CASEY SIMPOM PROGRAM v1` block. `tools/simpom-casey/desktop-program.html` is the matching installer insertion block; keep them identical.
- `assets/apps/simpom/`: integrated HTML, code, stylesheet and immutable media. The app runs in a same-origin iframe through Casey's existing `/assets/` route. `casey-widget.css` removes the standalone page background/margins. `casey-widget.js` reports visible bounds so the empty area above the dock does not intercept desktop clicks.
- The integrated `player.js` adds a host visibility hook and skips drawing while minimized. Audio guards include host visibility; the wall-clock timer continues. The integrated music module accepts the same visibility hook. Standalone sources under `previews/simpom/` remain independent.
- `aim-local/asset-server.mjs` adds only CSS and FLAC MIME entries. Its traversal, symlink, range, cache and method checks are retained. No `server.mjs`, chat code or profile changes.
- `assets/manifest.json` retains existing Casey media and app entries and adds 2,697 immutable SimPom media entries plus one supplied tomato. TamaScape is byte-identical to the supplied file. Future code packages include all integrated runtime files via `SIMPOM_CODE` in `tools/build-caseys-room.py`.

## Window and persistence

Double-click the desktop icon to open. Drag unoccupied console artwork to move it. Taskbar click minimizes/restores; right-click the widget or taskbar button for Minimize/Close. A clipped host bounds the interactive area without adding window chrome. Position uses `caseysSimPom:window:v1`; timer preferences keep `sims-pomodoro-mockup:v3`. The integrated app uses Casey's existing localhost origin; a standalone file-origin preference store is separate.

Minimizing pauses all audio and retains the timer deadline. Restoring resumes appropriate mode audio. Closing saves a paused timer, stops audio, releases local music File URLs and destroys the iframe. Music files are not copied, uploaded or persisted; reselect their folder after closing. Unrelated localStorage/IndexedDB and other apps are untouched.

## Delivery and validation

Deliver `previews/Caseys-Room-SimPom-Integration.zip`, built with `python tools/simpom-casey/build.py`. It contains matching runtime code, a small insertion block, an installer, media checksums and the new tomato. It reuses the existing standalone media locally; do not deliver the general whole-media Casey update ZIP for this integration.

Close Start AIM, extract into the existing Casey folder, run `Apply SimPom to Casey.cmd`, choose the existing standalone SimPom.html, wait for Done, restart Start AIM and reload the usual Firefox origin. Installer validates all payload/source media before replacing code, merges the actual installed manifest, inserts into the actual installed HTML, selectively adds CSS/FLAC support and creates backups. Unknown runtime conflicts stop; failed code copying restores prior code; repeat installs are safe. Private files and the standalone app are retained.

`tools/simpom-casey/test-integration.py` runs the actual public asset handler and checks desktop/taskbar behavior, transparency, original dock geometry, click-through area, local music suspension, timer continuity, dragging, close/reopen, storage, screen bounds, CSS/FLAC responses and traversal protection. `test-installer.py` checks corruption, unknown newer code, preservation of unrelated newer HTML edits, rollback, backups, private sentinel files and idempotence. Reports are under `previews/simpom-casey/VERIFICATION.json`.
