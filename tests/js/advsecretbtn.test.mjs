// A button at every secret (switch secret_buttons; Chris, 2026-12-30: "there should be like a button. That way that the person
// knows that it's actually interactable"): it comes up, it works, it goes away, it never sticks; walking over a thing does nothing by itself.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as AR from "../../web/js/game/advareas.js";
import * as SB from "../../web/js/game/advsecretbtn.js";
import * as SBUI from "../../web/js/game/advsecretbtn-ui.js";
import * as LK from "../../web/js/game/advlocks.js";
import { SECRET_KINDS, SECRET_LINES } from "../../web/js/game/advsecrets.js";
import { SECRET2_KINDS, SECRET2_LINES } from "../../web/js/game/advsecrets2.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { ON, make, newStart } from "./helpers-advresume.mjs";

const DT = 1 / 30, me = (a) => a.inst.mine[a.inst.me], LINES = { ...SECRET_LINES, ...SECRET2_LINES, ...LK.LOCK_LINES };
const areas = [...AR.AREA_IDS, "market", "steps"].filter((x, i, l) => l.indexOf(x) === i);
const made = (area, seed, how = {}) => { const a = make(newStart(area, seed), { ...ON, ...how }).a; a.foes = []; a.points = -1e9; return a; };
const at = (a, p) => { Object.assign(me(a), { x: p.x, y: p.y + HIT_UP, vx: 0, vy: 0 }); AB.input(a, { goTo: null }); };
const step = (a, s) => { const ev = []; for (let t = 0; t < s; t += DT) { a.foes = a.foes.filter((f) => f.guard); ev.push(...AB.step(a, DT)); } return ev; };
const alone = (a, t) => { a.things = a.things.filter((o) => o === t || o.kind === "waystone" || o.id === t.chest); return a; };
/** `fn` at every secret with a button: each area made once a call, its other things put aside meanwhile. */
const each = (fn, seeds = [3, 8], where = areas) => { for (const area of where) for (const seed of seeds) { const a = made(area, seed), all = a.things; for (const t of all.filter((x) => x.secret && SB.BUTTON_KINDS.includes(x.kind))) { a.things = all.slice(); a.nearKeep = null; a.endAt = 0; a.phase = "explore"; a.over = false; fn(alone(a, t), t, area, seed); } } };

test("every secret there is has a button or keeps the one it had, and every button has its words", () => {
  const own = ["word_stones", "lantern_chain", "drum_ring"]; // (each a chest's button with its flashcard)
  for (const k of [...Object.keys(SECRET_KINDS), ...Object.keys(SECRET2_KINDS), ...Object.keys(LK.LOCK_KINDS)]) assert.ok(SB.BUTTON_KINDS.includes(k) || own.includes(k) || (SECRET_KINDS[k] || SECRET2_KINDS[k] || {}).passive, `${k} has no button`);
  assert.equal(PROTOTYPES.secret_buttons.released, true);
});

test("at every secret in every area: a button within a step of it, gone again further off, none at all with the switch off", () => {
  const seen = new Set();
  each((a, t, area, seed) => {
    const off = SB.offersOf(t, { ready: () => "near" }); if (!off.length) return;
    for (const o of off.slice(0, 5)) {
      at(a, o); const n = AB.nearThing(a); assert.ok(n && n.kind === "secret", `${area} ${seed} ${t.kind}: a button at ${o.key}`); assert.equal(n.cards, 0); assert.ok(SBUI.actText(n), n.act);
      if (n.info) assert.ok(SBUI.lookText({ say: n.info, what: t.kind }, LINES), `${t.kind}: what "Look closer" says`);
      seen.add(t.kind); assert.equal(AB.openSeal(a, n.thing).ok, false, "no cards of its own");
    }
    const far = a.things.length && { x: t.x + 400, y: t.y + 400 }; a.nearKeep = null; at(a, far); assert.ok(!(AB.nearThing(a) || {}).act || AB.nearThing(a).thing !== t.id, `${t.kind} sticks`);
  });
  assert.ok(seen.size >= 26, `${seen.size}: ${[...seen].join(" ")}`);
  const a = made("shore", 5, { secretButtons: false }); for (const t of a.things.filter((x) => x.secret)) { at(a, t); const n = AB.nearThing(a); assert.ok(!n || n.kind !== "secret"); }
});

