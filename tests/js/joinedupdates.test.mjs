// The app updates of 2026-12-25 where they meet (prototypes adv_resume, cancel_card, adv_jump's walks, notes_mic,
// game_popups): a run left with a card up or on its way to a jump, and one Escape or back for one thing, the topmost first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AB, ON, make, newStart, leaveAndBack, dump, differ } from "./helpers-advresume.mjs";
import * as LB from "../../web/js/game/livebattle.js";
import { moveById } from "../../web/js/game/data.js";
import { otherSound, stopTyping, takeMic, voiceTyping } from "../../web/js/micturn.js";

const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");
const me = (a) => a.inst.mine[a.inst.me];
const jumps = (a) => (a.inst.ctl.me.path || []).filter((p) => p.jump);
const calm = (a) => { for (const f of a.foes) f.nextAt = 1e9; a.points = 0; };
const CARDS = { ...ON, finish: false, cardMoments: false, combos: false }; // (every attack asks a card, as for everyone today)

/** An area whose creature has just been sent somewhere it jumps on the way to. */
function onAJump(start) {
  const w = make(start, ON), a = w.a;
  for (let k = 0; k < 40; k++) { calm(a); AB.step(a, 1 / 30); }
  for (const f of a.foes) { f.x = 24; f.y = 24; }
  for (let r = 40; r < 320; r += 20) for (let g = 0; g < 16; g++) {
    const to = { x: me(a).x + Math.cos(g * Math.PI / 8) * r, y: me(a).y + Math.sin(g * Math.PI / 8) * r };
    AB.input(a, { goTo: to });
    if (jumps(a).length) return { w, to };
    AB.input(a, { move: null, goTo: null });
  }
  return null;
}
const found = () => { for (let seed = 1; seed < 30; seed++) { const start = newStart("willow", seed * 7919), on = onAJump(start); if (on) return { start, ...on }; } throw new Error("no walk with a jump found"); };

test("left before a planned jump, or in the middle of it: back on the ground, standing still, and the same tap goes there again", () => {
  for (const inAir of [false, true]) {
    const { start, w, to } = found(), a = w.a;
    if (inAir) for (let k = 0; k < 900 && !a.jump; k++) { calm(a); AB.step(a, 1 / 30); }
    assert.equal(!!a.jump, inAir);
    const from = inAir ? { ...a.jump.home } : { x: me(a).x, y: me(a).y };
    const b = leaveAndBack(w, start, ON).a, m = me(b);
    assert.equal(b.jump, null);
    assert.equal(b.hop, null);
    assert.ok(!b.inst.ctl.me.dest && !b.inst.ctl.me.path, "the walk is over");
    assert.ok(Math.hypot(m.x - from.x, m.y - from.y) < 1, "where it stood, or the ground the jump left");
    for (let k = 0; k < 15; k++) { calm(b); AB.step(b, 1 / 30); }
    assert.equal(b.jump, null, "nothing jumps by itself");
    AB.input(b, { goTo: to });
    assert.ok(jumps(b).length > 0, "the way with its jump is found again");
    let left = false;
    for (let k = 0; k < 900 && !left; k++) { calm(b); left = AB.step(b, 1 / 30).some((e) => e.kind === "jump"); }
    assert.ok(left, "and it jumps");
  }
});

/** An area with the first attack's card up. */
function cardUp(how = CARDS) {
  const start = newStart("willow", 7919 * 4), w = make(start, how), a = w.a;
  a.cancelCards = true;
  for (let k = 0; k < 40; k++) { calm(a); AB.step(a, 1 / 30); }
  const m = me(a), f = a.foes.find((x) => !x.guardian && !x.fly && !x.hidden);
  Object.assign(f, { x: m.x + 40, y: m.y, hp: 500, max: 500, state: "chase", path: null });
  a.engaged = f.id;
  const id = m.moves.find((x) => moveById(x).kind === "attack");
  for (let k = 0; k < 60 && !a.inst.quiz; k++) { calm(a); AB.input(a, { attack: id }); AB.step(a, 1 / 30); }
  assert.ok(a.inst.quiz && a.inst.quiz.card, "a card is up");
  return { start, w, how, id };
}

