// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to be
// remade its boring", then of the drawings: "I like the rug option"). Where it lies, and that today's boxes stay as they were
// with the switch off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLOSE_MS, OPEN_MS, RUG_ART, drawRug, footOf, openness, placeRug, rugThings, slide, tapBox, thingArt, underRug, wordEnd } from "../../web/js/game/creaturerug.js";
import { FOODS } from "../../web/js/game/data.js";

const url = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(url(p), "utf8");
const habitat = read("web/js/game/habitat.js");
const W = 320, FIELD = { x: 0, w: 1200 }, FLOOR = { y: 2, h: 141 };
const meet = (a, b) => a.x < b.x + b.w - 2 && a.x + a.w > b.x + 2 && a.y < b.y + b.h - 2 && a.y + a.h > b.y + 2;
const ask = (more = {}) => placeRug({ at: { x: 600, y: 90 }, count: 3, wide: 66, field: FIELD, floor: FLOOR, cam: 440, W, ...more });
/** All that must hold wherever it lies, `at` the creature's feet. */
function sound(p, at, why, field = FIELD, floor = FLOOR) {
  const r = p.rect, mids = [...p.things.map((g) => g.x), p.mid].sort((a, b) => a - b);
  assert.ok(!("to" in p), `the creature isn't sent anywhere: ${why}`);
  assert.ok(r.x >= field.x && r.x + r.w <= field.x + field.w && r.y >= floor.y && r.y + r.h <= floor.y + floor.h, `on the field: ${why}`);
  assert.ok(p.cam >= field.x && p.cam + W <= field.x + field.w, `the camera stays on the field: ${why}`);
  assert.ok(r.x >= p.cam && r.x + r.w <= p.cam + W && at.x >= p.cam && at.x <= p.cam + W, `all of it in view, the creature too: ${why}`);
  for (let i = 1; i < mids.length; i++) assert.ok(Math.abs(mids[i] - mids[i - 1] - p.wide) < 0.01, `equally far apart: ${why} ${mids}`);
  assert.ok(Math.abs(mids[0] - r.x - (r.x + r.w - mids[mids.length - 1])) < 0.01, `the same margin at both ends: ${why}`);
  assert.equal(new Set(p.things.map((g) => g.y)).size, 1, `one line for the feet: ${why}`);
  assert.ok(p.things.every((g) => Math.abs(g.x - at.x) >= p.wide / 2), `no thing on the creature: ${why}`);
  const taps = p.things.map((g) => tapBox(g, p.word));
  taps.forEach((a, i) => {
    assert.ok(a.w >= 46 && a.h >= 44 && a.x >= p.cam && a.x + a.w <= p.cam + W && a.y + a.h <= floor.y + floor.h, `a finger's place: ${why}`);
    taps.forEach((b, k) => assert.ok(i === k || a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01, `none over another: ${why}`));
  });
}

test("a prototype, off for everyone until the owner says so; with it off the three boxes open as before", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.creature_rug);
  assert.match(habitat, /const rugOn = \(\) => feature\("creature_rug"\) && roomOn\(\);/);
assert.match(habitat, /if \(rugOn\(\)\) \{\n\s*try \{ openRug\(byKey\); return; \}\n[^\n]*\n\s*\}\n\s*openBoxes\(byKey\);/);
  assert.match(habitat, /function openBoxes\(byKey\) \{\n\s*acts\.classList\.remove\("rug", "waiting"\);\n\s*acts\.replaceChildren\(\);\n\s*for \(const a of actionsFor/);
});

