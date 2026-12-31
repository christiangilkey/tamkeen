// Adventure mode: sand pits (Cíbola, advcanyon.js; prototype adv_starts). The owner, 2026-12-23: "sand pits that you can
// like walk close to and they'll try to like suck you in."
//
// In plain words. A pit is a round funnel of sand, always in sight (its picture turns, stakes stand round it). Whoever
// walks near is drawn toward its middle, gently at the edge of its reach and harder close in, but never as fast as a
// creature walks: walking away always works, and a jump is out of it at once (nothing in the air is pulled). Someone
// who stays in the funnel itself sinks, and after SINK_S seconds there the pit swallows them: a little health, and they
// are thrown back out past its reach, where it leaves them alone for a moment. It never takes a creature's last
// health, so a pit cannot end a run. Foes on the ground are pulled and swallowed by the same rules; a guardian is not.
//
// No screen code here and nothing of the engine's: the engine tells it who stands where and does what it answers.
//
//   newPits(list) -> pits         list: [{x, y, r}] (world px; r: the funnel)
//   stepPits(pits, dt, who) -> [{what: "pull", id, dx, dy} | {what: "swallow", id, pit, hurt, to: {x, y}}]
//       who: [{id, x, y, safe}]   (`safe`: in the air, under a shield, a guardian: not pulled, not swallowed)
//   pitsView(pits) -> [{id, x, y, r, reach, sink: 0..1}]   (sink: how far the one sinking deepest has gone)
//   pulledBy(pits, x, y) -> the pit drawing a point in (its view), or null

/** How far past its funnel a pit reaches (px), the fastest it draws anyone in (px a second: under half a creature's
 * walk, sand included), how long in the funnel before it swallows (s), the share of health that costs, how far past
 * its reach it throws them (px), and how long it then leaves them alone (s). */
export const PIT = { reach: 26, speed: 24, sink: 2, hurt: 0.05, out: 12, rest: 2.5 };

export function newPits(list) {
  return (list || []).map((p, k) => ({ id: k + 1, x: p.x, y: p.y, r: p.r, reach: p.r + PIT.reach, big: !!p.big, in: new Map(), rest: new Map() }));
}

/** One moment: each pit pulls whoever is in its reach, and swallows whoever has stayed in its funnel too long. */
export function stepPits(pits, dt, who = []) {
  const out = [];
  if (!pits || !(dt > 0)) return out;
  for (const p of pits) {
    for (const [id, t] of p.rest) { if (t - dt <= 0) p.rest.delete(id); else p.rest.set(id, t - dt); }
    const here = new Set();
    for (const w of who) {
      if (!w || w.safe || p.rest.has(w.id)) continue;
      const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy);
      if (d >= p.reach) continue;
      const k = d <= p.r ? 1 : 1 - (d - p.r) / (p.reach - p.r); // (0 at the edge of its reach, 1 from the funnel's rim inward)
      if (d > 1.5) out.push({ what: "pull", id: w.id, pit: p.id, dx: (dx / d) * PIT.speed * k * dt, dy: (dy / d) * PIT.speed * k * dt });
      if (d > p.r) continue;
      here.add(w.id);
      const s = p.in.get(w.id) || { t: 0, ux: 0, uy: 1 };
      if (s.t === 0 && d > 1) { s.ux = -dx / d; s.uy = -dy / d; } // (thrown back out the way it came in)
      s.t += dt;
      p.in.set(w.id, s);
      if (s.t < PIT.sink) continue;
      p.in.delete(w.id);
      p.rest.set(w.id, PIT.rest);
      out.push({ what: "swallow", id: w.id, pit: p.id, hurt: PIT.hurt, to: { x: p.x + s.ux * (p.reach + PIT.out), y: p.y + s.uy * (p.reach + PIT.out) } });
    }
    for (const [id, s] of p.in) if (!here.has(id)) { s.t -= dt * 2; if (s.t <= 0) p.in.delete(id); } // (out of the funnel: it lets go, twice as fast as it took hold)
  }
  return out;
}

export function pitsView(pits) {
  return (pits || []).map((p) => { let s = 0; for (const v of p.in.values()) s = Math.max(s, v.t / PIT.sink); return { id: p.id, x: p.x, y: p.y, r: p.r, reach: p.reach, big: p.big, sink: Math.min(1, s) }; });
}

/** The pit (as pitsView gives it, or the engine's own) whose reach a point is in and which is drawing it in: for the
 * streak of sliding sand under a creature. Not at its very middle, where nothing slides any more. */
export const pulledBy = (pits, x, y) => (pits || []).find((p) => { const d = Math.hypot(p.x - x, p.y - y); return d < p.reach && d > 3; }) || null;

/** Whether a point lies in a pit's reach (for placing things: nothing a player must stand at goes there). */
export const inPit = (pits, x, y, pad = 0) => (pits || []).some((p) => Math.hypot(p.x - x, p.y - y) < p.reach + pad);
