// The pause page (prototype pause_page): what is easy to break without seeing it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const page = read("web/js/game/pausepage.js"), ui = read("web/js/game/livebattle-ui.js"), css = read("web/css/stone.css");

test("off, the pause box is the one it was; on, it needs the stone", () => {
  assert.match(ui, /STONE && pausePageOn\(\) \? await pausePage\(\{/);
  assert.match(ui, /\}\) : await pauseBox\(help \? t\("How to play"\) : t\("Paused"\)/);
  assert.match(ui, /if \(pausePageOn\(\)\) pageLook\(back\);/);
});

test("the two ways on stay in sight: outside what scrolls, Keep playing has the focus, closing it any way keeps playing", () => {
  assert.match(page, /m\.body\.after\(foot\)/);
  assert.match(page, /foot\.lastElementChild\.focus\(/);
  assert.match(page, /let go = false;/);
});

test("how to walk is said for what the player holds, once, under How to play", () => {
  assert.match(page, /device === "touch" \? t\("Tap or drag to walk\."\)/);
  assert.match(ui, /help: \[walkWords\(padInUse\(\) \? "pad" : device\), \.\.\.helpOf\(says\)\]/);
});

test("letters are only spaced where they stand alone, and every colour is a name", () => {
  const rules = css.split("\n").filter((l) => l.includes(".st-box.pp"));
  assert.ok(rules.length > 30);
  for (const l of rules.filter((x) => x.includes("letter-spacing"))) assert.match(l, /:not\(:lang\(ar\), :lang\(fa\), :lang\(hi\), :lang\(th\)\)/);
  for (const l of rules) assert.doesNotMatch(l, /#[0-9a-f]{3,6}\b/i);
});
