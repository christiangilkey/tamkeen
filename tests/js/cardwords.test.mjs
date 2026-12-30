// Run with: node --test tests/js/cardwords.test.mjs
// What a move asks, in words (prototype card_words: game/cardwords.js), and a strong attack's living border (game/cardstrong.js).
import { test } from "node:test";
import assert from "node:assert/strict";

import { LOOKS, OUT_S, drawBorder, jogAt, wayRound } from "../../web/js/game/cardstrong.js";
import { TIMES, borderOf, costWords, findHead, findWords, headOf, helpLines, newLines, setsOff } from "../../web/js/game/cardwords.js";
import { HOLD_S, PRESS_S } from "../../web/js/game/livebattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const shelf = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const at = (foe, finish = null, time = 5) => ({ time, adv: { finish, engaged: foe && foe.id, foes: foe ? [foe] : [] } });

test("the strip on a card is Free or 1 flashcard, never more", () => {
  assert.equal(costWords(0), "Free");
  assert.equal(costWords(1), "1 flashcard");
  assert.equal(costWords(4), "1 flashcard");
});

test("a flashcard's head line says what it is for", () => {
  assert.deepEqual(headOf({ version: null }, { adv: true, name: "Guard" }), { text: "Guard" });
  assert.deepEqual(headOf({ version: "heavy" }, { adv: true, name: "Overgrowth" }), { text: "Heavy attack: Overgrowth", side: "twice as hard" });
  assert.equal(headOf({ version: "heavy" }, { name: "Ram" }).text, "Ram", "only Adventure pays a held attack twice");
  assert.equal(headOf({ finish: 7, got: 0, need: 1 }, { adv: true }).text, "Finishing move");
  assert.equal(headOf({ finish: 7, got: 1, need: 4 }, { adv: true }).text, "Finishing move · blow 2 of 4");
});

test("the border: a held attack's element, gold for a finishing move, none for the rest", () => {
  assert.equal(borderOf({ version: "heavy" }, { adv: true, element: "tide" }), "tide");
  assert.equal(borderOf({ version: "heavy" }, { adv: true }), "plain");
  assert.equal(borderOf({ finish: 3, version: "heavy" }, { adv: true, element: "tide" }), "gold");
  assert.equal(borderOf({ version: null }, { adv: true, element: "tide" }), "");
  assert.equal(borderOf({ version: "heavy" }, { element: "tide" }), "");
});

test("the line under Jump: a new player's first foes, worn down, then only the vine", () => {
  const said = [], store = shelf();
  let now = 0;
  const fresh = () => newLines({ say: (text) => said.push(text), store, clock: () => now });
  let L = fresh();
  for (let i = 1; i <= TIMES.free + 3; i++) { now += 1e5; L.tick(at({ id: i, hp: 9 }), { own: true, free: true }); L.tick(at({ id: i, hp: 9 }), { own: true, free: true }); }
  assert.equal(said.length, TIMES.free, "once a foe, and no more than that");
  L = fresh(); said.length = 0; now += 1e5;
  L.tick(at({ id: 90, hp: 9 }), { own: true, free: true });
  assert.equal(said.length, 0, "remembered in the next fight");
  L.tick(at({ id: 90, hp: 2 }, { got: 0, need: 1 }), { own: true, free: true });
  assert.deepEqual(said, ["Stunned! 1 flashcard finishes it."]);
  said.length = 0;
  for (const got of [0, 0, 1, 3]) L.tick(at({ id: 91, hp: 50, boss: "x" }, { got, need: 4 }), { own: true, free: true });
  assert.deepEqual(said, ["Stunned! 4 finishing blows left, 1 flashcard each.", "Stunned! 3 finishing blows left, 1 flashcard each.", "Stunned! 1 finishing blow left, 1 flashcard."]);
});

test("the stunned line stays till the foe is up again, and comes back when something else was said meanwhile", () => {
  let slot = ""; const L = newLines({ say: (x) => { slot = x; }, hush: (x) => { if (slot === x) slot = ""; }, holds: (x) => slot === x, store: shelf(), clock: () => 0 });
  const tick = (fin, blows = fin) => { const v = at({ id: 5, hp: 50 }, fin); v.adv.blows = blows; L.tick(v, { own: true, free: true }); };
  const line = "Stunned! 2 finishing blows left, 1 flashcard each.";
  tick({ got: 0, need: 2 }); assert.equal(slot, line);
  slot = "Jump over the ring!"; tick({ got: 0, need: 2 }); assert.equal(slot, line);
  tick(null, { got: 0, need: 2 }); assert.equal(slot, line, "also while the blow is on its way");
  tick({ got: 1, need: 2 }); assert.equal(slot, "Stunned! 1 finishing blow left, 1 flashcard.");
  tick(null); assert.equal(slot.startsWith("Stunned"), false);
  tick({ got: 0, need: 1, more: true }); assert.equal(slot, "Stunned! 1 finishing blow, 1 flashcard.", "a boss that fights on");
});

