# SimPom screenshot console v13

The user-supplied original Sims 1 screenshot is the visible console skin. It is cropped at source coordinates (0,104,510,528). Only photographed background above the original UI silhouette is made transparent; RGB values of all 170437 retained pixels match the supplied JPEG. No generated replacement shell is used. Floor, wall, camera, more and transport artwork remain as in the image.

The 510×424 source crop displays at 300px wide. Transparent hit areas are positioned by the same scale from original source button coordinates; they do not redraw the diamond or change its spacing. Mode-state color variants are crops from the same screenshot. The inactive Buy frame remains blue; only the needed glyph/ring colors change.

Live people or original Play triangle starts/resumes. Original red Pause pauses. +/− adjusts volume; original curved arrows rotate. Reset is in Build settings to preserve the original transport artwork. Floor/wall and unused fast-forward graphics are retained artwork.

Buy and Build open to the right as equal 138px strips scaled to the original console band. Both visible mode headings are removed. Original hover descriptions appear above the catalog. Build edits durations/session interval, local music and display/audio preferences. Timer continues through mode changes. No music files are copied or uploaded.

Keep origin and `sims-pomodoro-mockup:v3` storage key. No Casey helper, profile, ROM or save changes. The 127 object behavior files, original audio and rendering data are unchanged.

Install over official v11 using Apply SimPom Screenshot Console.cmd. This is changed code and two new media files (source photo crop and corrected neutral Buy crop), with 2659 assets referenced. Unknown newer local code is refused; replaced code is backed up under _simpom-backups.

## Original game panels (v14)

Catalog and Build now use Pollux's extracted PanelBack.png, PopupInfo.png, ThumbTemplate.png, WinBtn.png, CloseBox.png, optcheckbox.png, SPINBTNS.png and paging/slider art. See GAME-UI-SOURCE.json for original filenames, hashes and the two rectangular slider crops. Thumbnail states are native 45×45 frames, including selected/hover combinations. Both right docks remain 138px high and are 420px wide to fit eight original-size tiles. No categories or visible mode headings were added.

Game-style number steppers dispatch the existing number-field change events; bounds and save behavior remain in player.js. The new game-panel-controls.js only mounts those controls. Native inputs remain keyboard/screen-reader accessible. Music and object playback code are unchanged.

Apply SimPom Game Panels.cmd upgrades official v13. It validates source runtime and all 2670 assets, refuses unknown newer edits (including an unknown game-panel-controls.js), backs up replaced files, and installs only changed code plus eleven small game-art assets. The accepted screenshot console remains.
