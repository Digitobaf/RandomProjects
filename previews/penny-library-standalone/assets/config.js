/* Change the filenames here when your artwork and recordings are ready.
   Paths are relative to The-Penny-Library.html. No other file needs editing. */
window.PENNY_LIBRARY_CONFIG = {
  art: {
    booth: "assets/art/booth.svg",
    windowScene: "assets/art/window-scene.svg",
    patrons: ["assets/art/patron-olive.svg", "assets/art/patron-clay.svg", "assets/art/patron-ink.svg", "assets/art/patron-plum.svg"],
    counter: "assets/art/counter.svg",
    terminalFrame: "assets/art/terminal-frame.svg",
    slipPaper: "assets/art/slip-paper.svg",
    stamp: "assets/art/stamp.svg",
    penny: "assets/art/penny.svg",
    pennyTin: "assets/art/penny-tin.svg"
  },
  // Set a path to use your recording. null uses a quiet synthesized placeholder.
  sounds: { key: null, stamp: null, penny: null },
  volume: 0.45,
  patronsPerDay: 10,
  storageKey: "thePennyLibrary.standalone.v1"
};
