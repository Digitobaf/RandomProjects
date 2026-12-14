# The Penny Library sounds

Configure all paths and volume in `../config.js`.

- `deeper.mp3`: original supplied stamp sound.
- `bell_short.mp3`: original supplied bell sound.
- `denied/`: six original supplied denial clips. Their timestamp order is retained in the configuration and wraps after the sixth clip.

Typing and penny sounds remain quiet synthesized placeholders until custom files are supplied. Supplied recordings are used without trimming or processing. Each denial consumes the next track even when sound is muted, keeping the sequence tied to decisions. Playback position in that sequence persists across days and reloads.
