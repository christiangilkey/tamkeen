// How a raid boss's attacks land (prototype "raid_fx", web/js/game/raidfx.js + raidfxart.js + raidfx-draw.js; the owner,
// 2026-12-23): each attack its own animation, in each element, only on ground it hurts, the same on every device.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTS, MAX_CUES, bossPose, cueLife, cuesFor, chainCues, gestureOf, GESTURE_IDS, hintsFor, onShape, thinFor, unsorted } from "../../web/js/game/raidfx.js";
import { ELEMENTS, PIECES, RAMPS, STARTS, VARIANTS, VERSION_RAMPS, colour, paint, rampOf, sizeFor } from "../../web/js/game/raidfxart.js";
import { DRAWN_IN, OWN, raidFxDrawer, recolour } from "../../web/js/game/raidfx-draw.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";
import { LOOKS } from "../../web/js/game/raidvariants.js";
import { elementOfVersion } from "../../web/js/game/raidelements.js";
import { teamFrom } from "../../web/js/game/partylive.js";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE, current } from "../../web/js/game/livebattle.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const field = () => { const cols = 60, rows = 40; return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 400, y: 400 }, foe: { x: 500, y: 300 } } }; };
const genome = (s, type) => ({ ...newGenome(s, type), growth: 0.9, loadout: ["tackle"] });
function battle(n = 4) {
  const b = CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, username: `u${i}`, cards: 300, team: teamFrom([genome(10 + i * 3, "ember")]) })), map: field(), boss: "forgetting", me: "p0", ask: () => ({ uid: "w", prompt: "a", options: ["b", "c"], answer: 0 }), rand: () => 0.41 });
  b.players.forEach((p, i) => { const f = current(p.inst, "me"); f.x = 420 + (i % 4) * 45; f.y = 380 + Math.floor(i / 4) * 40; });
  b.boss.x = 480; b.boss.y = 300;
  return b;
}
const zonesOf = (id, n) => { const b = battle(n); b.zones = []; CB.openZones(b, id); return CB.view(b, "p0").zones; };
const IDS = BOSS_MOVES.map((m) => m.id);

test("every raid attack has a gesture of its own, and no two share one", () => {
  assert.deepEqual(unsorted(IDS), []);
  const used = IDS.map((id) => ACTS[id][0]);
  assert.equal(new Set(used).size, IDS.length);
  for (const g of used) assert.ok(GESTURE_IDS.includes(g), g);
});

test("the pieces come from the attack alone: the same zone gives the same pieces, on ground it hurts", () => {
  for (const id of IDS) for (const z of zonesOf(id)) {
    const cues = cuesFor(z);
    assert.deepEqual(JSON.stringify(cues), JSON.stringify(cuesFor(JSON.parse(JSON.stringify(z)))), id);
    assert.ok(cues.length <= MAX_CUES, `${id}: ${cues.length}`);
    if (z.kind === "chain") { assert.ok(chainCues(z, [{ x: 0, y: 0 }, { x: 40, y: 0 }]).length > 2); assert.equal(chainCues(z, [{ x: 0, y: 0 }, { x: 400, y: 0 }]).length, 0); continue; }
    assert.ok(cues.some((c) => c.piece === "burst" || c.piece === "sprout"), `${id} shows something`);
    // (the middle of a ring that rolls out from the boss is the boss's own spot; a sweep turns)
    const own = z.kind === "ring" ? 1 : 0;
    const off = cues.filter((c) => !c.go && !onShape(z, c.x, c.y) && !(own && Math.hypot(c.x - z.x, c.y - z.y) < 2));
    assert.equal(off.length, 0, `${id}: ${off.length} pieces off its ground`);
    if (z.kind === "safe") assert.ok(cues.every((c) => Math.hypot(c.x - z.x, c.y - z.y) >= z.r), `${id}: the clear spot stays clear`);
    for (const h of hintsFor(z)) assert.ok(onShape(z, h.x, h.y), `${id} hint`);
  }
});

test("it lands when the rules land it: pieces show within 0.2 s, a rolling ring's where its wave is", () => {
  for (const id of IDS) for (const z of zonesOf(id)) {
    if (z.kind === "chain") continue;
    const solid = cuesFor(z).filter((c) => !c.go && c.piece !== "scar"), first = Math.min(...solid.map((c) => c.t));
    assert.ok(first <= 0.2 && first >= -0.75, `${id} first at ${first}`);
    if (z.kind === "ring") for (const c of solid) { const d = Math.hypot(c.x - z.x, c.y - z.y); if (d > 2) assert.ok(Math.abs(c.t - (CB.WAVE_S * (d - z.r0)) / (z.r1 - z.r0)) < 0.12, `${id} at ${d}`); }
    if (!z.stay && z.kind !== "ring") assert.ok(solid.every((c) => c.t < 0.5), `${id}: nothing starts long after`);
  }
});

