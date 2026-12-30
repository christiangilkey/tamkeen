// While a window lies over a fight the creature is safe (the owner, 2026-12-29: "it should also make you invincible. Like
// right now, my creature can be attacked, even though I have a window open"). game/safewindow.js holds the one rule; a
// window needn't know it, so one made tomorrow that says nothing of itself is held for as well. With others in the
// fight it is a shield with an end (crowdbattle.js COVER_S), never a way to sit it out.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as SW from "../../web/js/game/safewindow.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import { cleanInput } from "../../web/js/game/partylive.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const SCREEN = { w: 390, h: 844 };
const styleOf = (el) => ({ visibility: "visible", pointerEvents: "auto", ...el.style });

/** As much of a page as the rule reads: boxes with a size, a style, classes and a role. */
function box({ cls = "", role = "", w = 390, h = 844, style = {}, modal = false, tag = "div" } = {}, ...kids) {
  const el = {
    tag, classes: cls.split(" ").filter(Boolean), role, modal, style, children: [], parent: null, gone: false,
    getClientRects: () => (el.gone || (el.parent && !el.parent.getClientRects().length) ? [] : [1]),
    getBoundingClientRect: () => ({ left: 0, top: 0, right: w, bottom: h }),
    matches: (sel) => sel.split(",").some((s) => one(el, s.trim())),
    all: () => el.children.flatMap((k) => [k, ...k.all()]),
    querySelector: (sel) => (sel.startsWith(":scope > ") ? el.children : el.all()).find((k) => k.matches(sel.replace(":scope > ", ""))) || null,
    querySelectorAll: (sel) => el.all().filter((k) => k.matches(sel)),
    closest: (sel) => { for (let e = el; e; e = e.parent) if (e.matches(sel)) return e; return null; },
    contains: (o) => o === el || el.all().includes(o),
    add: (k) => { k.parent = el; el.children.push(k); return k; },
    take: (k) => { el.children = el.children.filter((x) => x !== k); k.parent = null; },
  };
  for (const k of kids) el.add(k);
  return el;
}
function one(el, s) {
  const not = s.match(/^(.+):not\((.+)\)$/);
  if (not) return one(el, not[1]) && !one(el, not[2]);
  if (s.startsWith(".")) return el.classes.includes(s.slice(1));
  const role = s.match(/^\[role="(.+)"\]$/);
  if (role) return el.role === role[1];
  if (s === "[aria-modal=\"true\"]") return el.modal;
  return el.tag === s;
}
/** A page with a fight on it: the app's own bars behind, the messages' place, and the battle's box. */
function page() {
  const toasts = box({ cls: "toasts", h: 60, style: { pointerEvents: "none" } }), view = box({ tag: "main" }), menu = box({ cls: "ctxmenu", w: 200, h: 200 });
  menu.gone = true;
  const wrap = box({ cls: "live-wrap" }, box({ cls: "lb-arena", h: 500 }));
  const body = box({ tag: "body" }, view, toasts, menu, wrap);
  let now = 1000;
  const watch = SW.windowWatch(wrap, { body: () => [body], screen: () => SCREEN, styleOf });
  const p = { body, wrap, toasts, menu, watch, state: {}, at: (ms = 16) => watch.read((now += ms), p.state), run: (ms) => { let r; for (let t = 0; t < ms; t += 16) r = p.at(16); return r; } };
  p.at();
  return p;
}

test("the fight alone: nothing holds it, whatever the page behind it is", () => {
  const p = page();
  assert.deepEqual(p.run(500), { open: false, still: false });
});

test("a window that says nothing of itself holds the fight: it takes the taps and covers a good part of the screen", () => {
  const p = page();
  const w = p.body.add(box({ w: 340, h: 420 })); // no class, no role
  assert.equal(p.at().open, true);
  assert.equal(p.run(20000).still, true, "for as long as it is open");
  p.body.take(w);
  assert.deepEqual(p.at(), { open: false, still: true }, "a short moment to find the place again");
  assert.equal(p.run(SW.SETTLE_S * 1000 - 100).still, true);
  assert.equal(p.run(200).still, false, "and on it goes");
});

test("the moment can be asked for: after \"All cards done\" nothing on its way lands at once", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /if \(waits\) waited = true;\s*else if \(waited && [^\n]*windows\.rest\(now\)/);
  assert.equal(SW.SETTLE_S, 1);
});

test("every way a window is made here counts, however small, over the fight or inside it", () => {
  for (const o of [{ cls: "modal-back" }, { cls: "game-sheet-wrap" }, { cls: "tour" }, { cls: "cue-box" }, { cls: "sel-sheet-back" }, { role: "dialog" }, { role: "alertdialog" }, { modal: true }, { tag: "dialog" }]) {
    const p = page();
    p.body.add(box({ ...o, w: 120, h: 60 }));
    assert.equal(p.at().open, true, JSON.stringify(o));
    const q = page();
    q.wrap.add(box({ ...o, w: 120, h: 60 }));
    assert.equal(q.at().open, true, `inside: ${JSON.stringify(o)}`);
  }
  const p = page();
  p.menu.gone = false; // (on the page all along, shown now)
  assert.equal(p.at().open, true, "a menu");
});