test("walking over it does nothing; the button does it, and is gone after", () => {
  const did = new Set();
  each((a, t, area, seed) => {
    if (["gazer", "worn_ring", "plates", "dig_sign", "bud", "stair"].includes(t.kind) || (LK.LOCK_KINDS[t.kind] || t.kind === "feather_door") || t.guards && t.guards.length) return;
    const chain = !!t.marks, spots = chain ? t.marks : [t], was = JSON.stringify([t.open, t.marks && t.marks.map((m) => m.lit)]);
    for (const p of spots) { at(a, p); step(a, 0.4); }
    if (SB.offersOf(t).every((o) => o.info)) return;
    assert.equal(JSON.stringify([t.open, t.marks && t.marks.map((m) => m.lit)]), was, `${area} ${seed} ${t.kind}: only walked over`);
    for (const p of t.ordered ? [...spots].sort((x, y) => x.n - y.n) : spots) {
      const o = SB.offersOf(t).find((q) => (chain ? t.marks[q.mark] === p : !q.info)); at(a, o); const n = AB.nearThing(a); assert.ok(n && !n.info, `${t.kind}: ${JSON.stringify(n)}`);
      const ev = AB.pressSecret(a, n.key); assert.ok(ev.length || (chain && p.lit), `${t.kind}: it says or shows something`); const m = AB.nearThing(a); assert.ok(!m || m.key !== n.key, `${t.kind}: the same button is gone`);
    }
    step(a, 0.5); assert.ok(t.open || t.done, `${area} ${seed} ${t.kind}: done`); did.add(t.kind);
    const after = AB.nearThing(a); assert.ok(!after || after.kind !== "secret" || after.thing !== t.id || after.info === "heal", `${t.kind}: nothing left to press`);
  });
  assert.ok(did.size >= 14, `${did.size}: ${[...did].join(" ")}`);
});

test("things done in order: the wrong one says so and costs nothing, and the first look tells of the order", () => {
  let n = 0;
  each((a, t) => {
    if (!t.ordered) return; n++; const last = t.marks.find((m) => m.n === t.marks.length), o = SB.offersOf(t).find((q) => t.marks[q.mark] === last); at(a, o);
    const said = step(a, DT * 2); assert.ok(t.told || said.some((e) => e.kind === "secret-near"), t.kind); assert.match(LINES[t.kind].near, /order/, t.kind);
    const ev = AB.pressSecret(a, AB.nearThing(a).key); assert.ok(ev.some((e) => e.kind === "secret-wrong"), `${t.kind}: ${JSON.stringify(ev)}`); assert.equal(t.open, false);
  });
  assert.ok(n >= 5, `${n}`);
});

test("the sign: read by its button, dug by its button; a wrong patch costs nothing and tells the word", () => {
  let n = 0;
  each((a, t) => {
    if (t.kind !== "dig_sign") return; n++;
    at(a, t); let q = AB.nearThing(a); assert.equal(q.act, "read_sign"); assert.deepEqual(AB.pressSecret(a, q.key).map((e) => [e.kind, e.say]), [["secret-look", "dig"]]);
    const wrong = t.patches.findIndex((p, i) => i !== t.right); at(a, t.patches[wrong]); step(a, 3); assert.ok(!t.patches[wrong].dug, "standing still digs nothing");
    q = AB.nearThing(a); assert.equal(q.act, "dig_here"); const had = JSON.stringify([a.run.letters, a.run.cards]); const ev = AB.pressSecret(a, q.key); assert.ok(ev.some((e) => e.kind === "secret-sign" && e.wrong)); assert.equal(JSON.stringify([a.run.letters, a.run.cards]), had);
    at(a, t.patches[t.right]); AB.pressSecret(a, AB.nearThing(a).key); step(a, 0.5); assert.ok(t.found);
  }, [2, 3, 5, 8, 13, 21, 34, 55], ["shore"]);
  assert.ok(n >= 3, `${n}`);
});

