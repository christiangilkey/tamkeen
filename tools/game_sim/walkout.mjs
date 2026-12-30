// Can a player walk out of it? The fairness floor for bosses (the skill boss-design, rules 1 to 4), tried in the real
// engine with jumping off, on the area's own ground and at the creature's own pace. A player stands somewhere about the
// boss, a warning shows, they stand still REACT seconds, then take the shortest straight way that is out of every shape
// at the moment each lands (a rolling ring too: through its gap, inside it or past its end). Were they struck?
// Used by tests/js/advwalkout.test.mjs and by boss-floor.mjs (the audit's table). No screen code.
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { HIT_UP, inside, waveOf } from "../../web/js/game/crowdbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { inShape } from "../../web/js/game/advhazards.js";

export const DT = 1 / 30, REACT = 0.3, MARGIN = 3; // (MARGIN: px further out than the rule asks; nobody stops on the very line)
const SKIP = new Set(["orb"]); // (a ball that follows is outrun, not left: measured by itself)
const compass = Array.from({ length: 32 }, (_, i) => [Math.cos((i * Math.PI) / 16), Math.sin((i * Math.PI) / 16)]);
const waves = (z) => z.kind === "ring" || z.kind === "sweep";
const endOf = (z) => z.warn + (waves(z) ? waveOf(z) : 0.05) + (z.stay || 0);

/** The straight way out: {r, x, y, to: how long until it is safe} or null. `zones` as they are now; `coils`: a solid
 * middle to go round ({x, y, r}); `cues`: the area's own dangers now warning; `bend`: no straight way? then one with a
 * single turn in it, as round a rock ({..., then: {r, u, v}}). */
export function wayOut({ m, zones, stand, speedAt, coils = null, cues = [], b = null, reach = 200, bend = false }) {
  const far = Math.max(...zones.map((z) => endOf(z) - z.t), 0), cue = cues.length ? Math.max(...cues.map((c) => c.warn + (c.lasts || 0) - c.t)) : 0;
  const T = Math.min(5, Math.max(far, cue)) + 0.05;
  const bad = (x, y, t, h) => {
    for (const z of zones) { const at = z.t + t; if (at + h < z.warn || at > endOf(z)) continue; const zz = { ...z, t: Math.max(at, z.warn) }; for (const [u, v] of [[0, 0], [MARGIN, 0], [-MARGIN, 0], [0, MARGIN], [0, -MARGIN]]) if (inside(zz, { ...m, x: x + u, y: y + v }, b)) return true; }
    for (const c of cues) { const at = c.t + t; if (at + h >= c.warn && at <= c.warn + (c.lasts || 0) + h && inShape(c.shape, x, y)) return true; }
    return false;
  };
  const path = (u, v, r, next = null) => { // is walking r px this way (then `next`) and stopping there safe all the way?
    let x = m.x, y = m.y, went = 0; const h = 0.05;
    for (let t = 0; t <= T; t += h) {
      if (went >= r && next) { [u, v, r] = next; went = 0; next = null; }
      if (went < r) { const s = Math.min(r - went, speedAt(x, y) * h * (t < 0.1 ? 0.5 : 1)), nx = x + u * s, ny = y + v * s; if (!stand(nx, ny) || (coils && Math.hypot(nx - coils.x, ny - coils.y) < Math.min(coils.r, Math.hypot(m.x - coils.x, m.y - coils.y) - 1))) return false; x = nx; y = ny; went += s; }
      if (bad(x, y, t, h)) return false;
    }
    return true; // (not there yet when all have landed: it was safe all the way)
  };
  if (path(0, 0, 0)) return { r: 0, x: m.x, y: m.y };
  for (let r = 6; r <= reach; r += 6) for (const [u, v] of compass) if (path(u, v, r)) return { r, u, v, x: m.x + u * r, y: m.y + v * r };
  if (bend) for (let sum = 24; sum <= reach; sum += 12) for (const k of [0.25, 0.5, 0.75]) for (let i = 0; i < 32; i += 2) for (const j of [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10]) {
    const [u, v] = compass[i], [p, q] = compass[(i + j + 32) % 32], r1 = sum * k, r2 = sum - r1;
    if (path(u, v, r1, [p, q, r2])) return { r: r1, u, v, x: m.x + u * r1 + p * r2, y: m.y + v * r1 + q * r2, then: { r: r2, u: p, v: q } };
  }
  return null;
}

const groundOf = (a) => (x, y) => { const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null; return t && t.speed ? t.speed : 1; };
/** `secs` with this foe alone, adding to `out` {move: {n, hit, shut, need, warn, gap}}: warnings seen, players struck,
 * those with no straight way out at all, the furthest walk needed, the shortest warning, the rest after it lands.
 * `only`: (x, y, foe) where they may stand at all. `parts`: with a foe that is part of it (its `of`) left in. `reach`: how far from it they stand (30 to this). `cues`: with the area's own dangers left on. */
