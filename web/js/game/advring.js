// How a ring attack is dodged (Chris, 2026-12-29: the Kui's wave "is like impossible to dodge"; a ring with "a small line
// out of it ... is not something you can feasibly dodge"). No screen code. Two kinds, and no thin lane in either:
//   - a WAVE (Adventure, where there is a jump): whole all the way round, slow enough to follow. It is jumped as it comes,
//     and far away it never arrives. The jump may be early or late: a wave that reaches a creature in the air, or down
//     again for no more than `after`, has gone under it; one that reaches it standing waits `late` for the jump. The first
//     of a fight is the kindest (FIRST); after it, whoever taps Jump without looking is caught about four times in ten.
//   - a BITE (raids, a chain swung round, wherever there is no jump): a good quarter of the circle is safe ground, its
//     near edge only a few steps to one side of whoever it is aimed at.
// The bite is sent as the lane always was (`gap` px, `gapAt`), so an older app in the same raid sees the same safe place.
// Measured by tools/game_sim/ring-dodge.mjs.
export const RING = { late: 0.02, after: 0, near: 0.48, pace: 130, say: 2600, edge: [10, 28] }; // s, s, s before it arrives (Jump lights up), px a second, ms, degrees to the bite's near edge
/** The first ring of a fight. */
export const FIRST = { late: 0.12, after: 0.15, near: 0.55 };
/** What a ring gives you: the first of a fight more. */
export const timesOf = (z) => (z.first ? FIRST : RING);
/** The rings with no other way out than over them or away from them; all the rest that had a lane have a bite. */
export const WAVES = new Set(["thunder_ring", "whirlpool", "mumble_wave", "mumbler_ring", "kui_ring"]);

/** How long a ring rolls in Adventure. */
export const rollOf = (z) => Math.max(0.8, Math.abs(z.r1 - z.r0) / RING.pace);

/** The bite of a ring from r0 to r1, in px along the circle: a quarter of it at its outer end, more further in. */
export const biteOf = (z) => (Math.max(z.r0, z.r1) * Math.PI) / 2;

/** Where the bite opens. `at` whom it is aimed at, `d` px and `ang` from the middle; `ok(x, y)` whether that is ground to
 * stand on (from the middle), `others` [{ang, d}] friends it should be near too. */
export function biteAt(z, gap, { ang, d }, rand, { ok = null, others = [] } = {}) {
  const half = Math.min(Math.PI, gap / 2 / Math.max(d, Math.min(z.r0, z.r1), 1));
  const off = ((RING.edge[0] + rand() * (RING.edge[1] - RING.edge[0])) * Math.PI) / 180, first = rand() < 0.5 ? 1 : -1;
  const way = (s) => ang + s * Math.min(Math.PI, half + off);
  const cost = (s) => {
    let n = 0;
    if (ok) for (const k of [0.1, 0.35]) { const q = ang + s * (off + k); if (!ok(Math.cos(q) * d, Math.sin(q) * d)) n += 100; }
    for (const o of others) n += Math.abs(Math.atan2(Math.sin(o.ang - way(s)), Math.cos(o.ang - way(s))));
    return n;
  };
  return cost(-first) < cost(first) - 0.01 ? way(-first) : way(first);
}

/** Seconds until a rolling ring reaches a creature `d` px from its middle (less than 0: it has), or null: it never does. */
export function arrives(z, d, wave, hit = 9) {
  const out = z.r1 >= z.r0, lo = Math.min(z.r0, z.r1) - hit, hi = Math.max(z.r0, z.r1) + hit;
  if (d < lo || d > hi) return null;
  const way = out ? Math.max(0, d - hit - z.r0) : Math.max(0, z.r0 - d - hit);
  return z.warn - z.t + (wave * way) / Math.max(1, Math.abs(z.r1 - z.r0));
}

/** The jump against one ring this step. `touch` it is on the creature now, `up` in the air, `down` s since it came down
 * (Infinity: never). "over": it has gone under; "wait": it is on them, a jump would still do; "hit"; null: nothing. */
export function meets(z, now, { touch, up, down }) {
  if (z.passed) return "over";
  if (!touch && z.touchAt == null) return null;
  if (up || down <= timesOf(z).after) { z.passed = true; return "over"; }
  if (z.touchAt == null) z.touchAt = now;
  return now - z.touchAt < timesOf(z).late ? "wait" : "hit";
}
