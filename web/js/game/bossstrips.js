// The bosses drawn as strips since 2026-12-28 (the owner chose each of them; side-session-notes <NAME>-HANDOVER.md): the
// Ifrit, the Si'lat, the Word Collector and the Tide leviathan. Facts and small sums, no canvas and no page: what each
// strip holds, which one a boss wears now, and which picture of it. Adventure: advboss-strips-draw.js; raids:
// raidstrips-draw.js. All face left. `at`: the point of a picture that stands on the boss's place; `tall`: how high above
// it the health bar sits; a strip: [pictures, ms each], "loop" goes round, the others play once and hold their last.
export const STRIPS = {
  ifrit: { dir: "boss/ifrit_mane/", w: 128, h: 128, at: [66, 123], tall: 112, shade: 44,
    s: { idle: [8, 120, "loop"], move: [8, 110, "loop"], warn: [8, 110], attack_breath: [8, 100], attack_spit: [8, 90], attack_slam: [8, 100], hit: [4, 100], douse: [8, 120], out: [4, 200, "loop"], flare_up: [8, 110], faint: [7, 140] } },
  silat: { dir: "boss/silat_willow/", w: 128, h: 128, at: [64, 123], tall: 120, shade: 0, // (no shadow: that is her)
    s: { idle: [8, 130, "loop"], move: [8, 120, "loop"], warn: [8, 120], attack_lash: [7, 100], attack_snare: [8, 110], attack_voice: [8, 120], hit: [4, 100], close: [8, 120], closed: [4, 180, "loop"], faint: [8, 150] } },
  word_collector: { dir: "boss/collector_book/", w: 128, h: 128, at: [68, 123], tall: 112, shade: 42,
    s: { idle: [8, 130, "loop"], move: [8, 120, "loop"], warn: [8, 110], attack_jar: [8, 110], attack_quill: [8, 110], attack_ink: [8, 120], hit: [4, 110], collect: [8, 130], change: [8, 150], down: [4, 900, "loop"],
      last_idle: [8, 120, "loop"], last_move: [8, 120, "loop"], last_warn: [8, 110], last_attack_jar: [7, 100], last_attack_quill: [7, 100], last_attack_ink: [8, 120], last_hit: [3, 110], last_faint: [8, 160] } },
  // (his final form, prototype collector_forms: Chris picked design B, 2026-12-30: a spiral of pages and ink round a fanged book, two
  // arms with claws of glass. It faces the viewer, so it is never turned. PixelLab's strips)
  collector_storm: { dir: "boss/collector_storm/", w: 256, h: 192, at: [128, 176], tall: 136, shade: 78,
    s: { body_idle: [8, 110, "loop"], body_raise: [4, 120], body_hold: [8, 110, "loop"], body_strike: [8, 110], body_hit: [3, 110], storm_back: [8, 110, "loop"], storm_front: [8, 110, "loop"], // (the storm is a picture of its own, behind and before the body: advstorm-draw.js keeps its clock)
      change: [8, 130], collapse: [8, 200], collapse_worn: [8, 200], worn_in: [8, 90], worn: [4, 500, "loop"] } },
  tide_leviathan: { dir: "boss/lantern_eel/", w: 128, h: 128, at: [62, 84], tall: 74, shade: 0, // (`at`: the waterline, in the water; on sand GROUND)
    s: { swim: [8, 150, "loop"], w_warn: [8, 120], w_attack_slam: [6, 120], w_attack_tail: [8, 110], w_attack_spit: [8, 110], w_hit: [3, 110], dive: [8, 120], leap_up: [8, 100], leap_land: [8, 110], strand: [8, 120], stranded: [4, 200, "loop"], faint: [4, 260],
      idle: [8, 150, "loop"], warn: [8, 120], attack_slam: [6, 120], attack_tail: [8, 110], attack_spit: [8, 110], hit: [3, 110] } }, // (the last six: its whole body, where it fights on land)
};
/** Which strip the final form's body wears, and which picture: as `pose`; `opens`: ms into its change (null: not changing). The claws
 * rise, are held high as long as the warning lasts, strike as it lands and stay planted a moment. */