export function tried(a, f, secs, out, { start = 1, reach = 86, cues = false, hp = null, parts = false, only = null } = {}) {
  const me = () => a.inst.mine[a.inst.me], m0 = me();
  a.foes = [f]; a.points = -1e9; if (!cues) a.hazard = null;
  const who = { type: m0.type, species: m0.species }, stand = (x, y) => a.ground.canStand(a.map, x, y, who), g = groundOf(a);
  const speedAt = (x, y) => LB.speedOf(me().spd) * g(x, y), mid = () => (f.adv && f.adv.c) || f;
  const seen = new Set(), kinds = Math.max(1, Math.floor((reach - 30) / 14) + 1); let k = start, now = null, t0 = 0, went = false, way = null, landedAt = -1, from = null;
  const place = () => {
    for (let q = 0; q < 60; q++) {
      const c = mid(), ang = k * 2.399, r = 30 + (k % kinds) * 14, x = c.x + Math.cos(ang) * r, y = c.y + Math.sin(ang) * r; k++;
      if (!stand(x, y) || (only && !only(x, y, c)) || compass.filter(([u, v], i) => i % 4 === 0 && stand(x + u * 24, y + v * 24)).length < 4) continue; // (not in a hole in the rocks)
      AB.input(a, { move: null }); Object.assign(me(), { x, y, vx: 0, vy: 0 }); if (a.inst.ctl.me) Object.assign(a.inst.ctl.me, { dest: null, path: null });
      return;
    }
  };
  Object.assign(m0, { x: f.x + 60, y: f.y + 10 });
  for (let i = 0; i < secs / DT && !a.over; i++) {
    const T = i * DT;
    f.hp = hp ? f.max * hp(T) : i % 1500 < 750 ? f.max : f.max * 0.4; // (well, then hurt: it has its late attacks too)
    for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; }
    a.meBurn = null; a.foes = a.foes.filter((o) => o === f || (parts && o.of === f.id)); // (its helpers are not what is tried here; `parts`: but the Nasnas's other half is itself)
    if (!now) {
      const z = a.zones.filter((q) => (q.foe === f.id || (parts && a.foes.some((o) => o.of === f.id && o.id === q.foe))) && !q.landed && !seen.has(q.id) && !SKIP.has(q.kind) && !q.heal);
      for (const q of a.zones) seen.add(q.id);
      if (z.length) { now = z; t0 = T; went = false; way = null; if (landedAt >= 0) { const o = out[z[0].move]; if (o) o.rest = Math.min(o.rest, T - landedAt); } } else if (i % 45 === 0) place();
    }
    if (now) {
      if (!went && T - t0 >= REACT) {
        went = true;
        way = wayOut({ m: me(), zones: now, stand, speedAt, coils: f.adv && f.adv.c ? { x: f.adv.c.x, y: f.adv.c.y, r: 24 } : null, cues: cues && a.hazard ? a.hazard.cues.filter((c) => c.hurt > 0 && !c.acted) : [] });
        if (way && way.r > 0) { from = { x: me().x, y: me().y }; AB.input(a, { move: { x: way.u, y: way.v } }); } // (the stick, held that way)
      }
      if (from && Math.hypot(me().x - from.x, me().y - from.y) >= way.r) { from = null; AB.input(a, { move: null }); }
      if (now.every((z) => z.t > endOf(z) || !a.zones.includes(z))) {
        if (now.some((z) => z.landed)) {
          const t = out[now[0].move] ||= { n: 0, hit: 0, shut: 0, need: 0, warn: 99, rest: 99 };
          t.n++; if (went && !way) t.shut++; if (now.some((z) => z.hit)) t.hit++; if (way) t.need = Math.max(t.need, way.r); t.warn = Math.min(t.warn, ...now.map((z) => z.warn)); landedAt = T;
        }
        now = null; from = null; place();
      }
    }
    AB.step(a, DT);
  }
  return out;
}
/** The Waystone answered awake, and its guardian up. */
export function guardian(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = a.inst.mine[a.inst.me];
  a.foes.length = 0; a.points = -1e9; Object.assign(m, { x: w.x, y: w.y + 16 });
  a.things = a.things.filter((t) => t === w || Math.hypot(t.x - w.x, t.y - w.y) > 60 || t.of); // (a satchel lying right at the way in would be the nearer thing)
  AB.openSeal(a, w.id);
  for (let i = 0; i < 60 && a.phase === "explore"; i++) AB.sealAnswer(a, { remembered: i % 2 === 0, redo: false, correct: true, ms: 2000, uid: "c" + i }, 1e6 + i * 7000);
  AB.closeSeal(a);
  if (a.place) { // (adv_boss_places: the way in opens and waits, and he is met in his own place)
    for (let k = 0; k < 300 && (a.place.state === "armed" || (a.place.state === "open" && !a.place.ready)); k++) AB.step(a, 1 / 30);
    if (a.place.state === "open") PL.stepIn(a, []);
    for (let k = 0; k < 900 && (PL.holding(a) || !a.foes.some((f) => f.guardian)); k++) AB.step(a, 1 / 30); // (the walk in: the world stands still)
  }
  return a.foes.find((f) => f.guardian);
}
