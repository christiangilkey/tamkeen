// The Item book's way back (owner, 2026-12-14: "There is no back button in the item book menu").
// The book used to open as a game sheet in the Battle screen's place: sheet() without `over` removes the sheet under
// it, so its close left the player outside the Battle screen with no way back there. Now it opens on top of the
// Battle screen, with the Battle screen's own "‹ Battle" back button, and closing it shows the Battle screen again.
// The UI files need the page (app.js), so this reads their source, as adventure.test.mjs does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../web/js/game/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const BOOK = read("advbook-ui.js"), BATTLE = read("battle-ui.js");

test("the Battle screen opens the Item book with a way back to itself", () => {
  assert.match(BATTLE, /openItemBook\(getGame\(\), \{ back: "Battle" \}\)/);
  assert.doesNotMatch(BATTLE, /openItemBook\(getGame\(\)\)/, "no call opens the book without a way back");
});

test("with `back`, the book opens on top of the screen it came from, with that screen's back button", () => {
  const fn = BOOK.slice(BOOK.indexOf("export function openItemBook"), BOOK.indexOf("const top = h(", BOOK.indexOf("export function openItemBook")));
  assert.match(fn, /export function openItemBook\(game, \{ back = null \} = \{\}\)/);
  // over: the Battle sheet stays underneath instead of being removed
  assert.match(fn, /sheet\(t\("Item book"\), [^\n]*\{ over: !!back \}\)/);
  // the same button as the Battle screen's kind pages (battle-ui.js .bt-back with chevronLeft), naming where it goes
  assert.match(fn, /class="ghost bt-back ab-back">\$\{lineIcon\("chevronLeft", 18\)\}<span><\/span><\/button>/);
  assert.match(BATTLE, /class="ghost bt-back">\$\{lineIcon\("chevronLeft", 18\)\}<span>Battle<\/span><\/button>/);
  assert.match(fn, /b\.querySelector\("span"\)\.textContent = t\(back\);/);
  assert.match(fn, /b\.onclick = close;/);
  assert.match(fn, /body\.append\(b\);/);
});
