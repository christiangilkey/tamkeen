// A boss worn down is STUNNED, and looks it (Chris, 2026-12-29, with a picture of the worn-down leviathan: "Here it's not
// really clear that the boss is stunned and not glitched"). It crashes down, lies or hangs there breathing, stars go round
// its head, the ring round its skull says how much of its time is left; then it shakes itself, roars, and is up.
// The rules stay advcombat.js's. Here: the times, and which pictures of a boss's own strips say "beaten for now". No page,
// no canvas. Drawing: stundraw.js; the words: cardwords.js.
//
//   f.fin (advcombat.js wornView)   worn: 0 to 1 of its time left; down: s since it went down; up: 0 to 1 of getting up
import { feature } from "../prototype.js"; // (prototype collector_forms)

export const STUN = {
  fall: 0.5,   // s: going down
  up: 0.8,     // s: getting up; it does nothing in it (its next attack waits longer than this anyway: advcombat.js)
  flash: 0.09, // s it is white as it is struck down (the screen holds as long: livebattle-ui.js)
  hold: 0.12,  // s everything holds
  shake: [0.45, 0.9], // from here to here of getting up it shakes itself
};
export const isDown = (f) => !!(f && f.fin && f.fin.worn != null && !f.leaving);
export const isUp = (f) => !!(f && f.fin && f.fin.up != null && !f.leaving);

/** A boss's own pictures for it. `strip`, `fall` the pictures it goes down in (and gets up in, backwards), `hold` those it
 * lies in, to and fro, `ms` each; `head` the top of its head from its place: px forward, px up. Only pictures Chris has seen in the
 * game. A `fall` picture may be of another strip: [strip, picture]. `breath`: one still picture that breathes, all of it higher
 * than this many px moving down a dot and up again (stundraw.js). Bosses without any sink where they stand. */
export const LOW = {
  ifrit: { strip: "faint", fall: [1, 2, 3, 4], hold: [4, 5], ms: 700, head: [28, 58] },              // on his elbows, his fire low
  silat: { strip: "faint", fall: [1, 2, 3, 4, 5], hold: [6, 7], ms: 900, head: [2, 46] },            // in a heap under her own branches
  static: { strip: "down", fall: [], hold: [0], ms: 900, head: [0, 70], breath: 46 },                // slumped over his wheel (PixelLab, 2026-12-30); held still: the spokes shimmer from picture to picture
  blank_page: { strip: "lie_fall", fall: [2, 3], hold: [4, 5], ms: 900, head: [14, 50] },            // crumpled on its rollers, its head on top
  nasnas: { strip: "rise", fall: [5, 4, 3], hold: [2], ms: 900, head: [0, 84], breath: 40 },         // sunk back into the marsh to the hips, whole or half
  collector_book: { strip: "down", fall: [["hit", 1], ["hit", 2]], hold: [1, 2], ms: 900, head: [12, 78] }, // the Word Collector's first shapes: on his knees, the book hanging (PixelLab, 2026-12-30)
  word_collector: { strip: "last_faint", fall: [2, 3, 4], hold: [4], ms: 700, head: [18, 56], breath: 26 }, // his last shape, on his knees
  collector_storm: { strip: "worn", fall: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ["worn_in", i]), hold: [1, 2, 3], ms: 500, head: [0, 44] }, // his final form, the book flat on the floor, both arms stretched out (PixelLab, 2026-12-30)
  tide_leviathan: { strip: "stranded", fall: [], hold: [0, 1, 2, 3], ms: 260, head: [40, 44] },      // on its back (advboss-tide.js washes it up)
  marid: { strip: "hurt", fall: [0], hold: [2, 3], ms: 900, head: [-22, 92] },                 // thrown back, limp, low over his lamp (his picture says how: advboss-marid-draw.js)
  mumbler: { strip: "rest", fall: [4], hold: [0, 1, 2, 3], ms: 320, head: [40, 38] },                // on his belly, his wings folded
  geode_warden: { strip: "leave", fall: [1, 2, 3, 4, 5], hold: [6, 7], ms: 600, head: [24, 46] },    // his legs give way
};
/** How high the mini bosses that go down lie, px: their stars go round there, not where they stood. */
export const LIES = { karkadann: 60, dokkaebi: 62, dahu: 76, alicanto: 92, berberoka: 92 };
/** Those of this boss as it is now, or null: Static's spark has none, the Blank Page on the floor lies there already, the leviathan once it lies there. */
export function lowOf(f) {
  if (f.boss === "word_collector" && !(f.stage >= (feature("collector_forms") ? 1 : 2))) return LOW.collector_book;
  if (f.boss === "word_collector" && f.stage >= 2 && feature("collector_forms")) return LOW.collector_storm;
  const L = LOW[f.boss], s = f.show; if (!L || (f.boss === "static" && s && (s.junk === "spark" || s.junk === "falls")) || (f.boss === "blank_page" && s && (s.page === "lies" || s.page === "falls")) || (f.boss === "tide_leviathan" && f.fin && f.fin.up != null)) return null;
  return L;
}
/** The picture of a stunned boss, or of one getting up: { strip, i }; null: its usual one. `calm`: less movement. */
export function lowPose(boss, fin, now, calm = false) {
  const L = LOW[boss], of = (q) => (Array.isArray(q) ? { strip: q[0], i: q[1] } : { strip: L.strip, i: q }); if (!L || !fin) return null;
  if (fin.worn != null) {
    const k = calm ? 1 : (fin.down || 0) / STUN.fall; if (k < 1 && L.fall.length) return of(L.fall[Math.floor(k * L.fall.length)]);
    return { strip: L.strip, i: L.hold[calm ? 0 : Math.floor(now / L.ms) % L.hold.length] };
  }
  if (fin.up == null || calm) return null;
  const k = fin.up / STUN.shake[0]; return k < 1 && L.fall.length ? of(L.fall[L.fall.length - 1 - Math.floor(k * L.fall.length)]) : k < 0.6 && L.fall.length < 1 ? of(L.hold[0]) : null;
}
/** How far one without such pictures has sunk, 0 to 1 (a little to and fro: it breathes), and which way its head hangs, -1 to 1. */
export function sunk(fin, now, calm = false) {
  if (!fin) return { k: 0, lean: 0 };
  if (fin.worn != null) { const t = Math.min(1, (fin.down || 0) / STUN.fall), k = calm ? 1 : t * t; return { k: k - (calm || t < 1 ? 0 : 0.14 + 0.14 * Math.sin(now / 420)), lean: calm ? 0 : k * Math.sin(now / 760) }; }
  if (fin.up == null || calm) return { k: 0, lean: 0 };
  return { k: Math.max(0, 1 - fin.up / STUN.shake[0]), lean: 0 };
}
/** px it shakes itself to the side as it gets up. */
export const shakes = (fin, now, calm = false) => (!fin || fin.up == null || calm || fin.up < STUN.shake[0] || fin.up > STUN.shake[1] ? 0 : Math.floor(now / 45) % 2 ? 2 : -2);
/** Beaten while it lay there: a strip of `n` pictures in which it falls goes on from `from`, it never stands up first. `t` 0 to 1. */
export const goesOn = (t, n, from = 0) => Math.min(n - 1, from + Math.floor(Math.max(0, Math.min(1, t)) * (n - from)));
