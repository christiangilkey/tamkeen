// The game's menus as scenes (prototype "game_menus", web/js/game/gamemenus.js), the owner's picks of 2026-12-19: the
// raid's gathering ("The boss looms"), the Cookbook ("Kitchen table", in a bakery), Game words ("Your creature is ready").
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const at = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(at(p), "utf8");
const menus = read("web/js/game/gamemenus.js");

// (gamemenus.js draws, so it needs a page; what the Start button says is worked out here on its own)
const rule = menus.slice(menus.indexOf("export function startWords("), menus.indexOf("/**\n * The gathering of a raid as a scene")).replace("export ", "");
const startWords = new Function("t", `${rule}; return startWords;`)((s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]));

test("a prototype: the old menus stay for everyone until the owner releases it", () => {
  assert.match(read("web/js/prototype.js"), /game_menus: \{[^}]*released: false/);
  assert.match(read("web/js/game/raid-ui.js"), /feature\("game_menus"\) \? await gatherScene\([\s\S]{0,200}?: null;\s*const d = scene \|\| details\(/);
  assert.match(read("web/js/game/farm-ui.js"), /if \(feature\("game_menus"\)\) \{ cookbookAsScene\(game, changed\); return; \}/);
  assert.match(read("web/js/game/battle-ui.js"), /const scene = feature\("game_menus"\);/);
});

test("the raid can't be started alone, and only its opener starts it", () => {
  const alone = startWords({ host: true, players: 1, min: 2 });
  assert.equal(alone.ready, false);
  assert.equal(alone.text, "Needs 1 more player");
  assert.equal(startWords({ host: true, players: 2, min: 2 }).ready, true);
  assert.equal(startWords({ host: false, players: 4, min: 2 }).ready, false);
});

test("a player's name is written as text, never as HTML, and never translated", () => {
  assert.match(menus, /name\.textContent = !who \? t\("Empty"\) : who\.me \? t\("You"\) : who\.username;/);
  assert.doesNotMatch(menus, /innerHTML[^;]*username/);
  assert.doesNotMatch(menus, /h\(`[^`]*\$\{[^}]*username/);
});

test("players' creatures come only from the profiles their apps already share, checked on arrival", () => {
  const ui = read("web/js/game/raid-ui.js");
  const scene = ui.slice(ui.indexOf("async function gatherScene("), ui.indexOf("export async function gather("));
  assert.match(scene, /cleanProfiles\(await social\.gameProfiles\(\[id\]\)\)/);
  assert.match(scene, /if \(!m\.id\) return null;/, "nothing known of a player: a shadow");
});

test("the pictures the scenes use are there", () => {
  for (const f of ["farm/bakery.png", "farm/honey_jar.png", "hall/champion_hidden.png", "battle/pad_player.png"]) assert.ok(existsSync(at(`web/game-art/${f}`)), f);
});
