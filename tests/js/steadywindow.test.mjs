// The window on the world and the light the creature carries keep step (Chris, 2026-12-30: "lights jitter whenever I walk").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { steadyEdge } from "../../web/js/game/steadywindow.js";
import { steadyAt } from "../../web/js/game/mufflewalk.js";

const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
/** How often a row of places goes back on the step before. */
const backs = (v) => { const d = v.slice(1).map((x, i) => x - v[i]).filter(Boolean); return d.slice(1).filter((x, i) => x * d[i] < 0).length; };

/** A walk of 4 s along one axis as the battle's camera follows it (lead, then easing), at `fps` with uneven frames: `size` px of world in the window. */
function walk({ speed, fps, size, up = 0, uneven = 0.1, stop = 9 }) {
  let seed = 9, x = 900, cam = x - up - size / 2, v = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, p = {}, out = [];
  for (let i = 0; i < fps * 4; i++) {
    const dt = (1 - uneven + 2 * uneven * rnd()) / fps, go = i / fps < stop ? speed : 0;
    x += go * dt;
    v += (go - v) * Math.min(1, dt * 2.5);
    cam += (x - up + Math.max(-36, Math.min(36, v * 0.3)) - size / 2 - cam) * (1 - Math.exp(-dt * 5));
    out.push({ x, cam, old: Math.round(cam), at: steadyEdge(p, x, cam) });
  }
  return out;
}

test("walking left, right, up and down, the creature and its light hold their place on the screen, at every phone's size", () => {
  let before = 0;
  for (const css of [360, 384, 393, 412]) for (const ratio of [2.625, 2.75, 3]) for (const fps of [45, 60, 90]) for (const speed of [41.3, -41.3, 29.2, -68]) {
    const wide = Math.floor((css * 0.92 * ratio) / 5), tall = Math.floor((416 * ratio) / 5);
    for (const [axis, size, up] of [["sideways", wide, 0], ["up and down", tall, 24]]) {
      const w = walk({ speed, fps, size, up }), what = `${axis}, ${css} at ${ratio}, ${fps} a second, ${speed} px/s`;
      before += backs(w.map((f) => Math.round(f.x) - f.old));
      assert.ok(backs(w.map((f) => Math.round(f.x) - f.at)) <= 2, `the creature trembles: ${what}`);
      assert.equal(backs(w.map((f) => f.at)), 0, `the ground steps back: ${what}`);
      for (const f of w) { assert.ok(Number.isInteger(f.at)); assert.ok(Math.abs(f.at - f.cam) <= 1.21, `too far from the window: ${what}`); }
    }
  }
  assert.ok(before > 5000, "each rounded by itself, as it was, they trembled");
});

test("it stops without a tremble, jumps with the window, and leaves other pictures alone", () => {
  const w = walk({ speed: 41.3, fps: 60, size: 200, stop: 2 });
  assert.ok(backs(w.map((f) => f.at)) <= 1); // (once: the lead it had is let go of)
  assert.equal(new Set(w.slice(-20).map((f) => f.at)).size, 1);
  const p = {}; steadyEdge(p, 100, 20.4); assert.equal(steadyEdge(p, 700, 600.6), 601);
  const q = {}; steadyEdge(q, 100, 20.4, false); assert.equal(steadyEdge(q, 100.7, 21.6, false), 22);
});

test("a Muffle walking along keeps step with the window as drawn", () => {
  const p = {}, at = [];
  for (const f of walk({ speed: 41.3, fps: 60, size: 200 })) at.push(steadyAt(p, f.x - 30.37, 50, { x: f.cam, y: 0, at: { x: f.at, y: 0 } }, true).x - f.at);
  assert.ok(backs(at) <= 2);
});

test("ground, light, veil and creature all go by the same window and the creature's whole pixel", () => {
  const lb = src("livebattle-ui.js"), hab = src("habitat.js");
  assert.match(lb, /drawn = windowNow\(\);/);
  assert.match(lb, /lightMap\(ctx, \{ w: viewport\.w, h: viewport\.h, cam: ox, camY: oy,/);
  assert.match(lb, /v\.adv\.cam = \{ x: cam\.x, y: cam\.y, at: drawn \}/);
  assert.match(src("advhazards-draw.js"), /const x = Math\.round\(px\), y = Math\.round\(py\)/);
  assert.match(hab, /const cam = \(\) => \(outside\(\) && !inHall\(\) \? camAt : 0\);/);
  assert.match(src("farmpage.js"), /\[\[Math\.round\(pet\.x\), Math\.round\(pet\.y\) - 14, 40,/);
  assert.match(src("advcrew-draw.js"), /o\.gait\.drawn = \{ x, y \}/);
});

test("the light shafts stand on the ground: walking left or right none slides over it, top or foot", async () => {
  const { beamsAt } = await import("../../web/js/game/lighting.js");
  for (const VW of [180, 200, 240, 320, 480]) for (const lean of [40, 90, 150]) for (const step of [1, -1]) {
    const at = new Map(); let before = null;
    for (let i = 0, cam = 300; i < 400; i++, cam += step) {
      const now = new Map(beamsAt(cam, VW, lean).map((b) => [b.k, b]));
      for (const [k, b] of now) { // its top and its foot over the ground: the same all the way
        const g = [b.tx + cam, b.bx + cam]; if (!at.has(k)) at.set(k, g);
        assert.ok(Math.abs(g[0] - at.get(k)[0]) < 1e-6 && Math.abs(g[1] - at.get(k)[1]) < 1e-6, `shaft ${k} slid at ${cam}`);
      }
      // none comes or goes while any of it (the sway's 2 px too) is in the picture
      const seen = (b) => Math.max(b.tx + b.wid, b.bx + b.wid * 1.1) + 2 > 0 && Math.min(b.tx, b.bx - b.wid * 0.1) - 2 < VW;
      if (before) { for (const [k, b] of now) if (!before.has(k)) assert.ok(!seen(b), `${k} popped in`); for (const [k, b] of before) if (!now.has(k)) assert.ok(!seen(b), `${k} popped out`); }
      before = now;
    }
    assert.ok(at.size > 3);
  }
});

test("the finish draws the shafts where beamsAt puts them, and its dust in step with the ground", () => {
  const s = readFileSync(new URL("../../web/js/game/lighting-ui.js", import.meta.url), "utf8");
  assert.match(s, /of beamsAt\(cam, VW, lean, sway\)/);
  assert.match(s, /t \* 4 - cam;/);
  assert.doesNotMatch(s, /bx - VW \/ 2/, "no tilt with the view");
});
