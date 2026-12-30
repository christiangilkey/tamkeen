// A player with no jump (prototype adv_jump off, as it is today) must have a fair way out of every attack of the new
// bosses and mini bosses. Tried in the real engine, on its own ground, with its own creatures' walking: the player stands
// somewhere about the foe, a warning shows, they stand still 0.3 s, then walk the shortest way out. How many are struck?
import "./fixtures/boss-alone.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { inside } from "../../web/js/game/crowdbattle.js";
import { MINIBOSSES } from "../../web/js/game/advminiboss.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, REACT = 0.3, BODY = 7, me = (a) => a.inst.mine[a.inst.me];
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaOf = (area, s, opts) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ jump: false, ...opts }) }); };
const ring = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)]);

/** `secs` with this foe alone, adding to `out` {move: {n, hit, shut}}: warnings seen, struck, and with no way out at all. */
function tried(a, f, secs, out, start = 1) {
  a.foes = [f]; a.points = -1e9; a.hazard = null;
  const m0 = me(a), stand = (x, y) => a.ground.canStand(a.map, x, y, { element: m0.type }), mid = () => (f.adv && f.adv.c) || f;
  const seen = new Set(); let k = start, now = null, t0 = 0, went = false, shut = false;
  const place = () => {
    for (let q = 0; q < 40; q++) {
      const c = mid(), ang = k * 2.399, r = 30 + (k % 5) * 14, x = c.x + Math.cos(ang) * r, y = c.y + Math.sin(ang) * r; k++;
      if (!stand(x, y) || ring(8).filter(([u, v]) => stand(x + u * 24, y + v * 24)).length < 4) continue; // (not in a hole in the rocks)
      AB.input(a, { move: null }); Object.assign(me(a), { x, y, vx: 0, vy: 0 }); if (a.inst.ctl.me) Object.assign(a.inst.ctl.me, { dest: null, path: null });
      return;
    }
  };
  Object.assign(m0, { x: f.x + 60, y: f.y + 10 });
  for (let i = 0; i < secs / DT && !a.over; i++) {
    f.hp = i % 1500 < 750 ? f.max : f.max * 0.4; // (well, then hurt: it has its late attacks too)
    for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; }
    if (!now) {
      const z = a.zones.filter((q) => q.foe === f.id && !q.landed && !seen.has(q.id) && ["circle", "line", "cone"].includes(q.kind));
      for (const q of a.zones) seen.add(q.id);
      if (z.length) { now = z; t0 = i * DT; went = false; shut = false; } else if (i % 45 === 0) place();
    }
    if (now) {
      if (!went && i * DT - t0 >= REACT) {
        went = true;
        const m = me(a), c = f.adv && f.adv.c, near = c ? Math.min(23, Math.hypot(m.x - c.x, m.y - c.y) - 1) : 0; // (the Amphisbaena's coils are solid)
        const struck = (x, y) => [[0, 0], [BODY, 0], [-BODY, 0], [0, BODY], [0, -BODY]].some(([u, v]) => now.some((z) => inside(z, { ...m, x: x + u, y: y + v }, a)));
        if (struck(m.x, m.y)) {
          let best = null;
          for (const [u, v] of ring(24)) for (let r = 8; r <= 110 && !(best && r >= best.r); r += 6) {
            if (struck(m.x + u * r, m.y + v * r)) continue;
            let free = true; for (let w = 4; w <= r + 4 && free; w += 4) free = stand(m.x + u * w, m.y + v * w) && (!c || Math.hypot(m.x + u * w - c.x, m.y + v * w - c.y) >= near);
            if (free) best = { r, x: m.x + u * (r + 8), y: m.y + v * (r + 8) };
          }
          if (best) AB.input(a, { goTo: { x: best.x, y: best.y } }); else shut = true;
        }
      }
      if (now.every((z) => (z.landed && z.t > z.warn + 0.06) || !a.zones.includes(z))) {
        if (now.some((z) => z.landed)) { const t = out[now[0].move] ||= { n: 0, hit: 0, shut: 0 }; t.n++; if (shut) t.shut++; if (now.some((z) => z.hit)) t.hit++; }
        now = null; place();
      }
    }
    AB.step(a, DT);
  }
}
/** Few enough struck: one in ten at the most (a slow creature on snow, a tree in the way). Only straight ways out are
 * looked for, so once in a long while a corner of rocks and coils has none that is straight: one in thirty at the most. */
function fair(out, who) {
  if (process.env.SHOW) console.table(out);
  for (const [id, t] of Object.entries(out)) { assert.ok(t.shut <= Math.max(1, t.n / 30), `${who} ${id}: no way out, ${t.shut} of ${t.n}`); assert.ok(t.hit <= Math.max(1, t.n * 0.1), `${who} ${id}: ${t.hit} of ${t.n} struck`); }
}

for (const b of Object.values(MINIBOSSES)) test(`the ${b.id}: every attack can be walked out of, in the real game`, () => {
  const out = {};
  const look = (from, to) => { for (const area of [b.area, ...(b.also || [])]) for (let s = from; s <= to; s++) { const a = areaOf(area, s, { minibosses: true }), f = a.foes.find((x) => x.kind === b.id); if (f) tried(a, f, 110, out, s); } };
  look(1, 3); // (in some twenty tries of a move three hits can be chance: the karkadann's rake hits 7 in 116, measured in 24 rooms. So whoever is over is looked at in 21 more)
  if (Object.values(out).some((t) => t.shut > Math.max(1, t.n / 30) || t.hit > Math.max(1, t.n * 0.1))) look(4, 24);
  assert.ok(Object.keys(out).length >= 2, Object.keys(out).join()); fair(out, b.id);
});

/** The Waystone answered awake, and its guardian up (as in advfoes2.test.mjs). */
function guardian(a) {
  const w = a.things.find((t) => t.kind === "waystone");
  a.foes.length = 0; a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 16 });
  AB.openSeal(a, w.id);
  for (let i = 0; i < 40 && a.phase === "explore"; i++) AB.sealAnswer(a, { remembered: i % 2 === 0, ms: 2000, uid: "c" + i }, Date.now() + i * 3000);
  AB.closeSeal(a);
  return a.foes.find((f) => f.guardian);
}
test("El Testigo: every attack can be walked out of, in the real game", () => {
  const out = {};
  for (let s = 1; s <= 4; s++) { const a = areaOf("wells", s, { bossesNew: true }), f = guardian(a); assert.ok(f); tried(a, f, 110, out, s); }
  assert.ok(Object.keys(out).length >= 3, Object.keys(out).join()); fair(out, "El Testigo");
});
test("the Cantero: every attack can be walked out of, in the real game", () => {
  const out = {}; let n = 0;
  for (let s = 1; s < 60 && n < 4; s++) { const a = areaOf("wells", s, { foesNew: true }), f = a.foes.find((x) => x.kind === "cliff_golem"); if (f) { n++; tried(a, f, 110, out, s); } }
  assert.ok(n && Object.keys(out).length >= 1); fair(out, "the Cantero");
});
