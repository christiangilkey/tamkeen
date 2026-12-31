// The Stone witness: the red canyon's boss (prototype "adv_bosses_new"; the owner, 2026-12-23: "some like ancient
// civilization type of monument thing that like comes to life and tries to attack you"). Its body and its poses, for
// the parts system in bossrig.js. No screen code. What it does in a fight is in advboss-moves.js.
//
// Who it is (our world: game/WORLD-BIBLE.md 2.2, "a thing remembers what it is for while someone still says its name").
// Before the Muffles, the canyon's stonecutters made every bargain of the road before a carved figure at the door of
// their stepped house, and cut the words into it, so that nobody could say later they had promised something else. It
// listened, and that was all it was for. The fog took the words it held. Now it only knows that whoever stands in
// front of it has promised something, and it can't remember what.
//
// How it is built: three carved blocks and a stepped capstone in one stack, and four long stone limbs. Asleep the
// limbs are folded flat against the stack and the whole thing reads as one carved pillar. Awake they unfold and lift
// the stack off the ground, and it walks with the stack hanging between them. As its old words are read to it, one limb
// after another folds up again: with two left it stands low and can't walk, with none it is a pillar, its head bowed.

/** The limbs in the order they fold: the two at the back first. */
export const LIMB_ORDER = ["br", "bl", "fr", "fl"];

const PARTS = { upper: "limb_upper", lower: "limb_lower", foot: "limb_foot", stump: "limb_stump" };
/** How far its joints turn, in the art's own angles (0 out to its side, 90 down): the drawn frames, no more. */
const LIMITS = { upper: [-105, 105], lower: [15, 165] };
const limb = (side, back, pair, hip, home) => ({ side, back, pair, block: "chest", hip, home, ...PARTS, l1: 38, l2: 43, ankle: 8, limits: LIMITS });

/** The drawn strips, as the art brief lists them (web/game-art/boss/stone_witness/parts/<name>.png): the square cell, the
 * joint's pixel in it, and for a limb the angle of its first frame and how many there are, ANGLE_STEP degrees apart. */
export const STRIPS = {
  limb_upper: { cell: 96, at: [48, 48], from: -105, n: 15 }, limb_lower: { cell: 104, at: [52, 52], from: 15, n: 11 }, limb_stump: { cell: 48, at: [24, 24], from: -105, n: 15 },
  limb_foot: { cell: 32, at: [16, 8] }, block_base: { cell: 64, at: [32, 60] }, block_chest: { cell: 64, at: [32, 60] }, block_head: { cell: 64, at: [32, 60] }, block_cap: { cell: 64, at: [32, 60] },
};

const FOLD = { fl: 1, fr: 1, bl: 1, br: 1 };
const swing01 = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = (k) => k * k * (3 - 2 * k);

