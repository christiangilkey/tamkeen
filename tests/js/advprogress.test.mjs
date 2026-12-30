// Adventure's progress pop-up (prototype "adv_progress"; the owner, 2026-12-23: "If I am doing something, an adventure
// that requires multiple cards to be answered, then it should show me what is currently being done and what the
// progress is in a little pop-up screen ... saying like this many till chest is open, etc. ... So that way the user
// knows it's not just glitched out").
//
// What it says and when it changes is advprogress.js, which has no screen code: these drive the real engine
// (advbattle.js) through every thing that takes real cards and read the task after each answer. The parts that need
// the page (advprogress-ui.js, adventure-ui.js) are read as source, as the other Adventure screen tests do.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as CH from "../../web/js/game/advchests.js";
import * as P from "../../web/js/game/advprogress.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const read = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UI = read("game/adventure-ui.js"), POP = read("game/advprogress-ui.js"), DRAW = read("game/adventure-draw.js");

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const newArea = (seed = 5, extra = {}) => { const rand = rng(seed); return AB.newArea({ area: "willow", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, ...extra }); };
const me = (a) => a.inst.mine[a.inst.me];
/** A thing of `kind` where the creature stands, alone there, with letters enough to open it. */
function thingAt(a, kind, more = {}) {
  const m = me(a);
  a.foes.length = 0;
  for (const t of a.things) if (Math.hypot(t.x - m.x, t.y - m.y) < 200) t.x += 2000; // (nothing else in reach)
  const t = { id: ++a.seq, kind, x: m.x, y: m.y, open: false, ...more };
  a.things.push(t);
  a.run.letters = 999;
  return t;
}
/** The creature at the Waystone. */
function atWaystone(a) {
  const way = a.things.find((t) => t.kind === "waystone");
  a.foes.length = 0;
  Object.assign(me(a), { x: way.x, y: way.y });
  return way;
}
let clock = Date.now() + 60000;
/** One card answered, well over a second after the last (it counts). */
const card = (a, ans = { remembered: true }) => AB.sealAnswer(a, ans, (clock += 9000));

// every thing in a run that takes real cards, and how many: the pop-up shows each of them
// (Every find asks one card since 2026-12-29. The pop-up's counting, and a thing keeping the cards answered, are for things
// of several cards, so they are tried here with the counts chests had before: the rows are put back to them.)
const MANY = 10;
for (const kind of ["satchel", "cloaked", "big", "cart"]) CH.CHEST_KINDS[kind].cards = MANY;
CH.CHEST_KINDS.vault.cards = 15; CH.CHEST_KINDS.shrine.cards = 3;
const CHESTS = [
  ["satchel", MANY, {}], ["cloaked", MANY, { found: true }], ["big", MANY, {}], ["cart", MANY, { cart: "small" }],
  ["vault", 15, {}], ["shrine", 3, {}], ["stone", 1, {}], ["lantern", 1, {}], ["capsule", 1, {}], ["altar", 1, {}], ["cracked_jar", 1, {}],
];

test("the switch: one hidden row, the owner's words and the date; off for everyone until he says so", () => {
  const row = PROTOTYPES.adv_progress;
  assert.ok(row, "a row in PROTOTYPES");
  assert.equal(ON.adv_progress, true);
  assert.equal(row.since, "2026-12-23");
  assert.match(row.name, /the owner, 2026-12-23/);
  assert.match(row.name, /If I am doing something, an adventure that requires multiple cards to be answered/);
  assert.equal(feature("adv_progress"), false, "off here: no prototype mode in the tests");
});

test("switch off: the screen is as it was (no pop-up made, the cards' own count line still shown and written)", () => {
  // the pop-up exists only behind the switch, and everything that uses it asks first
  assert.match(UI, /const prog = !feature\("adv_progress"\) \? null : RAIL \? railTask\(\{ wrap \}\) : progressPop\(\{ arena, canvas, wrap \}\);/);
  const uses = UI.match(/\bprog\.[a-z]+\(/g) || [];
  const guarded = (UI.match(/if \(!prog\) return;/g) || []).length;
  assert.equal(guarded, 1, "progress() leaves at once without it");
  for (const line of UI.split("\n").filter((l) => /\bprog\./.test(l))) {
    const inProgress = UI.slice(UI.indexOf("function progress(v) {"), UI.indexOf("/** The line and the button sit at the foot")).includes(line.trim());
    assert.ok(inProgress || /if \(prog( &&|\)) /.test(line), `guarded: ${line.trim().slice(0, 90)}`);
  }
  assert.ok(uses.length >= 5);
  // the drawer keeps the picture's place only with the switch on
  assert.match(UI, /spot: feature\("adv_progress"\) \}\)\)/);
  assert.match(DRAW, /if \(spot\) lay = adv && adv\.seal && ctx\.getTransform \? ctx\.getTransform\(\) : null;/);
  assert.match(DRAW, /export function advDrawer\(\{ ctx, want, bossFrame, twin = null, foes = null, spot = false \}\)/);
  // the old line under the arena is still written, word for word; only the pop-up's own class on the page hides it
  assert.ok(UI.includes('const text = s.got >= s.need ? "" : kind === "waystone" ? t("Waystone: {0} of {1} cards", s.got, s.need) : CHUI.progress(kind, s.got, s.need);'));
  assert.ok(UI.includes('speak(kind === "waystone" ? (near.cards === 1 ? t("The shield is up: answer a card to wake the Waystone.") : t("The shield is up: answer {0} cards to wake the Waystone.", near.cards)) : CHUI.shieldLine(near), 2600);'));
  assert.match(POP, /\.live-wrap\.advp-on \.rp-bar \{ display: none !important; \}/);
  assert.equal((POP.match(/classList\.add\("advp-on"\)/g) || []).length, 1);
  assert.match(POP, /stop\(\) \{ stopped = true; if \(sized\) sized\.disconnect\(\); gone\(\); el\.remove\(\); if \(wrap\) wrap\.classList\.remove\("advp-on"\); \}/);
  assert.ok(!/advp/.test(UI.replace(/advprogress(-ui)?\.js/g, "")), "adventure-ui.js styles nothing of the pop-up itself");
  // and it goes with the run's screen
  assert.match(UI, /if \(prog\) prog\.stop\(\);/);
});