test("the rug comes to the creature: anywhere on the field, both ways round, whatever the words need", () => {
  for (const wide of [46, 50, 58, 66, 72]) for (const rtl of [false, true]) for (const y of [24, 60, 90, 127, 142]) for (const x of [3, 30, 90, 160, 600, 1100, 1197]) for (const cam of [Math.max(0, Math.min(880, x - 160)), Math.max(0, Math.min(880, x - 40))]) {
    const at = { x, y }, why = JSON.stringify({ wide, rtl, x, y, cam }), p = ask({ at, wide, rtl, cam, words: () => 17 });
    sound(p, at, why);
    if (x > 160 && x < 1040) assert.ok(Math.abs(p.mid - x) < 0.01, `its own place is right where it stands: ${why}`);
    if (y > 26 && y < 116) assert.ok(Math.abs(p.things[0].y - y) <= 12, `on the things' line, or a few steps off: ${why}`);
    const xs = p.things.map((g) => g.x);
    assert.deepEqual(xs, [...xs].sort((a, b) => (rtl ? b - a : a - b)), why);
  }
});

test("where the ground is all one window (the cottage, the hall, the cave) the camera has nowhere to go and the rug shifts", () => {
  const field = { x: 0, w: W }, floor = { y: 70, h: 73 };
  for (let x = 6; x < 316; x += 5) for (const y of [84, 100, 127, 140]) { const p = ask({ at: { x, y }, field, floor, cam: 0 }); sound(p, { x, y }, `${x},${y}`, field, floor); assert.equal(p.cam, 0); }
});

test("the camera goes no further than it must, and not at all when all is in view", () => {
  assert.equal(ask({ wide: 46 }).cam, 440);
  const p = ask({ at: { x: 450, y: 90 } }); // (near the window's left side)
  assert.ok(p.cam < 440 && Math.abs(p.cam - (p.rect.x - 2)) < 0.01 || Math.abs(p.cam + W - (p.rect.x + p.rect.w + 2)) < 0.01, `${p.cam}`);
});

test("of the creature's places among the things, the one on the best ground, with no face behind them", () => {
  const cells = []; for (let x = 610; x < 760; x += 6) for (let y = 20; y < 140; y += 6) cells.push({ x, y });
  assert.ok(ask({ cells }).rect.x < ask().rect.x, "away from the water");
  const clear = ask(), g = clear.things[2], face = { x: g.x - 9, y: g.y - 30, w: 18, h: 17 }, p = ask({ faces: [face] });
  assert.ok(!p.things.some((t) => meet({ x: t.x - 19, y: t.y - 42, w: 38, h: 42 }, face)));
});

test("an egg keeps its exact spot, with two things", () => {
  for (const y of [104, 127]) {
    const p = ask({ at: { x: 160, y }, body: 40, count: 2, field: { x: 0, w: W }, cam: 0 });
    assert.equal(p.things.length, 2); assert.equal(p.mid, 160); sound(p, { x: 160, y }, `${y}`, { x: 0, w: W });
  }
});

test("a diamond of the weave under each middle", () => {
  const p = ask(), rug = { ...p, at: { x: 600, y: 90 }, opened: 0, closing: 0, from: 1, lit: null }, dia = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "drawImage" ? (pic, ...a) => { if (pic.file === "rug/diamond.png") dia.push(a[4] + 20); } : () => {}), set: () => true });
  drawRug(ctx, (file) => ({ file, height: 54, width: 10 }), rug, 1);
  assert.deepEqual(dia.sort((a, b) => a - b), [...p.things.map((g) => g.x), p.mid].sort((a, b) => a - b));
});

test("it lies on the ground: who stands on it stands on it, flowers and what is beyond lie under it, its own things are over all", () => {
  const p = ask();
  assert.ok(underRug(p, p.rect.y - 5)); assert.ok(!underRug(p, p.rect.y + 20), "a Muffle, a lamp post");
  assert.ok(underRug(p, p.rect.y + 20, true), "flowers"); assert.ok(!underRug(p, p.rect.y + p.rect.h + 4, true));
  const at = habitat.indexOf("for (const it of onRug) it.draw();"), field = habitat.indexOf("if (it.y > feet && !(rugOpen && under(it))) it.draw();");
  assert.ok(field > 0 && at > field, "drawn after everyone");
});