test("each element paints each piece its own way, in the game's own colours only", () => {
  const seen = new Set(), R64 = new Set("2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0".split(" "));
  assert.equal(R64.size, 64);
  for (const el of Object.keys(ELEMENTS)) for (const piece of Object.keys(PIECES)) {
    const f = paint(el, piece, sizeFor(piece, 22), 0, 2);
    assert.deepEqual(f.px, paint(el, piece, sizeFor(piece, 22), 0, 2).px, "painted the same twice");
    const all = Array.from({ length: PIECES[piece].frames }, (_, i) => paint(el, piece, sizeFor(piece, 22), 0, i));
    assert.ok(all.some((q) => q.px.some((c) => c >= 0)), `${el} ${piece} is not empty`);
    seen.add(all.flatMap((q) => Array.from(q.px)).map((c) => (c >= 0 ? 1 : 0)).join("")); // (its outline alone)
    assert.equal(colour(f, RAMPS[el]).length, f.w * f.h * 4);
  }
  assert.equal(seen.size, 6 * Object.keys(PIECES).length, "no two alike even without colour");
  for (const r of [...Object.values(RAMPS), ...Object.values(VERSION_RAMPS)]) { assert.equal(r.length, 8); for (const c of r) assert.ok(R64.has(c.slice(1)), c); }
  for (const boss of Object.keys(LOOKS)) for (const look of Object.keys(LOOKS[boss])) { assert.ok(ELEMENTS[elementOfVersion(boss, look)], `${boss}/${look}`); assert.equal(rampOf(elementOfVersion(boss, look), `${boss}/${look}`).length, 8); }
});

test("nothing flashes: no burst goes from bright to dark and back three times in a second", () => {
  for (const el of Object.keys(ELEMENTS)) {
    const light = Array.from({ length: PIECES.burst.frames }, (_, i) => { const d = colour(paint(el, "burst", 32, 0, i), RAMPS[el]); let s = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3]) s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; return s; });
    const top = Math.max(...light); let turns = 0, dir = 0, last = light[0];
    for (const l of light) { if (Math.abs(l - last) < top * 0.1) continue; const d = Math.sign(l - last); if (dir && d !== dir) turns++; dir = d; last = l; }
    assert.ok(turns <= 5, `${el}: ${turns} turns in ${STARTS.burst.at(-1)} s`);
  }
});

/** A canvas that counts what is drawn on it, and where. */
function paper() {
  const drawn = []; let alpha = 1; const stack = [];
  return { drawn, save() { stack.push(alpha); }, restore() { alpha = stack.pop(); }, translate() {}, scale() {}, get globalAlpha() { return alpha; }, set globalAlpha(a) { alpha = a; }, drawImage(img, sx, sy, w, h, x, y) { drawn.push([alpha, sx, w, x, y]); } };
}
const make = () => ({ width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) });
const VIEW = { x0: 0, y0: 0, x1: 960, y1: 640 };
function play(id, { calm = false, dt = 1 / 60, until = 2.5, at = [0.3], stop = null } = {}) {
  const ctx = paper(), fx = raidFxDrawer({ ctx, calm: () => calm, element: () => "ember", version: () => "ifrit/base", make });
  let zones = zonesOf(id); const out = []; const warn = Math.max(...zones.map((z) => z.warn));
  for (let t = 0, k = 0; t < warn + until; t += dt) {
    const now = zones.map((z) => ({ ...z, t: z.t + t, landed: z.t + t >= z.warn, waiting: z.t + t < 0, warnT: Math.min(1, (z.t + t) / z.warn) })).filter((z) => z.t < z.warn + 0.5 + (z.stay || 0) && !(stop != null && z.t - z.warn > stop));
    fx.update({ zones: now, me: { x: 420, y: 380 }, allies: [{ x: 465, y: 380 }] }, dt, 16);
    ctx.drawn.length = 0; fx.ground(VIEW); fx.over(VIEW);
    if (k < at.length && t >= zones[0].warn - zones[0].t + at[k]) { out.push(ctx.drawn.map((d) => [...d])); k++; }
  }
  return { out, fx };
}

test("two devices with different frame rates draw the same pieces at the same moment", () => {
  for (const id of ["garble_rain", "babble_wave", "word_lattice", "lantern_wall", "chain_lightning"]) {
    const at = (l) => l.map((d) => d.slice(1).join()).sort();
    const a = at(play(id, { dt: 1 / 60 }).out[0]), b = at(play(id, { dt: 1 / 120 }).out[0]);
    const same = a.filter((x) => b.includes(x)).length;
    assert.ok(same / Math.max(a.length, b.length) > 0.8, `${id}: ${same} of ${a.length}/${b.length}`);
  }
});

test("it is all over a moment later, and an attack called off while it stood doesn't stand on", () => {
  for (const id of IDS) assert.equal(play(id, { until: 6.5 }).fx.busy, false, id);
  const cut = play("lantern_wall", { stop: 0.6, until: 2.2, at: [0.5, 2] });
  assert.ok(cut.out[0].length > 10);
  assert.ok(cut.out[1].length < 6, `${cut.out[1].length} pieces 1.4 s after it was called off`);
});

