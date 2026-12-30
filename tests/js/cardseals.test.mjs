// An attack's upgrades as wax seals on its card (prototype cards_seals; papyruscard.js): at most three drawn, broken as the
// card burns, shown on the first blow, explained in the items' own words, and nothing of the fight changed.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEALS_SEEN, STAMP_MS, newCardShow, sealAt, sealsOf } from "../../web/js/game/papyruscard.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { UP_IDS } from "../../web/js/game/advmoveup.js";
import { itemById } from "../../web/js/game/advitems.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const LIVE = read("web/js/game/livebattle-ui.js");
const pen = () => { const drawn = []; return { drawn, globalAlpha: 1, fillStyle: "", save() {}, restore() {}, fillRect(...a) { drawn.push(["rect", ...a]); }, drawImage(...a) { drawn.push(["img", ...a]); } }; };

test("three seals, then a number", () => {
  assert.deepEqual(sealsOf(["a", "b"]), { shown: ["a", "b"], more: 0 });
  assert.deepEqual(sealsOf(["a", "b", "c", "d", "e"]), { shown: ["a", "b", "c"], more: 2 });
  assert.deepEqual(sealsOf(null), { shown: [], more: 0 });
  assert.equal(SEALS_SEEN, 3);
});

test("whole while the card is, broken in two and gone before the last of it burns", () => {
  for (let i = 0; i < 3; i++) { const [a, b] = sealAt(i, 3, 0); assert.deepEqual(a, b); assert.equal(a.y, 0); }
  const [a, b] = sealAt(1, 3, 0.5); assert.ok(b.x > a.x && a.y > 0);
  assert.equal(sealAt(1, 3, 0.9), null);
  assert.ok(Math.abs(sealAt(0, 3, 0)[0].x) + 2 <= 6, "all on the card's 13 pixels");
});

test("broken with the card, they show once, on the first blow; without a card, or put away, nothing", async () => {
  let now = 1000; const due = [];
  const show = newCardShow({ over: () => false, quiz: () => ({ move: "m", card: true }), element: () => "tide", button: () => null, screenOf: () => null, worldOf: () => null, calm: () => false, clock: () => now, later: (fn, ms) => due.push([now + ms, fn]),
    seals: () => [{ img: "sinker", hits: true }, { img: "spring", hits: false }], sealRow: () => null });
  const go = async (ms) => { const end = now + ms; for (let i = 0; i < 50; i++) { await new Promise((r) => setImmediate(r)); const k = due.findIndex(([at]) => at <= end); if (k < 0) break; const [at, fn] = due.splice(k, 1)[0]; now = Math.max(now, at); fn(); } now = end; };
  const seen = () => { const p = pen(); show.stamps(p, (f) => f); return p.drawn.filter((d) => d[0] === "img").map((d) => d[1]); };
  const card = { classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getBoundingClientRect: () => ({ width: 0 }), append() {}, animate: null };
  show.hit(5, 5); assert.deepEqual(seen(), []);
  show.open(); show.in(card); show.turn(); await go(2000); const m = show.mark(); await go(600); await m.done; m.over();
  show.hit(50, 40); assert.deepEqual(seen(), ["sinker"], "the spring works on the wait, not on the blow");
  now += STAMP_MS + 1; assert.deepEqual(seen(), []); show.hit(50, 40); assert.deepEqual(seen(), [], "once");
  show.open(); show.in(card); const gone = show.back(); await go(400); await gone; show.end(); show.hit(1, 1); assert.deepEqual(seen(), []);
  show.close();
});

test("read in the items' own words; the row on the flashcard is a finger's size", () => {
  for (const id of UP_IDS) { const it = itemById(id); assert.ok(it.name && it.text, id); assert.ok("cd" in it.up || "dmg" in it.up || "coat" in it.up || "pull" in it.up); }
  assert.match(LIVE, /sealsSay = \(ups\) => ups\.map\(\(id\) => `\$\{t\(itemById\(id\)\.name\)\}: \$\{t\(itemById\(id\)\.text\)\}`\)/);
  assert.match(read("web/css/app.css"), /\.pc-seals, [^{]*\{[^}]*min-width: 44px; min-height: 44px;/);
});

test("hidden, and only a picture of what adv_move_ups does", () => {
  assert.equal(ON.cards_seals, true);
  assert.match(LIVE, /const SEALS = HAND && ADV && feature\("cards_seals"\);/);
  assert.ok(!/cards_seals/.test(read("web/js/game/advbattle.js") + read("web/js/game/advmoveup.js")));
});
