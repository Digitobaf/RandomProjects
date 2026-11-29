# SimPom native game console v15

The console is assembled from Pollux's original game assets: UniversalBack, mode and camera/option sprites, original zoom/rotate sprites, floor/wall icons, transport sprites and per-mode selection patches. No screenshot cutout is used in the console. NATIVE-CONSOLE-SOURCE.json records each source file/hash and native layout coordinate. Sprite positions were registered against the supplied screenshot, with a single uniform display scale to keep the accepted 300px console width.

The LivePatch, BuyPatch or BuildPatch is selected exclusively by the active mode. Its original C-shaped selection marker sits below that mode's button. The original BackPatch connector at native (169,82) fills the camera/options corner behind UniversalBack. It joins PanelBack at the original band baseline; it is hidden when the right dock is closed. There are no screenshot masks, JPEG fringes or generated replacement arcs in the console.

Original mode-sheet states provide neutral, cyan-selected and hover faces. The real pause sheet displays its red paused frame; Play and Live both start/resume. +/− remains volume; arrows rotate. Reset remains in Build. Other retained game graphics are decorative.

Both right docks have the same height (100 native pixels at the shared console scale), and retain the original game panels, 45×45 catalog frames, fields, checkbox, slider and spinner art. No categories or visible Buy/Build headings were added. Main object rendering, animation sequences and audio code are unchanged.

Apply SimPom Native Console.cmd upgrades official v14 Game Panels. The installer validates known installed code and every referenced media file, refuses unknown newer edits, backs up replaced code, and is repeatable. This kit contains changed code and 25 small native-art files. Existing assets, profiles, ROMs, saves, origin and `sims-pomodoro-mockup:v3` stay intact.