test("less movement: nothing falls or travels, and the picture holds still", () => {
  const still = play("garble_rain", { calm: true, at: [-0.2, 0.1, 0.25] });
  assert.equal(still.out[0].length, 0, "nothing falls");
  const spots = (l) => new Set(l.map((d) => d.slice(1).join()));
  const a = spots(still.out[1]), b = spots(still.out[2]);
  assert.ok(a.size > 0 && [...a].every((x) => b.has(x)));
});

test("the boss winds up and strikes on the moment it lands, whatever its warning's length", () => {
  for (const [boss, id] of [["forgetting", "garble_rain"], ["marid", "stopper_slam"], ["ifrit", "smoke_breath"], ["silat", "thorn_lash"], ["nasnas", "hop_crash"]]) for (const warn of [0.8, 1.2, 2.4]) {
    const before = bossPose(boss, id, -0.1, warn), at = bossPose(boss, id, 0, warn);
    assert.ok(at.frame > before.frame, `${boss} strikes`);
    assert.equal(bossPose(boss, id, 2, warn), null);
    const calm = bossPose(boss, id, -0.1, warn, 1, true);
    assert.deepEqual([calm.dx, calm.dy, calm.sx, calm.sy], [0, 0, 1, 1]);
  }
});

test("a new attack without a row still lands as something; the switch starts off", () => {
  assert.equal(gestureOf({ move: "not_there", kind: "cone" }), "breath");
  assert.equal(PROTOTYPES.raid_fx.released, false);
  void cueLife; void VARIANTS;
});

test("an attack's own drawing takes its place as soon as there is one, in the version's colours", () => {
  const ctx = paper(), mine = { width: 768, height: 96 }, seen = [];
  ctx.drawImage = (img) => seen.push(img);
  const fx = raidFxDrawer({ ctx, element: () => "ember", version: () => "ifrit/base", make, art: (move, part) => (move === "garble_rain" && part === "land" ? { img: mine, frames: 8 } : null) });
  const zones = zonesOf("garble_rain");
  for (let t = 0; t < zones[0].warn + 0.3; t += 1 / 60) { fx.update({ zones: zones.map((z) => ({ ...z, t, landed: t >= z.warn, warnT: 0 })), me: null, allies: [] }, 1 / 60, 16); seen.length = 0; fx.ground(VIEW); fx.over(VIEW); }
  assert.equal(seen.filter((i) => i === mine).length, zones.length); assert.ok(seen.length > zones.length, "the element's pieces stay round it");
  const d = recolour(new Uint8ClampedArray([0x90, 0x5e, 0xa9, 255, 255, 255, 255, 255, 0x90, 0x5e, 0xa9, 0]), RAMPS.ember);
  assert.deepEqual([...d], [0xfb, 0x6b, 0x1d, 255, 255, 255, 255, 255, 0x90, 0x5e, 0xa9, 0]);
  assert.deepEqual(DRAWN_IN, RAMPS.dusk.slice(0, 6)); assert.equal(OWN.sprout.map.length, PIECES.sprout.frames);
});

test("a ring's pieces keep out of its way through, and are down soon after it has passed", () => {
  for (const id of ["babble_wave", "flare", "thicket_ring", "bottle_undertow"]) for (const z of zonesOf(id)) {
    assert.ok(z.gap > 0, id);
    const list = cuesFor(z).filter((c) => !c.any && c.piece !== "scar");
    assert.ok(list.length > 20, id);
    for (const c of list) {
      const dx = c.x - z.x, dy = c.y - z.y, on = dx * Math.cos(z.gapAt) + dy * Math.sin(z.gapAt), off = Math.abs(dy * Math.cos(z.gapAt) - dx * Math.sin(z.gapAt));
      assert.ok(on < 0 || off >= z.gap / 2 + c.R * 0.7, `${id}: a piece leans over the way through`);
      assert.ok(cueLife(c) <= 0.56, `${id}: ${cueLife(c)} s`);
    }
  }
});

test("eight players: an attack under every creature throws up no more than one big attack does", () => {
  for (const id of ["echo_fog", "crackle", "shadow_step", "garble_rain"]) {
    const zones = zonesOf(id, 8).filter((z) => z.kind === "circle"), all = zones.map((z) => thinFor(cuesFor(z), zones.length));
    assert.ok(all.flat().filter((c) => c.piece === "sprout").length <= MAX_CUES, id);
    assert.ok(all.every((l) => l.some((c) => c.piece === "burst" || c.piece === "sprout")), `${id}: each spot still shows its hit`);
  }
  const one = cuesFor(zonesOf("echo_fog", 1)[0]);
  assert.equal(thinFor(one, 2).length, one.length); // (alone: all of it)
});
