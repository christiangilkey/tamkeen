// The Adventure's ground layer lies under the creatures in every light (2026-12-13). In a lit area the marks are drawn
// after the light, so the ground layer drawn with them (footbridges, ink trails, fairy rings, the tide, the secrets'
// floors) came after the creatures and lay over them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advDrawer } from "../../web/js/game/adventure-draw.js";

const s = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");

test("the Adventure's ground layer is drawn before the creatures, lit area or not, and not with the marks", () => {
  const marks = s.slice(s.indexOf("function drawMarks("), s.indexOf("\n  }\n", s.indexOf("function drawMarks(")));
  assert.ok(marks.length > 100, "drawMarks found");
  assert.doesNotMatch(marks, /ADVDRAW\.ground\(/, "not with the marks (after the creatures where the light is on)");
  const at = s.indexOf("ADVDRAW.ground(v, now,"), things = s.indexOf("drawThings(now, ox, oy, seen)");
  assert.ok(at > 0 && things > 0 && at < things, "before the props and creatures");
  const line = s.slice(s.lastIndexOf("\n", at) + 1, s.indexOf("\n", at));
  assert.doesNotMatch(line, /litNow/, "whatever the light");
  assert.ok(at < s.indexOf("if (!litNow) drawMarks(now);"), "and under the marks where they come first");
});

test("the Waystone's slab is the last of the ground: under every warning with the battle's lighting off too, and under all that stands", () => {
  const slab = s.indexOf("ADVDRAW.slabs(v, now, seen)");
  assert.ok(slab > s.indexOf("ADVDRAW.ground(v, now,"), "on the ground, over its other marks");
  assert.ok(slab < s.indexOf("if (!litNow) drawMarks(now);") && slab < s.indexOf("drawThings(now, ox, oy, seen)"));
  const d = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8"), body = (name) => { const at = d.indexOf(`  function ${name}(`); return d.slice(at, d.indexOf("\n  }\n", at)); };
  assert.match(body("slabs"), /waystone_base\.png/);
  assert.doesNotMatch(body("things"), /waystone_slab|-1e9/, "not sorted in with what stands, where the warnings are already drawn");
});

test("the slab is drawn once a frame where the Waystone is, dormant or awake, and only while it is in view", () => {
  const drew = [], ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === "drawImage") drew.push(a); return { addColorStop() {} }; }), set: (t, k, v) => { t[k] = v; return true; } });
  const D = advDrawer({ ctx, want: (f) => (/waystone_base/.test(f) ? { width: 288, height: 49 } : null), bossFrame: () => null });
  const v = (awake) => ({ me: { x: 0, y: 0 }, adv: { foes: [], drops: [], things: [{ id: 1, kind: "waystone", x: 200, y: 100, awake, got: 0, need: 5 }] } }), put = [];
  D.slabs(v(false), 0, () => true); D.slabs(v(true), 0, () => true); D.slabs(v(true), 0, () => false);
  assert.deepEqual(drew.map((a) => a.slice(1)), [[0, 0, 144, 49, 128, 76, 144, 49], [144, 0, 144, 49, 128, 76, 144, 49]]);
  D.things(v(false), (y, k, o) => put.push(o.kind), () => true);
  assert.deepEqual(put, ["waystone"], "only the stone itself stands among the creatures");
});

test("in a boss's own place the small cards lie on the place's floor, not under it, and still under his marks", () => {
  assert.match(s, /if \(!floored\) cardsUnder\(\);/); assert.match(s, /ADVDRAW\.ground\(v, now, floored \? cardsUnder : null\)/);
  const d = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8"), ground = d.slice(d.indexOf("function ground(v, now, cards = null)"));
  const floor = ground.indexOf("placeGround("), cards = ground.indexOf("if (cards) cards();"), his = ground.indexOf("DRESS.ground(v, now)");
  assert.ok(floor > 0 && floor < cards && cards < his);
});