test("nobody moves because of the menu: the creature isn't walked anywhere, no Muffle makes way or walks on (the owner, 2026-12-29)", () => {
  const open = habitat.slice(habitat.indexOf("function openRug("), habitat.indexOf("function followRug("));
  assert.match(open, /pet\.path = \[\]; pet\.after = null; pet\.wait = Math\.max\(pet\.wait, 2\);/, "it stops where it is");
  assert.ok(!/walkTo|pet\.(x|y) = /.test(open));
  assert.ok(!/stepAside|asideStep|\.aside\b/.test(habitat));
  assert.match(habitat, /if \(!f\.walk\) continue;\n\s*if \(rug\) \{ f\.v = 0; gaitTick\(f\.gait, 0, 0, dt\); continue; \}/);
});

test("the camera glides there and back, jumps with reduce motion, and is the creature's again the moment it closes", () => {
  assert.match(habitat, /out = rug && !rug\.closing, want = out \? rug\.cam : cameraAt\(pet\.x\);/);
  assert.match(habitat, /camX = camReady && !\(out \? calm\(\) : camCut\) \?/);
  assert.match(habitat, /style\.left = `\$\{\(\(tapBox\(g, rug\.word\)\.x - rug\.shown\) \/ W\) \* 100\}%`;/, "the buttons go with it");
});

test("the lantern road's light goes out while it is out", () => {
  assert.match(habitat, /wispShown = Math\.max\(0, Math\.min\(1, wispShown \+ \(rug \? -dt : dt\) \/ 0\.2\)\);/);
  assert.match(read("web/js/game/lanternpath.js"), /const pic = wisp && shown > 0 &&/);
});

test("rug, things and words together: all are there from its first picture to its last, inside the cloth", () => {
  for (const at of [{ x: 600, y: 90 }, { x: 4, y: 90 }, { x: 1196, y: 140 }]) {
    const p = ask({ at, cam: Math.max(0, Math.min(880, at.x - 160)) }), rug = { ...p, at, opened: 0, closing: 0, from: 1, lit: null }, r = rug.rect;
    rug.things.forEach((g, i) => { g.art = thingArt(["feed", "dress", "pat"][i], "tide"); });
    for (let ms = 0; ms <= 200; ms += 10) {
      const open = openness(rug, ms), drawn = [], ctx = { fillRect() {}, drawImage(pic, x) { drawn.push([pic.file, x]); } };
      for (const it of rugThings(ctx, (file) => ({ file, width: 38, height: 34 }), rug, open)) it.draw();
      assert.equal(drawn.length, rug.things.length, `${ms} ms`);
      const from = Math.max(r.x + 8, Math.min(r.x + r.w - 8, at.x)), left = from - (from - r.x) * open, right = from + (r.x + r.w - from) * open;
      for (const g of rug.things) { const x = g.x + slide(rug, g, open); assert.ok(x > left + 10 && x < right - 10, `${ms} ms: ${x} in ${left}-${right}`); }
    }
  }
  assert.match(habitat, /style\.transform = open < 1 \? `translateX\(\$\{slide\(rug, g, open\) \* px\}px\)` : "";/, "each word goes with its thing");
});

test("the words lie on the weave, clear of the things' feet", () => {
  for (const [h, word] of [[48, 16], [56, 30]]) { assert.ok(wordEnd(h, word) - word >= footOf(h, word) - 5, `${h}`); assert.ok(wordEnd(h, word) <= h, `${h}`); }
});

test("no separate cloths any more, in the code or its style", () => {
  for (const f of ["web/js/game/creaturerug.js", "web/js/game/habitat.js"]) assert.ok(!/\bmats\b|\.rects\b/.test(read(f)), f);
  assert.ok(!/hab-acts\.mats/.test(read("web/css/app.css")));
});

