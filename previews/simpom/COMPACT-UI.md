# SimPom compact console v10

Approved game-style console: close-set Live/Buy/Build icons, volume +/−, rotation arrows, black clock with green digits, pause/reset and phase/session readout. The closed widget is 300 CSS pixels wide, at most about 530 high; original 2× sprite caps remain.

Buy and Build extend to the right as a low strip with a shared base; only one opens at a time. Build contains editable durations/session interval, local music folder and playback toggle, volume and display options. Catalog thumbnails are image-only; hover/focus displays the original description above the catalog where space permits.

Music stays on the PC and is selected again after reopening; nothing is uploaded/copied into browser storage. Volume controls update all playing channels. Turning catalog music off does not mute object sounds in Live. The timer deadline continues while browsing settings/catalog.

Keep the existing assets folder and storage key `sims-pomodoro-mockup:v3`. No Casey HTML/server/origin/profile/ROM/save changes. Object behaviors, sounds, TV screen rendering and original sprites are unchanged.

Delivery is code plus ONE new immutable shell PNG; 2647 media files referenced. Apply SimPom Compact UI.cmd validates the known v9/v10 runtime and all media, then backs up replaced code under _simpom-backups. Unknown newer local code stops the installer before code replacement. It recognizes the official v9 update, not the separate exploratory preview folder.
