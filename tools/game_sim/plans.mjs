// What someone who knows each guardian's trick does (ideas-sim.mjs, adventure-run-sim.mjs).
import { wetAt } from "../../web/js/game/advboss-tide.js";
import { readyVents } from "../../web/js/game/advboss-ifrit.js";
import { onClean, PAGE } from "../../web/js/game/advboss-page.js";
import { litSpots } from "../../web/js/game/advboss-geode.js";
import { HEAR, unheard } from "../../web/js/game/advboss-mumbler.js";
import { PIECES, sideOf } from "../../web/js/game/advboss-static.js";
import { TALE } from "../../web/js/game/advboss-collector.js";

/** Where someone who knows the idea stands: {x, y} or null (walk up and hit), and whether they hold their hits. */
export const PLAN = {
  shore(a, f, m) { // on dry sand, close enough to be leapt at; all in while it lies there
    const s = f.adv || {};
    if (s.mode === "dry" || s.mode === "back" || !s.set) return null;
    let best = null;
    for (let r = 30; r <= 160 && !best; r += 10) for (let q = 0; q < 24; q++) {
      const x = f.x + Math.cos(q * 0.2618) * r, y = f.y + Math.sin(q * 0.2618) * r;
      if (wetAt(a, s, x, y) || wetAt(a, s, x, y - 8) || !a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) continue;
      const d = Math.hypot(x - m.x, y - m.y); if (!best || d < best.d) best = { x, y, d };
    }
    return best;
  },
  ember(a, f, m) { // past the nearest ready vent, so that it walks onto it (later on: on one, so that he leaps onto it); all in while it is out
    const s = f.adv || {};
    if (s.act2 && s.mode === "burns") { const v = readyVents(a, s, m.x, m.y).filter((q) => !q.telling)[0]; return v ? { x: v.x, y: v.y } : null; }
    if (s.mode !== "burns" || !s.vents) return null;
    const cue = ((a.hazard && a.hazard.cues) || []).find((c) => c.part === "vents" && !c.acted && s.vents.includes(c.vent)), v = cue ? cue.shape : readyVents(a, s, f.x, f.y)[0];
    if (!v) return null;
    let ux = v.x - f.x, uy = v.y - f.y; const n = Math.hypot(ux, uy); if (n < 14) { ux = m.x - v.x; uy = m.y - v.y; } const k = Math.hypot(ux, uy) || 1;
    for (const t of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2]) { const c = Math.cos(t), q = Math.sin(t), x = v.x + ((ux * c - uy * q) / k) * 46, y = v.y + ((ux * q + uy * c) / k) * 46; if (a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) return { x, y }; }
    return null;
  },
  mines(a, f, m) { // in a gap, or on the page as it lies there: on the side that isn't folding
    const s = f.adv || {};
    if (s.mode === "lies") { const c = s.clean; return !c || onClean(f, s, m.x, m.y) ? { x: m.x, y: m.y } : { x: f.x, y: f.y + PAGE.lanes[c.lane].y }; }
    const g = (s.gaps || []).map((q) => ({ ...q, d: Math.hypot(q.x - m.x, q.y - m.y) })).sort((p, q) => p.d - q.d)[0];
    return g ? (g.d < g.r - 8 ? { x: m.x, y: m.y } : { x: g.x, y: g.y }) : null;
  },
  storm(a, f, m) { // behind the nearest rod that is up; all in when no rod is up
    const s = f.adv || {}, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species });
    if (s.mode !== "well") return null;
    const l = (s.rods || []).filter((q) => q.state !== "bent").map((q) => { const n = Math.hypot(q.x - f.x, q.y - f.y) || 1; return { x: q.x + ((q.x - f.x) / n) * 22, y: q.y + ((q.y - f.y) / n) * 22 }; }).filter((q) => ok(q.x, q.y));
    return l.sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0] || null;
  },
  grotto(a, f, m) { // in a light, the nearest; at it while it is curled round one
    const s = f.adv || {};
    if (s.mode !== "stands") return null;
    const l = litSpots(s).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    return l && Math.hypot(l.x - f.x, l.y - f.y) < 100 ? { x: l.x, y: l.y } : null;
  },
  mistmere(a, f, m) { // between the two of them: they come round to you; later on, beside the one that sits
    const s = f.adv || {}, b = a.foes.find((o) => o.of === f.id);
    if (s.mode !== "apart" || !b) return null;
    if (!s.act2) return { x: m.x, y: m.y };
    const n = Math.hypot(f.x - b.x, f.y - b.y) || 1;
    return { x: b.x + ((f.x - b.x) / n) * 42, y: b.y + ((f.y - b.y) / n) * 42 };
  },
  dungeon(a, f, m) { // close by it, but never where it listens; later on, have it follow to a chain, then brush the chain
    const s = f.adv || {}, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species });
    if (!s.ear) return null;
    if (s.two) {
      const c = s.chains.filter((q) => q.state === "hangs" && a.inst.time > q.at + HEAR.restS).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      if (c) { const n = Math.hypot(f.x - c.x, f.y - c.y) || 1; if (n < HEAR.ears - 6) return { x: c.x, y: c.y }; const w = a.inst.time % 1.6 < 0.8 ? 1 : -1, x = c.x - ((f.x - c.x) / n) * 24 - ((f.y - c.y) / n) * 14 * w, y = c.y - ((f.y - c.y) / n) * 24 + ((f.x - c.x) / n) * 14 * w; return ok(x, y) ? { x, y } : { x: c.x, y: c.y + 20 * w }; }
      const g = Math.atan2(m.y - f.y, m.x - f.x); for (const t of [0.7, 0.4, 1.1, -0.7]) { const x = f.x + Math.cos(g + t) * 58, y = f.y + Math.sin(g + t) * 58; if (ok(x, y)) return { x, y }; }
      return null;
    }
    let best = null;
    for (let q = 0; q < 16; q++) for (const r of [48, 62]) { const x = f.x + Math.cos(q * 0.3927) * r, y = f.y + Math.sin(q * 0.3927) * r; if (!ok(x, y) || Math.hypot(x - s.ear.x, y - s.ear.y) < HEAR.off + 10) continue; const d = Math.hypot(x - m.x, y - m.y); if (!best || d < best.d) best = { x, y, d }; }
    return best;
  },
  fort(a, f, m) { // on the side of the nearest piece still on; then after the spark, wherever it hides
    const s = f.adv || {}, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species });
    if (s.mode !== "whole") return null;
    const l = PIECES.filter((p) => (s.lit ? p.id === s.lit : s.on.some((q) => q.id === p.id))).map((p) => ({ x: f.x + Math.cos(p.at) * 46, y: f.y + Math.sin(p.at) * 44 })).filter((p) => ok(p.x, p.y)).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (!l) return null;
    const g = Math.atan2(m.y - f.y, m.x - f.x), to = Math.atan2(l.y - f.y, l.x - f.x), t = Math.atan2(Math.sin(to - g), Math.cos(to - g)); // (round it, not through it)
    return Math.abs(t) > 1 ? { x: f.x + Math.cos(g + Math.sign(t) * 0.8) * 50, y: f.y + Math.sin(g + Math.sign(t) * 0.8) * 48 } : l;
  },
  archive(a, f, m) { // what beat the guardian whose trick this is
    const s = f.adv || {}, t = s.trick, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species }), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    if (!t) return null;
    const best = (test, from = m) => { let b = null; for (let r = 0; r <= 90; r += 9) for (let q = 0; q < 20; q++) { const x = from.x + Math.cos(q * 0.314) * r, y = from.y + Math.sin(q * 0.314) * r; if (!ok(x, y) || !test({ x, y })) continue; const d = far(m, { x, y }); if (!b || d < b.d) b = { x, y, d }; } return b; };
    const past = (p, r) => { const n = far(p, f) || 1, x = p.x + ((p.x - f.x) / n) * r, y = p.y + ((p.y - f.y) / n) * r; return ok(x, y) ? { x, y } : null; };
    switch (t.id) {
      case "tide_leviathan": return best((p) => t.pools.every((q) => far(p, q) > q.r + 6));
      case "ifrit": return t.wells.map((w) => past(w, 40)).filter(Boolean).sort((p, q) => far(p, m) - far(q, m))[0] || null;
      case "marid": return t.pens.map((w) => past(w, 20)).filter(Boolean).sort((p, q) => far(p, m) - far(q, m))[0] || null;
      case "geode_warden": return t.lights.slice().sort((p, q) => far(p, m) - far(q, m))[0];
      case "nasnas": return { x: m.x, y: m.y };
      case "blank_page": return t.gap || null;
      case "mumbler": return best((p) => far(p, t.ear) > TALE.off + 8 && far(p, f) < 70 && far(p, f) > 34, f);
      case "static": return best((p) => { const g = Math.atan2(p.y - f.y, p.x - f.x) - t.side; return Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) < 0.6 && far(p, f) > 36; }, f);
      case "own_jar": { const j = a.foes.find((o) => o.id === t.jar); if (j) a.engaged = j.id; return j ? { x: j.x, y: j.y + 26 } : null; }
      case "own_pen": return t.pen || null;
      default: return null;
    }
  },
};
PLAN.pass = PLAN.shore; // (High pass borrows the leviathan)
/** Do they hold their hit till the idea is met? Whether it is, where they stand now. */
export const READY = { dungeon: (a, f, m) => !f.adv || unheard(f.adv, m), fort: (a, f, m) => !f.adv || f.adv.mode !== "whole" || (f.adv.lit ? sideOf(f, m.x, m.y) === f.adv.lit : f.adv.on.some((q) => q.id === sideOf(f, m.x, m.y))) || !PLAN.fort(a, f, m), shore: (a, f) => !f.adv || f.adv.atMark == null || f.adv.mode !== "swim", archive: (a, f, m) => { const t = f.adv && f.adv.trick; return !t || t.id !== "mumbler" || Math.hypot(t.ear.x - m.x, t.ear.y - m.y) > TALE.off; } };
