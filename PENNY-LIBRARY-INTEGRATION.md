# The Penny Library in Casey

The approved game runs at `assets/apps/penny-library/`, with its own assets and storage. Its supplied brick frame is the whole window; the booth fills its opening with no footer. The desktop icon, Start entry and task button open one live iframe. Drag the roof/title area, minimize or close with the prepared circles, and restore from the taskbar or desktop/Start. Hiding stops active audio without changing the game's saved sound preference or replaying it on restore. Closing/reopening retains the current request and partially typed text.

Only one Penny Library block is appended to `assets/runtime/asset-loader.js`. Main HTML and every other program are unchanged. Styles use Penny-specific IDs; game shortcuts stay in its iframe. The same-origin game key remains `thePennyLibrary.standalone.v1`, including its independent title-history key. Window geometry uses only `caseysRoomPennyLibrary.window.v1`. Saves on another origin are independent; this installer never reads, clears or relocates browser data.

## Install on the existing PC

Extract `previews/Caseys-Room-Penny-Library.zip` into the existing Casey's Room folder and run **Add Penny Library to Casey.cmd**. Press Ctrl+F5 in Casey at the existing address, then open **The Penny Library** from the desktop or Start.

The small kit contains all runtime code, its exact file inventory and selective installer. It reuses matching artwork in nearby extracted Penny Library folders. Missing artwork, fonts and audio download once from the already reviewed Git commit `10388c0434676c397113ea4fd33c499f7e292c5c`; every byte count and SHA-256 checksum is checked before writes. A first install needs approximately 129 MiB of runtime files. The installed game has no network dependency. It needs only the Node.js already used by Casey.

The installer merges only new Penny manifest records and appends its loader block to the actual installed loader, retaining all other bytes and metadata. It never distributes a replacement main HTML or shared loader. Unknown newer Penny code or conflicting entries stop before any writes. A failed installation restores existing shared bytes from memory and removes only newly created files; it creates no backup copies. Re-running a completed installation performs no writes or downloads. No helper, launcher, private companion/profile, ROM, other app or save is replaced.

## Sources, rebuilding and checks

`previews/penny-library-standalone/` remains the independent game source. `tools/penny-library/build.py` selects its runtime dependencies, installs matching hardlinked build copies under `assets/apps/penny-library/`, merges their checksums into the shared manifest, appends the one loader block and builds the small kit. The original source images and other assets remain unchanged. Fonts retain their licenses and the catalog retains its CC0 notice/provenance. Self-contained portrait SVGs retain their embedded original and generated clothing layers.

Run `python tools/penny-library/build.py`, `node tools/penny-library/test-installer.mjs`, and `python tools/penny-library/test-browser.py`. On a Cloud environment with an inherited HTTP proxy, use Node's `--use-env-proxy` flag for the remote-download test. The browser test uses Casey's actual main HTML and public asset handler, with no chat credentials. It checks desktop/Start/taskbar lifecycle, the brick image, full opening, book/card/approval flow, bell reopening, the full catalog/patron roster and draft/penny persistence across a desktop reload. Reports are beside the tests. `other-program-checks/other-programs.json` records a smoke opening of 16 existing programs plus Cork Board; it sends no messages and does not claim external chat, radio or ROM testing.

For future edits, change only this app/source and its checksum records. Keep the loader block unique, the original origin and all save keys. Update code selectively; do not replace the installed main HTML or another assistant's newer shared loader with repository copies.
