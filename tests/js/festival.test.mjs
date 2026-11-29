// The seasonal festival (prototype "seasons_festival", web/js/game/festival.js and festival-ui.js; the owner, 2026-11-28:
// Sundays only, all four seasons with the bunting recoloured and a table each, an order for 3 of the season's crops that
// pays 25 coins and the season's home decoration, "no words woken"), and the game-side order card it shares with the
// market's orders (ordercard.js; the owner: "the order page should be a little bit more fun and interesting").
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FESTIVALS, FESTIVAL_COINS, WANT_COUNTS, canFill, festivalOf, festivalOrder, fillFestival } from "../../web/js/game/festival.js";
import { ORDER_COINS } from "../../web/js/game/farmuses.js";
import { CROPS, farmOf, seasonOf } from "../../web/js/game/farm.js";
import { DECOR, itemById } from "../../web/js/game/data.js";
import { INDOOR } from "../../web/js/game/room.js";
import { newGenome } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const root = (rel) => new URL(`../../${rel}`, import.meta.url);
const read = (rel) => readFileSync(root(rel), "utf8");
const pngSize = (rel) => { const b = readFileSync(root(rel)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const saturday = new Date(2026, 10, 14, 12);
const sunday = new Date(2026, 10, 15, 12); // (a winter week)
const nextSunday = new Date(2026, 10, 22, 12); // (spring)
function game() {
  const c = newGenome(4242, "tide");
  c.growth = 0.5;
  const s = { review: {}, stats: {}, day: { key: "2026-11-15" }, items: {}, roster: [c], active: 0, creature: c, coins: 10, owned: [], decor: [], tags: [] };
  farmOf(s);
  return s;
}
const stock = (s, o, extra = 0) => { for (const w of o.wants) farmOf(s).barn[`${w.crop.id}:0`] = w.n + extra; };

test("only on Sundays, dressed for the week's season", () => {
  assert.equal(festivalOf(saturday), null);
  assert.equal(festivalOrder(game(), saturday), null);
  const f = festivalOf(sunday);
  assert.equal(f.season, seasonOf(sunday));
  assert.deepEqual(Object.keys(FESTIVALS), ["spring", "summer", "autumn", "winter"]);
  assert.notEqual(festivalOf(nextSunday).season, f.season, "the next Sunday's is the next season's");
});

test("the order: three different crops of the season (none rare), 3, 2 and 2 of them, the same for everyone on the day", () => {
  for (const day of [sunday, nextSunday, new Date(2026, 10, 1, 9), new Date(2026, 10, 8, 20)]) {
    const o = festivalOrder(game(), day);
    assert.equal(o.wants.length, 3);
    assert.equal(new Set(o.wants.map((w) => w.crop.id)).size, 3, "three kinds");
    for (const w of o.wants) assert.ok(!w.crop.rare && w.crop.season === seasonOf(day), `${w.crop.id} is ${seasonOf(day)}'s`);
    assert.deepEqual(o.wants.map((w) => w.n), WANT_COUNTS);
    assert.deepEqual(festivalOrder(game(), day).wants.map((w) => w.crop.id), o.wants.map((w) => w.crop.id), "the same for everyone");
    assert.equal(o.coins, FESTIVAL_COINS);
  }
  assert.equal(FESTIVAL_COINS, 5 * ORDER_COINS, "five ordinary orders' worth");
  assert.ok(CROPS.length);
});

test("filling it: the crops leave the barn commonest first, 25 coins, the season's lantern the first time; once a festival", () => {
  const s = game();
  const o = festivalOrder(s, sunday);
  assert.equal(canFill(o), false);
  assert.match(fillFestival(s, sunday), /enough/, "nothing in the barn yet");
  stock(s, o);
  const first = o.wants[0];
  farmOf(s).barn[`${first.crop.id}:2`] = 5; // (a rarer harvest of the first crop: kept, the commoner ones go first)
  const r = fillFestival(s, sunday);
  assert.deepEqual(r, { coins: 25, decor: FESTIVALS[seasonOf(sunday)].decor });
  assert.equal(s.coins, 35);
  for (const w of o.wants) assert.equal(farmOf(s).barn[`${w.crop.id}:0`] || 0, 0, w.crop.id);
  assert.equal(farmOf(s).barn[`${first.crop.id}:2`], 5);
  assert.ok(s.owned.includes(r.decor) && s.decor.some((d) => d.id === r.decor), "the lantern is yours, and stands at home");
  assert.equal(festivalOrder(s, sunday).done, true);
  assert.match(fillFestival(s, sunday), /filled/);
  assert.match(fillFestival(s, saturday), /Sundays/);
  // the next time that season comes round: coins again, no second lantern
  const later = new Date(2026, 11, 13, 12);
  assert.equal(seasonOf(later), seasonOf(sunday));
  const o2 = festivalOrder(s, later);
  assert.equal(o2.done, false);
  assert.equal(o2.gift, false);
  stock(s, o2);
  assert.deepEqual(fillFestival(s, later), { coins: 25, decor: null });
  assert.equal(s.owned.filter((id) => id === r.decor).length, 1);
});

test("no words woken, nothing for battles: it only pays coins and a decoration", () => {
  const code = read("web/js/game/festival.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""); // (its code, not its notes)
  assert.doesNotMatch(code, /\bwake\(|woken|attack|defence|\bxp\b/i);
});

test("the four lanterns: decorations never sold (a festival's prize), standing indoors, hand-drawn", () => {
  for (const f of Object.values(FESTIVALS)) {
    const it = itemById(f.decor);
    assert.ok(it && it.slot === "decor" && it.prize === "festival" && it.size === 32, f.decor);
    assert.ok(INDOOR.includes(f.decor.replace("decor/", "")), `${f.decor} stands indoors`);
    assert.deepEqual(pngSize(`web/game-art/${f.decor}.png`), [32, 32]);
    const name = f.decor.replace("decor/", "");
    assert.ok(existsSync(root(`game/art-src/festival/${name}.aseprite`)) && existsSync(root(`game/art-src/festival/plans/${name}.txt`)), name);
  }
  assert.equal(DECOR.filter((d) => d.prize === "festival").length, 4);
});

test("the art: each season's bunting and table, the hanging lantern, from their Aseprite sources and plans", () => {
  for (const f of Object.values(FESTIVALS)) {
    assert.deepEqual(pngSize(`web/game-art/festival/${f.bunting}.png`), [48, 12], f.bunting);
    assert.deepEqual(pngSize(`web/game-art/festival/${f.table}.png`), [36, 26], f.table);
  }
  assert.deepEqual(pngSize("web/game-art/festival/lantern.png"), [10, 16]);
  for (const src of ["bunting", "bunting_spring", "bunting_summer", "bunting_winter", "harvest_table", "spring_table", "summer_table", "winter_table", "lantern"]) {
    assert.ok(existsSync(root(`game/art-src/festival/${src}.aseprite`)), src);
  }
  for (const plan of ["autumn_festival.py", "seasons_festival.py", "bunting_winter.txt", "spring_table.txt"]) assert.ok(existsSync(root(`game/art-src/festival/plans/${plan}`)), plan);
});

test("released (the owner: \"I want everything to go out\"), and the village shows it only with the farm, on Sundays", () => {
  assert.equal(PROTOTYPES.seasons_festival.released, true);
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /const festOn = \(\) => farmOn\(\) && feature\("seasons_festival"\) && festivalNow\(\)/);
  assert.match(hab, /festivalScene\(out/);
  assert.match(hab, /festivalLights\(\)/);
  assert.match(hab, /openFestival\(/);
  // its Muffle keeps the table and the day's guests come to the square (festival-ui.js festivalSpot)
  assert.match(hab, /const spot = festOn\(\) \? festivalSpot\(f\.id\) : null;[^\n]*\n\s*if \(spot\) \{ f\.x = spot\.x; f\.y = spot\.y;/, "its Muffle keeps the table");
  assert.match(hab, /festivalExtras\(out/);
  assert.match(hab, /festivalOverlay\(ctx/);
});

test("a busier festival day (the owner: \"more going on\"): each season's falling things, decoration, guests' things, fireworks and treat cart, drawn in Aseprite", () => {
  const ui = read("web/js/game/festival-ui.js");
  for (const s of Object.keys(FESTIVALS)) {
    for (const name of [`fall_${s}`, `held_${s}`, `firework_${s}`, `treats_${s}`, `pole_${s}`]) {
      assert.ok(existsSync(root(`web/game-art/festival/${name}.png`)), name);
      assert.ok(existsSync(root(`game/art-src/festival/${name}.aseprite`)), `${name}'s Aseprite source`);
    }
    assert.deepEqual(pngSize(`web/game-art/festival/firework_${s}.png`), [105, 21], "five frames of 21 x 21");
    assert.deepEqual(pngSize(`web/game-art/festival/pole_${s}.png`), [12, 48]);
    const [fw, fh] = pngSize(`web/game-art/festival/fall_${s}.png`);
    assert.ok(fw % 7 === 0 && fw >= 21 && fh === 7, `fall_${s}: 7 x 7 each`);
    const [tw, th] = pngSize(`web/game-art/festival/treats_${s}.png`);
    assert.ok(tw % 32 === 0 && th === 30, `treats_${s}: frames of 32 x 30`);
  }
  // what the guests hold: each picture is its frames side by side, as HELD says
  const held = [...ui.matchAll(/(\w+): \{ w: (\d+), h: (\d+), seq: \[([\d, ]+)\]/g)];
  assert.equal(held.length, 4);
  for (const [, s, w, h, seq] of held) {
    const frames = Math.max(...seq.split(",").map(Number)) + 1;
    assert.deepEqual(pngSize(`web/game-art/festival/held_${s}.png`), [Number(w) * frames, Number(h)], s);
  }
  // the season's decoration on the grass
  const decos = [...ui.slice(ui.indexOf("export const DECO_ART")).split(";")[0].matchAll(/name: "(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(decos, ["flower_ring", "sun_mosaic", "pumpkins", "snowman"]);
  for (const name of decos) assert.ok(existsSync(root(`game/art-src/festival/${name}.aseprite`)) && existsSync(root(`web/game-art/festival/${name}.png`)), name);
  // the guests: the herald and the fisher, never the musician or the dancers (they come back with the glyph's first chapter)
  const guests = [...ui.slice(ui.indexOf("export const GUESTS")).split("\n")[0].matchAll(/id: "(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(guests, ["herald", "fisher"]);
  for (const id of ["musician", "dancer1", "dancer2"]) assert.ok(!guests.includes(id), id);
  // nothing moves with "reduce motion"; fireworks only after dark
  assert.match(ui, /if \(!fest \|\| still\) return;/);
  assert.match(ui, /const fw = dark > 0\.3 && img\(/);
  // the plans: hand-designed, every piece drawn in Aseprite from them
  for (const plan of ["festival_busy.py", "snowman.txt", "pumpkins.txt", "held_spring.txt", "pole_winter.txt"]) assert.ok(existsSync(root(`game/art-src/festival/plans/${plan}`)), plan);
});

test("the order card is the game side's: the market's orders use it too, kind when you're short", () => {
  const ui = read("web/js/game/farm-ui.js");
  const open = ui.slice(ui.indexOf("export function openOrder("), ui.indexOf("// ---------- slice 5"));
  assert.match(open, /openOrderCard\(/);
  assert.doesNotMatch(open, /details\(/, "no longer the study side's sheet");
  const card = read("web/js/game/ordercard.js");
  assert.match(card, /game-sheet order-sheet/, "the game panel's stepped frame");
  assert.match(card, /order-folk/, "the Muffle who asked");
  assert.match(card, /glyphsFor\(/, "its words in their forgotten script (no real word shows)");
  assert.match(card, /order-bar/, "a pixel bar for how many you have");
  assert.match(card, /\{0\} more to go: grow them on your farm\./);
  assert.doesNotMatch(card, /Grow some more first/);
  const css = read("web/css/app.css");
  assert.match(css, /\.order-bar \{[^}]*bar_frame\.png/);
  assert.match(css, /\.order-give \{[^}]*clip-path: polygon/, "a game button: pixel corners");
});
