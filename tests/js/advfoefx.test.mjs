// Each Adventure foe attack's own effect (prototype "adv_foe_fx", advfoefx.js; the owner, 2026-12-13: no more purple
// goop). Every foe, guardian and Word Collector move belongs to one family, so none falls back to the dusk burst once
// its family is drawn; and a landing's bursts are spread sensibly over its shape.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FAMILIES, FLY, FX_PLAY, familyOf, fxFile, fxSpots } from "../../web/js/game/advfoefx.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

test("every foe, guardian and Word Collector move has exactly one family", () => {
  const ids = new Set(FOE_MOVES.map((m) => m.id));
  for (const g of Object.values(GUARDIANS)) for (const m of g.moves || []) ids.add(m);
  const missing = [...ids].filter((id) => !familyOf(id));
  assert.deepEqual(missing, [], `moves without a family: ${missing.join(", ")}`);
  const seen = new Map();
  for (const [fam, f] of Object.entries(FAMILIES)) for (const m of f.moves) {
    assert.ok(!seen.has(m), `${m} is in both ${seen.get(m)} and ${fam}`);
    seen.set(m, fam);
  }
  for (const m of seen.keys()) assert.ok(ids.has(m), `${m} (family ${seen.get(m)}) is no foe or guardian move`);
});

test("each family says what it looks like and where it plays; the flying ones are families with an orb", () => {
  for (const [fam, f] of Object.entries(FAMILIES)) {
    assert.ok(f.look && f.where && f.moves.length, fam);
    assert.match(fxFile(fam, "land"), /^adventure\/foefx\/[a-z]+_land\.png$/);
  }
  const orbs = FOE_MOVES.filter((m) => m.zone && m.zone.kind === "orb").map((m) => familyOf(m.id));
  for (const fam of orbs) assert.ok(FLY.has(fam), `${fam} has an orb but no fly strip`);
  for (const fam of FLY) assert.ok(FAMILIES[fam], fam);
  assert.equal(FX_PLAY.foeland.ms.length, 8);
  assert.equal(FX_PLAY.foehit.ms.length, 6);
});

test("a creature's own move has no family (only foes' moves change)", () => {
  for (const id of ["tackle", "ember", "splash", "spark"]) assert.equal(familyOf(id), null, id);
});

test("bursts spread over the shape: one for a small circle, a run along a line, none for an orb's start", () => {
  assert.equal(fxSpots({ kind: "circle", x: 10, y: 20, r: 14 }).length, 1);
  assert.ok(fxSpots({ kind: "circle", x: 0, y: 0, r: 70 }).length >= 5);
  const line = fxSpots({ kind: "line", x: 0, y: 0, dx: 1, dy: 0, len: 240, w: 20 });
  assert.ok(line.length >= 5 && line.length <= 16);
  assert.ok(line.every((p, i) => i === 0 || (p.x > line[i - 1].x && p.delay > line[i - 1].delay)), "racing out along the line");
  assert.ok(line.every((p) => p.x > 0 && p.x < 240 && p.y === 0));
  assert.equal(fxSpots({ kind: "orb", x: 0, y: 0, r: 12 }).length, 0);
  const ring = fxSpots({ kind: "ring", x: 0, y: 0, r0: 10, r1: 150, gap: 60, gapAt: 0 });
  assert.ok(ring.length >= 8 && ring.length <= 16);
  assert.ok(ring.every((p) => Math.abs(Math.atan2(p.y, p.x)) > 0.2), "nothing in the ring's gap");
  const safe = fxSpots({ kind: "safe", x: 0, y: 0, r: 44 });
  assert.ok(safe.length > 0 && safe.every((p) => Math.hypot(p.x, p.y) > 44), "nothing in the dry spot");
  const cone = fxSpots({ kind: "cone", x: 0, y: 0, dx: 1, dy: 0, r: 150, half: 0.5 });
  assert.ok(cone.length === 6 && cone.every((p) => p.x > 0));
});

test("it is out for everyone (released by the owner, 2026-12-14)", () => {
  assert.ok(PROTOTYPES.adv_foe_fx);
  assert.equal(PROTOTYPES.adv_foe_fx.released, true);
});
