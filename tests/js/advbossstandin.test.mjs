// A guardian with no picture yet (the Word Collector, the Geode warden) used to be drawn as only its shadow and its
// health bar, so the final boss was all but invisible. Now a stand-in shape shows until its picture is drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { advDrawer } from "../../web/js/game/adventure-draw.js";

/** A canvas context that only counts what is filled. */
function fakeCtx() {
  const calls = { fill: 0, fillRect: 0, drawImage: 0 };
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k === "calls") return calls;
      if (k in o) return o[k];
      return (...args) => { if (k in calls) calls[k]++; void args; };
    },
    set(o, k, val) { o[k] = val; return true; },
  });
  return ctx;
}

const boss = (id, size) => ({ id: 1, kind: id, boss: id, size, x: 200, y: 200, face: 1, hp: 100, max: 100, engaged: true, act: null });

for (const [id, size] of [["word_collector", 128], ["geode_warden", 96]]) {
  test(`${id} with no picture is drawn as a stand-in, not just a shadow and a bar`, () => {
    const ctx = fakeCtx();
    const D = advDrawer({ ctx, want: () => null, bossFrame: () => null });
    D.drawThing(10, boss(id, size), 1000, { adv: { target: false } });
    // shadow: 1 fill; health bar: 2 fillRects. The stand-in adds its robe (outline and body) and the eyes.
    assert.ok(ctx.calls.fill >= 4, `fills: ${ctx.calls.fill}`);
    assert.ok(ctx.calls.fillRect >= 5, `fillRects: ${ctx.calls.fillRect}`);
  });
}

test("a guardian whose picture has come is drawn from it, with no stand-in", () => {
  const ctx = fakeCtx();
  const img = { width: 192, height: 96 };
  const D = advDrawer({ ctx, want: () => null, bossFrame: () => ({ img, sx: 0, size: 96 }) });
  D.drawThing(10, boss("silat", 96), 1000, { adv: { target: false } });
  assert.equal(ctx.calls.drawImage, 1);
  assert.ok(ctx.calls.fill <= 1, `fills: ${ctx.calls.fill}`);
});
