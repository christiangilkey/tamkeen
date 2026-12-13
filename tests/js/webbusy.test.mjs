// The web app never leaves the page while a game is on screen (the owner, v0.92.0: "There's a glitch that keeps
// kicking me from adventure mode and sending me to another tab"). Its quiet trip to Google for a new Drive pass
// (mobile/src/js/app.js renewQuietly) and the redraw after a sync ask busyNow() first; busyNow didn't count the
// battle screen (.live-wrap), so an Adventure run was reloaded away. It now counts everything webupdate.js BUSY does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("busyNow counts a game on screen: the battle, fishing, Adventure and its cover between areas", () => {
  const app = read("mobile/src/js/app.js");
  const list = (app.match(/const GAME_ON_SCREEN = "([^"]+)"/) || [])[1];
  assert.ok(list, "GAME_ON_SCREEN");
  const fn = app.slice(app.indexOf("function busyNow()"), app.indexOf("function busyNow()") + 900);
  assert.match(fn, /\$\{GAME_ON_SCREEN\}/, "busyNow looks for them");
  const mine = new Set(list.split(",").map((x) => x.trim()));
  for (const c of [".live-wrap", ".lore-cover"]) assert.ok(mine.has(c), c);
  const busy = (read("web/js/webupdate.js").match(/export const BUSY = "([^"]+)"/) || [])[1];
  assert.ok(busy, "webupdate.js BUSY");
  for (const c of busy.split(",").map((x) => x.trim())) assert.ok(mine.has(c) || /\.modal-back|\.tour/.test(c), `${c}: what blocks a reload for a new version blocks the trip to Google too`);
});

test("the trip to Google and the redraw after a sync both ask busyNow", () => {
  const app = read("mobile/src/js/app.js");
  const hop = app.slice(app.indexOf("function renewQuietly("), app.indexOf("function renewQuietly(") + 1800);
  assert.equal((hop.match(/busyNow\(\)/g) || []).length, 2, "before the check of Google, and again just before leaving");
});
