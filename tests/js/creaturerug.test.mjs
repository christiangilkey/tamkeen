// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to be
// remade its boring", then of the drawings: "I like the rug option"). Where it lies, and that today's boxes stay as they were
// with the switch off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLOSE_MS, OPEN_MS, RUG_ART, RUG_H, footOf, openness, placeRug, rugThings, stepAside, tapBox, thingArt } from "../../web/js/game/creaturerug.js";
import { FOODS } from "../../web/js/game/data.js";

const url = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(url(p), "utf8");
const habitat = read("web/js/game/habitat.js");
const view = { x: 0, y: 2, w: 320, h: 141 };
const inside = (r, v = view) => r.x >= v.x && r.x + r.w <= v.x + v.w && r.y >= v.y && r.y + r.h <= v.y + v.h;
const meet = (a, b) => a.x < b.x + b.w - 2 && a.x + a.w > b.x + 2 && a.y < b.y + b.h - 2 && a.y + a.h > b.y + 2;
const ask = (more = {}) => placeRug({ at: { x: 160, y: 90 }, slots: [50, 66, 50], view, ...more });

test("a prototype, off for everyone until the owner says so; with it off the three boxes open as before", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.creature_rug);
  assert.match(habitat, /const rugOn = \(\) => feature\("creature_rug"\) && roomOn\(\);/);
  assert.match(habitat, /if \(rugOn\(\)\) \{ openRug\(byKey\); return; \}\n\s*acts\.classList\.remove\("rug"\);\n\s*acts\.replaceChildren\(\);\n\s*for \(const a of actionsFor/);
});

test("on open ground: one rug, the creature among its things and hardly moving, all inside the window", () => {
  const p = ask();
  assert.equal(p.form, "row");
  assert.ok(inside(p.rects[0]));
  assert.ok(Math.hypot(p.to.x - 160, p.to.y - 90) < 12, "a step at most");
  assert.equal(p.things.length, 3);
  const xs = [...p.things.map((g) => g.x), p.to.x].sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 48, "nobody stands on anybody's place");
  for (const g of p.things) assert.equal(g.y, p.rects[0].y + footOf(p.rects[0].h));
});

test("at every edge and corner it stays inside the window and the creature keeps a place on it", () => {
  for (const x of [8, 40, 160, 280, 312]) for (const y of [20, 70, 140]) {
    const p = ask({ at: { x, y } });
    assert.equal(p.form, "row", `${x},${y}`);
    assert.ok(inside(p.rects[0]), `${x},${y}`);
  }
});

test("right to left the order is mirrored", () => {
  const a = ask().things.map((g) => g.x), b = ask({ rtl: true }).things.map((g) => g.x);
  assert.deepEqual(a, [...a].sort((p, q) => p - q));
  assert.deepEqual(b, [...b].sort((p, q) => q - p));
});

test("never over or under what stands there, on water or a wall", () => {
  const boxes = [{ x: 150, y: 50, w: 20, h: 34 }, { x: 60, y: 100, w: 30, h: 30 }];
  const spots = []; for (let x = 200; x < 320; x += 6) for (let y = 2; y < 80; y += 6) spots.push({ x, y });
  for (let x = 14; x < 310; x += 12) for (let y = 20; y < 140; y += 12) {
    const p = ask({ at: { x, y }, boxes, spots });
    if (p.form === "over") assert.fail(`no place at ${x},${y}`);
    for (const r of p.rects) {
      assert.ok(inside(r));
      for (const b of boxes) assert.ok(!meet(r, b), `${p.form} at ${x},${y}`);
      assert.ok(!spots.some((s) => s.x > r.x + 3 && s.x < r.x + r.w - 3 && s.y > r.y + 2 && s.y < r.y + r.h - 2), "off the water");
    }
  }
});

test("with little room: a shorter rug beside the creature, then a mat for each thing, then all the same", () => {
  const wall = (x) => ({ x, y: 0, w: 10, h: 143 });
  const short = ask({ boxes: [wall(130), wall(186)] }); // (the creature between two walls: its things outside)
  assert.notEqual(short.form, "row");
  assert.equal(short.to, null, "it stays where it is");
  const mats = ask({ boxes: [wall(76), wall(156), wall(236)], at: { x: 40, y: 20 } });
  assert.equal(mats.form, "mats");
  assert.equal(mats.rects.length, 3);
  mats.rects.forEach((r, i) => mats.rects.forEach((q, k) => assert.ok(i === k || !meet(r, q))));
  const none = ask({ boxes: [{ x: 0, y: 0, w: 320, h: 143 }] });
  assert.equal(none.form, "over");
  assert.equal(none.things.length, 3, "Feed, Dress up and Pat can always be reached");
});

