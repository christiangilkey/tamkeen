// The drawn attacks of the creatures drawn afresh (web/js/game/drawnattack.js): when each frame shows, the strike on the
// battle's own moment, nobody jumping sideways as one starts, and nothing at all while the new looks are off.
import "./fixtures/before-new-year.mjs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { MiniCanvas, install } from "./minicanvas.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { setPrototype } = await import("../../web/js/prototype.js");
const { BEASTS, MOVES } = await import("../../web/js/game/data.js");
const { NEW_LOOKS } = await import("../../web/js/game/beasts_new.js");
const { FRAME, composeCreature, drawLiving, strideWatch } = await import("../../web/js/game/render.js");
const { RELEASE_S, attackDrawer, attackFrame, strikeFrame } = await import("../../web/js/game/drawnattack.js");
install();
beforeEach(() => kept.clear());

const LOOKS = Object.entries(NEW_LOOKS).flatMap(([id, n]) => [["m", id, n], ["s", id, n.young]]).filter(([, , l]) => l && l.anims.attack);
const lookOf = (size, id) => ({ beast: id, size, stage: size === "s" ? "hatchling" : "juvenile", tint: null, equipped: {} });
const hitMove = MOVES.find((m) => m.kind === "attack").id, otherMove = MOVES.find((m) => m.kind !== "attack").id;
const still = { act: null, moving: false };

test("each drawn attack plays once: a wind-up, one frame held as the blow, and back", () => {
  assert.ok(LOOKS.length >= 1);
  for (const [size, id, l] of LOOKS) {
    const a = l.anims.attack, k = strikeFrame(a), who = `${id} ${size}`;
    assert.equal(a.once, true, who);
    assert.ok(k >= 2 && k < a.frames - 1, who);
    assert.ok(a.ms.filter((v) => v === a.ms[k]).length === 1, who);
    const seen = [];
    for (let t = 0; t < 2; t += 1 / 60) { const f = attackFrame(a, { t0: 0, strike: 0.6 }, t); if (f !== seen.at(-1)) seen.push(f); }
    assert.deepEqual(seen, [...Array(a.frames).keys(), -1], `${who}: every frame, in order`);
    assert.equal(attackFrame(a, { t0: 0, strike: 0.6 }, 0.599), k - 1);
    assert.equal(attackFrame(a, { t0: 0, strike: 0.6 }, 0.6), k, `${who}: the blow on its moment`);
    assert.equal(attackFrame(a, { t0: 0, strike: RELEASE_S }, RELEASE_S), k);
  }
});

test("the blow waits for the battle: a bolt at once, a warning run out, a gathering done, a rush over", () => {
  setPrototype(true);
  const [size, id, l] = LOOKS[0], look = lookOf(size, id), k = strikeFrame(l.anims.attack);
  let now = 5;
  const D = attackDrawer({ time: () => now }), at = (t, c = still) => { now = 5 + t; const p = D.pose("me", look, c); return p && p.frame; };
  const go = (...evs) => { now = 5; for (const e of evs) D.on({ side: "me", move: hitMove, ...e }); };
  go({ kind: "attack" }, { kind: "projectile" });
  assert.ok(at(0) < k); assert.equal(at(RELEASE_S + 0.001), k); assert.equal(at(3), null, "then it stands again"); assert.equal(at(3), null);
  go({ kind: "attack" }, { kind: "cone", warn: 0.7 });
  assert.equal(at(0.69), k - 1); assert.equal(at(0.701), k);
  go({ kind: "attack" }, { kind: "charge", total: 1.2 });
  assert.equal(at(1.1), k - 1); now = 5.9; D.on({ kind: "projectile", side: "me", move: hitMove }); assert.equal(at(0.9), k, "let go early: the blow then");
  go({ kind: "attack" }, { kind: "dash" });
  const rush = { ...still, moving: true, dashing: true };
  assert.equal(at(0.2, rush), k); assert.equal(at(0.9, rush), k); assert.equal(at(1), k); assert.equal(at(0.91 + l.anims.attack.ms[k] / 1000), k + 1);
  assert.equal(at(1.25, { ...still, moving: true }), null, "it walks on once the blow is done");
});

test("hit, in the air, underground, another creature in or only a guard: no attack picture", () => {
  setPrototype(true);
  const [size, id] = LOOKS[0], look = lookOf(size, id);
  for (const c of [{ act: { kind: "hurt", t: 0 } }, { air: { t: 0.2 } }, { under: true }, { thrown: { t: 0 } }, { fainted: true }]) {
    const D = attackDrawer({ time: () => 1 });
    D.on({ kind: "attack", side: "foe", move: hitMove });
    assert.equal(D.pose("foe", look, { ...still, ...c }), null);
    assert.equal(D.pose("foe", look, still), null, "and it doesn't come back");
  }
  const D = attackDrawer({ time: () => 1 });
  D.on({ kind: "attack", side: "me", move: otherMove });
  assert.equal(D.pose("me", look, still), null);
  D.on({ kind: "attack", side: "me", move: hitMove });
  assert.ok(D.pose("me", look, still, 0));
  assert.equal(D.pose("me", look, still, 0, { turn: 1.2, flip: 1 }), null, "head over heels: its everyday picture");
  assert.equal(D.pose("me", look, still, 1), null, "the next creature is out");
});