test("open in 200 ms, away in 150 ms; at once with reduce motion; nothing before its pictures are here", () => {
  assert.equal(OPEN_MS, 200); assert.equal(CLOSE_MS, 150);
  const rug = { opened: 1000, closing: 0, from: 1 };
  assert.ok(openness(rug, 1000) >= 0.7, "wide enough for everything from its first picture on"); assert.equal(openness(rug, 1200), 1);
  assert.equal(openness(rug, 1000, true), 1);
  assert.equal(openness({ ...rug, opened: null }, 1000), 0); assert.equal(openness({ ...rug, opened: null }, 1000, true), 0);
  const going = { ...rug, closing: 2000 };
  assert.equal(openness(going, 2000), 1); assert.ok(openness(going, 2149) >= 0.7); assert.equal(openness(going, 2150), 0); assert.equal(openness(going, 2000, true), 0);
  assert.match(habitat, /stand\.every\(\(s\) => s === "ready"\)/);
  assert.match(habitat, /stand\.includes\("missing"\) \|\| now - rug\.asked > 1500\) \{[^\n]*openBoxes\(key\); return; \}/, "a picture that doesn't come: the boxes, never words on no rug");
  assert.match(habitat, /acts\.classList\.add\("rug", "waiting"\);/, "unseen from before they are laid");
  assert.match(read("web/css/app.css"), /\.hab-acts\.waiting \.hab-thing \{ opacity: 0; \}/, "nor any word");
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

test("every floor there is, at every width of the words and size of creature: always a place, all of it in the window", async () => {
  const { ROOM } = await import("../../web/js/game/room.js"), { BURROW } = await import("../../web/js/game/burrow.js");
  const H = 144, floors = { burrow: BURROW, room: ROOM };
  assert.equal(BURROW.floorTop, 98); // (45 deep: less than the rug is elsewhere)
  for (const [name, R] of Object.entries(floors)) for (const h of [48, 56]) for (const word of [12, 16, 17, 30, 34, 40]) for (const wide of [50, 58, 66, 72, 90]) for (const body of [40, 62, 62 * 4 / 3, 110]) for (const count of [2, 3]) for (const rtl of [false, true])
    for (const y of [R.walk.y0, 120, R.walk.y1]) for (let x = R.walk.x0; x <= R.walk.x1; x += 24) {
      const top = R.floorTop + 1, p = placeRug({ at: { x, y }, body, count, wide, words: () => word, h, rtl, field: { x: 0, w: W }, floor: { y: top, h: H - top }, cam: 0, W });
      const why = JSON.stringify({ name, h, word, wide, body, count, rtl, x, y }), r = p.rect, end = r.y + wordEnd(r.h, p.word, p.foot);
      assert.ok(r.x >= 0 && r.x + r.w <= W && r.y >= 0 && r.y + r.h <= H && end <= H, `in the window: ${why} ${JSON.stringify(r)}`);
      if (word <= 30) assert.ok(r.y >= top, `on the floor, not up the wall: ${why}`);
      assert.equal(p.things.length, count); assert.equal(p.cam, 0);
      for (const g of p.things) { const b = tapBox(g, p.word); assert.ok(b.x >= 0 && b.x + b.w <= W && b.y >= 0 && b.y + b.h <= H, `each button too: ${why}`); assert.ok(g.y - 42 >= 0, why); }
    }
});

test("whatever it is asked, it gives a place and never throws", () => {
  for (const h of [0, 5, 20, 44, 45, 60]) for (const at of [{ x: 160, y: 120 }, { x: -50, y: 900 }, { x: NaN, y: undefined }]) for (const w of [200, 320]) {
    const p = placeRug({ at, field: { x: 0, w }, floor: { y: 144 - h, h }, cam: 0, W: w });
    assert.ok([p.rect.x, p.rect.y, p.rect.w, p.rect.h, p.cam, p.mid, ...p.things.map((g) => g.x)].every(Number.isFinite), JSON.stringify([h, at, w, p]));
    assert.ok(p.rect.y >= 0 && p.rect.y + p.rect.h <= 144 && p.rect.x + p.rect.w <= w, JSON.stringify([h, at, w, p.rect]));
  }
});
