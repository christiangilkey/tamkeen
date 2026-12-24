// The shared parts-and-joints system (web/js/game/bossrig.js), with made-up bosses of unlike bodies: a walker, floating
// hands, a long body in links, a coat that smokes, plates that open. And the promise the raids need: the same pose on
// every screen, whatever its frame rate and whenever its player joined.
import test from "node:test";
import assert from "node:assert/strict";
import { ANGLE_STEP, REPLAY_S, newRig, noteAngles, partState, setPart, solveLimb, solveRig, stepRig, stepTo } from "../../web/js/game/bossrig.js";

const leg = (side, back, pair) => ({ side, back, pair, block: "hips", hip: [side * 10, 6], home: [side * 20, back ? -8 : 8], upper: "thigh", lower: "shin", foot: "foot", stump: "stump", l1: 20, l2: 22, ankle: 4, limits: { upper: [-90, 90], lower: [30, 150] } });
const BODY = {
  stack: [{ id: "hips", part: "hips", h: 12, sway: 1 }, { id: "chest", part: "chest", h: 20, lag: 0.03, sway: 2 }],
  limbs: { fl: leg(-1, false, "a"), fr: leg(1, false, "b"), bl: leg(-1, true, "b"), br: leg(1, true, "a") },
  free: { left: { part: "hand", home: [-50, 10, 30], bob: { by: 3, every: 2 }, flip: true }, right: { part: "hand", home: [50, 10, 30], bob: { by: 3, every: 2, at: 0.5 } } },
  chains: { tail: { on: "hips", at: [0, 4], n: 8, part: "link", tip: "tip", len: 9, follow: true, ang: 180, wave: { deg: 12, every: 1.6 } }, hem: { on: "chest", at: [8, 0], n: 3, part: "cloth", len: 7, hang: true } },
  plates: { lid: { part: "lid", on: "chest", at: [0, 10], open: [0, 8], frames: 4 }, wing: { part: "wing", on: "chest", at: [6, 12], turn: 90 } },
  smoke: { fume: { part: "puff", on: "chest", at: [0, 20], n: 6, life: 1.2, frames: 4 } },
  lift: 18, stride: 14, swing: 0.2, step: 9,
  poses: {
    stand: () => ({}),
    strike: (rig, { t = 0, target }) => ({ rate: t < 0.6 ? 7 : 26, footRate: 20, lean: [t < 0.6 ? -5 : 8, 0], feet: { fr: [target.x, target.y, t < 0.6 ? 40 : 0] }, free: { right: { to: [target.x, target.y, 10], ang: 90, frame: 1 } }, open: { lid: 1, wing: 1 }, chains: { tail: { curl: 20, up: [0, 30] } }, smoke: { fume: 0.3 } }),
  },
};
/** A battle everyone has: it walks, strikes at 6 s, walks on, turns back at 11 s. A function of time and nothing else. */
const battle = (t) => ({
  x: 100 + Math.min(t, 6) * 30 + (t > 7.5 ? Math.min(t - 7.5, 3.5) * 24 : 0) - (t > 11 ? (t - 11) * 28 : 0), y: 100 + Math.sin(t * 0.6) * 20,
  ...(t >= 6 && t < 7.5 ? { pose: "strike", t: (t - 6) / 1.5, target: { x: 320, y: 120 } } : { pose: "stand" }), heading: t > 11 ? 180 : 0,
});
const picture = (rig) => solveRig(rig).map((i) => [i.part, i.x, i.y, i.ang, i.frame, i.state].join(" "));

test("the same pose at any frame rate", () => {
  const at = (fps) => { const rig = newRig(BODY, { seed: 7 }); for (let i = 0; i <= 13 * fps; i++) stepTo(rig, i / fps, battle); stepTo(rig, 13, battle); return picture(rig); };
  assert.deepEqual(at(60), at(24));
  assert.deepEqual(at(60), at(144));
});

test("the same pose for a player who joins late or comes back to the tab", () => {
  const all = newRig(BODY, { seed: 7 });
  const joins = [5, 6.7, 8, 9.3, 12].map((t) => ({ t, rig: newRig(BODY, { seed: 7 }) }));
  const away = newRig(BODY, { seed: 7 }); stepTo(away, 1, battle); stepTo(away, 12, battle);
  let far = 0;
  for (let i = 0; i <= 14 * 30; i++) {
    const t = i / 30;
    stepTo(all, t, battle);
    for (const j of joins) if (t >= j.t) {
      stepTo(j.rig, t, battle);
      const a = solveRig(all), b = solveRig(j.rig);
      assert.equal(a.length, b.length);
      a.forEach((p, k) => { assert.equal(p.part, b[k].part); far = Math.max(far, Math.hypot(p.x - b[k].x, p.y - b[k].y)); });
    }
  }
  assert.ok(far <= 4, `parts at most a few px apart (${far.toFixed(1)})`);
  stepTo(away, 14, battle);
  assert.deepEqual(picture(away), picture(all));
});

test("another seed is another beat, the same seed the same", () => {
  const at = (seed) => { const rig = newRig(BODY, { seed }); stepTo(rig, 4, battle); return picture(rig); };
  assert.deepEqual(at(3), at(3));
  assert.notDeepEqual(at(3), at(4));
});

test("nothing in the file asks this device for anything", async () => {
  const { readFileSync } = await import("node:fs");
  const code = readFileSync(new URL("../../web/js/game/bossrig.js", import.meta.url), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /Math\.random|Date\b|performance|window|document|^import/m);
});

