# SimPom pixel-accurate UI v16

The game console now uses native 220×183 artwork at 1× with integer positions, centered within the existing 300px widget footprint. No fractional 300/220 enlargement remains. Mode sprites, selection patches, camera/options sprites and volume/rotation sprites render at source dimensions. The original C marker still follows the active mode.

The 52×100 BackPatch is drawn at native (169,82), ending at x=221. PanelBack begins immediately at x=221 using its original, unscaled pixels; it no longer restarts underneath the connector. Its final right border is copied from the source edge. Both right docks are 420×100. Screenshot samples across the join differ by at most 6 RGB levels, matching the original game-art dithering.

Catalog: 8×2 native 45px tiles. Original 9×49 arrows sit on the left and right, with large transparent hit areas. The page counter and pick count are screen-reader-only. There is no catalog footer or close icon; click Buy/Live or press Escape to close. First Escape dismisses an open object description; another closes the catalog.

Build: timer, music and display controls use a compact three-column layout. Catalog search is in Build and keeps filtering the catalog when you reopen Buy. Number spinner, checkbox, slider grip and button-edge assets use their native dimensions. Music chooser uses original button end caps; Done uses a native 65×33 button frame. Reset remains in Build. No fields or saved preferences were removed.

Apply SimPom Pixel Fix.cmd upgrades official v15 Native Console. It validates all installed media and recognized code, refuses unknown newer local edits, backs up replaced code and is repeatable. Only changed code and two small source-cropped button frames are shipped. Object behaviors, rendering, audio, private files, ROMs, saves, origin and `sims-pomodoro-mockup:v3` are unchanged.