export const WITNESS = {
  id: "stone_witness",
  stack: [
    { id: "base", part: "block_base", h: 18, lag: 0.00, sway: 0.6 },
    { id: "chest", part: "block_chest", h: 28, lag: 0.02, sway: 1.0 },
    { id: "head", part: "block_head", h: 33, lag: 0.05, sway: 1.6 },
    { id: "cap", part: "block_cap", h: 14, lag: 0.07, sway: 2.0 },
  ],
  limbs: {
    bl: limb(-1, true, "b", [-19, 17], [-46, -15]),
    br: limb(1, true, "a", [19, 17], [46, -15]),
    fl: limb(-1, false, "a", [-23, 13], [-40, 19]),
    fr: limb(1, false, "b", [23, 13], [40, 19]),
  },
  lift: 22, stride: 19, swing: 0.24, step: 15, leap: 70,
  poses: {
    /** The pillar at the door: stack on the ground, limbs folded flat against its sides. */
    statue: (rig) => ({ lift: 0, rate: 5, footRate: 6, feet: folded(rig), fold: FOLD }),
    /** Waking, `t` 0 to 1: a shiver, the head lifts and settles, then one limb after another unfolds, then it rises. */
    wake: (rig, { t = 0, calm }) => {
      const f = folded(rig), feet = {}, fold = {}, order = ["fr", "bl", "fl", "br"];
      order.forEach((id, i) => {
        const l = WITNESS.limbs[id], k = ease(swing01(t, 0.3 + i * 0.1, 0.44 + i * 0.1));
        fold[id] = 1 - k;
        if (k <= 0) feet[id] = f[id];
        else feet[id] = [f[id][0] + (rig.x + l.home[0] - f[id][0]) * k, f[id][1] + (rig.y + l.home[1] - f[id][1]) * k, Math.sin(Math.PI * k) * 26 + f[id][2] * (1 - k)];
      });
      const shiver = !calm && t < 0.28 ? Math.round(Math.sin(rig.clock * 40)) : 0;
      return { lift: 22 * ease(swing01(t, 0.68, 0.92)), rate: 12, footRate: 20, feet, fold,
        blocks: { chest: [shiver, 0], head: [-shiver, 7 * Math.sin(Math.PI * swing01(t, 0.08, 0.3))], cap: [shiver, 3 * Math.sin(Math.PI * swing01(t, 0.12, 0.34))] } };
    },
    stand: () => ({}),
    /** One limb raised high over the mark, the body leaning the other way; `t` past `at` it comes down on it. */
    stamp: (rig, { t = 0, at = 0.8, target, limb: id = "fr" }) => {
      const l = WITNESS.limbs[id], p = reachTo(rig, id, target), up = t < at, k = ease(swing01(t, 0, at * 0.45));
      const x = up ? rig.limbs[id].x + (p[0] - rig.limbs[id].x) * 0.12 : p[0], y = up ? rig.limbs[id].y + (p[1] - rig.limbs[id].y) * 0.12 : p[1];
      return { lift: up ? 30 : 12, lean: up ? [-l.side * 9, -3] : [l.side * 9, 5], rate: up ? 7 : 26, footRate: up ? 9 : 34, feet: { [id]: [x, y, up ? 66 * k : 0] },
        blocks: { head: [up ? -l.side * 3 : l.side * 3, 0], cap: [up ? -l.side * 4 : l.side * 4, 0] } };
    },
    /** One front limb drawn right back, then dragged low across the ground in front of it, to the other side. */
    sweep: (rig, { t = 0, at = 0.8, target, limb: id = "fr", dir = 1 }) => {
      const a0 = target ? Math.atan2(target.y - rig.y, target.x - rig.x) : Math.PI / 2, k = t < at ? 0 : ease(swing01(t, at, Math.min(1, at + 0.14)));
      const a = a0 + dir * (1.15 - 2.3 * k), s = WITNESS.limbs[id].side;
      return { lift: 13, lean: [Math.cos(a0) * 6 + (t < at ? s * 5 : -s * 8 * k), 4], rate: t < at ? 8 : 18, footRate: t < at ? 9 : 40, feet: { [id]: [rig.x + Math.cos(a) * 70, rig.y + Math.sin(a) * 46 + 6, t < at ? 9 : 2] } };
    },
    /** Rears up on its back limbs, both front ones high, and drops them together: the rock above comes loose. */
    rear: (rig, { t = 0, at = 0.8 }) => {
      const up = t < at, k = ease(swing01(t, 0.05, at * 0.6)), feet = {};
      for (const id of ["fl", "fr"]) if (rig.limbs[id].state !== "gone") { const l = WITNESS.limbs[id]; feet[id] = [rig.x + l.side * (up ? 40 : 36), rig.y + (up ? 6 : 24), up ? 64 * k : 0]; }
      return { lift: up ? 34 : 8, lean: [0, up ? -6 : 6], rate: up ? 6 : 28, footRate: up ? 9 : 36, feet, blocks: { head: [0, up ? 4 : -2], cap: [0, up ? 6 : -3] } };
    },
    /** Takes the carved disc off its chest with one limb, holds it out behind, and bowls it. */
    bowl: (rig, { t = 0, at = 0.8, target, limb: id = "fr" }) => {
      const s = WITNESS.limbs[id].side, a = target ? Math.atan2(target.y - rig.y, target.x - rig.x) : Math.PI / 2, up = t < at, grab = t < at * 0.35;
      return { lift: up ? 20 : 14, lean: up ? [-Math.cos(a) * 6, -2] : [Math.cos(a) * 9, Math.sin(a) * 5], rate: up ? 8 : 24, footRate: up ? 11 : 30,
        feet: { [id]: grab ? [rig.x + s * 8, rig.y + 6, 34] : up ? [rig.x - Math.cos(a) * 34 + s * 26, rig.y - Math.sin(a) * 20, 20] : [rig.x + Math.cos(a) * 62, rig.y + Math.sin(a) * 44, 6] } };
    },
    /** A limb has given way: it is down on that side, the stack tipped over the bad limb. The moment to strike. */
    down: (rig, { limb: id = "br", calm }) => {
      const s = WITNESS.limbs[id].side, w = calm ? 0 : Math.sin(rig.clock * 5);
      return { lift: 3, lean: [s * 8, 3], rate: 7, spread: 1.12, blocks: { chest: [s * 2, 0], head: [s * 6 + w, 0], cap: [s * 10 + w, 0] } };
    },
    /** Listening: it stands quite still, low, the head bent toward whoever is reading its carving out. */
    listen: (rig, { target }) => {
      const s = target ? Math.sign(target.x - rig.x) || 1 : 1;
      return { lift: 6, rate: 4, lean: [s * 3, 3], blocks: { head: [s * 5, 0], cap: [s * 9, -1] } };
    },
    /** No limb left to strike with: a pillar with its head bowed low, waiting to hear the end. */
    bow: (rig, { calm }) => ({ lift: 0, rate: 4, footRate: 5, blocks: { chest: [0, 0], head: [0, -5 + (calm ? 0 : Math.sin(rig.clock * 1.6))], cap: [0, -4] } }),
    /** Beaten: the limbs let go, the stack comes down, and it is a pillar again, whole and quiet. */
    rest: (rig) => ({ lift: 0, rate: 6, footRate: 5, feet: folded(rig), fold: FOLD }),
  },
};
/** The same body for the drawn parts: its head is wider than the stand-in's, so the folded limbs stand 6 px further out,
 * and the doorways and the lintel's ends show between them. */