test("where every move asks one, that is said, and between people nothing is", () => {
  const said = [], L = newLines({ say: (text) => said.push(text), store: shelf(), clock: () => 0 });
  L.tick({ time: 5 }, { own: false, free: false });
  assert.equal(said.length, 0);
  L.tick({ time: 5 }, { own: true, free: false }); L.tick({ time: 6 }, { own: true, free: false });
  assert.deepEqual(said, ["Each move asks 1 flashcard."]);
});

test("what lies on a foe is only spoken of when a card in the hand does something with it", () => {
  assert.equal(setsOff("roots", ""), "splash");
  assert.equal(setsOff("wet", "spark"), "shock");
  assert.equal(setsOff("oil", "ember"), "blaze");
  assert.equal(setsOff("roots", "grove"), "");
  assert.equal(setsOff("roots", "tide"), "", "not built yet");
  const say = (hand) => { const said = [], store = shelf(); store.setItem("tamkeenCardWords", JSON.stringify({ free: 99 })); newLines({ say: (x) => said.push(x), store, clock: () => 1e6 }).tick(at({ id: 1, hp: 9, coat: "roots" }), { own: true, free: true, hand }); return said; };
  assert.deepEqual(say([{ name: "Vine Whip", element: "grove" }]), []);
  assert.deepEqual(say([{ name: "Vine Whip", element: "grove" }, { name: "Stampede", element: "" }]), ["Covered in roots! Stampede spreads them to the foes close by."]);
});

test("finds of one flashcard say so, the others keep their own words and their count", () => {
  assert.equal(findWords({ kind: "vault", cards: 1, letters: 0, can: true }), "Open · 1 flashcard");
  assert.equal(findWords({ kind: "satchel", cards: 1, letters: 25, can: true }), "Open · 25 letters + 1 flashcard");
  assert.equal(findWords({ kind: "crew", cards: 1, can: true }, "Till"), "Help Till remember · 1 flashcard");
  assert.equal(findWords({ kind: "waystone", cards: 1, can: true }), "");
  assert.equal(findWords({ kind: "satchel", cards: 13, letters: 25, can: true }), "");
  assert.equal(findWords({ kind: "satchel", cards: 1, letters: 25, can: false }), "");
  assert.equal(findHead("big"), "Opening the chest");
  assert.equal(findHead("waystone"), "");
});

test("the help page has its numbers from the rules", () => {
  const all = helpLines(true, { wake: 5, blows: 4 }).join(" ");
  assert.match(all, /Waking the boss or opening a sealed door asks 5\./);
  assert.match(all, /A boss needs one at each mark, and 4 at the last/);
  assert.equal(helpLines(false).length, 2);
});

test("the border keeps to the palette and to whole pixels, near the frame", () => {
  for (const [name, look] of Object.entries(LOOKS)) {
    let n = 0;
    const g = { fillStyle: "", fillRect(x, y, w, h) {
      n += w * h;
      assert.ok([x, y, w, h].every(Number.isInteger), `${name}: whole pixels`);
      assert.ok(look.c.includes(g.fillStyle), name);
      assert.ok(x < 20 || y < 20 || x + w > 160 || y + h > 210, `${name}: the word's place stays free (${x}, ${y})`);
    } };
    for (const t of [0.1, OUT_S, 1.3, 7.9]) drawBorder(g, 9, 9, 160, 210, look, t);
    assert.ok(n > 200, name);
  }
  const R = wayRound(10, 20);
  assert.equal(R.L, 60);
  assert.deepEqual([R.at(5).y, R.at(15).x, R.at(35).y, R.at(50).x], [0, 10, 20, 0]);
  assert.equal(R.corner(12), 2);
});

test("a held card is still at first and jogs more toward the end; a person's hold is half as long again, the computer's the same", () => {
  assert.deepEqual([jogAt(0.3, 45), jogAt(0.6, 0), jogAt(0.6, 45), jogAt(0.95, 0), jogAt(0.95, 45)], [0, 0, 1, -1, 1]);
  assert.equal(PRESS_S, 0.6);
  assert.equal(HOLD_S, 0.4);
});

test("the words are released with the big update; so is the living border, on a switch of its own", () => { assert.equal(PROTOTYPES.card_words.released, true); assert.equal(PROTOTYPES.card_magic.released, true); });
