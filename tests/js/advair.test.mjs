// Adventure mode's air (advair-draw.js): every area after Willow falls draws its air, with art or a stand-in, keeps
// to the game's palette, stays still with "reduce motion" and never flashes then.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as AR from "../../web/js/game/advareas.js";
import { airDrawer, GULL_SPEED } from "../../web/js/game/advair-draw.js";

const PAL = new Set(["2e222f", "f9c22b", "fb6b1d", "e6904e", "c7dcd0", "9babb2", "625565", "8fd3ff", "ffffff", "a884f3", "30e1b9", "8ff8e2"]);

/** A canvas that records what is drawn: each call's name, and every colour used. */
function fakeCtx() {
  const calls = [], colours = new Set();
  const note = (c) => { const m = /rgba\((\d+), (\d+), (\d+)/.exec(c); if (m) colours.add(m.slice(1, 4).map((n) => (+n).toString(16).padStart(2, "0")).join("")); };
  const ctx = {
    canvas: { width: 480, height: 300 }, globalAlpha: 1, lineWidth: 1,
    set fillStyle(c) { note(c); }, get fillStyle() { return ""; },
    set strokeStyle(c) { note(c); }, get strokeStyle() { return ""; },
    getTransform: () => ({ a: 1, d: 1, e: -160, f: -120 }),
    createRadialGradient: () => ({ addColorStop: (_, c) => note(c) }),
  };
  for (const k of ["save", "restore", "fillRect", "drawImage", "beginPath", "arc", "ellipse", "fill", "moveTo", "lineTo", "stroke", "translate", "rotate"]) ctx[k] = (...a) => calls.push([k, a]);
  return { ctx, calls, colours };
}
const NEW = AR.AREA_IDS.filter((id) => !AR.AREAS[id].built);
const mapOf = (id, seed = 11) => {
  const a = AR.AREAS[id];
  return AR.dressMap(battlemap.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows }), id, AR.seeded(seed), battlemap);
};

test("each area after Willow falls draws its air (stand-ins until the art lands), in the game's palette", () => {
  for (const id of NEW) {
    const { ctx, calls, colours } = fakeCtx();
    const air = airDrawer({ ctx, want: () => null, map: mapOf(id) });
    assert.ok(air.ids.length >= 1, `${id}: something in the air (${AR.AREAS[id].air})`);
    for (const now of [0, 1300, 5200, 9100]) air.draw(now, false);
    assert.ok(calls.some(([k]) => k !== "save" && k !== "restore"), `${id}: drawn`);
    for (const c of colours) assert.ok(PAL.has(c), `${id}: colour ${c} outside the palette`);
  }
});

test("with reduce motion the air holds still and never flashes", () => {
  for (const id of NEW) {
    const frames = [0, 2500, 7000].map((now) => { const f = fakeCtx(); airDrawer({ ctx: f.ctx, want: () => null, map: mapOf(id) }).draw(now, true); return JSON.stringify(f.calls); });
    assert.equal(new Set(frames).size, 1, `${id}: the same picture at any time`);
  }
  // Stormwatch tarn's far storm: a soft glow at the picture's top edge, once, slowly (the owner, 2026-12-28: never the whole picture); none with reduce motion
  const calls = (ms, calm) => { const f = fakeCtx(); airDrawer({ ctx: f.ctx, want: () => null, map: mapOf("storm") }).draw(11.3 * 1000 * 3 + ms, calm); return f.calls; }, at = (ms, calm) => calls(ms, calm).filter(([k, a]) => k === "fillRect" && a[1] === 50 && a[2] === 140).length;
  const flashes = (calm) => at(1300, calm) > at(6000, calm);
  for (let ms = 0; ms < 3000; ms += 50) assert.ok(!calls(ms, false).some(([k, a]) => k === "fillRect" && a[2] >= 480 && a[3] >= 200), "never the whole picture");
  assert.ok(flashes(false), "the storm glows");
  assert.ok(!flashes(true), "never with reduce motion");
});

test("with its picture, an air piece is drawn from it; Willow falls and a map with no area draw nothing here", () => {
  const img = { width: 192, height: 32 };
  const { ctx, calls } = fakeCtx();
  airDrawer({ ctx, want: (f) => (/spray|gull_shadow|lamp_glow/.test(f) ? img : null), map: mapOf("shore") }).draw(4000, false);
  assert.ok(calls.some(([k]) => k === "drawImage"), "the shore's spray from its picture");
  for (const map of [{ ...mapOf("shore"), area: "willow" }, { cols: 4, rows: 4, tiles: [], props: [] }, null]) {
    const f = fakeCtx(); const air = airDrawer({ ctx: f.ctx, want: () => null, map });
    air.draw(1000, false);
    assert.equal(f.calls.length, 0);
  }
});

test("the shore's gull shadows fly north: up the screen at a gliding speed, coming in from below the view and leaving above it", () => {
  const gulls = (now) => { const f = fakeCtx(); airDrawer({ ctx: f.ctx, want: () => null, map: { ...mapOf("shore"), area: "shore" } }).draw(now, false);
    return f.calls.filter(([k]) => k === "translate").map(([, a]) => a); };
  const view = { y: 120, h: 300 };
  let rose = 0, entered = false, left = false;
  for (let s = 0; s < 60; s += 0.5) {
    const a = gulls(s * 1000), b = gulls(s * 1000 + 500);
    for (const p of a) {
      if (p[1] > view.y + view.h) entered = true;
      if (p[1] < view.y) left = true;
      const q = b.filter((o) => Math.abs(o[0] - p[0]) < 12 && o[1] < p[1]).sort((m, n) => Math.abs(p[1] - m[1] - GULL_SPEED / 2) - Math.abs(p[1] - n[1] - GULL_SPEED / 2))[0]; // (the same gull, half a second on)
      if (q) { rose++; assert.ok(Math.abs((p[1] - q[1]) - GULL_SPEED / 2) <= 2, `half a second: about ${GULL_SPEED / 2} px north (${p[1] - q[1]})`); }
    }
  }
  assert.ok(GULL_SPEED >= 40 && GULL_SPEED <= 120, "a clear gliding speed");
  assert.ok(rose > 20 && entered && left, `seen gliding north (${rose}), coming in from below and going out the top`);
  const still = [0, 2500, 7000].map((now) => { const f = fakeCtx(); airDrawer({ ctx: f.ctx, want: () => null, map: mapOf("shore") }).draw(now, true); return JSON.stringify(f.calls); });
  assert.equal(new Set(still).size, 1, "reduce motion: they hold still");
});