export const WITNESS_DRAWN = { ...WITNESS, foldOut: 6 };
/** How high the limbs still standing can hold it. */
const HOLDS = [30, 24, 14, 8, 0];
/** In any pose: the limbs folded away (`show.still`) stay folded, and a hand in the ground (`show.stuck`) stays there. */
for (const [name, was] of Object.entries(WITNESS.poses)) WITNESS.poses[name] = (rig, inp) => {
  const p = was(rig, inp || {}), S = inp && inp.show;
  if (!S || !(S.still || []).length && !S.stuck) return p;
  const f = folded(rig), feet = { ...p.feet }, fold = { ...p.fold };
  for (const id of S.still || []) { // (a front one folds against the pillar; one at the back turns to stone as it stands, where it can be seen: folded, he hides it)
    const l = WITNESS.limbs[id], stiff = l.back && name !== "rest" && name !== "statue";
    feet[id] = stiff ? [rig.x + l.side * 58, rig.y + l.home[1], 0] : f[id]; fold[id] = stiff ? 0 : 1;
  }
  if (S.stuck) feet[S.stuck.limb] = [S.stuck.x, S.stuck.y, 0];
  return { ...p, feet, fold, lift: Math.min(p.lift ?? 22, HOLDS[(S.still || []).length] ?? 0) };
};
/** Where the feet are when it is a pillar: tight against the base, a little off the ground, so the shins lie flat up
 * its sides. */
function folded(rig) {
  const out = {};
  for (const [id, l] of Object.entries(WITNESS.limbs)) if (!rig.limbs || !rig.limbs[id] || rig.limbs[id].state !== "gone") out[id] = [rig.x + l.side * ((l.back ? 25 : 27) + (rig.def.foldOut || 0)), rig.y + (l.back ? -4 : 4), 0];
  return out;
}
/** The mark, or as near it as the limb can come (the body goes to meet it: `lean`). */
function reachTo(rig, id, target) {
  const l = WITNESS.limbs[id], hx = rig.x + l.hip[0];
  if (!target) return [rig.x + l.home[0], rig.y + l.home[1]];
  const dx = target.x - hx, dy = target.y - rig.y, d = Math.hypot(dx, dy * 1.2) || 1, k = Math.min(1, 76 / d);
  return [hx + dx * k, rig.y + dy * k];
}
/** Which limb strikes at `p`: a front one for what is level or in front, a back one for what is behind (further up the
 * screen); on the nearer side; one it can still use (`gone`: folded away, or stuck in the ground). */
export function limbFor(p, from, gone = []) {
  const back = p.y < from.y - 26, side = p.x < from.x ? "l" : "r", other = side === "l" ? "r" : "l";
  const list = back ? [`b${side}`, `b${other}`, `f${side}`, `f${other}`] : [`f${side}`, `f${other}`, `b${side}`, `b${other}`];
  return list.find((id) => !gone.includes(id)) || "fl";
}