export function stormPose({ left = null, past = null, since = 0, hit = null, now = 0, opens = null }, calm = false) {
  const B = "collector_storm", up = lasts(B, "body_raise");
  if (opens != null && opens < lasts(B, "change")) return { strip: "change", i: calm ? 7 : cellAt(B, "change", opens) };
  if (left != null) return calm ? { strip: "body_hold", i: 0 } : since < up ? { strip: "body_raise", i: cellAt(B, "body_raise", since) } : { strip: "body_hold", i: cellAt(B, "body_hold", since - up) };
  if (past != null && past < lasts(B, "body_strike")) return { strip: "body_strike", i: cellAt(B, "body_strike", past) };
  if (hit != null && !calm && hit < lasts(B, "body_hit")) return { strip: "body_hit", i: cellAt(B, "body_hit", hit) };
  return { strip: "body_idle", i: cellAt(B, "body_idle", now, calm) };
}
/** The row its body lies on, on sand: standing, and on its back. */
export const GROUND = { stands: 113, lies: 117 };
/** The leviathan's foam, splashes and warning (fx/): cells w x h, the point of them on their spot, [pictures, ms]. */
export const WATER_FX = {
  rings: { w: 128, h: 32, at: [64, 16], s: [6, 110] }, under: { w: 128, h: 48, at: [64, 28], s: [8, 130], swell: [110, 100, 90, 80] },
  burst: { w: 128, h: 128, at: [64, 84], s: [6, 100], two: true }, trail: { w: 32, h: 32, at: [16, 16], s: [4, 100] },
  land: { w: 160, h: 64, at: [80, 56], s: [6, 110], two: true }, wet: { w: 112, h: 16, at: [56, 10], s: [1, 100] },
  splash_small: { w: 96, h: 64, at: [48, 48], s: [5, 120], two: true },
};
/** The strips of its that stand in the water, each with foam of its own. */
export const WAKES = ["swim", "w_warn", "w_attack_slam", "w_attack_tail", "w_attack_spit", "w_hit", "dive"];
export const stripFile = (boss, strip) => `${STRIPS[boss].dir}${strip}.png`;
export const fxFile = (name, side = "") => `${STRIPS.tide_leviathan.dir}fx/${name}${side ? `_${side}` : ""}.png`;
export const stripFiles = (boss) => [...Object.keys(STRIPS[boss].s).map((n) => stripFile(boss, n)),
  ...(boss === "tide_leviathan" ? [...WAKES.flatMap((n) => [fxFile(`${n}_wake`, "back"), fxFile(`${n}_wake`, "front")]), ...Object.entries(WATER_FX).flatMap(([n, q]) => (q.two ? [fxFile(n, "back"), fxFile(n, "front")] : [fxFile(n)]))] : [])];

/** Each attack's strip, and which picture of it is the blow: that one shows from the moment it lands. */
const BLOW = {
  ifrit: { smoke_breath: ["attack_breath", 1], ember_spit: ["attack_spit", 3], "*": ["attack_slam", 4] }, // (he comes down out of his leap with his fist: no leap was drawn)
  silat: { thorn_lash: ["attack_lash", 2], bramble_snare: ["attack_snare", 1], thicket_ring: ["attack_snare", 1], vine_lattice: ["attack_snare", 1], bramble_spiral: ["attack_snare", 1], "*": ["attack_voice", 3] },
  word_collector: { jar_toss: ["attack_jar", 4], ink_tide: ["attack_ink", 1], coll_dark: ["attack_ink", 1], coll_storm: ["attack_ink", 1], coll_claws: ["attack_quill", 5], coll_leap: ["attack_ink", 1], the_collection: ["collect", 3], set_jars: ["collect", 3], call_makings: ["collect", 3], "*": ["attack_quill", 5] },
  tide_leviathan: { tidal_slam: ["attack_slam", 1], undertow: ["attack_tail", 2], whirlpool: ["attack_tail", 2], "*": ["attack_spit", 3] },
};
const LAST = { attack_jar: 3, attack_quill: 3, attack_ink: 2, collect: 3 }; // (the Word Collector's last shape: the same blows, a little sooner)
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
/** The strip of an attack and its blow, for a boss drawn with the `pre` strips ("", "last_" or "w_"). */
export function blowOf(boss, move, pre = "") {
  const [name, key] = own(BLOW[boss], move) || BLOW[boss]["*"];
  if (pre === "last_") return [name === "collect" ? "last_attack_jar" : `last_${name}`, LAST[name]];
  return [`${pre}${name}`, key];
}
/** Picture `ms` into a strip. `calm` (less movement asked for): a loop stands still. */
export function cellAt(boss, strip, ms, calm = false) {
  const [n, each, loop] = STRIPS[boss].s[strip], i = Math.floor(Math.max(0, ms) / each);
  return loop ? (calm ? 0 : i % n) : Math.min(n - 1, i);
}
export const lasts = (boss, strip) => STRIPS[boss].s[strip][0] * STRIPS[boss].s[strip][1];
/**
 * Which picture a boss wears: { strip, i }.
 *   move, left, past   its attack; ms till it lands (null: none on the way); ms since it landed (null: none)
 *   since              ms since that attack's warning began
 *   hit                ms since a blow that shows (null: none); never over an attack
 *   moving, now        walking; the screen's clock
 */