test("nothing open: no task, and no pop-up", () => {
  const a = newArea();
  assert.equal(P.taskOf(a), null);
  assert.equal(P.taskOf(null), null);
  assert.equal(P.change(null, null), null);
});

test("every chest kind: the pop-up comes up with the right count, in the run's own words", () => {
  const titles = new Set();
  for (const [kind, cards, more] of CHESTS) {
    const a = newArea(7);
    const t = thingAt(a, kind, more);
    assert.equal(CH.priceOf(t, 1).cards, cards, `${kind} takes ${cards} cards`);
    assert.equal(AB.openSeal(a, t.id).ok, true, `${kind}: the cards open`);
    const task = P.taskOf(a);
    assert.deepEqual(task, { id: t.id, kind, got: 0, need: cards, left: cards, done: false, group: false }, kind);
    assert.equal(P.change(null, task), "open", kind);
    const title = P.titleOf(task);
    assert.ok(title && !/\d/.test(title), `${kind}: a title`);
    titles.add(title);
    assert.equal(P.countOf(task), cards === 1 ? "1 more card" : `${cards} more cards`, kind);
    assert.equal(P.spoken(task), `${title}: ${P.countOf(task)}`);
    assert.ok(P.doneOf(task), `${kind}: a line for its last card`);
  }
  assert.equal(titles.size, CHESTS.length, "each kind is named for what it is");
  assert.equal(P.titleOf({ kind: "satchel" }), "Opening the satchel");
  assert.equal(P.titleOf({ kind: "vault" }), "Breaking the vault's word seal");
  assert.equal(P.titleOf({ kind: "something new" }), "Opening the satchel", "an unknown kind reads as a satchel, as the button does");
});

test("a secret's prize (one card, no letters) shows one card", () => {
  const a = newArea(9);
  const t = thingAt(a, "satchel", { free: true });
  a.run.letters = 0;
  assert.equal(AB.openSeal(a, t.id).ok, true);
  assert.deepEqual(P.taskOf(a), { id: t.id, kind: "satchel", got: 0, need: 1, left: 1, done: false, group: false });
});

test("each answer ticks it, the same for either answer; the last one says done, and it clears as the cards close", () => {
  const run = (ans) => {
    const a = newArea(11);
    const t = thingAt(a, "satchel");
    AB.openSeal(a, t.id);
    const seen = [];
    let prev = null;
    const look = () => { const task = P.taskOf(a); const fx = P.change(prev, task); seen.push([fx, task && task.got, task && task.left, task && P.countOf(task)]); prev = task; };
    look();
    for (let k = 1; k <= MANY; k++) { card(a, ans(k)); look(); }
    AB.closeSeal(a);
    look();
    look();
    return seen;
  };
  const remembered = run(() => ({ remembered: true })), missed = run(() => ({ remembered: false })), mixed = run((k) => ({ remembered: k % 2 === 0 }));
  assert.deepEqual(missed, remembered, "\"Not remembered\" fills it exactly as \"Remembered\" does");
  assert.deepEqual(mixed, remembered);
  assert.deepEqual(remembered[0], ["open", 0, 10, "10 more cards"]);
  for (let k = 1; k < 10; k++) assert.deepEqual(remembered[k], ["tick", k, 10 - k, 10 - k === 1 ? "1 more card" : `${10 - k} more cards`], `answer ${k}`);
  assert.equal(remembered[10][0], "done");
  assert.equal(remembered[10][2], 0);
  assert.deepEqual(remembered[11], ["close", null, null, null], "the cards closed after the last one: it stays its moment, then goes");
  assert.deepEqual(remembered[12], [null, null, null, null]);
  assert.ok(P.DONE_MS >= 1000 && P.DONE_MS <= 2500, "long enough to read, gone soon after");
});

test("an answer too quick to count, or one taken back, doesn't tick; a practice answer does", () => {
  const a = newArea(13);
  const t = thingAt(a, "shrine");
  AB.openSeal(a, t.id);
  let prev = P.taskOf(a);
  const step = (ans, ms) => { AB.sealAnswer(a, ans, (clock += ms)); const task = P.taskOf(a); const fx = P.change(prev, task); prev = task; return fx; };
  assert.equal(step({ remembered: true }, 9000), "tick");
  assert.equal(step({ remembered: true }, 200), null, "under a second after the last: not counted, nothing ticks");
  assert.equal(prev.left, 2);
  assert.equal(step({ remembered: true, redo: true }, 9000), null, "an answer taken back and given again counts once");
  assert.equal(step({ practice: true }, 9000), "tick", "a practice answer (nothing due) is still study");
  assert.equal(step({ remembered: false, again: true }, 9000), "done");
});

