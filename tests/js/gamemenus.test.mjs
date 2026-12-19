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

test("the raid's gathering names no move of the boss and describes none (the owner, 2026-12-19)", () => {
  const scene = menus.slice(menus.indexOf("export function raidGathering("), menus.indexOf("// ---------- the Cookbook"));
  assert.ok(scene.length > 1000);
  assert.doesNotMatch(scene, /gm-move|boss\.(move|text|element)/);
  assert.doesNotMatch(read("web/js/game/raid-ui.js"), /bossMove\(/);
  assert.doesNotMatch(read("web/css/app.css"), /\.gm-move/);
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

test("a long username is never cut: smaller first, then on two lines in the same plate", () => {
  const src = menus.slice(menus.indexOf("export function halves("), menus.indexOf("/** A player's name, always whole")).replace("export ", "");
  const halves = new Function(`${src}; return halves;`)();
  assert.deepEqual(halves("averyveryverylongnam"), ["averyveryv", "erylongnam"]);
  assert.deepEqual(halves("christopher_reads_a"), ["christopher_", "reads_a"], "breaks after the sign nearest the middle");
  assert.deepEqual(halves("a_bcdefghijklmnopqrs"), ["a_bcdefghi", "jklmnopqrs"], "not at a sign near the edge");
  for (const n of ["WWWWWWWWWWWWWWWWWWWW", "a.b", "nour_reads", "___________________."]) assert.equal(halves(n).join(""), n);
  for (const rule of read("web/css/app.css").match(/^\.gm-name[ .{][^{]*\{?[^}]*\}/gm)) assert.doesNotMatch(rule, /ellipsis|overflow: hidden/);
  assert.doesNotMatch(read("web/js/game/livebattle-ui.js"), /username \|\| ""\)\.slice\(0, 1\d\)/, "a username can be 20 long (schema.sql)");
});

test("the new Cookbook shows its own dish pictures, one for every recipe; the old one keeps dishes.png", async () => {
  const { RECIPES } = await import("../../web/js/game/farmuses.js");
  for (const [file, cell] of [["dishes_table", 40], ["dishes_list", 24]]) {
    const png = readFileSync(at(`web/game-art/farm/${file}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [RECIPES.length * cell, cell], file);
  }
  const farm = read("web/js/game/farm-ui.js");
  assert.match(farm, /big: dishIcon\(r, 80, `\$\{ART\}dishes_table\.png`\), icon: dishIcon\(r, 48, `\$\{ART\}dishes_list\.png`\)/, "twice their own size, so the pixels stay sharp");
  assert.match(farm, /const DISH_ART = `\$\{ART\}dishes\.png`/);
  assert.doesNotMatch(read("web/css/app.css").match(/^\.gm-dish \{.*\}/m)[0], /drop-shadow/, "the shadow is in the picture");
});
