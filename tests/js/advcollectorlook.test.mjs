// The Word Collector's look changes with his act (prototype adv_collector_look; game/ADVENTURE-COLLECTOR-LOOK.md; the
// owner, 2026-12-13: "he must transform and look evil and magical" once the fight begins). Before his first move
// (stage -1) his usual, calm picture; as the fight begins boss/<id>/change1.png plays once (the transform), then
// act1/<anim>.png; each later act the same with change<n> and act<n>/. With the flag off, or until an act is drawn,
// the usual picture is drawn as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { advDrawer } from "../../web/js/game/adventure-draw.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const img = (n) => ({ width: 128 * n, height: 128 });
const boss = (stage) => ({ id: 7, kind: "word_collector", boss: "word_collector", stage, size: 128, x: 200, y: 200, face: 1, hp: 50, max: 100, act: null });
const C = "word_collector";

/** A drawer with prototype mode `on`, pictures `have` (file -> frames), and what bossFrame was asked for. */
function drawer(on, have) {
  globalThis.localStorage = { getItem: (k) => (on && k === "tamkeenPrototype" ? "1" : null) };
  const asked = [], wanted = [];
  const want = (file) => { wanted.push(file); return have[file] ? img(have[file]) : null; };
  const bossFrame = (bv) => {
    asked.push(bv.fainted ? `${bv.id} (flee)` : bv.id);
    return have[`boss/${bv.id}/${bv.fainted ? "faint" : "idle"}.png`] ? { img: img(4), sx: 0, size: 128 } : null;
  };
  const D = advDrawer({ ctx, want, bossFrame });
  delete globalThis.localStorage;
  return { D, asked, wanted };
}
const draw = (d, f, now) => d.D.drawThing(10, f, now, { adv: { target: false } });
const ALL = { [`boss/${C}/idle.png`]: 4, [`boss/${C}/change1.png`]: 8, [`boss/${C}/act1/idle.png`]: 4,
  [`boss/${C}/change2.png`]: 6, [`boss/${C}/act2/idle.png`]: 4, [`boss/${C}/act3/idle.png`]: 4, [`boss/${C}/act3/faint.png`]: 6 };

test("flag on, before his first move: his calm, usual picture", () => {
  const d = drawer(true, ALL);
  draw(d, boss(-1), 1000);
  assert.deepEqual(d.asked, [C]);
});

test("flag on: as the fight begins he transforms (change1 plays once, all its frames), then act 1", () => {
  const d = drawer(true, ALL);
  draw(d, boss(-1), 1000);
  d.asked.length = 0;
  draw(d, boss(0), 2000);
  draw(d, boss(0), 2000 + 8 * 120 - 1); // (the transform's last frame)
  assert.deepEqual(d.asked, [], "the transform strip, not a boss frame");
  assert.ok(d.wanted.includes(`boss/${C}/change1.png`));
  draw(d, boss(0), 2000 + 8 * 120);
  assert.deepEqual(d.asked, [`${C}/act1`]);
});

test("flag on: each later act changes the same way", () => {
  const d = drawer(true, ALL);
  draw(d, boss(0), 1000);
  d.asked.length = 0;
  draw(d, boss(1), 5000);
  assert.deepEqual(d.asked, []);
  draw(d, boss(1), 5000 + 6 * 120);
  assert.deepEqual(d.asked, [`${C}/act2`]);
});

test("flag on: met already in an act, no change strip plays", () => {
  const d = drawer(true, ALL);
  draw(d, boss(2), 1000);
  assert.deepEqual(d.asked, [`${C}/act3`]);
});

test("flag on: an act not drawn yet falls back to his usual picture; no change strip, no wait", () => {
  const d = drawer(true, { [`boss/${C}/idle.png`]: 4 });
  draw(d, boss(-1), 1000);
  d.asked.length = 0;
  draw(d, boss(0), 1100);
  assert.deepEqual(d.asked, [`${C}/act1`, C]);
});