test("the Waystone: 5 cards, and it keeps the ones answered when the cards close early", () => {
  const a = newArea(15);
  const way = atWaystone(a);
  assert.equal(AB.openSeal(a, way.id).ok, true);
  assert.deepEqual(P.taskOf(a), { id: way.id, kind: "waystone", got: 0, need: A.WAYSTONE_CARDS, left: A.WAYSTONE_CARDS, done: false, group: false });
  assert.equal(P.titleOf(P.taskOf(a)), "Waking the Waystone");
  for (let k = 0; k < 3; k++) card(a, { remembered: k === 1 });
  const before = P.taskOf(a);
  assert.deepEqual([before.got, before.left], [3, 2]);
  AB.closeSeal(a); // (closed early)
  assert.equal(P.taskOf(a), null);
  assert.equal(P.change(before, null), "cancel", "closed early: gone at once");
  AB.openSeal(a, way.id);
  const again = P.taskOf(a);
  assert.deepEqual([again.got, again.need, again.left, again.done], [3, 5, 2, false], "back at it: the three still count");
  assert.equal(P.change(null, again), "open");
  assert.equal(P.countOf(again), "2 more cards");
  for (let k = 0; k < 1; k++) card(a);
  assert.equal(P.taskOf(a).left, 1);
  assert.equal(P.countOf(P.taskOf(a)), "1 more card");
  const ev = card(a);
  assert.ok(ev.some((e) => e.kind === "waystone"), "the Waystone wakes");
  const last = P.taskOf(a);
  assert.deepEqual([last.got, last.left, last.done], [5, 0, true]);
  assert.equal(P.doneOf(last), "The Waystone is awake.");
  assert.equal(P.spoken(last), "The Waystone is awake.");
});

test("without the switch a chest left early starts again (its cards are not kept), as it always did", () => {
  const a = newArea(17);
  const t = thingAt(a, "big");
  AB.openSeal(a, t.id);
  card(a); card(a);
  const before = P.taskOf(a);
  assert.equal(before.left, 8);
  AB.closeSeal(a);
  assert.equal(P.change(before, P.taskOf(a)), "cancel");
  AB.openSeal(a, t.id);
  assert.deepEqual([P.taskOf(a).got, P.taskOf(a).left], [0, 10]);
});

test("the sealed door: 3 cards, counted on the door itself", () => {
  const a = newArea(21, { sealed: { area: "market", cards: 3 } });
  const way = atWaystone(a);
  AB.openSeal(a, way.id);
  for (let k = 0; k < A.WAYSTONE_CARDS; k++) card(a);
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian && !f.leave);
  AB.hurtFoe(a, g, g.max * 50, []);
  const door = a.things.find((t) => t.kind === "sealed_door");
  assert.ok(door, "the door stands");
  Object.assign(me(a), { x: door.x, y: door.y });
  assert.equal(AB.openSeal(a, door.id).ok, true);
  const task = P.taskOf(a);
  assert.deepEqual(task, { id: door.id, kind: "sealed", got: 0, need: 3, left: 3, done: false, group: false });
  assert.equal(P.titleOf(task), "Breaking the seals");
  card(a);
  AB.closeSeal(a);
  AB.openSeal(a, door.id);
  assert.deepEqual([P.taskOf(a).got, P.taskOf(a).left], [1, 2], "a seal broken stays broken");
  card(a);
  const ev = card(a);
  assert.ok(ev.some((e) => e.kind === "sealed-open"));
  assert.equal(P.taskOf(a).done, true);
  assert.equal(P.doneOf(P.taskOf(a)), "The seals break.");
});

test("a puzzle's word stones: one card each, and the pop-up counts the stones lit", () => {
  const a = newArea(23);
  const first = thingAt(a, "stone", { group: 77 });
  const m = me(a);
  const others = [1, 2].map((i) => { const t = { id: ++a.seq, kind: "stone", x: m.x + 300 * i, y: m.y, open: false, group: 77 }; a.things.push(t); return t; });
  AB.openSeal(a, first.id);
  let task = P.taskOf(a);
  assert.deepEqual(task, { id: first.id, kind: "stone", got: 0, need: 3, left: 3, done: false, group: true });
  assert.equal(P.titleOf(task), "Lighting the word stones");
  assert.equal(P.countOf(task), "0 of 3 lit");
  const prev = task;
  const ev = card(a);
  assert.ok(ev.some((e) => e.kind === "lit" && e.got === 1 && e.need === 3));
  task = P.taskOf(a);
  assert.deepEqual([task.got, task.need, task.done], [1, 3, true], "this stone's one card is answered: lit, and the cards close");
  assert.equal(P.change(prev, task), "done");
  assert.equal(P.countOf(task), "1 of 3 lit");
  AB.closeSeal(a);
  Object.assign(m, { x: others[0].x, y: others[0].y });
  AB.openSeal(a, others[0].id);
  assert.deepEqual([P.taskOf(a).got, P.taskOf(a).need, P.taskOf(a).done], [1, 3, false], "at the next stone: one of three already lit");
  // a stone on its own is one card, named as one
  const b = newArea(25);
  const lone = thingAt(b, "lantern");
  AB.openSeal(b, lone.id);
  assert.equal(P.taskOf(b).group, false);
  assert.equal(P.titleOf(P.taskOf(b)), "Lighting the lantern");
  assert.equal(P.countOf(P.taskOf(b)), "1 more card");
});

