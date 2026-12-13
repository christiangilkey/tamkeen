// Auto mode shows whom you aim at, and a tap on another foe switches to it (prototype adventure_target, the owner,
// 2026-12-12): advbattle.js input `focus`, engage, the view's `target`/`picked`; livebattle-ui.js foeAt sends the tap;
// adventure-draw.js aimRing draws the ring. Also the Battle sheet's one way in (prototype adventure_one_start).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");

/** Willow falls with two foes only: A beside the creature, B 380 px off (past ENGAGE, inside PICK_KEEP). */
function setup(target) {
  const seed = 5;
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: true, target });
  a.popUntil = 1e9;
  const m = LB.current(a.inst, "me");
  const [fa, fb] = a.foes.filter((f) => !f.fly && !f.hidden).slice(0, 2);
  a.foes = [fa, fb];
  Object.assign(m, { vx: 0, vy: 0 });
  Object.assign(fa, { x: m.x + 40, y: m.y, state: "idle", nextAt: 1e9 });
  Object.assign(fb, { x: m.x + 380, y: m.y, state: "idle", nextAt: 1e9 });
  return { a, m, fa, fb };
}
const run = (a, m, s) => { for (let t = 0; t < s; t += 1 / 30) { AB.step(a, 1 / 30); m.hp = m.max; } };
const view = (a) => AB.view ? AB.view(a) : null;

test("the view says whom the attacks go at, and whether the ring shows", () => {
  const { a, m, fa } = setup(true);
  run(a, m, 0.2);
  assert.equal(a.engaged, fa.id, "the nearest foe, as before");
  const v = view(a);
  if (v) { assert.equal(v.adv.engaged, fa.id); assert.equal(v.adv.target, true); }
  const off = setup(false);
  run(off.a, off.m, 0.2);
  const v2 = view(off.a);
  if (v2) assert.equal(v2.adv.target, false, "no ring without the prototype");
});

test("a tap on another foe switches the aim to it, and the creature walks over and keeps to it", () => {
  const { a, m, fa, fb } = setup(true);
  run(a, m, 0.2);
  const d0 = Math.hypot(fb.x - m.x, fb.y - m.y);
  AB.input(a, { goTo: { x: fb.x, y: fb.y - 10 }, focus: fb.id });
  run(a, m, 0.1);
  assert.equal(a.engaged, fb.id, "switched at once");
  assert.equal(a.picked, fb.id);
  run(a, m, 2);
  assert.equal(a.engaged, fb.id, "kept, though the other foe is nearer at first");
  assert.ok(Math.hypot(fb.x - m.x, fb.y - m.y) < d0 - 100, "walked over to it");
  assert.notEqual(fa.id, fb.id);
});

test("walking elsewhere, or the tapped foe gone, lets it go", () => {
  const { a, m, fb } = setup(true);
  AB.input(a, { goTo: { x: fb.x, y: fb.y }, focus: fb.id });
  run(a, m, 0.1);
  AB.input(a, { goTo: { x: m.x - 60, y: m.y } }); // (a tap on the ground)
  assert.equal(a.picked, null);
  AB.input(a, { goTo: { x: fb.x, y: fb.y }, focus: fb.id });
  AB.input(a, { move: { x: -1, y: 0 } }); // (the keys or the stick)
  assert.equal(a.picked, null);
  AB.input(a, { move: { x: 0, y: 0 } }); // (keys let go: not walking)
  AB.input(a, { goTo: { x: fb.x, y: fb.y }, focus: fb.id });
  fb.leave = 1;
  run(a, m, 0.1);
  assert.equal(a.picked, null, "gone: back to the nearest");
});

test("without the prototype a tap on a foe is only a walk", () => {
  const { a, m, fa, fb } = setup(false);
  run(a, m, 0.2);
  AB.input(a, { goTo: { x: fb.x, y: fb.y }, focus: fb.id });
  run(a, m, 0.1);
  assert.equal(a.picked, null);
  assert.equal(a.engaged, fa.id);
});

test("the UI sends a tapped foe in auto aim only, and draws the ring under the one aimed at", () => {
  const ui = src("game/livebattle-ui.js");
  assert.ok(/if \(!adv \|\| !adv\.target \|\| aimsByHand\(\)\) return null;/.test(ui));
  assert.ok(/E\.input\(b, \{ goTo: clampWorld\(toWorld\(e\)\), focus: tapped \}\)/.test(ui));
  assert.ok(/if \(pointer && !pointer\.focus && \(!b\.quiz \|\| WALK\)/.test(ui), "a finger held on a tapped foe doesn't steer off it");
  const draw = src("game/adventure-draw.js");
  assert.ok(/if \(f\.engaged && !f\.leaving && v && v\.adv && v\.adv\.target\) aimRing\(x, y, 36\);/.test(draw), "under a guardian too");
  assert.ok(/target: feature\("adventure_target"\)/.test(src("game/adventure-ui.js")));
  assert.equal(PROTOTYPES.adventure_target.released, false);
});

test("the Battle sheet's Adventure block: New run only, no Walk to the gate, with adventure_one_start", () => {
  const ui = src("game/battle-ui.js");
  const block = ui.slice(ui.indexOf("function adventureBlock"), ui.indexOf("function wildBattle"));
  assert.ok(/if \(!feature\("adventure_one_start"\)\) \{\n    const gate = tile\(\{ pic: "", name: "Walk to the gate"/.test(block));
  assert.ok(/name: "New run"/.test(block) && /name: "Item book"/.test(block) && /name: "Carry on"/.test(block));
  assert.equal(PROTOTYPES.adventure_one_start.released, false);
});