test("the stair waits for the tide; guards come first; \"Look closer\" never does anything", () => {
  const kinds = new Set();
  each((a, t) => {
    const b = SB.offersOf(t, { ready: () => "near" }).filter((o) => o.info && o.act === "look"); if (!b.length) return;
    if (t.kind === "stair") { t.dry = false; } for (const o of b) { at(a, o); const n = AB.nearThing(a); if (!n || !n.info) continue; kinds.add(t.kind); const was = JSON.stringify(t); const ev = AB.pressSecret(a, n.key); assert.deepEqual(ev.map((e) => e.kind), ["secret-look"]); assert.equal(JSON.stringify(t), was, t.kind); }
  });
  for (const k of ["stair", "gazer", "worn_ring", "bud", "plates"]) assert.ok(kinds.has(k), `${k}: ${[...kinds].join(" ")}`);
});

test("the nearest thing has the button; an explanation never takes it from a chest", () => {
  let n = 0;
  each((a, t) => {
    const o = SB.offersOf(t, { ready: () => "near" })[0]; if (!o || t.kind === "rock_door") return; n++;
    const c = { id: 9001, kind: "satchel", x: o.x + 12, y: o.y, open: false }; a.things.push(c); at(a, { x: o.x + 4, y: o.y }); me(a).y = o.y + 2; const q = AB.nearThing(a);
    if (o.info) assert.equal(q.thing, 9001, t.kind); else assert.ok(q.thing === 9001 || q.kind === "secret");
    Object.assign(me(a), { x: c.x + 2, y: c.y }); assert.equal(AB.nearThing(a).thing, 9001, `${t.kind}: at the chest it is the chest's`);
  }, [5]);
  assert.ok(n > 12, `${n}`);
});

test("the door with two keyholes: in the dungeon's back wall, in a small tower of the fort's; solid; it says it is locked, what it needs and who has it; the key opens it", () => {
  for (const [area, tower] of [["dungeon", false], ["fort", true]]) for (let seed = 1; seed <= 12; seed++) {
    const a = made(area, seed), t = a.things.find((x) => x.kind === "two_lock_door"), T = 16; assert.ok(t, `${area} ${seed}`);
    assert.ok(t.wall, `${area} ${seed}`); assert.equal(!!t.tower, tower); // (never free on open ground)
    for (let ty = -4; ty < 0; ty++) for (const tx of [-2, 1]) assert.match(a.map.tiles[(t.y / T + ty) * a.map.cols + t.x / T + tx], /wall/, `${area} ${seed}: wall behind all of it`);
    for (const dx of [-28, -10, 10, 28]) assert.ok(!a.ground.canStand(a.map, t.x + dx, t.y - 8, { type: "stone", species: null }), `${area} ${seed}: one walks through it at ${dx}`);
    alone(a, t);
    for (const p of [{ x: t.x, y: t.y + 24 }, { x: t.x - 20, y: t.y + 30 }]) { a.nearKeep = null; at(a, p); const n = AB.nearThing(a); assert.ok(n && n.act === "locked", `${area} ${seed} ${JSON.stringify(n)}`); assert.equal(SBUI.actText(n), "Locked: needs the double key"); assert.deepEqual(AB.pressSecret(a, n.key).map((e) => e.kind), ["secret-look"]); assert.equal(SBUI.lookText({ say: "near", what: t.kind }, LINES), "The snake with two heads has it."); assert.ok(!t.open); }
    a.run.beaten = { ...(a.run.beaten || {}), amphisbaena: 1 }; assert.ok(LK.holdsKey(a.run, "double_key"));
    a.nearKeep = null; at(a, { x: t.x, y: t.y + 24 }); const n = AB.nearThing(a); assert.equal(SBUI.actText(n), "Open"); AB.pressSecret(a, n.key); step(a, 0.2); assert.ok(t.open);
  }
});
test("the button is drawn anew for the next thing at the same secret, and steps aside while its line is read", async () => {
  const { readFileSync } = await import("node:fs"); const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), key = src.split("\n").find((l) => l.includes("const key = `${lost}|${hunt}|"));
  assert.ok(key.includes("by.key") && key.includes("secretUp.said")); // (from the sign to a patch it went on saying "Read the sign", and its line never showed)
});