test("another thing's cards take the pop-up over; the same thing with nothing new changes nothing", () => {
  const t1 = { id: 4, kind: "satchel", got: 2, need: 10, left: 8, done: false, group: false };
  assert.equal(P.change(t1, { ...t1 }), null);
  assert.equal(P.change(t1, { ...t1, id: 9, got: 0, left: 10 }), "open");
  assert.equal(P.change(t1, { ...t1, got: 3, left: 7 }), "tick");
  assert.equal(P.change(t1, { ...t1, got: 10, left: 0, done: true }), "done");
  assert.equal(P.change({ ...t1, done: true }, null), "close");
  assert.equal(P.change(t1, null), "cancel");
});

test("the count's number can be shown large wherever the language puts it", () => {
  assert.deepEqual(P.numberIn("3 more cards"), ["", "3", " more cards"]);
  assert.deepEqual(P.numberIn("noch 12 Karten"), ["noch ", "12", " Karten"]);
  assert.deepEqual(P.numberIn("une carte de plus"), ["une carte de plus", "", ""]);
  assert.deepEqual(P.numberIn("1 of 3 lit"), ["", "1", " of 3 lit"]);
});

test("where it sits: along the picture's foot, or its top when the creature or the thing would be under it", () => {
  const o = { height: 315, pop: 57, top: 67 }; // (a phone with the cards open: the picture, the pop-up, under the mini-map)
  assert.equal(P.sideFor([], o), "foot", "nothing to keep clear of: the foot, nearest the cards");
  assert.equal(P.sideFor([{ y: 181 }], o), "foot", "the creature in the middle");
  assert.equal(P.sideFor([{ y: 290 }], o), "top", "the creature at the picture's foot");
  assert.equal(P.sideFor([{ y: 181 }, { y: 300 }], o), "top", "the thing being opened low in the picture");
  assert.equal(P.sideFor([{ y: 60 }], o), "foot", "the creature at the top");
  // it keeps its side while that side is clear, so it never flips back and forth
  assert.equal(P.sideFor([{ y: 181 }], { ...o, now: "top" }), "top");
  assert.equal(P.sideFor([{ y: 90 }], { ...o, now: "top" }), "foot");
  // the foe fought only decides when the creature and the thing leave both sides free
  assert.equal(P.sideFor([{ y: 181 }, { y: 300, soft: true }], o), "top");
  assert.equal(P.sideFor([{ y: 290 }, { y: 80, soft: true }], o), "top", "the creature comes first");
  assert.equal(P.sideFor([{ y: 60 }, { y: 300, soft: true }], o), "foot");
  // a bigger creature in the picture (a computer's larger view) keeps more room
  assert.equal(P.sideFor([{ y: 560 }], { height: 678, pop: 57, top: 6, tall: 80, under: 24 }), "foot");
  assert.equal(P.sideFor([{ y: 600 }], { height: 678, pop: 57, top: 6, tall: 80, under: 24 }), "top");
});

