// The drawn pictures of the bosses built from parts, and one player for their attacks' own pictures (prototype
// adv_boss_art; the first: El Testigo, approved by the owner 2026-12-27). Facts and small sums; the canvas is handed in.
// artgate.js holds every file listed here back until the switch is on, so nobody downloads one for nothing.
//
// A new boss: list its files in BOSS_ART, and in ATTACK_ART one row for each attack that has a picture of its own. A row's
// picture is never wider than the place that hurts (tests/js/bossart.test.mjs measures each one against its attack).
import { STRIPS, stripFiles } from "./bossstrips.js";
export const BOSS_ART = {
  witness: { dir: "boss/stone_witness/", files: ["parts/block_base", "parts/block_cap", "parts/block_chest", "parts/block_head", "parts/limb_foot", "parts/limb_lower", "parts/limb_upper", "parts/limb_upper_lit", "parts/limb_lower_lit",
    "disc", "stamp_burst", "crack", "sweep_dust", "disc_dust", "steps", "court_stone", "hand_words", "fold_dust", "wake_dust", "plinth"] },
  marid: { dir: "boss/marid_lamp/", files: ["idle", "move", "warn", "attack_bolt", "attack_call", "attack_rod", "tear_rods", "hurt", "rise", "turn", "bolt", "burst", "burst_small", "sky_bolt", "rod_dust"] },
  mumbler: { dir: "boss/mumbler_long/", files: ["idle", "move", "listen", "warn", "attack_slam", "attack_rush", "attack_murmur", "turn", "open", "idle2", "move2", "tilt2", "slam2", "rush2", "murmur2", "ache", "rise", "rest", "slam_dust", "chain", "chain_heap"] },
  nasnas: { dir: "boss/nasnas_reed/", files: ["reed_idle", "reed_hop", "reed_warn", "reed_swipe", "reed_hurt", "fog_idle", "fog_hop", "fog_warn", "fog_leap", "fog_reach", "fog_hurt", "whole", "join", "stuck", "rise", "edge_reed", "edge_fog", "ropes", "burst", "glow", "drop", "splat", "sweep_reed", "sweep_fog", "trail_reed", "trail_fog"] },
  static: { dir: "boss/static_junk/", files: ["idle", "move", "warn", "push", "hurt", "down", "door", "barrel", "shield", "horn", "ground", "roll", "bits", "piles", "fall", "spark", "eyes", "fly", "crackle", "noise", "dust"] },
  page: { dir: "boss/papyrus_serpent/", files: ["idle", "attack", "cast", "hit", "entrance", "beaten", "stand", "slap", "idle_r", "attack_r", "cast_r", "hit_r", "slap_r", "glide", "glide_r", "lie", "lie_rest", "lie_fall", "lie_lift0", "lie_lift1", "lie_lift2", "gap", "scraps", "wear_frayed", "wear_torn", "wear_torn_cut"] },
  marid_free: { dir: "boss/marid_free/", files: ["idle", "move", "warn", "attack_bolt", "attack_call", "attack_rod", "tear_rods", "hurt", "turn"] }, // (inside his lamp: the same strips without it)
  marid_grab: { dir: "boss/marid_grab/", files: ["grab", "hand_back", "hand_front", "smoke", "puff"] }, // (the way in: bossplace-looks.js)
  lamp: { dir: "boss/lamp_words/", files: ["bottle", "marid_stopper", "marid_stopper_big", "stopper_slam_mark", "stopper_slam_hit", "stopper_slam_land", "lamp_plinth"] }, // (his bottle and its stopper, elsewhere in the game, as a lamp and its lid: LAMP_FOR; the plinth is for the place inside the lamp, not asked for yet)
};
/** An old picture of his bottle -> the one shown instead with these pictures on (artgate.js shownFile). */
export const LAMP_FOR = Object.fromEntries(["boss/bottle", "adventure/items/marid_stopper", "adventure/items/marid_stopper_big", "boss/fx/stopper_slam_mark", "boss/fx/stopper_slam_hit", "boss/fx/stopper_slam_land"].map((f) => [`${f}.png`, `boss/lamp_words/${f.split("/").pop()}.png`]));
for (const id of ["ifrit", "silat", "word_collector", "tide_leviathan"]) BOSS_ART[id] = { dir: STRIPS[id].dir, files: stripFiles(id).map((f) => f.slice(STRIPS[id].dir.length, -4)) }; // (drawn as strips: bossstrips.js)
export const bossArtFiles = (id = null) => Object.values(id ? { [id]: BOSS_ART[id] } : BOSS_ART).flatMap((b) => b.files.map((f) => `${b.dir}${f}.png`));
/** Whether this file is one of them: only these are ever asked for. */
const ALL = new Set(bossArtFiles());
export const hasArt = (file) => ALL.has(file);