test("off: nobody has one", () => {
  const D = attackDrawer({ time: () => 1 });
  for (const b of BEASTS) for (const size of ["m", "s"]) { D.on({ kind: "attack", side: "me", move: hitMove }); assert.equal(D.pose("me", lookOf(size, b.id), still), null); }
});

test("nobody jumps as an attack starts: its first frame is the standing one, on the same spot, however wide the blow", async () => {
  setPrototype(true);
  for (const [size, id, l] of LOOKS) {
    const drawn = async (anim, frame = 0) => { const f = await composeCreature(lookOf(size, id), { anim, frame }), c = new MiniCanvas(120, FRAME), g = c.getContext(); g.translate(60, FRAME); drawLiving(g, f, lookOf(size, id), 0); return [f, c.data]; };
    const [, stand] = await drawn("idle"), [first, start] = await drawn("attack");
    let off = 0, all = 0;
    for (let i = 0; i < stand.length; i += 4) { if (stand[i + 3] || start[i + 3]) all++; if (stand[i + 3] !== start[i + 3] || (stand[i + 3] && (stand[i] !== start[i] || stand[i + 1] !== start[i + 1] || stand[i + 2] !== start[i + 2]))) off++; }
    assert.ok(off / all < 0.02, `${id} ${size}: ${off} of ${all} pixels differ`);
    assert.equal(first.height, FRAME);
    assert.equal(first.width % 2, 0);
    for (let k = 0; k < l.anims.attack.frames; k++) { // and nothing of a blow is cut off at the frame's edge
      const [f] = await drawn("attack", k);
      for (let y = 0; y < FRAME; y++) for (const x of [0, f.width - 1]) assert.equal(f.data[(y * f.width + x) * 4 + 3], 0, `${id} ${size} frame ${k}`);
      for (let x = 0; x < f.width; x++) assert.equal(f.data[x * 4 + 3], 0, `${id} ${size} frame ${k}: its top`);
    }
  }
});

test("one that strikes with the thing it was drawn with puts away what it was given to hold, for the blow only", async () => {
  setPrototype(true);
  const own = LOOKS.filter(([, , l]) => l.anims.attack.own);
  assert.deepEqual(own.map(([size, id]) => `${id} ${size}`), ["fluffball m", "fluffball s"]);
  for (const [size, id] of own) {
    const given = { ...lookOf(size, id), equipped: { held: "held/wooden_sword" } };
    const same = async (pose) => Buffer.compare(Buffer.from((await composeCreature(lookOf(size, id), pose)).data), Buffer.from((await composeCreature(given, pose)).data)) === 0;
    assert.equal(await same({ anim: "attack", frame: 4 }), true);
    assert.equal(await same({ anim: "idle", frame: 0 }), false);
  }
});

test("asked for less motion: no spark is shown and no leap leaves the ground, the blow still plays", () => {
  setPrototype(true);
  for (const [size, id, l] of LOOKS) {
    const a = l.anims.attack, look = lookOf(size, id);
    let now = 1;
    const D = attackDrawer({ time: () => now, calm: () => true });
    D.on({ kind: "attack", side: "me", move: hitMove });
    D.on({ kind: "charge", side: "me", move: hitMove, total: 0.7 });
    const seen = new Set();
    for (; now < 3; now += 1 / 60) { const p = D.pose("me", look, still); if (!p) break; seen.add(p.frame); assert.equal(p.down || 0, a.up ? a.up[p.frame] : 0); }
    if (a.calm) assert.deepEqual([...seen].sort(), [...new Set(a.calm)].sort(), id); else assert.equal(seen.size, a.frames);
  }
  assert.ok(LOOKS.filter(([, id]) => id === "firefly").every(([, , l]) => !l.anims.attack.calm.includes(4) && !l.anims.attack.calm.includes(5)));
  assert.ok(NEW_LOOKS.fawn.anims.attack.up[4] >= 10, "Kasturi leaps");
});

test("Cuelebre uncoils as it sets off and coils up as it stops, turning round halfway without a jump; nobody else does", () => {
  setPrototype(true);
  for (const size of ["m", "s"]) {
    const look = lookOf(size, "dragon_whelp"), w = strideWatch(), all = [];
    const step = (moving, now) => { const p = w("me", look, moving, now, () => true); const f = p ? p.frame : moving ? "walk" : "stand"; if (f !== all.at(-1)) all.push(f); return f; };
    let t = 1000;
    const run = (moving, ms) => { for (const end = t + ms; t < end; t += 16) step(moving, t); };
    run(false, 100); run(true, 400); run(false, 400);
    assert.deepEqual(all, ["stand", 0, 1, 2, "walk", 2, 1, 0, "stand"]);
    all.length = 0; run(true, 130); run(false, 90); run(true, 400); run(null, 50); run(false, 50);
    assert.deepEqual(all, [0, 1, 0, 1, 2, "walk", "stand"], "back from the frame it is at; after a blow it stands coiled");
    const v = strideWatch();
    assert.equal(v("me", look, false, 0, () => null), null);
    assert.equal(v("me", look, true, 16, () => null), null, "its pictures not there yet: it just walks");
  }
  const w = strideWatch();
  assert.equal(w("me", lookOf("m", "cat"), false, 0, () => true), null);
  assert.equal(w("me", lookOf("m", "cat"), true, 16, () => true), null);
  kept.clear();
  assert.equal(w("me", lookOf("m", "dragon_whelp"), true, 32, () => { throw new Error("asked"); }), null, "off: nothing");
});