test("the pop-up on the page: the game's frame and font, the battle's pips, no taps taken, one size, only fades with reduce motion", () => {
  const style = POP.slice(POP.indexOf("const STYLE = `"), POP.indexOf("`;", POP.indexOf("const STYLE = `")));
  assert.match(style, /border-image: url\("\$\{ART\}ui\/panel_step_dark\.png"\) 3 fill \/ 6px stretch/);
  assert.match(style, /font-family: var\(--fun-font\)/);
  assert.match(style, /pip_off\.png/);
  assert.match(style, /pip_on\.png/);
  const box = style.slice(style.indexOf("\n.advp {"), style.indexOf("\n.advp[hidden]")); // (the pop-up's own rule)
  assert.match(box, /position: absolute;/, "over the picture: the arena keeps its size");
  assert.match(box, /pointer-events: none;/, "a tap goes through to the arena");
  // DESIGN.md: no colour, text size or spacing typed in directly
  const rules = style.replace(/@keyframes [^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(rules), "only colour tokens");
  assert.ok(!/font-size: *[\d.]+px/.test(rules), "only the type scale");
  assert.ok(!/(padding|margin|gap)[a-z-]*: [^;]*\b([2-9]|\d\d+)px/.test(rules), "only the spacing scale");
  assert.ok(!/box-shadow|border-radius/.test(rules));
  // one size from the first card to the last: fixed line heights, and a long line steps down instead
  assert.match(style, /\.advp-what \{[^}]*height: 17px; overflow: hidden; white-space: nowrap;/);
  assert.match(style, /\.advp-row \{[^}]*height: 20px;/);
  assert.match(POP, /fitSteps\(line, over\);/);
  assert.match(POP, /line\.dataset\.tight = "1";/);
  // reduce motion: fades only
  const calm = style.slice(style.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(calm.length > 50);
  for (const m of calm.matchAll(/animation: ([a-z-]+)/g)) assert.ok(["advp-fade", "advp-out", "none"].includes(m[1]), `reduce motion: ${m[1]}`);
  assert.match(style, /@keyframes advp-fade \{ from \{ opacity: \.35; \} to \{ opacity: 1; \} \}/);
  assert.match(style, /@keyframes advp-out \{ to \{ opacity: 0; \} \}/);
  assert.match(calm, /\.advp-bar i \{ transition: none; \}/);
  // its words are its own (t), read out politely, and left alone by the page's translating
  assert.match(POP, /<div class="advp" role="status" aria-live="polite" translate="no" hidden>/);
  assert.match(POP, /el\.setAttribute\("aria-label", P\.spoken\(task\)\);/);
  // it follows the task: comes up, ticks, says done for DONE_MS, goes at once when cancelled
  assert.match(POP, /const fx = P\.change\(cur, task\);/);
  assert.match(POP, /if \(fx === "cancel"\) \{ cur = null; leave\(\); return; \}/);
  assert.match(POP, /if \(task\.done\) \{ clearTimeout\(goTimer\); goTimer = setTimeout\(leave, P\.DONE_MS\); \}/);
});

test("on the run's screen: asked every frame, kept clear of the creature, the thing and the foe, and spoken lines come under it at the top", () => {
  assert.match(UI, /prog\.show\(P\.taskOf\(a\)\);/);
  const paint = UI.slice(UI.indexOf("  function paint(v) {"), UI.indexOf("  function paint(v) {") + 200);
  assert.match(paint, /if \(stopped \|\| !v\.adv\) return;\n    progress\(v\);\n    if \(placeAgain\(placeFacts\(\)\)\) place\(\);/);
  assert.match(UI, /const spots = \[spot\(v\.me && !v\.me\.fainted \? v\.me : null\), spot\(adv\.seal\), spot\(foe, true\)\]\.filter\(Boolean\);/);
  assert.match(UI, /if \(prog && prog\.side\(\) === "top" && !say\.style\.top\) say\.style\.top = `\$\{prog\.box\(\)\.bottom \+ 4\}px`;/);
  assert.match(POP, /const mini = arena\.querySelector\("\.lb-mini:not\(\[hidden\]\)"\);/);
  // the run's own buttons at the picture's foot (the use button, the relic's, the jump's of prototype adv_jump) show
  // in the moment before the cards come up and after they close: it lies over them, never on them
  assert.match(UI, /const tops = dock \? \[\] : \[btn, relic, \.\.\.\(BAR \? \[\] : \[jumpBtn\]\)\]\.filter\(\(b\) => !b\.hidden && b\.offsetHeight > 0\)\.map\(\(b\) => b\.offsetTop\);/);
  assert.match(UI, /const foot = Math\.max\(CARDS \? 0 : line\.offsetHeight \+ 6, tops\.length \? bottom - Math\.min\(\.\.\.tops\) \+ 2 : 0\);/);
  assert.match(UI, /hold: tops\.length > 0 && !!a\.seal \}\);/);
  assert.match(POP, /if \(!hold\) side = P\.sideFor\(/);
  // the picture changes its size as the cards come up: it follows at once, on the side it has
  assert.match(POP, /new ResizeObserver\(\(\) => \{ if \(seen\) place\(\[\], \{ \.\.\.seen, hold: true \}\); \}\)/);
  assert.match(POP, /const y = side === "top" \? top0 \+ topY : top0 \+ hgt - mine - 6;/);
  // and neither switch needs the other: the jump's code never asks for the pop-up, nor the pop-up for the jump being on
  assert.match(UI, /const JUMPS = !!a\.jumpOn;/);
  assert.match(UI, /offSpace\(\); jumpBtn\.remove\(\); if \(dock\) dock\.close\(\); if \(bag\) bag\.close\(\); if \(prog\) prog\.stop\(\);/);
  assert.match(POP, /const topY = beside \? 6 : mini\.offsetTop - top0 \+ mini\.offsetHeight \+ 6;/);
});

// ---------- a chest remembers the cards answered (the owner, 2026-12-23) ----------

const KEEP = { keep: true }; // (what adventure-ui.js passes with the switch on)
const near = (a) => AB.nearThing(a);

test("the screen asks for it only with the switch, and the engine keeps nothing without being asked", () => {
  assert.match(UI, /keep: feature\("adv_progress"\) \}\);/);
  const a = newArea(17), t = thingAt(a, "big");
  assert.equal(a.keepCards, false);
  AB.openSeal(a, t.id); card(a); card(a); AB.closeSeal(a);
  assert.equal("kept" in t, false);
  assert.deepEqual(Object.keys(near(a)).sort(), ["can", "cards", "cart", "holds", "kind", "letters", "thing", "why"], "what the button is told is as it always was");
  assert.equal(near(a).cards, 10);
});

test("left early, a chest keeps its cards: coming back the pips are filled and the count is of the rest", () => {
  const a = newArea(17, KEEP), t = thingAt(a, "big");
  assert.equal(near(a).cards, 10);
  AB.openSeal(a, t.id);
  card(a); card(a); card(a);
  const before = P.taskOf(a);
  AB.closeSeal(a); // (walked away, or the cards closed)
  assert.equal(P.change(before, P.taskOf(a)), "cancel", "the pop-up goes at once, as before");
  assert.equal(t.kept, 3);
  assert.equal(t.open, false);
  const n = near(a);
  assert.deepEqual([n.cards, n.kept, n.of], [7, 3, 10], "the button asks for the rest");
  assert.equal(AB.openSeal(a, t.id).ok, true);
  const task = P.taskOf(a);
  assert.deepEqual(task, { id: t.id, kind: "big", got: 3, need: 10, left: 7, done: false, group: false });
  assert.equal(P.change(null, task), "open");
  assert.equal(P.countOf(task), "7 more cards");
  assert.equal(P.spoken(task), "Opening the big chest: 7 more cards");
});