const W = "boss/stone_witness/";
/** What an attack leaves where it lands: cells w x h, the ground's pixel in them (`at`), `frames` played once over `s`
 * seconds from the hit. `rows`: one row for each size (a zone's flight.i). `falls`: frames of what comes down before it. */
export const ATTACK_ART = {
  witness_stamp: { file: `${W}stamp_burst.png`, w: 64, h: 48, at: [32, 34], frames: [0, 1, 2, 3, 4], s: 0.5 },
  witness_crack: { file: `${W}crack.png`, w: 32, h: 24, at: [16, 12], frames: [0, 1, 2, 3], s: 0.5 },
  witness_rocks: { file: `${W}steps.png`, w: 48, h: 48, at: [24, 40], frames: [3, 4, 5], s: 0.55, rows: 3, falls: [0, 1, 2], drop: 8 },
  marid_throw: { file: "boss/marid_lamp/rod_dust.png", w: 44, h: 44, at: [22, 24], frames: [0], s: 0.4, drop: 4 },
  mumbler_slam: { file: "boss/mumbler_long/slam_dust.png", w: 64, h: 64, at: [32, 34], frames: [0, 1, 2], s: 0.7, drop: 4 },
  junk_door: { file: "boss/static_junk/dust.png", w: 64, h: 64, at: [32, 34], frames: [0, 1, 2], s: 0.45 },
  spark_spits: { file: "boss/static_junk/crackle.png", w: 48, h: 48, at: [24, 32], frames: [0, 1, 2], s: 0.7, rows: 3 },
  erase: { file: "boss/papyrus_serpent/gap.png", w: 80, h: 80, at: [40, 40], frames: [1, 2, 3, 3, 4, 5], s: 0.6 },
  nas_drops: { file: "boss/nasnas_reed/splat.png", w: 48, h: 40, at: [24, 24], frames: [0, 0, 0, 1, 2, 3], s: 0.6 },
};
/** A cloud thrown up along the way of something that moves (`gap`), or once at one spot. */
export const TRAIL_ART = {
  sweep: { file: `${W}sweep_dust.png`, w: 48, h: 32, at: [24, 25], frames: [0, 1, 2, 3], s: 0.4, gap: 16 },
  disc: { file: `${W}disc_dust.png`, w: 24, h: 16, at: [12, 12], frames: [0, 1, 2], s: 0.3, gap: 14 },
  fold: { file: `${W}fold_dust.png`, w: 48, h: 96, at: [24, 90], frames: [0, 1, 2, 3, 4], s: 0.4 },
  wake: { file: `${W}wake_dust.png`, w: 96, h: 128, at: [48, 120], frames: [0, 1, 2, 3, 4, 5], s: 0.66 },
};
/** The frame for `k`, 0 to 1 of its time. With less movement asked for: one still picture, the middle one. */
export const frameAt = (A, k, calm = false) => A.frames[calm ? A.frames.length >> 1 : Math.max(0, Math.min(A.frames.length - 1, Math.floor(k * A.frames.length)))];

