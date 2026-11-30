// The aquarium redrawn to game/ART-STYLE.md (prototype "aquarium_art"; the owner, 2026-11-29: "Needs to be remade too"):
// hand-drawn pieces (game/art-src/fish/aq_*.aseprite, planned in plans/aquarium_parts.py) laid out at any tank size.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const SIZES = { aq_surface: [32, 16], aq_water: [32, 16], aq_deep: [32, 16], aq_floor: [64, 12], aq_kelp: [48, 32], aq_grass: [56, 14], aq_rocks: [30, 16] };

test("a prototype; the old look stays for everyone else and while the pieces load", () => {
  assert.equal(PROTOTYPES.aquarium_art.released, false);
  const aq = read("web/js/game/aquarium.js");
  assert.match(aq, /const art = feature\("aquarium_art"\) \? loadParts\(\) : null;/);
  assert.match(aq, /if \(art && PARTS\.every\(\(n\) => art\[n\]\)\) drawTank\(ctx, w, h, now, art\);\s*else \{/);
  assert.match(aq, /const f = calm\(\) \? 0 : Math\.floor\(now \/ 420\) % 4;/, "the plants keep still with reduce motion");
});

test("each piece hand-drawn at its size from its plan, with its Aseprite source, listed for the app", () => {
  const data = read("web/js/game/data.js");
  for (const [id, [w, h]] of Object.entries(SIZES)) {
    const png = readFileSync(root(`web/game-art/fish/${id}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], id);
    assert.ok(existsSync(root(`game/art-src/fish/${id}.aseprite`)), `${id}.aseprite`);
    assert.match(read(`game/art-src/fish/plans/${id}.txt`), new RegExp(`^SIZE ${w} ${h}$`, "m"));
    assert.ok(data.includes(`["${id}", [${w}, ${h}]]`), `${id} listed in data.js`);
  }
});