test("answers count once and the chest pays once, on opening: nothing to farm by leaving and coming back", () => {
  const a = newArea(18, KEEP), t = thingAt(a, "satchel");
  const letters = a.run.letters, cards0 = a.run.cards, price = near(a).letters;
  const items = () => Object.values(a.run.items).reduce((s, n) => s + n, 0);
  const had = items();
  const seen = [];
  // four visits: 3 cards, 0 cards, 4 cards (one of them too quick, one taken back), then the last 3
  AB.openSeal(a, t.id); seen.push(...card(a), ...card(a), ...card(a)); AB.closeSeal(a);
  AB.openSeal(a, t.id); AB.closeSeal(a);
  assert.equal(t.kept, 3, "opening and closing gives nothing and loses nothing");
  AB.openSeal(a, t.id);
  seen.push(...card(a), ...card(a), ...card(a));
  seen.push(...AB.sealAnswer(a, { remembered: true }, (clock += 200))); // (under a second after the last: not counted)
  seen.push(...AB.sealAnswer(a, { remembered: true, redo: true }, (clock += 9000))); // (an answer taken back and given again: counted the first time only)
  seen.push(...card(a));
  AB.closeSeal(a);
  assert.equal(t.kept, 7);
  assert.equal(items(), had, "nothing yet");
  assert.equal(a.run.letters, letters, "and no letters taken yet");
  assert.equal(near(a).cards, 3);
  AB.openSeal(a, t.id);
  seen.push(...card(a), ...card(a));
  assert.equal(t.open, false);
  seen.push(...card(a));
  assert.equal(t.open, true, "the tenth card opens it");
  AB.closeSeal(a);
  assert.equal(seen.filter((e) => e.kind === "card").length, 10, "ten cards counted in all, each once");
  assert.equal(a.run.cards - cards0, 10);
  assert.equal(seen.filter((e) => e.kind === "satchel").length, 1, "it opened once");
  assert.equal(items() - had, 1, "one item");
  assert.equal(letters - a.run.letters, price, "its letters paid once");
  assert.equal(near(a), null, "and it is not offered again");
  // a wrong answer fills the same as a right one (rewards are for answering, never for marking "correct")
  const b = newArea(18, KEEP), u = thingAt(b, "satchel");
  AB.openSeal(b, u.id);
  for (let i = 0; i < 4; i++) card(b, { remembered: false });
  AB.closeSeal(b);
  assert.equal(u.kept, 4);
});

test("every thing of several cards remembers; a thing of one card has nothing to keep; the Waystone and the sealed door count as they did", () => {
  for (const [kind, need, more] of CHESTS) {
    const a = newArea(19, KEEP), t = thingAt(a, kind, more);
    assert.equal(AB.openSeal(a, t.id).ok, true, kind);
    if (need > 1) card(a);
    AB.closeSeal(a);
    if (need > 1) {
      assert.equal(t.kept, 1, `${kind}: kept`);
      assert.equal(near(a).cards, need - 1, `${kind}: the rest`);
      AB.openSeal(a, t.id);
      assert.deepEqual([P.taskOf(a).got, P.taskOf(a).need], [1, need], kind);
      for (let i = 1; i < need; i++) card(a);
      assert.equal(P.taskOf(a).done, true, `${kind}: done after the rest`);
    } else {
      assert.equal("kept" in t, false, `${kind}: one card, nothing kept`);
      assert.equal(near(a).cards, 1);
    }
  }
  const a = newArea(20, KEEP), way = atWaystone(a);
  AB.openSeal(a, way.id); card(a); card(a); AB.closeSeal(a);
  assert.equal("kept" in way, false);
  assert.equal(way.got, 2);
  assert.equal(near(a).cards, A.WAYSTONE_CARDS - 2);
  AB.openSeal(a, way.id);
  assert.deepEqual([P.taskOf(a).got, P.taskOf(a).need], [2, A.WAYSTONE_CARDS]);
});

test("never more kept than one short of the price: the last card is always answered at the chest", () => {
  const a = newArea(22, KEEP), t = thingAt(a, "shrine");
  t.kept = 99; // (a price that has come down since: the Fog, an item)
  assert.deepEqual([near(a).cards, near(a).kept, near(a).of], [1, 2, 3]);
  AB.openSeal(a, t.id);
  assert.equal(P.taskOf(a).left, 1);
  assert.equal(P.countOf(P.taskOf(a)), "1 more card");
  // letters gone by the last card: the chest stays shut, and asks one more card when they are found
  const b = newArea(22, KEEP), u = thingAt(b, "satchel");
  AB.openSeal(b, u.id);
  for (let i = 0; i < 9; i++) card(b);
  b.run.letters = 0;
  assert.ok(card(b).some((e) => e.kind === "card-short"));
  AB.closeSeal(b);
  assert.equal(u.open, false);
  assert.equal(u.kept, 9);
  b.run.letters = 999;
  assert.equal(near(b).cards, 1);
});