/** A big body that is hit goes one step lighter for a fifth of a second (LIGHTER: each of its colours to the next one up its
 * own ramp, the outline as it is), and never twice in a second however fast the blows come (HIT_GAP), so a quick attacker
 * never makes it flicker. */
export const HIT_GAP = 1000, HIT_MS = 180;
export const lightAt = (ms) => ms >= 0 && ms < HIT_MS;
export const LIGHTER = { "6e2727": "9e4539", "7a3045": "9e4539", "9e4539": "cd683d", cd683d: "e6904e", e6904e: "fdcbb0",
  "323353": "484a77", "484a77": "4d65b4", "4d65b4": "4d9be6", "4d9be6": "8fd3ff", "0b5e65": "0b8a8f", "0b8a8f": "0eaf9b", "0eaf9b": "30e1b9", "30e1b9": "8ff8e2" }; // (stone's; then the Marid's skin and his smoke)
/** The Mumbler's: his grey hide and his ears. */
export const GREY_LIGHTER = { "3e3546": "625565", "625565": "7f708a", "7f708a": "9babb2", "9babb2": "c7dcd0", c7dcd0: "ffffff", "6b3e75": "905ea9", "905ea9": "a884f3", a884f3: "eaaded" };
/** The same, on a canvas's own dots (RGBA). */
export function lighten(data, map = LIGHTER) {
  const hex = (n) => n.toString(16).padStart(2, "0");
  for (let i = 0; i < data.length; i += 4) { const to = data[i + 3] && map[hex(data[i]) + hex(data[i + 1]) + hex(data[i + 2])]; if (to) for (let k = 0; k < 3; k++) data[i + k] = parseInt(to.slice(k * 2, k * 2 + 2), 16); }
  return data;
}
const litten = new WeakMap();
/** A whole strip one step lighter, made once. */
export function litOf(img, map = LIGHTER) {
  let c = litten.get(img); if (c) return c;
  c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height); lighten(d.data, map); g.putImageData(d, 0, 0); } catch { /* (no reading a canvas here: as it is) */ }
  litten.set(img, c); return c;
}

// ---------- how a boss comes and goes ----------
/** One strip for both: played on as it comes (`in` s from the moment it wakes), backwards as it goes, beaten (over the share
 * `out` of its leaving; what is left then stays). Its first picture is what is there before and after: the Marid's lamp.
 * `calm`: with less movement asked for, only these. `spot`: that first picture stays on the ground for good (`boss_rest`).
 * `hides`: how wide and tall it lies there: half see-through while the player is behind it. */
export const SCENES = {
  marid: { hides: [64, 34], file: "boss/marid_lamp/rise.png", w: 142, h: 127, at: [48, 124], frames: 12, in: 1.3, out: 0.7, calm: [0, 6, 11] },
  mumbler: { hides: [136, 39], file: "boss/mumbler_long/rise.png", rest: "boss/mumbler_long/rest.png", w: 212, h: 181, at: [116, 177], frames: 8, in: 1.1, out: 0.7, calm: [0, 4, 7] }, // (a grey heap that gets up, and lies down again; `rest`: with all four ears)
  nasnas: { hides: [88, 48], file: "boss/nasnas_reed/rise.png", w: 128, h: 128, at: [68, 125], frames: 7, in: 0.6, out: 0.8, calm: [0, 3, 6] }, // (two half faces in the marsh, side by side, that come up out of it, and sink back; done as its halves part)
};
/** What else lies where one fell: Static, who comes apart (the heap with its wheel, his pieces, those smashed, the spark asleep). */
export const RESTS = {
  page: { file: "boss/papyrus_serpent/beaten.png", w: 144, h: 144, at: [64, 139], i: 14, shade: 40 }, // (Blank Page: a closed scroll)
  static: { file: "boss/static_junk/fall.png", w: 208, h: 128, at: [80, 122], i: 0, shade: 40 },
  static_piece: { file: "boss/static_junk/ground.png", w: 58, h: 32, at: [29, 27], shade: 22 },
  static_bits: { file: "boss/static_junk/piles.png", w: 96, h: 48, at: [48, 30], shade: 0 },
  static_spark: { file: "boss/static_junk/spark.png", w: 64, h: 64, at: [32, 58], i: 22, shade: 11 },
};
/** Which picture of its coming or going a boss wears, or null: neither (it fights). `came`: when it woke (undefined: not
 * yet, it waits as its first picture), `now`: the fight's clock; `leaveT`: 0 to 1 as it goes, null while it doesn't. */
