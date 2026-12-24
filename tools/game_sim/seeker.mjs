// A player who has to find the Waystone in a big area (prototype adv_big_areas), for the sims: adventure-run-sim.mjs
// --big and adventure-find-sim.mjs.
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
/** A player looking for the Waystone. It knows only what a player can see: a lit road stone's way on, the Muffle's
 * word once it has met them, the hum's side once a ring has passed, the light. With none of them it walks to a part of
 * the map it hasn't been in yet. */
export function seeker(a, r, { clues = true } = {}) {
  const T = 16, w = a.world, been = new Set(), cell = (p) => `${Math.floor(p.x / 220)},${Math.floor(p.y / 200)}`;
  let spot = null, heard = null, from = null, until = 0;
  const free = (x, y) => a.inst.ground.canStand(a.inst.map, x, y, { type: "grove", species: null });
  return {
    s: () => (from === null ? 0 : (w.seen ? w.foundT || a.inst.time : a.inst.time) - from),
    next(m) {
      if (from === null) from = a.inst.time;
      been.add(cell(m));
      if (clues && w.light) return w.light;
      const d = dist(m, w.way), rd = w.stage >= 1 ? 1350 : 430;
      if (clues && d < rd && a.inst.time > until && r() < 0.35) { heard = Math.atan2(w.way.y - m.y, w.way.x - m.x) + (r() - 0.5) * 0.7; until = a.inst.time + 4.5; spot = null; } // (a ring passed: roughly that side)
      const st = clues && w.stones.filter((s) => s.lit >= 0 && a.inst.time - s.lit < 3 && dist(s, m) < 60).pop();
      if (st) { heard = Math.atan2(st.uy, st.ux); until = a.inst.time + 3; spot = null; }
      if (clues && w.folk && a.inst.time - w.folk.told < 0.6) { heard = { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 }[w.folk.way]; until = a.inst.time + 5; spot = null; }
      if (spot && dist(spot, m) > 40 && a.inst.time < spot.till) return spot;
      let best = null, bs = -1e9;
      for (let k = 0; k < 24; k++) {
        const ang = heard !== null ? heard + (r() - 0.5) * 1.1 : r() * Math.PI * 2, far = 160 + r() * 200;
        const p = { x: m.x + Math.cos(ang) * far, y: m.y + Math.sin(ang) * far };
        if (p.x < 40 || p.y < 40 || p.x > a.width - 40 || p.y > a.height - 40 || !free(p.x, p.y)) continue;
        const s = (been.has(cell(p)) ? -2 : 0) + r();
        if (s > bs) { bs = s; best = p; }
      }
      if (!best) { heard = null; best = { x: 60 + r() * (a.width - 120), y: 60 + r() * (a.height - 120) }; }
      spot = { ...best, till: a.inst.time + 7 };
      return spot;
    },
  };
}