test("flag on: fleeing, his act's own flee when drawn, else the usual one", () => {
  const d = drawer(true, ALL);
  draw(d, { ...boss(2), leaving: true, leaveT: 0.2 }, 1000);
  assert.deepEqual(d.asked, [`${C}/act3 (flee)`]);
  const e = drawer(true, { [`boss/${C}/faint.png`]: 6 });
  draw(e, { ...boss(1), leaving: true, leaveT: 0.2 }, 1000);
  assert.deepEqual(e.asked, [`${C}/act2 (flee)`, `${C} (flee)`]);
});

test("released (v0.98.0): his drawn pictures show for everyone, prototype mode or not (adv_collector_art)", () => {
  assert.equal(PROTOTYPES.adv_collector_art.released, true);
  const d = drawer(false, ALL);
  draw(d, boss(-1), 1000);
  d.asked.length = 0;
  draw(d, boss(0), 2000);
  draw(d, boss(0), 2000 + 8 * 120);
  assert.deepEqual(d.asked, [`${C}/act1`]);
  assert.ok(d.wanted.includes(`boss/${C}/change1.png`), "his change strip is asked for");
});

// The files as drawn (0411d3fe3, the owner's yes 2026-12-16): act1/idle, attack, hit; change1; faint (every act's flee).
const DRAWN = { [`boss/${C}/change1.png`]: 8, [`boss/${C}/act1/idle.png`]: 4, [`boss/${C}/act1/attack.png`]: 6, [`boss/${C}/act1/hit.png`]: 2, [`boss/${C}/faint.png`]: 6 };
function drawnDrawer() {
  globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null) };
  const asked = [], got = [];
  const want = (file) => (DRAWN[file] ? img(DRAWN[file]) : null);
  const bossFrame = (bv) => {
    asked.push({ id: bv.id, act: bv.act });
    const anim = bv.fainted ? "faint" : bv.hurt ? "hit" : bv.act && bv.act.kind === "attack" ? "attack" : "idle";
    const n = DRAWN[`boss/${bv.id}/${anim}.png`];
    if (!n) return null;
    const fr = { img: img(n), sx: (bv.act ? Math.min(n - 1, Math.floor(bv.act.t * n)) : 0) * 128, size: 128, file: `${bv.id}/${anim}` };
    got.push(fr);
    return fr;
  };
  const D = advDrawer({ ctx, want, bossFrame });
  delete globalThis.localStorage;
  return { D, asked, got };
}

test("the drawn files: before the fight, with no calm picture of his own, the change strip's first frame", () => {
  const d = drawnDrawer();
  draw(d, boss(-1), 1000);
  assert.deepEqual(d.got, [], "no boss frame of his own");
  assert.deepEqual(d.asked.map((a) => a.id), [C]);
});

test("the drawn files: acts 2 and 3 keep act 1's strips until they are drawn (idle, attack, hit)", () => {
  const d = drawnDrawer();
  draw(d, boss(2), 1000);
  assert.deepEqual(d.got.map((g) => g.file), [`${C}/act1/idle`]);
  draw(d, { ...boss(1), hurt: 0.3 }, 1100);
  draw(d, { ...boss(1), act: { kind: "attack", t: 0.5 } }, 1200);
  assert.deepEqual(d.got.map((g) => g.file), [`${C}/act1/idle`, `${C}/act1/hit`, `${C}/act1/attack`]);
  assert.equal(d.got[2].sx, 3 * 128, "the attack strip's frame follows the attack");
});

test("the drawn files: fleeing in any act, faint.png plays through the leaving moment, frame by frame", () => {
  const d = drawnDrawer();
  for (const t of [0, 0.2, 0.5, 0.99]) draw(d, { ...boss(1), leaving: true, leaveT: t }, 1000);
  assert.deepEqual(d.got.map((g) => g.file), Array(4).fill(`${C}/faint`));
  assert.deepEqual(d.got.map((g) => g.sx / 128), [0, 1, 3, 5]);
});