export function sceneFrame(A, { came, now = 0, leaveT = null }, calm = false) {
  let k;
  if (leaveT != null) k = 1 - Math.min(1, leaveT / A.out);
  else if (came == null) k = 0;
  else { k = (now - came) / A.in; if (k >= 1) return null; }
  const i = Math.max(0, Math.min(A.frames - 1, Math.floor(k * A.frames)));
  return calm ? A.calm.findLast((q) => q <= i) : i;
}

/** Whether something standing at `t` (its foot; `w` wide, `h` tall) hides the player, or ground where an attack is about to
 * land: then it is drawn see-through, so neither is ever lost behind it. */
export function hides(t, w, h, me, zones = []) {
  const x0 = t.x - w / 2, x1 = t.x + w / 2, y0 = t.y - h, y1 = t.y;
  if (me && me.y < t.y && me.x > x0 - 10 && me.x < x1 + 10 && me.y > y0 - 2) return true;
  return zones.some((z) => {
    if (z.landed || z.waiting || z.heal) return false;
    if (z.kind === "line") { for (let d = 0; d <= z.len; d += 8) { const x = z.x + z.dx * d, y = z.y + z.dy * d, r = z.w / 2; if (x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r) return true; } return false; }
    const dx = z.x - Math.max(x0, Math.min(x1, z.x)), dy = z.y - Math.max(y0, Math.min(y1, z.y)); return Math.hypot(dx, dy) < (z.r || 0);
  });
}

/** On one screen. `want(file)`: its picture loader. */
export function artPlayer({ ctx, want }) {
  const cell = (A, i, x, y, row = 0) => { const img = want(A.file); if (!img) return false; ctx.drawImage(img, i * A.w, row * A.h, A.w, A.h, Math.round(x) - A.at[0], Math.round(y) - A.at[1], A.w, A.h); return true; };
  const row = (A, z) => (A.rows ? Math.min(A.rows - 1, (z.flight && z.flight.i) || 0) : 0);
  let trail = [];
  return {
    cell,
    /** The picture of a zone that has landed; false: it has none (or it isn't in yet). */
    landed(z, calm) {
      const A = ATTACK_ART[z.move]; if (!A) return false;
      const k = (z.t - z.warn) / A.s;
      return k >= 1 ? !!want(A.file) : cell(A, frameAt(A, k, calm), z.x, z.y + (A.drop || 0), row(A, z));
    },
    /** What is still on its way down to a zone, at (x, y); `u` 1 as it sets off to 0 as it lands. */
    falling(z, u, x, y) { const A = ATTACK_ART[z.move]; return !!A && !!A.falls && cell(A, A.falls[Math.min(A.falls.length - 1, Math.floor((1 - u) * A.falls.length))], x, y, row(A, z)); },
    /** Something moving over the ground at (x, y): a cloud every `gap` px. */
    trailTo(kind, x, y, now) { const last = trail.findLast((q) => q.kind === kind); if (!last || Math.hypot(last.x - x, last.y - y) >= TRAIL_ART[kind].gap) trail.push({ kind, x, y, at: now }); if (trail.length > 40) trail = trail.slice(-40); },
    once(kind, x, y, now) { trail.push({ kind, x, y, at: now }); },
    trails(now) { trail = trail.filter((q) => now >= q.at && now - q.at < TRAIL_ART[q.kind].s * 1000); for (const q of trail) { const A = TRAIL_ART[q.kind]; cell(A, frameAt(A, (now - q.at) / (A.s * 1000)), q.x, q.y); } },
  };
}
