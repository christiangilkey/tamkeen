// The aquarium redrawn to game/ART-STYLE.md (prototype "aquarium_art"; the owner, 2026-11-29: "Needs to be remade too"):
// hand-drawn pieces (game/art-src/fish/aq_*.aseprite, planned in plans/aquarium_parts.py) laid out at any tank size.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const SIZES = { aq_floor: [64, 12], aq_kelp: [216, 34], aq_grass: [216, 15], aq_rocks: [30, 16] };

test("a prototype; the old look stays for everyone else and while the pieces load", () => {
  assert.equal(PROTOTYPES.aquarium_art.released, false);
  const aq = read("web/js/game/aquarium.js");
  assert.match(aq, /const art = feature\("aquarium_art"\) \? loadParts\(\) : null;/);
  assert.match(aq, /if \(art && PARTS\.every\(\(n\) => art\[n\]\)\) drawTank\(ctx, w, h, now, art, water\);\s*else \{/);
  assert.match(aq, /const f = calm\(\) \? 0 : Math\.floor\(now \/ 250\) % PLANT_FRAMES;/, "the plants keep still with reduce motion");
});

test("the water is drawn by code, smooth and seamless, and still with reduce motion (the owner, 2026-11-29)", () => {
  const aq = read("web/js/game/aquarium.js");
  assert.match(aq, /const T = still \? 0 : \(2 \* Math\.PI \* \(now % LOOP\)\) \/ LOOP;/, "one clock, held at 0 with reduce motion");
  assert.match(aq, /if \(still \? wt\.at === 0 : wt\.at >= 0 && now - wt\.at < 33\) return;/, "painted once when still, at most 30 times a second");
  // every time term in the water turns a whole number of times per LOOP, so the last frame meets the first
  const body = aq.slice(aq.indexOf("function paintWater"), aq.indexOf("function drawTank"));
  const terms = [...body.matchAll(/(\d*\.?\d*)\s*\*\s*T\b|\bT\s*\*\s*\(k \+ 1\)|[+-] T\)/g)].map((m) => m[1] || "1");
  assert.ok(terms.length >= 8, "found the water's moving terms");
  for (const t of terms) assert.ok(Number.isInteger(Number(t)), `a whole number of turns per loop: ${t}`);
  for (const gone of ["aq_surface", "aq_water", "aq_deep"]) {
    assert.ok(!aq.includes(gone), `${gone} no longer used`);
    assert.ok(!existsSync(root(`web/game-art/fish/${gone}.png`)), `${gone}.png removed`);
  }
});

test("the kelp and sea grass: outlined round the outside in every one of the 12 frames", () => {
  for (const id of ["aq_kelp", "aq_grass"]) {
    const rows = read(`game/art-src/fish/plans/${id}.txt`).split(/\r?\n/).filter((l) => /^[.A-Za-z]+$/.test(l) && l.length > 100);
    const fw = 18;
    for (let k = 0; k < 12; k++) {
      for (let y = 0; y < rows.length; y++) for (let x = k * fw; x < (k + 1) * fw; x++) {
        const c = rows[y][x];
        if (c === "." || c === "K") continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (ny === rows.length) continue; // (the foot goes down into the sand)
          const inFrame = nx >= k * fw && nx < (k + 1) * fw && ny >= 0 && ny < rows.length;
          assert.ok(inFrame, `${id} frame ${k}: green at the frame's edge (${x - k * fw}, ${y})`);
          assert.notEqual(rows[ny][nx], ".", `${id} frame ${k}: green touching the water at (${x - k * fw}, ${y})`);
        }
      }
    }
  }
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
