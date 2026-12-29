// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to be
// remade its boring", then of the drawings: "I like the rug option"). Where it lies, and that today's boxes stay as they were
// with the switch off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLOSE_MS, OPEN_MS, RUG_ART, SMALL, drawRug, footOf, kindOf, onRug, openness, placeRug, rugThings, slide, stepAside, tapBox, thingArt, underRug, wordEnd } from "../../web/js/game/creaturerug.js";
import { FOODS } from "../../web/js/game/data.js";

const url = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(url(p), "utf8");
const habitat = read("web/js/game/habitat.js");
const view = { x: 0, y: 2, w: 320, h: 141 };
const inside = (r, v = view) => r.x >= v.x && r.x + r.w <= v.x + v.w && r.y >= v.y && r.y + r.h <= v.y + v.h;
const meet = (a, b) => a.x < b.x + b.w - 2 && a.x + a.w > b.x + 2 && a.y < b.y + b.h - 2 && a.y + a.h > b.y + 2;
const ask = (more = {}) => placeRug({ at: { x: 160, y: 90 }, count: 3, wide: 66, view, ...more });
/** All that must hold wherever it lies. */
function sound(p, why, v = view) {
  assert.ok(p.rect && !p.rects, `one rug: ${why}`);
  assert.ok(inside(p.rect, v), `in the window: ${why}`);
  const mids = [...p.things.map((g) => g.x), ...(p.form === "row" && p.pet ? [p.pet] : [])].sort((a, b) => a - b);
  for (let i = 1; i < mids.length; i++) assert.ok(Math.abs(mids[i] - mids[i - 1] - p.wide) < 0.01, `equally far apart: ${why} ${mids}`);
  assert.ok(Math.abs(mids[0] - p.rect.x - (p.rect.x + p.rect.w - mids[mids.length - 1])) < 0.01, `the same margin at both ends: ${why}`);
  assert.equal(new Set(p.things.map((g) => g.y)).size, 1, `one line for the feet: ${why}`);
  const taps = p.things.map((g) => tapBox(g, p.word));
  taps.forEach((a, i) => {
    assert.ok(a.w >= 46 && a.h >= 44 && a.x >= v.x && a.x + a.w <= v.x + v.w && a.y + a.h <= v.y + v.h, `a finger's place: ${why}`);
    taps.forEach((b, k) => assert.ok(i === k || a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01, `none over another: ${why}`));
  });
}

test("a prototype, off for everyone until the owner says so; with it off the three boxes open as before", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.creature_rug);
  assert.match(habitat, /const rugOn = \(\) => feature\("creature_rug"\) && roomOn\(\);/);
  assert.match(habitat, /if \(rugOn\(\)\) \{ openRug\(byKey\); return; \}\n\s*acts\.classList\.remove\("rug"\);\n\s*acts\.replaceChildren\(\);\n\s*for \(const a of actionsFor/);
});

test("on open ground: one wide rug, the creature among its things and hardly moving", () => {
  const p = ask();
  assert.equal(p.form, "row");
  assert.equal(p.rect.h, 48);
  sound({ ...p, pet: p.to.x }, "open");
  assert.ok(Math.hypot(p.to.x - 160, p.to.y - 90) <= 33, "half a place at most");
  assert.equal(p.things.length, 3);
  assert.equal(p.to.y, p.things[0].y, "the creature on the same line");
});

test("equal places: four with a creature, three with an egg, three beside it, both ways round, whatever the words need", () => {
  for (const wide of [46, 50, 58, 66, 72]) for (const rtl of [false, true]) for (const y of [40, 90, 127, 140]) for (const x of [10, 60, 160, 250, 310]) {
    const why = JSON.stringify({ wide, rtl, x, y });
    const p = ask({ at: { x, y }, wide, rtl, words: () => 17 }), egg = ask({ at: { x: 160, y }, count: 2, still: true, body: 40, tallBody: 36, wide, rtl });
    assert.equal(p.form, "row", why);
    sound({ ...p, pet: p.to.x }, why);
    sound({ ...egg, pet: 160 }, `egg ${why}`);
    if (egg.form === "row") assert.equal(egg.things[0].y, y, `the egg on the things' line: ${why}`);
    const xs = p.things.map((g) => g.x);
    assert.deepEqual(xs, [...xs].sort((a, b) => (rtl ? b - a : a - b)), why);
  }
});