export function pose(boss, { move = null, left = null, past = null, since = 0, hit = null, moving = false, now = 0, pre = "" }, calm = false) {
  const S = STRIPS[boss].s, name = (n) => (S[pre + n] ? pre + n : n);
  if (move && left != null) {
    const [strip, key] = blowOf(boss, move, pre), each = S[strip][1], lead = key * each;
    if (left <= lead) return { strip, i: Math.max(0, Math.min(key, Math.floor((lead - left) / each))) };
    const warn = name("warn"); return { strip: warn, i: calm ? S[warn][0] - 1 : cellAt(boss, warn, since) };
  }
  if (move && past != null) { const [strip, key] = blowOf(boss, move, pre), [n, each] = S[strip], i = key + Math.floor(past / each); if (i < n) return { strip, i }; }
  if (hit != null && !calm && hit < lasts(boss, name("hit"))) return { strip: name("hit"), i: cellAt(boss, name("hit"), hit) };
  const strip = pre === "w_" ? "swim" : name(moving ? "move" : "idle");
  return { strip: S[strip] ? strip : name("idle"), i: cellAt(boss, S[strip] ? strip : name("idle"), now, calm) };
}

// ---------- the leviathan's leap ----------
/** The whole of it, s, as it was approved (leviathan-moves-2.gif): it dives, a shape goes under the water to where it will
 * come up, swells there, bursts out, and its head strikes the sand as its attack lands. Its warning on the ground, where
 * you stood, shows from the first moment. */
export const LEAP = { dive: 0.96, swell: 0.38, fly: 0.91, warn: 3.2 };
/** How high its lowest point is over the ground in each picture of leap_up, px; the first three stand in the water. */
export const LIFT = [0, 0, 0, 4, 16, 26, 30, 28];
/** What shows `t` s into a leap whose warning is `warn` s long: { part: "dive" | "under" | "swell" | "fly", i, k }. */
export function leapAt(t, warn) {
  const up = warn - LEAP.fly, swell = up - LEAP.swell;
  if (t < Math.min(LEAP.dive, swell)) return { part: "dive", i: Math.min(7, Math.floor((t / Math.min(LEAP.dive, swell)) * 8)), k: 0 };
  if (t < swell) return { part: "under", i: Math.floor(((t - LEAP.dive) * 1000) / 130) % 4, k: (t - LEAP.dive) / Math.max(0.01, swell - LEAP.dive) };
  if (t < up) { let ms = (t - swell) * 1000, i = 0; while (i < 3 && ms >= WATER_FX.under.swell[i]) ms -= WATER_FX.under.swell[i++]; return { part: "swell", i: 4 + i, k: 1 }; }
  const q = (t - up) * 1000; return { part: "fly", i: Math.min(8, Math.floor(q / 100)), k: Math.min(1, q / (LEAP.fly * 1000)) }; // (8: leap_land's first, just over the sand)
}
