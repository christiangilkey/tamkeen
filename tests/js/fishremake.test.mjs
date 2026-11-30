// The 11 flattest fish redrawn to game/ART-STYLE.md (prototype "aquarium_art"; the owner, 2026-11-29: "I think some of
// the fish that are lower quality too"): game-art/fish/remade/<id>.png, drawn in Aseprite (game/art-src/fish/remade/)
// from the plans fish_remake.py writes. Everyone else keeps the first drawings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { FISH, FISH_ART, REMADE_FISH } from "../../web/js/game/fishdata.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");

test("only behind the prototype, and a sprite made with it on is kept apart from one made with it off", () => {
  assert.equal(PROTOTYPES.aquarium_art.released, false);
  const art = read("web/js/game/fishart.js");
  assert.match(art, /return REMADE_FISH\.has\(sp\) && feature\("aquarium_art"\) \? `fish\/remade\/\$\{sp\}\.png` : `fish\/\$\{sp\}\.png`;/);
  assert.match(art, /const key = `\$\{sp\}\|\$\{tier\}\|\$\{file\}`;/);
  assert.match(art, /loadImage\(file\)/);
});

test("each redrawn fish is a real fish, at the fish size, with its first drawing kept, its plan and its Aseprite source", () => {
  const ids = new Set(FISH.map((f) => f.id));
  const [w, h] = FISH_ART;
  assert.equal(REMADE_FISH.size, 11);
  for (const id of REMADE_FISH) {
    assert.ok(ids.has(id), `${id} is a fish`);
    for (const f of [`web/game-art/fish/remade/${id}.png`, `web/game-art/fish/${id}.png`]) {
      const png = readFileSync(root(f));
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], f);
    }
    assert.ok(existsSync(root(`game/art-src/fish/remade/${id}.aseprite`)), `${id}.aseprite`);
    assert.match(read(`game/art-src/fish/plans/${id}.txt`), new RegExp(`^SIZE ${w} ${h}$`, "m"));
  }
  assert.match(read("web/js/game/data.js"), /for \(const id of REMADE_FISH\) extra\(`fish\/remade\/\$\{id\}\.png`, FISH_ART\);/);
});
