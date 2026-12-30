// "Change words" (game/changewords.js) and the road between two zones, which asks nothing any more (Chris, 2026-12-30).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { folderRows } from "../../web/js/review/folderrows.js";
import { states } from "../../web/js/review/deck.js";
import { dayNumber } from "../../web/js/review/fsrs.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const today = dayNumber();

test("each folder says what is due and new in it, by the flashcards' own count", () => {
  const word = (uid, folders = []) => ({ uid, text: uid, meaning: `m ${uid}`, lang: "ar", folders });
  const all = [word("a", ["k"]), word("b", ["k"]), word("c"), word("d", ["t"])];
  const log = { a: [[Date.now() - 9 * 86400000, 3, today - 9]] }, cards = states(log);
  const rows = folderRows({ all, cards, folders: [{ uid: "k", name: "Kitchen" }, { uid: "t", name: "Travel" }, { uid: "x", name: "Empty" }], now: ["k"], lang: "ar", today });
  assert.deepEqual(rows.map((r) => r.id).slice(0, 3), ["", "k", "t"], "every word first; an empty folder is left out");
  const sum = (f) => rows.slice(1).reduce((n, r) => n + r[f], 0);
  for (const f of ["due", "fresh", "count"]) assert.equal(sum(f), rows[0][f], `${f}: the folders add up to every word`);
  assert.deepEqual(rows.map((r) => r.on), [false, true, false, false]);
});

test("through a road the next zone begins at once: no box, no question", () => {
  const ui = read("web/js/game/adventure-ui.js"), next = ui.slice(ui.indexOf("export async function wordsNext("), ui.indexOf("/** The run's end"));
  assert.match(next, /playArea\(/);
  assert.doesNotMatch(next, /openModal|openWordChoice|openChangeWords|wordsBetween/);
  assert.doesNotMatch(read("web/js/game/advdoors-ui.js"), /wordsBetween/);
});

test("the pause page has it where flashcards are asked, not over a card on the table; the choice ends the pause", () => {
  const box = read("web/js/game/livebattle-ui.js").split("function pauseBox(")[1].slice(0, 3000);
  assert.match(box, /\(CARDS \|\| ADV\) && feature\("practice_cards"\) && !el\.classList\.contains\("rp-on"\)/);
  assert.match(box, /words\.onclick = \(\) => changeWords\(m\)/);
  assert.match(read("web/js/game/livebattle-ui.js").split("function changeWords(")[1].slice(0, 400), /openChangeWords\(\{ picked: \(\) => m\.close\(\)/);
});

test("both word cards are made from one place, and the Words tile opens the same one", () => {
  assert.match(read("web/js/pages/review.js"), /\.\.\.gameWords\(\{/);
  assert.match(read("web/js/game/changewords.js"), /gameWords\(\{/);
  assert.match(read("web/js/game/battle-ui.js"), /feature\("practice_cards"\) && !play\) return import\("\.\/changewords\.js"\)/);
});