test("what is no window: messages, small things at the edge, what lets taps through", () => {
  const p = page();
  p.body.add(box({ w: 200, h: 50 }));
  p.body.add(box({ style: { pointerEvents: "none" } }));
  p.body.add(box({ style: { visibility: "hidden" } }));
  assert.deepEqual(p.at(), { open: false, still: false });
});

test("the cards beside the fight: held while no card of the fight waits; a chest's shield holds its own", () => {
  const p = page();
  const dock = p.wrap.add(box({ cls: "rp-dock", h: 400 }, box({ role: "dialog" })));
  p.state = { cardOpen: true };
  assert.equal(p.at().open, false, "an attack's card: the engine stands still for it already");
  p.state = {};
  assert.equal(p.at().open, true, "the owner's picture: cards up, and nothing waiting for them");
  p.state = { sealed: true };
  p.run(2000);
  assert.deepEqual(p.at(), { open: false, still: false }, "a chest: the world moves round its shield");
  dock.add(box({ cls: "rv-panel" }));
  assert.equal(p.at().open, true, "all cards done at a chest: nothing to answer, nothing moves");
});

test("a blink between two cards costs no moment; coming back from the background does", () => {
  const p = page();
  const w = p.body.add(box({}));
  p.run(100);
  p.body.take(w);
  assert.equal(p.at().still, false);
  assert.equal(p.at(60000).still, true, "the phone was asleep");
  assert.equal(p.run(SW.SETTLE_S * 1000 + 100).still, false);
});

test("the fight has ended: its last pictures play, whatever is open", () => {
  const p = page();
  p.body.add(box({}));
  p.state = { over: true };
  assert.deepEqual(p.at(), { open: false, still: false });
});

// ---------- the rule is asked in one place, and nobody walks round it ----------
test("the battle screen asks the rule every frame, before the world moves", () => {
  const ui = read("web/js/game/livebattle-ui.js");
  const frame = ui.slice(ui.indexOf("function frameNow(now)"));
  assert.ok(frame.indexOf("readWindows(now)") > 0 && frame.indexOf("readWindows(now)") < frame.indexOf("E.step(b, dt)"));
  assert.match(ui, /const paused = \(\) => pausedBy > 0 \|\| still;/);
  assert.equal(ui.split("windowWatch(").length, 2, "one watch");
});

/** Where a game or the reviewer puts something on the page itself. A new file here: open it over a fight once and look
 *  (alone it must hold the world still, unless it is a message, a flying picture or a file button), then add its name. */
const ON_THE_PAGE = new Set(["cue-ui.js", "farmpage.js", "fightback.js", "fishing-ui.js", "fly.js", "game.js", "info.js", "livebattle-ui.js", "loreload.js", "ordercard.js", "quests-ui.js", "reveal.js", "shop.js", "stamps-ui.js", "xpbadge.js",
  "cardtools.js", "readcheckview.js"]);
test("a new thing on the page over the games is looked at once", () => {
  const found = [];
  for (const dir of ["web/js/game", "web/js/review"]) for (const f of readdirSync(new URL(`../../${dir}`, import.meta.url))) {
    if (f.endsWith(".js") && /document\.body\.(append|appendChild|prepend)\(/.test(read(`${dir}/${f}`))) found.push(f);
  }
  assert.deepEqual(found.filter((f) => !ON_THE_PAGE.has(f)), []);
});

// ---------- with others: a shield with an end ----------
const TILE = 16;
const field = () => { const cols = 44, rows = 30, tiles = Array(cols * rows).fill("grass"); return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: { x: 100, y: 240 }, foe: { x: 400, y: 240 } } }; };
const DT = 1 / 30;
const mon = (seed) => ({ ...newGenome(seed, "ember"), growth: 0.9, loadout: ["tackle"] });
const raid = () => CB.newCrowdBattle({ players: ["p0", "p1", "p2"].map((id, i) => ({ id, username: id, cards: 300, team: [mon(10 + i)] })), map: field(), boss: "forgetting", me: "p0",
  ask: () => ({ uid: "w", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0 }), rand: rng(5) });
const run = (b, s) => { const ev = []; for (let t = 0; t < s - 1e-9; t += DT) ev.push(...CB.step(b, DT)); return ev; };
const mine = (b) => LB.current(b.byId.get("p0").inst, "me");
/** A boss's area landing on my creature now; what it did to it. */
function strike(b) {
  b.nextBossAt = b.nextMeaningAt = 1e9;
  const f = mine(b), hp = f.hp;
  f.grace = 0;
  b.zones = [{ id: 900 + b.time, move: "garble_rain", kind: "circle", x: f.x, y: f.y - 8, r: 40, warn: 0.05, t: 0, hit: [], born: b.time }];
  const ev = run(b, 0.3);
  return { lost: hp - mine(b).hp, ev };
}