test("feet: planted between steps, neighbours never both in the air, bones keep their length, joints their limits", () => {
  const rig = newRig(BODY, { x: 0, y: 0 });
  let planted = 0, all = 0;
  for (let i = 1; i < 300; i++) {
    const was = Object.fromEntries(Object.entries(rig.limbs).map(([k, f]) => [k, [f.x, f.y]]));
    stepRig(rig, { x: i * 0.5, y: 0, pose: "stand" }, 1 / 60);
    for (const [k, f] of Object.entries(rig.limbs)) {
      all++; if (was[k][0] === f.x && was[k][1] === f.y) planted++;
      const s = solveLimb(rig, k), side = BODY.limbs[k].side, deg = (a) => { const d = (side < 0 ? Math.PI - a : a) * 180 / Math.PI; return ((d + 180) % 360 + 360) % 360 - 180; };
      assert.ok(Math.abs(Math.hypot(s.kx - s.hx, s.ky - s.hy) - 20) < 1e-6 && Math.abs(Math.hypot(s.ax - s.kx, s.ay - s.ky) - 22) < 1e-6);
      assert.ok(deg(s.upper) >= -90.01 && deg(s.upper) <= 90.01 && deg(s.lower) >= 29.99 && deg(s.lower) <= 150.01);
    }
    assert.ok(!(rig.limbs.fl.step && rig.limbs.fr.step), "one front foot stands");
  }
  assert.ok(planted / all > 0.4, `planted ${(100 * planted / all).toFixed(0)}% of the time`);
});

test("free hands float where they belong and go where a pose sends them", () => {
  const rig = newRig(BODY, { x: 0, y: 0 });
  stepTo(rig, 0, { x: 0, y: 0, pose: "stand" }); stepTo(rig, 1, { x: 0, y: 0, pose: "stand" });
  const hand = () => solveRig(rig).filter((i) => i.free === "right")[0];
  assert.ok(Math.abs(hand().x - 50) <= 1);
  stepTo(rig, 2, { x: 0, y: 0, pose: "strike", t: 1, target: { x: 90, y: 40 } });
  assert.ok(Math.hypot(hand().x - 90, hand().gy - 40) <= 2 && hand().ang === 90 && hand().frame === 1);
});

test("a chain's links stay joined, trail behind it, and end where one is broken off", () => {
  const rig = newRig(BODY, { x: 0, y: 0, seed: 2 });
  for (let i = 0; i < 90; i++) stepRig(rig, { x: i, y: 0, pose: "stand" }, 1 / 30);
  const tail = () => solveRig(rig).filter((i) => i.id === "tail").sort((a, b) => a.link - b.link);
  const t = tail();
  assert.equal(t.length, 8);
  assert.equal(t[7].part, "tip");
  for (let i = 1; i < 8; i++) assert.ok(Math.abs(Math.hypot(t[i].x - t[i - 1].x, t[i].y - t[i - 1].y) - 9) <= 1.5, "joined");
  assert.ok(t[7].x < t[0].x - 30, "it trails behind");
  setPart(rig, "tail:4", "gone");
  assert.equal(tail().length, 4);
});

test("plates open, smoke thins, a broken part goes and what stood on it comes down", () => {
  const rig = newRig(BODY, { x: 0, y: 0 });
  stepTo(rig, 0, { x: 0, y: 0, pose: "stand" }); stepTo(rig, 2, { x: 0, y: 0, pose: "stand" });
  const get = (id) => solveRig(rig).filter((i) => i.id === id);
  const shut = get("lid")[0], chest = get("chest")[0].y, smoke = get("fume").length;
  assert.equal(shut.frame, 0);
  stepTo(rig, 4, { x: 0, y: 0, pose: "strike", t: 1, target: { x: 30, y: 10 } });
  assert.equal(get("lid")[0].frame, 3); assert.equal(get("wing")[0].ang, 90); assert.ok(get("fume").length < smoke);
  stepTo(rig, 6, { x: 0, y: 0, pose: "stand" });
  setPart(rig, "hips", "gone"); setPart(rig, "lid", "gone"); setPart(rig, "fl", "gone"); setPart(rig, "right", "cracked");
  assert.equal(get("chest")[0].y - chest, 12);
  assert.equal(get("lid").length, 0);
  assert.deepEqual(get("fl").map((i) => i.part), ["stump"]);
  assert.equal(get("right")[0].state, "cracked");
  assert.equal(partState(rig, "left"), "whole");
});

test("a rig needs only the parts it has; back to front, whole pixels, drawn angles", () => {
  const ghost = newRig({ free: { mask: { part: "mask", home: [0, 0, 40] } } }, { x: 5, y: 5 });
  stepTo(ghost, 1, { x: 5, y: 5 });
  assert.deepEqual(solveRig(ghost).map((i) => i.part), ["mask"]);
  const rig = newRig(BODY, { seed: 5 }), seen = {};
  for (let i = 0; i < 400; i++) { stepTo(rig, i / 30, battle); const items = solveRig(rig); noteAngles(seen, items); for (let k = 0; k < items.length; k++) { const it = items[k]; assert.ok(Number.isInteger(it.x) && Number.isInteger(it.y) && it.ang % ANGLE_STEP === 0); if (k) assert.ok(items[k - 1].order <= it.order); } }
  for (const a of seen.shin) assert.ok(a >= 30 && a <= 150);
  assert.ok(REPLAY_S >= 2);
});
