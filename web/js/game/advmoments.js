// Adventure mode: a small moment in a first area (prototype adv_starts; the owner, 2026-12-23: "I want our worlds in
// adventure mode to feel more like alive"). Something happens while the player is there: gulls start circling over one
// spot, a lamp lights on the pass, gold light falls somewhere in the canyon. Each run rolls one for the area, sometimes
// two, from that area's short list, so the same place is not the same visit twice.
//
// What a moment is, in plain words. One of the area's ordinary satchels is held back at the start. Some time into the
// visit the moment begins at that satchel's spot: the player is told in a line, a small sign shows there and a dot on
// the mini-map. Walk to it and the satchel is theirs to open, as any satchel (real cards). If they don't come before the
// moment ends, or the guardian wakes first, the satchel is simply left there. So a moment never adds a reward and
// never takes one away: it changes when and how one satchel turns up. Nothing is paid for walking to it.
//
// Only the rule: which moments, and when. No screen code and nothing of the engine's. The engine (advbattle.js
// layMoments) holds the satchel; the moment itself is a secret kind (advsecrets.js `moment`), so its lines, its sign
// (advsecrets-draw.js) and its opening go the way every secret's do.
//
//   rollMoments(area, seed, satchels) -> [{ id, at, lasts, pick }]   (seconds into the visit; pick: which satchel)

/** Each first area's moments. `sign`: the stand-in drawn at the spot until its art lands (advsecrets-draw.js). */
export const MOMENTS = {
  shore: [
    { id: "gull_circle", sign: "circling" },
    { id: "shore_lamp", sign: "lamp" },
  ],
  willow: [
    { id: "petal_ring", sign: "ring" },
    { id: "frog_song", sign: "ripples" },
  ],
  pass: [
    { id: "pass_lamp", sign: "lamp" },
    { id: "snow_stir", sign: "stir" },
  ],
  wells: [
    { id: "gold_light", sign: "beam" },
    { id: "bird_shadow", sign: "circling" },
  ],
};
export const MOMENT_IDS = Object.values(MOMENTS).flat().map((m) => m.id);
export const signOf = (id) => { for (const list of Object.values(MOMENTS)) for (const m of list) if (m.id === id) return m.sign; return null; };

/** The first moment begins this long into the visit (s: from, to), lasts this long, a second one comes in this share
 * of visits, this long after the first has ended (s: from, to); and how near the creature must come (px). */
export const MOMENT = { first: [40, 90], lasts: 50, second: 0.35, gap: [40, 100], reach: 26 };

const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

/**
 * The moments of one visit to `area`, by its seed alone (their own random numbers: nothing else in the area moves).
 * `satchels`: how many ordinary satchels the area has to hold back (one each; never the last one, so there is always
 * something to find from the start). None for an area without a list.
 */
export function rollMoments(area, seed, satchels = 0) {
  const list = MOMENTS[area];
  const room = Math.max(0, Math.floor(satchels) - 1);
  if (!list || !list.length || room < 1) return [];
  const rand = rng32(Math.imul((Number(seed) ^ 0x3e7e47) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) rand();
  const order = list.map((m) => m.id);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const n = Math.min(order.length, room, rand() < MOMENT.second ? 2 : 1);
  const out = [];
  let at = MOMENT.first[0] + rand() * (MOMENT.first[1] - MOMENT.first[0]);
  for (let k = 0; k < n; k++) {
    out.push({ id: order[k], at: Math.round(at), lasts: MOMENT.lasts, pick: Math.floor(rand() * 1e6) });
    at += MOMENT.lasts + MOMENT.gap[0] + rand() * (MOMENT.gap[1] - MOMENT.gap[0]);
  }
  return out;
}