test("a raid goes on: an open window shields the creature, which stands still and does nothing meanwhile", () => {
  const b = raid();
  assert.ok(strike(b).lost > 0, "without one the area hurts");
  CB.input(b, { cover: true }, "p0");
  const got = strike(b);
  assert.equal(got.lost, 0);
  assert.ok(got.ev.some((e) => e.kind === "shielded" && e.player === "p0"));
  const x = mine(b).x, t = b.time;
  CB.input(b, { move: { x: 1, y: 0 } }, "p0");
  run(b, 1);
  assert.equal(mine(b).x, x);
  assert.ok(b.time > t, "time goes on for everybody");
  CB.input(b, { cover: false }, "p0");
  assert.ok(strike(b).lost > 0, "closed: as before");
});

test("it runs out, opening it again gives nothing new, and a card answered fills it up", () => {
  const b = raid();
  b.nextBossAt = b.nextMeaningAt = 1e9;
  for (let i = 0; i < 4; i++) { CB.input(b, { cover: true }, "p0"); run(b, SCOVER / 4 + 0.1); CB.input(b, { cover: false }, "p0"); run(b, 0.2); }
  CB.input(b, { cover: true }, "p0");
  assert.ok(strike(b).lost > 0, "a window is no way to sit a raid out");
  b.byId.get("p0").coverLeft = CB.COVER_S; // (what cardAnswer sets for a card that counts)
  assert.equal(strike(b).lost, 0);
  assert.match(read("web/js/game/crowdbattle.js"), /\n  p\.coverLeft = COVER_S;/);
});
const SCOVER = CB.COVER_S;

test("a guest's window reaches the host as a yes or no, and nothing else", () => {
  const b = raid();
  assert.equal(cleanInput({ cover: true }, b, ["tackle"]).cover, true);
  assert.equal("cover" in cleanInput({ cover: 99 }, b, ["tackle"]), false);
});

test("two people: no shield from a window, as with their questions", () => {
  const ui = read("web/js/game/livebattle-ui.js");
  assert.match(ui, /if \(!ALONE && RAID && covered !== w\.open\)/);
});

test("a battle's own four answers, in the cards' place, are no window: their seconds run and a tap answers", () => {
  // (Found 2026-12-30: against a friend's or the practice rival's team the first "defend!" question held the battle still
  // for good: the seconds stood, no answer was taken. Its box lies where the cards do, and counted as cards left open.)
  const p = page(), quiz = p.wrap.add(box({ cls: "lb-quiz rp-dock lb-choice", h: 340 }));
  assert.deepEqual(p.run(1500), { open: false, still: false });
  p.wrap.take(quiz); assert.deepEqual(p.run(500), { open: false, still: false });
  p.wrap.add(box({ cls: "rp-dock", h: 340 })); assert.equal(p.run(500).still, true, "cards left open still hold it");
});

// ---------- the words' windows: the shield is worn ----------
test("under \"All cards done\" and \"Get new words\" the creature wears the shield, and two seconds after", () => {
  // (the owner, 2026-12-30: "While you're in this screen for the Get New Words pop-up, you should have the shield on")
  const s = SW.wordsShield();
  assert.deepEqual(s.tick(0), { on: false, left: 0 });
  assert.deepEqual(s.tick(1000, { up: true, busy: true }), { on: true, left: SW.SHIELD_S });
  assert.equal(s.tick(60000, { busy: true }).on, true, "the attack's card came back: still on");
  assert.equal(s.tick(61000).left, 2, "the two seconds start when nothing lies over the fight");
  assert.deepEqual(s.tick(62500), { on: true, left: 0.5 });
  assert.deepEqual(s.tick(63000), { on: false, left: 0 });
  assert.equal(SW.SHIELD_S > SW.SETTLE_S, true, "it outlasts the moment the world stands still");
});

test("the shield keeps hits off for its seconds, is never shortened and leaves a Guard as it was", () => {
  const b = LB.newLiveBattle({ mine: [mon(1)], theirs: [mon(2)], map: field(), rand: rng(3) }), f = LB.current(b, "me"), had = JSON.stringify(f.statuses || null);
  f.grace = 0;
  LB.input(b, { safe: 0.5 });
  LB.input(b, { safe: 0.2 });
  assert.equal(f.grace, 0.5);
  for (let t = 0; t < 0.6; t += DT) LB.step(b, DT);
  assert.equal(f.grace, 0, "it ends by itself");
  assert.equal(JSON.stringify(f.statuses || null), had);
  LB.input(b, {});
  assert.equal(f.grace, 0);
});

test("the card's own buttons go while the words' window is up", () => {
  assert.match(read("web/css/review.css"), /\.live-wrap\.words-up :is\(\.card-cancel, \.adv-leave\) \{ display: none; \}/);
  assert.match(read("web/js/game/stonelook.js"), /contains\("words-up"\)\) \{ L\.undo = null; L\.gear = null; \}/, "and their stones aren't painted");
  assert.match(read("web/css/stone.css"), /\.words-up [^\n]*\.rv-gear[^\n]*display: none/);
  assert.match(read("web/js/game/livebattle-ui.js"), /classList\.toggle\("words-up", words\)/);
});