test("the cloths: a finger's place each, none over another, no thing and no word over the creature", () => {
  const wall = (x) => ({ x, y: 0, w: 10, h: 143 });
  for (const x of [30, 40, 120]) {
    const at = { x, y: 90 }, p = ask({ at, boxes: [wall(76), wall(156), wall(236)] });
    assert.equal(p.form, "mats");
    const xs = p.things.map((g) => g.x);
    assert.deepEqual(xs, [...xs].sort((q, r) => q - r), "Feed first");
    const pet = { x: x - 20, y: 52, w: 40, h: 38 }, taps = p.things.map((g) => tapBox(g));
    taps.forEach((a, i) => {
      assert.ok(a.w >= 50 && a.h >= 44 && a.y >= -8 && a.y + a.h <= 144);
      assert.ok(!meet({ x: a.x, y: a.y + a.h - 16, w: a.w, h: 16 }, pet), "the word");
      taps.forEach((b, k) => assert.ok(i === k || !meet(a, b)));
    });
  }
});

test("it doesn't stroll off while the rug is out", () => {
  assert.match(habitat, /pet\.path = \[\]; pet\.after = null; pet\.wait = Math\.max\(pet\.wait, 2\);[^\n]*\n\s*if \(rug\.to && !egg/);
});

test("an egg can't walk: it keeps its spot on the rug, with two things", () => {
  const p = placeRug({ at: { x: 160, y: 104 }, body: 40, tallBody: 36, slots: [66, 50], still: true, view });
  assert.equal(p.form, "row");
  assert.equal(p.to, null);
  assert.equal(p.things.length, 2);
  assert.ok(p.rects[0].y < 104 && p.rects[0].y + RUG_H > 104);
});

test("a place the creature can't walk to isn't chosen", () => {
  const p = ask({ at: { x: 60, y: 90 }, reach: (q) => q.x < 100 });
  assert.ok(!p.to || p.to.x < 100);
});

test("a villager in the way steps off, one clear of it stays", () => {
  const r = { x: 100, y: 60, w: 100, h: 48 };
  const to = stepAside({ x: 110, y: 90 }, [r], view);
  assert.ok(to.x <= 100 - 9);
  assert.equal(stepAside({ x: 40, y: 90 }, [r], view), null);
});

test("the elder, who has no walking pictures, is still drawn as he steps aside", () => {
  assert.match(habitat, /f\.mv = f\.frames \? null : \{ dx, dy \};/);
});

test("open in 200 ms, away in 150 ms; at once with reduce motion", () => {
  assert.equal(OPEN_MS, 200); assert.equal(CLOSE_MS, 150);
  const rug = { opened: 1000, closing: 0, from: 1 };
  assert.equal(openness(rug, 1000), 0); assert.ok(openness(rug, 1060) > 0.4); assert.equal(openness(rug, 1200), 1);
  assert.equal(openness(rug, 1000, true), 1);
  const going = { ...rug, closing: 2000 };
  assert.equal(openness(going, 2000), 1); assert.equal(openness(going, 2150), 0); assert.equal(openness(going, 2000, true), 0);
});

test("every thing is drawn once the rug is open, each at its own depth", () => {
  const p = ask(), drawn = [];
  const rug = { ...p, at: p.to, opened: 0, closing: 0, from: 1, lit: null };
  rug.things.forEach((g, i) => { g.art = thingArt(["feed", "dress", "pat"][i], "tide"); });
  const ctx = { fillRect() {}, drawImage(pic) { drawn.push(pic.file); } };
  for (const it of rugThings(ctx, (file) => ({ file, width: 38, height: 34 }), rug, 1, 500)) it.draw();
  assert.deepEqual(drawn, ["rug/bowl_tide.png", "rug/hat.png", "rug/mitten.png"]);
});

test("each element's favourite food has its own bowl, and every picture is there", () => {
  for (const f of FOODS) assert.ok(RUG_ART.includes(thingArt("feed", f.loves)), f.name);
  for (const f of RUG_ART) assert.ok(existsSync(url(`web/game-art/${f}`)), f);
});

test("real buttons with the words, reached by keys, a controller and a screen reader", () => {
  assert.match(habitat, /<button type="button" class="hab-thing" role="menuitem"><span><\/span><\/button>/);
  assert.match(habitat, /firstElementChild\.textContent = t\(a\.word\);/);
  assert.match(habitat, /Math\.max\(50, 45 \* px,/, "never narrower than a fingertip");
const pad = read("web/js/gamepad.js");
  assert.match(pad, /const rug = rugOut\(\);\n\s*if \(rug\) \{ rug\.dispatchEvent\(new Event\("rugclose"\)\); return; \}/, "B rolls it up");
  assert.match(pad, /\|\| rv : rugOut\(\) \|\| document;/, "the highlight stays among its things");
  assert.match(read("web/css/app.css"), /prefers-reduced-motion: reduce\) \{ \.hab-thing \{ animation: none; \} \}/);
});
