# SimPom — Pollux picks and audio update (v7)

127 objects: the existing 95 plus 32 newly supplied picks. The five previously removed objects stay removed. This is still the standalone SimPom widget, not a Casey's Room integration.

## Install / shared layout

Close SimPom. Extract `SimPom-Picks-and-Audio-Update.zip` into the existing SimPom folder containing `SimPom.html`, replace included files, retain the existing `assets/` tree, and reopen the same `SimPom.html`. This is an update requiring the previous working media set; it is not a complete fresh-install bundle. The baseline is the current v6 Live Mode build. Earlier installations should apply the already-delivered Game UI update first.

```text
SimPom.html                 Widget markup and script order
style.css                   Sims-style blue console, green timer and Buy Mode
player.js                   Timer, activity sequencing, mixer and TV playlists
render-model.js             Shared native source compositor
rendering.js                Complete-object composition followed by one display scale
motion-masks.js             Compiled per-view movement/foreground and fixed fit bounds
objects.js                  Sprites/layers/audio and exact game names/descriptions/prices
behaviors.js                Editable per-object start/active/click/stop step lists
upscales.js                 24 retained enhanced sets; no newly AI-generated frames
assets/manifest.json         All currently referenced immutable media checksums
assets/images/<hash>.*       Existing media plus new lossless original sprites/layers
assets/audio/<hash>.*        Existing media plus supplied original game recordings
OBJECT-NOTES.md             All 127 object behaviors and selected audio events
PICKS-AND-AUDIO-v7.md        New picks, audio changes and source provenance
SYNC-v7.json                Version, counts, source hash and baseline
VERIFICATION.json           Browser, media and playback results
```

Never overwrite hash-named media in place. New content gets a new SHA-256-based filename and manifest entry. Ship changed code and new media only. Old unused assets may remain installed. Reconcile any newer local edits before replacing code. Do not replace Casey's Room HTML/helper, private profiles, launcher, ROMs, or saves with this standalone package.

## Preserved UI and storage

Live Mode (people icon) starts/resumes and closes Buy Mode; pressing it while running does not restart the timer or object. Pause/Reset and editable focus/break/long-break durations remain. Buy Mode has 16 image-only slots per desktop page, search, paging and hover/focus details. No categories or names beneath thumbnails. The purchase cue finishes before a running item activates; while paused a pick waits for Live Mode. Sound/volume and cue cancellation remain intact.

The storage key stays `sims-pomodoro-mockup:v3`. Reload restores a paused timer. Keep the same path/browser when opening the standalone file, or the same origin if serving it. No API, model, network service, Node helper or Start AIM launcher is required by SimPom.

## Supplied audio

Both fireplaces use `fireplace_burning_loop`, the original `FIREPLACE_LOOP.wav`, only after one-shot match/ignition. Never substitute `fire_burning` / `clown_fire_burn_sfx`; that rejected burning-Sim clip stays unreachable.

| Object | Channel | Event | Distinct clips |
| --- | --- | --- | --- |
| Wall-Mounted TV | Action | `tv_action_exp` | 20 |
| Trottco 27 Color Television B94U | Cartoons | `tv_cartoon_cheap` | 60 |
| Soma Plasma TV | Romance | `tv_romance_exp` | 18 |
| Monochrome TV (new) | Mystery/horror | `tv_mystery_mod` | 16 |

The export contains duplicate copies of some recordings; data removes byte-identical duplicates. Entries with `kind:'tv-station'` and a looping sound spec use a shuffled bag: one clip at a time, next clip on the real `ended` event, every distinct segment before reshuffling, no immediate repeat across bag boundaries. Audio's native `loop` is false for station playlists. Ordinary ambience still uses native looping. Pause, Reset, mute, backgrounding or changing items stops the current channel and invalidates later segment callbacks. Power/switch sounds remain one-shots.

## Editable recipes / sprites

`window.SIMS_BEHAVIORS = {guid: recipe}` remains plain JSON-compatible data. Each step has `state`, `layers` and positive `durationMs`; optional `sound:{event,loop?,channel?,gain?}` controls effects. `start` enters `active`; active loops only with `loop:true`, otherwise holds its last pose. Click returns to active while running, or its explicit `returnAppearance` / prior paused appearance. Stop runs on expiry, not Pause/Reset.

Timing is authored preview behavior, not recovered Sims BHAV scripts. Review each object's graphics: numbered states can be unrelated stages, empty, damaged, occupied or day/night alternatives. Dynamic layers are often already baked into the full sprite; do not redraw them blindly. New picks use complete original native sprites, except reviewed single-layer effects such as live pond fish, charger sparkles and oven smoke. No frame-by-frame AI redraws. Static-only picks stay static rather than inventing movement or playing unrelated shared-IFF voices.

`allowedViews` limits rotation. New selections default SE when available; Poseidon remains NE/NW only. Normal fit bounds are fixed across frames, preventing frame-by-frame zooming. Motion/foreground masks rebuild after changing graphic/layer choices or geometry; timing/audio-only edits do not need a rebuild. Existing original-at-2x items, protected Playhouse interior, mud-stream omission, closed-door steam, four gulp variants, bed restrictions and other accepted animation fixes remain intact.

## Developer checks

Run against a complete extracted app, including previous media:

```text
python tools/simpom/build-motion.py <app-folder> --report-dir <reports>
python tools/simpom/test-revisions.py <app-folder> --report-dir <reports>
python tools/simpom/test-buy-mode.py <app-folder> --report-dir <reports>
python tools/simpom/test-drink-steam-book.py <app-folder> --report-dir <reports>
python tools/simpom/test-pollux-picks.py <app-folder> --report-dir <reports>
```

The harness serves temporary loopback HTTP and does not access the user's Firefox profile. Browser tests cover all 127 objects / 4,112 configured pose-view draws at fixed scales, exact original-body seam checks, 2,551 media checksums, catalog/accessibility/responsive behavior, saved custom durations, actual purchase/gulp/steam playback, both fire loops, real decoded TV segment transitions and cancellation. The TV test accelerates audio to 8x, then separately exercises the full shuffle bags via ended events. Runtime requires none of these developer tools. The cloud browser disallows direct file navigation, so tested playback uses equivalent local HTTP; the app retains relative media and classic scripts for local-file use.

Remaining: user-supplied desktop icon and eventual Casey's Room integration. No pending fireplace or TV programme recordings.

## Local music add-on

`SimPom-Local-Music.zip` adds local Build/Buy music separately from the paused visual redesign. Extract into the installed SimPom folder and run `Apply SimPom Music.cmd`; do not replace newer local HTML with the repository copy. The installer selectively updates recognized HTML/player code, backs up those two files, and keeps the installed skin/data/media. See LOCAL-MUSIC.md and MUSIC-SETUP.txt. The music picker lives in Build Mode settings; only Live plays object sounds. No music files or folder permissions are persisted.
