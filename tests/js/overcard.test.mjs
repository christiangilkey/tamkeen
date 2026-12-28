// The card over a creature's head in the creature's own pixels (web/js/game/overcard.js; the owner, 2026-12-28: "it shoots up
// magical and then burns up, then commences an attack"; "the thing that shoots at the enemy from it ... doesn't need to be there").
// Until the artist's pictures of every element are in, today's card stays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OVER, calmAt, drawOver, hasEvery, hasOver, lastsMs, newOvers, onGrid, overAt, overName } from "../../web/js/game/overcard.js";
import { SHOW, clearSpot, newCardShow } from "../../web/js/game/papyruscard.js";
import { GLOW } from "../../web/js/game/cardart.js";
import { SHEET } from "../../web/js/game/cardsheet.js";

const LIVE = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
const STAGES = ["up", "hover", "burn", "back"], OF = [...Object.keys(GLOW), "plain"];
const ART = Object.fromEntries(OF.flatMap((e) => STAGES.map((s) => [overName(s, e), [0, 0, 61 * OVER[s].n, 62]])));
/** A canvas that says where, how large and what was painted. */
function easel() {
  const seen = [], stack = [];
  let m = { x: 0, y: 0, k: 1, kx: 1, a: 1 };
  const ctx = { get globalAlpha() { return m.a; }, set globalAlpha(v) { m.a = v; }, save() { stack.push({ ...m }); }, restore() { m = stack.pop(); }, translate(x, y) { m.x += x * m.kx; m.y += y * m.k; }, scale(x, y) { m.kx *= x; m.k *= y; }, drawImage() { seen.push({ name: "drawn" }); }, fillRect() { seen.push({ name: "drawn" }); }, set fillStyle(c) {} };
  return { ctx, seen, paint: (c, name, element, i, w) => { seen.push({ name, element, i, w, x: m.x, y: m.y, k: m.k, left: m.kx < 0, alpha: m.a }); return true; } };
}

