// A ring attack is drawn as the rules judge it (the owner, 2026-12-23: "a small sliver that's like 10 degrees big ...
// just like missing"): its way through is a lane of one width, marked as the way out; no seam; seen as long as it hits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gapArrows, gapHalf, gapSides, ringEdges, ringPath, waveAlpha } from "../../web/js/game/ringshape.js";
import { HIT_UP, WAVE_S, inside } from "../../web/js/game/crowdbattle.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";
import { readFileSync } from "node:fs";

const rings = BOSS_MOVES.filter((m) => m.zone.kind === "ring");
const zoneOf = (m, gapAt = 0.7) => ({ ...m.zone, x: 300, y: 300, gapAt, warn: 1, t: 1 });
/** A canvas that keeps its path as polygons, and answers whether a point is inside (nonzero). */
function paper() {
  const loops = []; let cur = null;
  const go = (x, y) => (cur ? cur.push([x, y]) : loops.push((cur = [[x, y]])));
  return {
    loops, moveTo(x, y) { cur = null; go(x, y); }, lineTo: go, closePath() {},
    arc(x, y, r, a0, a1, back = false) { const n = 720; for (let i = 0; i <= n; i++) go(x + Math.cos(a0 + ((a1 - a0) * i) / n) * r, y + Math.sin(a0 + ((a1 - a0) * i) / n) * r); void back; },
    has(px, py) { let w = 0; for (const l of loops) for (let i = 0; i < l.length; i++) { const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length]; const side = (x1 - x0) * (py - y0) - (px - x0) * (y1 - y0);
      if (y0 <= py) { if (y1 > py && side > 0) w++; } else if (y1 <= py && side < 0) w--; } return w !== 0; },
  };
}

test("the ground a ring's warning covers is the ground its wave hits, at every distance and angle", () => {
  assert.ok(rings.length >= 6);
  for (const m of rings) for (const gapAt of [-1.2, 0.7, 3, 6.9]) {
    const z = zoneOf(m, gapAt), p = paper(), { inner, outer } = ringEdges(z);
    ringPath(p, z);
    for (let i = 1; i < 10; i++) {
      const r = inner + ((outer - inner) * i) / 10, t = z.warn + WAVE_S * (r - z.r0) / (z.r1 - z.r0);
      for (let k = 0; k < 90; k++) {
        const a = gapAt + (k * Math.PI) / 45, off = Math.min(k, 90 - k) * (Math.PI / 45) * r;
        if (z.gap && Math.abs(off - z.gap / 2) < 1.5) continue; // (right on the edge of the way through)
        const x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r;
        assert.equal(p.has(x, y), inside({ ...z, t }, { x, y: y + HIT_UP }, null), `${m.id} at ${Math.round(r)} px, ${k * 4} degrees off the way through`);
      }
    }
  }
});

test("the way through is one width from end to end, never a sliver or a wide wedge", () => {
  for (const m of rings.filter((x) => x.zone.gap)) {
    const z = zoneOf(m), [l, r] = gapSides(z);
    l.forEach((p, i) => { const w = Math.hypot(p[0] - r[i][0], p[1] - r[i][1]); assert.ok(w > z.gap * 0.93 && w < z.gap * 1.01, `${m.id}: ${w.toFixed(1)} px wide, not ${z.gap}`); });
  }
  assert.equal(gapHalf(0, 50), 0);
});

test("a ring with no way through has no seam: two whole circles, no line between them", () => {
  for (const m of rings.filter((x) => !x.zone.gap)) {
    const p = paper(); ringPath(p, zoneOf(m));
    assert.equal(p.loops.length, 2, m.id);
    for (const l of p.loops) { const rs = l.map(([x, y]) => Math.hypot(x - 300, y - 300)); assert.ok(Math.max(...rs) - Math.min(...rs) < 0.01, `${m.id}: a line leaves its circle`); }
    assert.deepEqual(gapArrows(zoneOf(m)), []);
  }
});

test("arrowheads mark the way through, all inside it and pointing out", () => {
  for (const m of rings.filter((x) => x.zone.gap)) for (const slide of [0, 0.4, 0.99, 7.3]) {
    const z = zoneOf(m), { inner, outer } = ringEdges(z), list = gapArrows(z, slide);
    assert.ok(list.length >= 3, m.id);
    for (const p of list) { const d = Math.hypot(p.x - z.x, p.y - z.y); assert.ok(d > inner && d < outer); assert.equal(p.a, z.gapAt); }
  }
});

test("a rolling wave is seen for as long as it hits", () => {
  for (let t = 0; t <= WAVE_S; t += 0.02) assert.ok(waveAlpha(t, WAVE_S) >= 0.5, `unseen ${t.toFixed(2)} s in, and still hitting`);
  assert.equal(waveAlpha(WAVE_S + 0.3, WAVE_S), 0);
});

test("the battle screen draws rings by these, in raids and in Adventure", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /zonePath\(z, warn, k, view\)/); assert.match(ui, /if \(attackPath\(ctx, z, view\)\) return;/); // (hurtshape.js: this ring, grown by a creature's body)
  assert.match(ui, /waveAlpha\(since, waveOf\(z\)\)/);
  assert.doesNotMatch(ui, /z\.gap \/ Math\.max\(z\.r1/);
});
