LARA FOR CASEY'S ROOM

1. Extract this small kit into your existing Casey's Room folder.
2. Run Add Lara to Casey.cmd.
3. If asked, select Pollux's corrected lara-pet-for-codex-small.zip.
   The original ZIP can stay in Downloads. Its selected sprites/sounds
   are copied locally; the ZIP and your other files are not changed.
4. Reload Casey and double-click Lara's desktop icon, or use Start > Lara.
   No Start AIM restart is needed. No HTML file is edited, including
   CASEY'S ROOM MAIN.html.

Lara is 30% larger than the first preview. She idles, wanders, and occasionally chooses a move. Click her for a hop;
right-click for the pie menu. The categories include all 50 supplied moves,
plus Mute, Pause and Close. Arrow keys navigate the menu; Escape closes it.
Drag her by her sprite. Drop near the top of a visible Casey window to
hang; drop in open space to fall and land. While hanging, Up does the
handstand pull-up, Left/Right shimmy, and Down drops. She also pulls up
on her own after a short hang. Double-click empty desktop space to send
her there, or a window's top edge to approach and climb it. If the window
moves she follows it; if it disappears she falls. Window positions are
read from the DOM without modifying any window's code.

The overlay is click-through except on Lara's painted silhouette and
her menu. Sounds follow Pollux's frame events at low volume. Mute is in
her menu. Reduced motion disables autonomous wandering; manually chosen
moves remain available. Hidden browser tabs pause the pet and her sounds.
Taskbar click or Close hides Lara; reopen with the icon or Start entry.

Only Lara's self-contained JS/CSS/manifest are added, plus one small
registration appended to assets/runtime/asset-loader.js. Existing loader
bytes, HTML, all other programs, server, private profiles and saves are
preserved. Artwork is imported from your local ZIP into assets/lara/ under
hash names and merged into the local media manifest. This public code kit
contains no sprite sheets or game sounds. Backups are under
_migration-backups/lara-pet-*. Repeat installation is safe.

For another assistant: assets/apps/lara-pet.js and lara-pet.css contain the
module; lara-manifest.json holds Pollux's v2 part/frame/physics/grip data
with local hashed URLs. Do not edit other programs to integrate Lara.
The loader registration is in tools/lara-pet/loader.js. User state uses
caseysRoomLara:v1. Artwork remains external and immutable. Keep unrelated
newer installed files and media-manifest records intact in future updates.

This version uses the corrected back-view wall/ledge sheets. Each held
frame uses gripAnchor.per_frame on the window’s outer top border, including
mirroring. Feet anchors are used for standing and landing, never to snap
a hang. Pull-ups keep hand contact until release, then cut to front idle.