test("one width for every place, and a diamond of the weave under each middle", () => {
  assert.match(habitat, /count: list\.length, wide, words: deep,/);
  const p = ask(), rug = { ...p, at: p.to, opened: 0, closing: 0, from: 1, lit: null }, dia = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "drawImage" ? (pic, ...a) => { if (pic.file === "rug/diamond.png") dia.push(a[4] + 20); } : () => {}), set: () => true });
  drawRug(ctx, (file) => ({ file, height: 54, width: 10 }), rug, 1);
  assert.deepEqual(dia.sort((a, b) => a - b), [...p.things.map((g) => g.x), p.to.x].sort((a, b) => a - b));
});

test("at every edge and corner it stays inside the window and the creature keeps a place on it", () => {
  for (const x of [8, 40, 160, 280, 312]) for (const y of [20, 70, 140]) {
    const p = ask({ at: { x, y } });
    assert.equal(p.form, "row", `${x},${y}`);
    sound({ ...p, pet: p.to.x }, `${x},${y}`);
  }
});

test("clear ground first: never on a solid thing, water or a wall while there is any", () => {
  const boxes = [{ x: 150, y: 40, w: 20, h: 34 }];
  const spots = []; for (let x = 230; x < 320; x += 6) for (let y = 2; y < 60; y += 6) spots.push({ x, y });
  for (let x = 14; x < 310; x += 12) for (let y = 48; y < 140; y += 12) {
    const p = ask({ at: { x, y }, boxes, spots });
    assert.ok(!p.over, `${x},${y}`);
    sound({ ...p, pet: p.to && p.to.x }, `${x},${y}`);
    for (const b of boxes) assert.ok(!meet(p.rect, b), `${p.form} at ${x},${y}`);
    assert.ok(!spots.some((s) => s.x > p.rect.x + 3 && s.x < p.rect.x + p.rect.w - 3 && s.y > p.rect.y + 2 && s.y < p.rect.y + p.rect.h - 2), "off the water");
  }
});

test("what is low or thin doesn't stop it: the yard with the lantern road's lamp posts has the wide rug", () => {
  assert.equal(kindOf({ w: 14, h: 48 }), "thin", "a lamp post");
  assert.equal(kindOf({ w: 20, h: 16 }), "low", "a bush, flowers, a small stone");
  assert.equal(kindOf({ w: 40, h: 34 }), "solid"); assert.equal(kindOf({ w: 48, h: 60 }), "solid");
  const posts = [[88, 112], [152, 80], [200, 128]].map(([x, foot]) => ({ x: x - 7, y: foot - 48, w: 14, h: 48 }));
  const low = [{ x: 60, y: 100, w: 20, h: 12 }];
  for (let x = 20; x < 300; x += 14) for (const y of [84, 100, 116, 132]) {
    const p = ask({ at: { x, y }, posts, low, spots: [{ x: 88, y: 110 }, { x: 70, y: 106 }] });
    assert.equal(p.form, "row", `${x},${y}`); assert.equal(p.rect.h, 48); assert.ok(!p.over);
  }
  const p = ask();
  assert.ok(underRug(p, p.rect.y + 10), "a post whose foot is under the cloth stands behind it");
  assert.ok(!underRug(p, p.rect.y + p.rect.h + 4), "one nearer stands before it");
});

test("anywhere, however full: always one rug with everything on it, and never over the creature it lies beside", () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 400; n++) {
    const boxes = Array.from({ length: Math.floor(rnd() * 14) }, () => ({ x: rnd() * 300, y: rnd() * 120, w: 10 + rnd() * 60, h: 10 + rnd() * 60 }));
    const faces = Array.from({ length: Math.floor(rnd() * 3) }, () => ({ x: rnd() * 300, y: 10 + rnd() * 60, w: 18, h: 17 }));
    const at = { x: 8 + rnd() * 304, y: 30 + rnd() * 110 }, rtl = n % 2 === 0, wide = 46 + 2 * Math.floor(rnd() * 14);
    const p = ask({ at, boxes, faces, rtl, wide, reach: () => n % 3 !== 0 }), why = `${n} ${p.form} ${p.rect.h} ${p.over || ""}`;
    sound({ ...p, pet: p.to ? p.to.x : null }, why);
    assert.equal(p.things.length, 3);
    const hides = faces.some((f) => [p.rect, ...p.things.map((g) => ({ x: g.x - 19, y: g.y - 42, w: 38, h: 42 }))].some((b) => meet(b, f)));
    assert.ok(!hides || p.over, `a face: ${why}`);
    if (p.form === "short" && !p.to && n % 3) assert.ok(!meet(p.rect, { x: at.x - 20, y: at.y - 40, w: 40, h: 42 }), `not over the creature: ${why}`);
  }
  const none = ask({ boxes: [{ x: 0, y: 0, w: 320, h: 143 }] });
  assert.ok(none.over); assert.equal(none.things.length, 3, "Feed, Dress up and Pat can always be reached");
  assert.ok(underRug(none, 999), "laid over everything there");
});