test("left while an attack's card with Cancel is up: no card, no attack, nothing counted, and the next attack asks again", () => {
  const { start, w, how, id } = cardUp(), a = w.a, cards = a.run.cards;
  const b = leaveAndBack(w, start, how).a;
  b.cancelCards = true;
  assert.ok(!b.inst.quiz, "no card waits");
  assert.equal(b.run.cards, cards);
  assert.ok(!(me(b).cd && me(b).cd[id] > 0), "the attack isn't used up");
  assert.deepEqual(AB.cardCancel(b), [], "nothing left to cancel");
  for (let k = 0; k < 60 && !b.inst.quiz; k++) { calm(b); AB.input(b, { attack: id }); AB.step(b, 1 / 30); }
  assert.ok(b.inst.quiz && b.inst.quiz.card, "and it works as before");
});

test("cancelled and left at once: the second without a card goes on where it was, and no foe or health differs", () => {
  const { start, w, how } = cardUp(), a = w.a;
  assert.equal(AB.cardCancel(a).length, 1);
  const wait = a.inst.cardWait - a.inst.time;
  assert.ok(wait > 0.5 && wait <= LB.CANCEL_WAIT_S);
  const b = leaveAndBack(w, start, how).a;
  assert.ok(Math.abs(b.inst.cardWait - b.inst.time - wait) < 0.01);
  assert.deepEqual(differ(dump(a, ["max", "atk", "def", "spd", "keepCards", "telling", "kept", "cues", "nearKeep", "trail", "look", "at", "tide", "holds"]), dump(b, ["max", "atk", "def", "spd", "keepCards", "telling", "kept", "cues", "nearKeep", "trail", "look", "at", "tide", "holds"])), []);
});

test("Escape or back ends the listening first, unless a popup lies over the box that listens; and it is spent on that", () => {
  const mic = {}, within = { contains: (x) => x === mic }, over = { contains: () => false };
  const log = [];
  assert.equal(stopTyping(), false, "nobody listens: the press is for something else");
  const free = takeMic(() => log.push("stopped"), mic);
  assert.equal(stopTyping(over), false, "a popup over it closes first");
  assert.equal(voiceTyping(), true);
  assert.equal(stopTyping(within), true, "the popup it is in (Add words) waits its turn");
  assert.deepEqual(log, ["stopped"]);
  assert.equal(stopTyping(), false, "the next press is for what is under it, though its last word is still coming");
  otherSound();
  assert.deepEqual(log, ["stopped"], "stopped once");
  free();
  const again = takeMic(() => log.push("two"), mic);
  free(); // (the first one's late goodbye doesn't end the second)
  assert.equal(stopTyping(null), true);
  again();
});

test("one press, one thing: who hears Escape and back first", () => {
  const pad = src("gamepad.js"), top = pad.slice(pad.indexOf("export function closeTopBox"), pad.indexOf("function back()"));
  const order = ["stopTyping(box)", "closeBox(box)", ".rv-settings:not([hidden])", "cancel.click()", ".lb-exit"].map((s) => top.indexOf(s));
  assert.ok(order.every((n, i) => n > 0 && (!i || n > order[i - 1])), order.join());
  const mic = src("components/notesmic.js");
  assert.match(mic, /stopTyping\(topBox\(\)\)\)\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); \}/);
  assert.match(mic, /window\.addEventListener\("keydown", esc, true\);[\s\S]*window\.removeEventListener\("keydown", esc, true\);/);
  // (a key held down repeats: it closes the first thing only)
  assert.match(src("game/adventure-ui.js"), /if \(!e\.repeat && !boxOver && !document\.querySelector\("\.modal-back, \.game-sheet-wrap, \.tour"\)\) cancel\.click\(\);/);
  assert.match(src("game/livebattle-ui.js"), /if \(e\.key === "Escape" && e\.repeat && feature\("cancel_card"\)\) \{ e\.preventDefault\(\); return; \}/);
});