test("with the switch on and nobody leaving early, a run plays the very same", () => {
  const play = (extra) => {
    const a = newArea(23, extra), out = [];
    for (let i = 0; i < 200; i++) { if (i === 30) AB.input(a, { goTo: { x: me(a).x + 60, y: me(a).y + 20 } }); out.push(AB.step(a, 1 / 30).map((e) => e.kind).join(",") + "|" + Math.round(me(a).x * 100) + "|" + a.foes.length); }
    const t = thingAt(a, "satchel");
    AB.openSeal(a, t.id);
    for (let i = 0; i < 10; i++) out.push(JSON.stringify(card(a).map((e) => [e.kind, e.item, e.got])));
    out.push(JSON.stringify(AB.closeSeal(a)), JSON.stringify(a.run.items), String(a.run.letters));
    return out.join("\n");
  };
  assert.equal(play(KEEP), play({}));
});

// ---------- spot checks wait until the thing is done (the owner, 2026-12-23) ----------

const SPOT = await import("../../web/js/game/spotcheck.js");
const RP = read("game/reviewplay.js");

test("a spot check that falls due while a thing's cards are open is owed: one at a time, never dropped, asked in turn", () => {
  const owed = [];
  assert.equal(SPOT.owedCheck(owed), null);
  assert.equal(SPOT.oweCheck(owed, { uid: "a" }), true);
  assert.equal(SPOT.oweCheck(owed, { uid: "b" }), false, "a second while one is owed does not pile up");
  assert.equal(SPOT.oweCheck(owed, { uid: "c" }), false);
  assert.deepEqual(owed, [{ word: { uid: "a" } }]);
  assert.deepEqual(SPOT.owedCheck(owed), { word: { uid: "a" } }, "asked once the thing is done");
  assert.equal(SPOT.owedCheck(owed), null, "and only once");
  assert.equal(SPOT.oweCheck(owed, { uid: "d" }), true, "then the next may be owed");
  // walked away with one owed: the list is the run screen's, so it is still owed at the next thing
  assert.equal(owed.length, 1);
  assert.equal(SPOT.oweCheck(null, { uid: "x" }), false);
  assert.equal(SPOT.oweCheck(owed, null), false);
});

