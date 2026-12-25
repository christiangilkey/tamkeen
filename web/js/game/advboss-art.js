// The strips of the guardians with one idea each (prototype "adv_boss_ideas"), one row a picture, and the only place that
// knows how they are cut. A new strip of another width, height or number of pictures needs its row changed and nothing else.
//   w, h      one picture of the strip; how many there are is read from the file itself (its width by `w`)
//   mid, row  the point of the picture that goes on its place on the ground: the middle, and the ground or water line
//   tall      how high above that point the health bar sits (left out: worked out by the drawing)
//   the rest  when each picture shows, for the strips that have moments (see each row)
//   waits     true while there is no such file: it is never asked for, and its stand-in shows
// To swap one in: put the file in game-art/, name it in artgate.js, set its row right and take `waits` out.
const LEV = "boss/tide_leviathan/", NECK = [[0, 58, [23, 55]], [58, 103, [59, 73], [91, 102]], [103, 128, [104, 127]]];
const wide = { w: 128, h: 96, mid: 64, row: 90 }, square = { w: 96, h: 96, mid: 48, row: 90 };
export const SHEETS = {
  // the leviathan in the water. `parts`, for each picture: the columns each part of it takes up, and where it stands in the
  // water ([from, to] columns). A part over dry sand isn't drawn; its first (as it dives, its last) always is
  [`${LEV}swim.png`]: { ...wide, tall: 71, parts: [NECK, NECK, NECK, NECK] },
  // `down`: the seconds at which its quick pictures end; then its tail standing up is held, and the last shows for `gone` seconds;
  // `sinks`: the same as it goes under for good (shares of its going)
  [`${LEV}dive.png`]: { ...wide, tall: 71, down: [0.12, 0.24, 0.36], gone: 0.15, sinks: [0.1, 0.2, 0.3, 0.75], parts: [
    [[0, 71, [49, 68]], [71, 119, [76, 90], [106, 117]], [119, 128, [121, 127]]], [[0, 73, [5, 33], [50, 68]], [73, 119, [79, 115]], [119, 128, [122, 127]]],
    [[0, 66, [2, 26], [50, 62]], [66, 99, [71, 94]], [99, 128, [103, 111]]], [[64, 128, [79, 94]], [0, 64, [19, 52]]], [[0, 128, [48, 90]]]] },
  // `air`: the shares of its flight at which one picture in the air gives way to the next; the last of the strip is flat on the sand
  // (waits: the first one was turned down on 2026-12-25, its body too thick beside the swimming one; it is being redrawn)
  [`${LEV}leap.png`]: { waits: true, ...wide, tall: 71, flat: 50, air: [0.3, 0.65] },
  // `loop`: so many go round; the rest, once, as it is hit. (The first one, without the tail fluke: v2 was turned down too)
  [`${LEV}stranded.png`]: { ...wide, tall: 50, loop: 4 },
  [`${LEV}wake.png`]: { w: 128, h: 32, mid: 64, row: 14 },
  [`${LEV}splash.png`]: { w: 96, h: 64, mid: 48, row: 60 },
  // the Ifrit
  "boss/ifrit/flare_up.png": { w: 112, h: 112, mid: 56, row: 106, tall: 90 },
  "boss/ifrit/out.png": { ...square, change: 3 }, // (`change`: so many as his fire dies down; the rest go round)
  "adventure/things/ifrit_vent.png": { w: 48, h: 48, mid: 24, row: 44 }, // ready (two), boiling, dry
  "adventure/fx/ifrit_steam.png": { w: 96, h: 96, mid: 48, row: 93 },
  // the Marid
  "boss/marid/struck.png": { ...square },
  // `at`: the shares of the warning at which he has it, tears it up, hurls it, and is himself again; `from`: where the rod leaves his hand
  "boss/marid/throw.png": { ...wide, at: [0.1, 0.2, 0.78, 1], from: [22, 45] },
  "adventure/things/storm_rod.png": { w: 48, h: 80, mid: 24, row: 79 }, // ready (two), called (two)
  "adventure/things/storm_rod_bent.png": { w: 64, h: 48, mid: 12, row: 47 }, // falling, lying (two), coming up
  "adventure/fx/storm_rod_fly.png": { w: 16, h: 48, mid: 8, row: 24 }, // (turned round its middle)
};
/** `has(file)`: whether that strip is in (asking for it, unless it waits); `pic(file, i)`: that picture of a strip, never past its last, or null until it has loaded; `paint(fr, x, y)`: drawn with
 * its point at (x, y). `i` may be a function of how many there are. */
export function sheets({ ctx, want }) {
  const has = (file) => (SHEETS[file].waits ? null : want(file));
  const pic = (file, i = 0) => {
    const s = SHEETS[file], img = has(file);
    if (!img) return null;
    const n = Math.max(1, Math.round(img.width / s.w)), k = Math.max(0, Math.min(n - 1, Math.floor(typeof i === "function" ? i(n) : i)));
    return { ...s, img, n, i: k, sx: k * s.w, size: s.h, wide: s.w, name: file.replace(/^.*\/|\.png$/g, "") };
  };
  const paint = (fr, x, y) => ctx.drawImage(fr.img, fr.sx, 0, fr.w, fr.h, x - fr.mid, y - fr.row, fr.w, fr.h);
  return { has, pic, paint };
}
