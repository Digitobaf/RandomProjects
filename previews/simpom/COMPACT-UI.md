# SimPom compact console v11

Approved game-style console: close-set Live/Buy/Build icons, volume +/−, rotation arrows, black clock with green digits, pause/reset and phase/session readout. The closed widget is 300 CSS pixels wide, at most about 530 high; original 2× sprite caps remain.

Buy and Build extend to the right as a low strip with a shared base; only one opens at a time. Build contains editable durations/session interval, local music folder and playback toggle, volume and display options. Catalog thumbnails are image-only; hover/focus displays the original description above the catalog where space permits.

Music stays on the PC and is selected again after reopening; nothing is uploaded/copied into browser storage. Volume controls update all playing channels. Turning catalog music off does not mute object sounds in Live. The timer deadline continues while browsing settings/catalog.

Keep the existing assets folder and storage key `sims-pomodoro-mockup:v3`. No Casey HTML/server/origin/profile/ROM/save changes. Object behaviors, sounds, TV screen rendering and original sprites are unchanged.

Delivery is code plus ten source-crop PNGs; 2657 media files referenced. Apply SimPom UI Fix.cmd validates the known v10/v11 runtime and all media, then backs up replaced code under _simpom-backups. Unknown newer local code stops the installer before code replacement. It recognizes the official v9 update, not the separate exploratory preview folder.

## Source-button and dock fix

The four diamond buttons and three mode icons are crops from the supplied game screenshot; see BUTTON-SOURCE.json for crop centers/radii and source SHA. Only the selected-state colors of mode glyphs/rings are recolored. No generated button artwork is shipped. Every mode button is centered on its mounting curve measured from the immutable shell. Buy and Build both use a 158px dock aligned to the visible shell base. A clipped background follows the shell silhouette at the join. The old shared base strip was removed.

Install over the official v10 compact console using Apply SimPom UI Fix.cmd. Keep all existing media. This changes no object behaviors, timing, audio files, profiles, origin or storage keys. Ten small source-crop PNGs are added; no full media bundle.