test("the cards under a thing: held checks are never asked mid-way, and settle() asks the one owed before the cards close", () => {
  const answered = RP.slice(RP.indexOf("  function answered(a) {"), RP.indexOf("/** The time left on the box"));
  assert.match(answered, /if \(a\.remembered && !a\.check && wantsCheck\(\)\) \{ if \(hold\) oweCheck\(hold\.owed, a\.word\); else checks\.push\(\{ word: a\.word, at: answers \+ CHECK_AFTER \}\); \}/);
  assert.match(answered, /if \(!checking && !hold\) \{ const c = dueCheck\(checks, answers\); if \(c\) setTimeout\(\(\) => ask\(c\.word\), 450\); \}/);
  const handle = RP.slice(RP.indexOf("  return { close: () => { if (!closed) handle.close(); }"));
  assert.match(handle, /settle: \(\) => new Promise\(\(r\) => \{\n {6}const c = hold && !closed && !checking && covers === 0 \? owedCheck\(hold\.owed\) : null;\n {6}if \(c\) ask\(c\.word\);/);
  assert.match(RP, /evenLuck = false, hold = null, same = null, look = "", moves = null, say: sayLine = null \}\) \{/, "nothing is held unless the game asks: the pond and the farm are as they were");
  // the run's screen: the list lives for the visit to the area, only with the switch; the thing's cards hold, the
  // fight's single card does not; done, the cards close after the check that waited
  assert.match(UI, /\nconst OWED = \[\];\nfunction makeHud\(/, "one list for the whole visit, not one for each area");
  assert.match(UI, /const owed = prog \? OWED : null;/);
  assert.match(UI, /hold: owed \? \{ owed \} : null,/);
  assert.equal(UI.match(/\bhold: owed/g).length, 1, "only the cards that open a thing");
  const fight = UI.slice(UI.indexOf("  async function fightCard() {"), UI.indexOf("opening = false;", UI.indexOf("  async function fightCard() {")));
  assert.doesNotMatch(fight, /hold/, "the fight's single card holds nothing");
  assert.match(UI, /if \(s\.got >= s\.need\) setTimeout\(async \(\) => \{[^\n]*\n {8}const d = dock;\n {8}if \(d && owed\) await d\.settle\(\);\n {8}if \(d && dock === d\) d\.close\(\);\n {6}\}, 700\);/);
});

// ---------- "Step away" (the owner, 2026-12-23) ----------
const stepN = (a, n) => { const out = []; for (let i = 0; i < n; i++) out.push(...AB.step(a, 1 / 30)); return out; };

test("Step away: the cards close, the answered ones are kept, the shield is down at once with no second of cover", () => {
  const a = newArea(17, KEEP), t = thingAt(a, "big");
  AB.openSeal(a, t.id);
  card(a); card(a); card(a);
  assert.equal(AB.view(a).adv.shield, true, "the shield is up while the cards are");
  const ev = AB.stepAway(a);
  assert.deepEqual(ev, [{ kind: "stepped-away" }]);
  assert.equal(a.seal, null);
  assert.equal(t.kept, 3, "kept as adv_progress keeps them");
  assert.equal(t.open, false);
  const v = AB.view(a).adv;
  assert.equal(v.shield, false, "down at once");
  assert.equal(v.pop, 0, "and no second of cover after it, unlike the cards closing by themselves");
  assert.ok(a.inst.time >= a.popUntil);
  // closing the ordinary way still gives its second
  const b = newArea(17, KEEP), u = thingAt(b, "big");
  AB.openSeal(b, u.id); card(b);
  AB.closeSeal(b);
  assert.ok(b.popUntil > b.inst.time);
});

test("Step away: pressed again and again it gains nothing: no card counted, nothing paid, and no cards open again for a moment", () => {
  const a = newArea(17, KEEP), t = thingAt(a, "big");
  const cards0 = a.run.cards, letters0 = a.run.letters, items0 = JSON.stringify(a.run.items);
  AB.openSeal(a, t.id);
  assert.deepEqual(AB.stepAway(a), [{ kind: "stepped-away" }]);
  assert.deepEqual(AB.stepAway(a), [], "nothing to step away from");
  assert.deepEqual(AB.openSeal(a, t.id), { ok: false, why: "away" }, "not again at once: the shield is no free way out");
  assert.equal(a.seal, null);
  const back = () => { a.foes.length = 0; Object.assign(me(a), { x: t.x, y: t.y }); }; // (the test's player wanders off by itself)
  stepN(a, Math.ceil((AB.AWAY_S - 0.2) * 30)); back();
  assert.deepEqual(AB.openSeal(a, t.id), { ok: false, why: "away" }, "still waiting");
  stepN(a, 12); back();
  assert.equal(AB.openSeal(a, t.id).ok, true, `open again after ${AB.AWAY_S} s`);
  for (let k = 0; k < 5; k++) { assert.equal(AB.stepAway(a).length, 1); stepN(a, Math.ceil(AB.AWAY_S * 30) + 2); back(); assert.equal(AB.openSeal(a, t.id).ok, true); }
  assert.equal(a.run.cards, cards0, "no card counted");
  assert.equal(a.run.letters, letters0, "nothing paid or taken");
  assert.equal(JSON.stringify(a.run.items), items0);
  assert.equal("kept" in t && t.kept > 0, false, "nothing answered, nothing kept");
  assert.ok(AB.AWAY_S >= 2 && AB.AWAY_S <= 5);
});

test("Step away: the Waystone and a sealed door count as they did; without the switch the engine rule is the same and keeps nothing", () => {
  const a = newArea(21, KEEP), way = atWaystone(a);
  AB.openSeal(a, way.id);
  card(a); card(a);
  const got = way.got;
  AB.stepAway(a);
  assert.equal(way.got, got, "the Waystone keeps its own count");
  assert.equal("kept" in way, false);
  const b = newArea(17), t = thingAt(b, "big");
  AB.openSeal(b, t.id); card(b); card(b);
  AB.stepAway(b);
  assert.equal("kept" in t, false, "without adv_progress nothing is kept (and the screen offers no button)");
});

test("Step away on the screen: only with the switch, only under a thing's cards, never in a fight's card; Escape and the B button; clear of the pop-up", () => {
  assert.match(UI, /const canAway = \(\) => !!\(feature\("adv_progress"\) && dock && sealDock && a\.seal && a\.seal\.need > \(CANCEL \? 0 : 1\) && a\.seal\.got < a\.seal\.need && !a\.over && !stopped\);/);
  assert.match(UI, /if \(feature\("adv_progress"\)\) arena\.append\(away\);/);
  assert.match(UI, /away\.textContent = t\("Step away"\);/);
  assert.match(UI, /events\(AB\.stepAway\(a\)\);[^\n]*\n {4}if \(d && dock === d\) d\.close\(\);/, "the engine first, then the cards close");
  const fight = UI.slice(UI.indexOf("  async function fightCard() {"), UI.indexOf("opening = false;", UI.indexOf("  async function fightCard() {")));
  assert.doesNotMatch(fight, /sealDock = true|awayKey/, "a fight's card has no way out");
  assert.equal(UI.match(/sealDock = true;/g).length, 1, "set only where a thing's cards come up");
  assert.match(UI, /e\.key !== "Escape" \|\| e\.defaultPrevented/, "Escape, after the cards' own use of it");
  assert.match(UI, /e\.preventDefault\(\); e\.stopPropagation\(\); \/\/ \(not the battle's own Escape as well, which pauses\)/);
  assert.match(UI, /p\.buttons\[1\] && p\.buttons\[1\]\.pressed/, "the B button on a controller");
  assert.match(UI, /away\.style\.top = `\$\{Math\.max\(0, prog\.side\(\) === "top" \? box\.bottom \+ 6 : box\.top - away\.offsetHeight - 6\)\}px`;/, "under the pop-up along the top, over it along the foot: never on it");
  assert.match(UI, /\.adv-away \{[^}]*min-height: 44px;/, "thumb-sized");
  assert.match(UI, /if \(!opened\.ok\) \{ if \(opened\.why === "away"\) speak\(t\("Not yet: give it a moment\."\), 1200\); return; \}/);
  assert.match(UI, /ended: \(\) => \{ dock = null; sealDock = false; away\.hidden = true; document\.removeEventListener\("keydown", awayKey\); events\(AB\.closeSeal\(a\)\); \},/);
});