test("on full ground a face is left clear while there is a place without one", () => {
  const boxes = [{ x: 0, y: 0, w: 320, h: 143 }], face = { x: 150, y: 40, w: 18, h: 17 };
  const p = ask({ boxes, faces: [face] });
  assert.ok(p.over);
  assert.ok(![p.rect, ...p.things.map((g) => ({ x: g.x - 19, y: g.y - 42, w: 38, h: 42 }))].some((b) => meet(b, face)));
});

test("no separate cloths any more, in the code or its style", () => {
  for (const f of ["web/js/game/creaturerug.js", "web/js/game/habitat.js"]) assert.ok(!/\bmats\b|\.rects\b/.test(read(f)), f);
  assert.ok(!/hab-acts\.mats/.test(read("web/css/app.css")));
});

test("it doesn't stroll off while the rug is out", () => {
  assert.match(habitat, /pet\.path = \[\]; pet\.after = null; pet\.wait = Math\.max\(pet\.wait, 2\);[^\n]*\n\s*if \(rug\.to && !egg/);
});

test("an egg can't walk: it keeps its exact spot, in the middle place, with two things", () => {
  for (const y of [104, 127]) { // (the yard's, the cottage's)
    const p = ask({ at: { x: 160, y }, body: 40, tallBody: 36, count: 2, still: true });
    assert.equal(p.form, "row"); assert.equal(p.to, null); assert.equal(p.things.length, 2);
    assert.deepEqual(p.things.map((g) => g.x), [160 - p.wide, 160 + p.wide]);
    assert.equal(p.things[0].y, y);
  }
});

test("a place the creature can't walk to isn't chosen", () => {
  const p = ask({ at: { x: 60, y: 90 }, reach: (q) => q.x < 100 });
  assert.ok(!p.to || p.to.x < 100);
});

test("a villager in the way steps off, one clear of it stays", () => {
  const r = { x: 100, y: 60, w: 100, h: 48 };
  const to = stepAside({ x: 110, y: 90 }, r, view);
  assert.ok(to.x <= 100 - 9); assert.ok(!onRug(to, r));
  assert.equal(stepAside({ x: 40, y: 90 }, r, view), null);
  assert.ok(stepAside({ x: 150, y: 56 }, r, view).y < 48, "one half hidden behind the things too");
  assert.ok(stepAside({ x: 110, y: 90 }, r, view, (p) => p.x > 150).x > 150, "only to where somebody can stand");
});

test("the elder, who has no walking pictures, is still drawn as he steps aside", () => {
  assert.match(habitat, /f\.mv = f\.frames \? null : \{ dx, dy \};/);
});

test("nobody walks through it while it is out, and the lantern road's light goes out", () => {
  assert.match(habitat, /if \(rug && standsOnRug\([^;]*rug\.rect\)\) \{ f\.to = null; f\.mv = null; f\.rest = 1; continue; \}/);
  assert.match(habitat, /wispShown = Math\.max\(0, Math\.min\(1, wispShown \+ \(rug \? -dt : dt\) \/ 0\.2\)\);/);
  assert.match(read("web/js/game/lanternpath.js"), /const pic = wisp && shown > 0 &&/);
});

test("open in 200 ms, away in 150 ms; at once with reduce motion; nothing before its pictures are here", () => {
  assert.equal(OPEN_MS, 200); assert.equal(CLOSE_MS, 150);
  const rug = { opened: 1000, closing: 0, from: 1 };
  assert.ok(openness(rug, 1000) >= 0.7, "wide enough for everything from its first picture on"); assert.equal(openness(rug, 1200), 1);
  assert.equal(openness(rug, 1000, true), 1);
  assert.equal(openness({ ...rug, opened: null }, 1000), 0); assert.equal(openness({ ...rug, opened: null }, 1000, true), 0);
  const going = { ...rug, closing: 2000 };
  assert.equal(openness(going, 2000), 1); assert.ok(openness(going, 2149) >= 0.7); assert.equal(openness(going, 2150), 0); assert.equal(openness(going, 2000, true), 0);
  assert.match(habitat, /rug\.files\.every\(/);
  assert.match(read("web/css/app.css"), /\.hab-acts\.waiting \.hab-thing \{ opacity: 0; \}/, "nor any word");
});

test("rug, things and words together: all are there from its first picture to its last, inside the cloth", () => {
  for (const form of [ask(), ask({ boxes: [{ x: 0, y: 0, w: 320, h: 143 }] }), ask({ count: 2, still: true, body: 40 })]) {
    const rug = { ...form, at: form.to || { x: 160, y: 90 }, opened: 0, closing: 0, from: 1, lit: null }, r = rug.rect;
    rug.things.forEach((g, i) => { g.art = thingArt(["feed", "dress", "pat"][i], "tide"); });
    for (let ms = 0; ms <= 200; ms += 10) {
      const open = openness(rug, ms), drawn = [], ctx = { fillRect() {}, drawImage(pic, x) { drawn.push([pic.file, x]); } };
      for (const it of rugThings(ctx, (file) => ({ file, width: 38, height: 34 }), rug, open)) it.draw();
      assert.equal(drawn.length, rug.things.length, `${ms} ms`);
      const from = rug.form === "row" ? rug.at.x : r.x + r.w / 2, left = from - (from - r.x) * open, right = from + (r.x + r.w - from) * open;
      for (const g of rug.things) { const x = g.x + slide(rug, g, open); assert.ok(x > left + 10 && x < right - 10, `${ms} ms: ${x} in ${left}-${right}`); }
    }
  }
  assert.match(habitat, /style\.transform = open < 1 \? `translateX\(\$\{slide\(rug, g, open\) \* px\}px\)` : "";/, "each word goes with its thing");
});

test("the words lie on the weave, clear of the things' feet", () => {
  for (const [h, word] of [[48, 16], [56, 30], [36, 16], [SMALL, 16]]) { assert.ok(wordEnd(h, word) - word >= footOf(h, word) - 5, `${h}`); assert.ok(wordEnd(h, word) <= h, `${h}`); }
});

test("each element's favourite food has its own bowl, and every picture is there", () => {
  for (const f of FOODS) assert.ok(RUG_ART.includes(thingArt("feed", f.loves)), f.name);
  for (const f of RUG_ART) assert.ok(existsSync(url(`web/game-art/${f}`)), f);
});

test("real buttons with the words, reached by keys, a controller and a screen reader", () => {
  assert.match(habitat, /<button type="button" class="hab-thing" role="menuitem"><span><\/span><\/button>/);
  assert.match(habitat, /firstElementChild\.textContent = t\(a\.word\);/);
  assert.match(habitat, /finger = 45 \* px, [^\n]*Math\.max\(50, finger,/, "never narrower than a fingertip");
const pad = read("web/js/gamepad.js");
  assert.match(pad, /const rug = rugOut\(\);\n\s*if \(rug\) \{ rug\.dispatchEvent\(new Event\("rugclose"\)\); return; \}/, "B rolls it up");
  assert.match(pad, /\|\| rv : rugOut\(\) \|\| document;/, "the highlight stays among its things");
});

test("the creature always stands on its rug or right beside it, and it never lies up behind it (the hub, 2026-12-29: one lay over the pond, away from the creature)", () => {
  const pond = []; for (let y = 4; y < 62; y += 6) for (let x = 120; x < 200; x += 6) pond.push({ x, y });
  const stalls = [{ x: 210, y: 20, w: 40, h: 50 }, { x: 255, y: 20, w: 40, h: 50 }, { x: 10, y: 0, w: 90, h: 60 }];
  for (const still of [false, true]) for (const x of [40, 100, 160, 220, 280]) for (const y of [62, 76, 90, 104, 126]) {
    const p = ask({ at: { x, y }, boxes: stalls, spots: pond, still, faces: [{ x: 230, y: 88, w: 14, h: 13 }] }), to = p.to || { x, y }, r = p.rect, why = JSON.stringify([x, y, still, p.form, r, p.to]);
    const front = r.y + footOf(r.h, p.word) - 42; // (where the things on it begin)
    assert.ok(r.y + r.h >= to.y - 6, `not up behind it: ${why}`); if (!still) assert.ok(Math.max(0, r.x - to.x - 24, to.x - 24 - r.x - r.w) <= 17 && front - to.y <= 17, `right beside it: ${why}`);
  }
});