test("a card stays as it was until the artist's four strips of its element are in the sheet", () => {
  assert.equal(hasOver("ember", {}), false); assert.equal(hasEvery({}), false);
  assert.deepEqual(["ember", ""].map((e) => hasOver(e, { ...ART, over_back_plain: undefined })), [true, false]); assert.equal(hasEvery({ ...ART, over_back_plain: undefined }), false);
  assert.equal(hasEvery(ART), true);
  for (const e of OF) assert.ok([0, 4].includes(STAGES.filter((s) => SHEET[overName(s, e)]).length), `never only some of ${e}`);
  assert.equal(overName("up", ""), "over_up_plain"); assert.equal(overName("burn", "tide"), "over_burn_tide");
  for (const e of OF) if (hasOver(e)) for (const s of STAGES) { const [, , w, h] = SHEET[overName(s, e)]; assert.equal(w % OVER[s].n, 0, `${s} ${e}`); assert.ok(h >= OVER.h + OVER.low); }
  assert.match(LIVE, /const OTHERS = feature\("papyrus_cards"\) && hasEvery\(\) \?/);
  assert.match(LIVE, /cardSize = \(fine\) => \(fine \? BODY\(\) : artPx\(/, "then in the creature's own size");
});

test("it shoots up, hovers round and round, burns up, or it sinks back; one frame after the other", () => {
  const all = (c, from, ms) => { const l = []; for (let t = from; t < from + ms; t += 5) { const s = overAt(c, t); l.push(s && `${s.stage}${s.i}`); } return [...new Set(l)]; };
  assert.deepEqual(all({ at: 100 }, 100, lastsMs("up") + lastsMs("hover")), ["up0", "up1", "up2", "up3", "hover0", "hover1", "hover2", "hover3", "hover4", "hover5"]);
  assert.equal(overAt({ at: 100 }, 100 + lastsMs("up") + lastsMs("hover")).i, 0, "and again");
  assert.deepEqual(all({ at: 0, lit: 1000 }, 1000, 2000), [...Array.from({ length: 8 }, (_, i) => `burn${i}`), null]);
  assert.deepEqual(all({ at: 0, back: 1000 }, 1000, 1000), ["back0", "back1", "back2", "back3", null]);
  assert.ok(lastsMs("back") <= SHOW.back, "gone by the time the hand is back");
});

test("the fight isn't slowed: the attack begins when it did, as the last of the card burns up, and nothing flies from it", async () => {
  const over = SHOW.shrink + lastsMs("burn") - SHOW.wait;
  assert.ok(SHOW.wait <= 500 && over > -40 && over <= 2 * OVER.burn.ms, "its last two frames at the most lie over the attack");
  for (const f of ["papyruscard", "overcard", "cardjoin"]) assert.doesNotMatch(readFileSync(new URL(`../../web/js/game/${f}.js`, import.meta.url), "utf8"), /embersAt|sparksAt|EMBERS|over_embers|\btarget\(/, f);
  let now = 1000; const due = [], e = easel(), at = { x: 100, top: 60, mid: 78, foot: 100 }, view = { x: 0, y: 0, w: 220, h: 160 };
  const show = newCardShow({ quiz: () => ({ move: "m" }), element: () => "tide", button: () => null, screenOf: () => null, worldOf: () => null, calm: () => false, over: () => true, paint: e.paint, sheet: ART, sizeNow: () => 1,
    clock: () => now, later: (fn, ms) => due.push({ at: now + ms, fn }) });
  const go = async (ms) => { const end = now + ms; for (;;) { await new Promise((r) => setImmediate(r)); const n = due.filter((d) => d.at <= end).sort((a, b) => a.at - b.at)[0]; if (!n) break; due.splice(due.indexOf(n), 1); now = n.at; n.fn(); } now = end; await new Promise((r) => setImmediate(r)); };
  const look = () => { e.seen.length = 0; show.draw(e.ctx, at, view); return e.seen.map((s) => s.name).join(); };
  const card = { classList: { add() {}, remove() {} } };
  show.open(); show.in(card);
  assert.equal(look(), "over_up_tide"); await go(400); assert.equal(look(), "over_hover_tide");
  assert.deepEqual([e.seen[0].x, e.seen[0].k], [100, 1]);
  show.turn(); await go(1500);
  const m = show.mark(); let off = 0; m.done.then(() => { off = now; });
  const marked = now;
  await go(SHOW.shrink + 5); assert.equal(look(), "over_burn_tide");
  await go(SHOW.wait - SHOW.shrink); assert.equal(off - marked, SHOW.wait, "the attack goes off exactly when it did");
  m.over(); show.end(); await go(2 * OVER.burn.ms); assert.equal(look(), "", "burnt up where it was");
  await go(400); assert.equal(look(), ""); assert.equal(show.on(), false);
  show.open(); show.in(card); await go(400); const gone = show.back(); await go(60); assert.equal(look(), "over_back_tide"); await go(400); await gone; show.end(); assert.equal(look(), "");
  show.close();
});

test("on the creature's own grid of pixels, whatever its size, and it burns where it is", () => {
  for (const k of [1, 2 / 3, 0.75]) { const p = onGrid(103.4, 57.7, 100.2, 99.8, k); for (const [v, c] of [[p.x, 100], [p.y, 100]]) assert.ok(Math.abs((v - c) / k - Math.round((v - c) / k)) < 1e-9); }
  const e = easel(), at = { x: 100, y: 60 };
  for (let t = 0; t < lastsMs("burn"); t += 10) drawOver(e.ctx, { at: 0, lit: 1000 }, 1000 + t, { at, k: 1, element: "ember", paint: e.paint, sheet: ART });
  assert.ok(e.seen.length > 20 && e.seen.every((s) => s.x === 100 && s.y === 60));
});

test("less movement: it appears and fades where it stands", () => {
  assert.equal(calmAt({ at: 0 }, 75).alpha, 0.5); assert.equal(calmAt({ at: 0 }, 5000).alpha, 1);
  assert.equal(calmAt({ at: 0, lit: 1000 }, 1000 + OVER.fade), null); assert.equal(calmAt({ at: 0, back: 1000 }, 1000 + OVER.fade), null);
  const e = easel();
  for (const [c, t] of [[{ at: 0 }, 20], [{ at: 0 }, 900], [{ at: 0, lit: 1000 }, 1050]]) drawOver(e.ctx, c, t, { at: { x: 50, y: 50 }, k: 1, element: "", calm: true, paint: e.paint, sheet: ART });
  assert.deepEqual(e.seen.map((s) => [s.name, s.i, s.x, s.y]), Array(3).fill(["over_hover_plain", 0, 50, 50]));
});

test("never cut off at the picture's edge, under the small map, or over a health bar", () => {
  const view = { x: 0, y: 0, w: 220, h: 160 }, w = 15, h = 19, map = { x: 150, y: 2, w: 68, h: 46 };
  const clear = (x, foot, off, last) => { const s = clearSpot(x, foot, w, h, view, off, last), cx = Math.max(w / 2, Math.min(view.w - w / 2, x + s.dx)), b = { l: cx - w / 2, r: cx + w / 2, t: foot + s.dy - h, b: foot + s.dy }; for (const o of off) assert.ok(b.r <= o.x || b.l >= o.x + o.w || b.b <= o.y || b.t >= o.y + o.h, JSON.stringify([x, b, o])); assert.ok(b.t >= 0 && b.b <= view.h && b.l >= 0 && b.r <= view.w, JSON.stringify(b)); return s; };
  for (const x of [8, 60, 140, 160, 185, 212]) for (const top of [-6, 4, 14, 40, 90]) {
    const foot = Math.max(h + 2, top - 3), body = { x: x - 12, y: top, w: 24, h: 34 }, bar = { x: x + 10, y: top + 6, w: 48, h: 14 };
    const s = clear(x, foot, [body, map, bar]);
    assert.deepEqual(clear(x, foot, [body, map, bar], s), s, "and there it stays");
  }
  assert.match(LIVE, /const m = !mini\.hidden && mini\.offsetWidth \? mini\.getBoundingClientRect\(\)/);
});

test("a team's others and both sides of a match: each creature's own card, up as its question opens, burning into its attack", () => {
  let now = 0; const e = easel(), o = newOvers({ clock: () => now, paint: e.paint, sheet: ART });
  const who = (id, x, open, acts = false) => ({ id, open, acts, element: "grove", me: { x, y: 100 }, place: () => ({ x, y: 60 }) });
  const at = (t, list) => { now = t; e.seen.length = 0; o.draw(e.ctx, list, 1); return e.seen.map((s) => `${s.name}@${Math.round(s.x)}`); };
  assert.deepEqual(at(0, [who("a", 40, true), who("b", 90, false)]), ["over_up_grove@40"]);
  assert.deepEqual(at(500, [who("a", 40, true), who("b", 90, true)]), ["over_hover_grove@40", "over_up_grove@90"]);
  assert.deepEqual(at(900, [who("a", 40, false, true), who("b", 90, false)]), ["over_burn_grove@40", "over_back_grove@90"]);
  assert.deepEqual(at(2000, [who("a", 40, false), who("b", 90, false)]), []); assert.equal(o.on(), false);
  at(3000, [who("a", 40, true)]); assert.deepEqual(at(3010, []), []); assert.equal(o.on(), false, "one that has fainted takes its card along");
});

test("it stands over the topmost pixels of the creature's head, not over the middle of its body", () => {
  const e = easel(), at = { x: 100, head: 109, top: 90, mid: 108, foot: 130 }, view = { x: 0, y: 0, w: 260, h: 200 };
  const show = newCardShow({ quiz: () => ({ move: "m" }), element: () => "ember", button: () => null, screenOf: () => null, worldOf: () => null, calm: () => false, over: () => true, paint: e.paint, sheet: ART, sizeNow: () => 1 });
  show.open(); show.in({ classList: { add() {}, remove() {} } }); show.draw(e.ctx, at, view);
  assert.deepEqual([e.seen[0].x, e.seen[0].y], [109, 90 - OVER.gap]); show.close();
  assert.match(LIVE, /head: v\.me\.x \+ head\.on \* k \* \(v\.me\.face < 0 \? -1 : 1\)/);
});
