// Light inside buildings (prototype "indoor_lighting": game/indoorlight.js, drawn by game/indoor-ui.js). The owner,
// 2026-11-30: "I feel like there should be lighting effects inside as well, in the tavern, in the battle building, maybe
// we need a system for how light works inside buildings"; his picks (through the main chat): 1B 2B 3B 4B.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KINDS, PLACES, STYLE, TAVERN_WINDOW, flicker, indoorAmbient, placeLights, windowLight, windowLooks } from "../../web/js/game/indoorlight.js";
import { gradeAt } from "../../web/js/game/lighting.js";
import { nightShare } from "../../web/js/game/daylight.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");

test("a prototype until the owner releases it, built with his picks", () => {
  assert.equal(PROTOTYPES.indoor_lighting.released, true);
  assert.deepEqual(STYLE, { dim: "B", fire: "B", window: "B", night: "B" }, "1B cosy, 2B gentle flicker, 3B a patch of sun, 4B blue dark with warm pools");
});

test("the room's own light: cosy by day, a blue dark at night, the windowless hall dimmer than the cottage", () => {
  for (const h of [9, 12.5, 15]) {
    const out = gradeAt(h).amb, room = indoorAmbient(h, nightShare(h), PLACES.room.open), hall = indoorAmbient(h, nightShare(h), PLACES.hall.open);
    for (let i = 0; i < 3; i++) assert.ok(room[i] <= out[i] && hall[i] <= room[i], `${h}: never brighter than outside, the hall no brighter than the cottage`);
    assert.ok(room[0] >= room[2], `${h}: warmer, not bluer`);
    assert.ok(Math.min(...hall) > 150, `${h}: still bright enough to read by day`);
  }
  const night = indoorAmbient(23, 1, PLACES.room.open);
  assert.ok(night[2] > night[0] + 25, "night: blue");
  assert.ok(night.every((v) => v >= 80), "never nearly black: the room stays readable");
});

test("fires flicker gently, each at its own pace; still with reduce motion", () => {
  const seen = new Set();
  for (let t = 0; t < 5000; t += 37) { const f = flicker(t, 1); assert.ok(f > 0.85 && f < 1.15, String(f)); seen.add(f.toFixed(3)); }
  assert.ok(seen.size > 20, "it moves");
  assert.notEqual(flicker(1234, 1), flicker(1234, 2), "two fires out of step");
  assert.equal(flicker(1234, 1, STYLE, true), 1, "reduce motion: steady");
  const tav = placeLights("tavern", { now: 0, share: 1 });
  assert.equal(tav.length, 6, "the tavern's hearth and its five candles");
  assert.deepEqual(tav[0].slice(0, 2), [58, 100], "the hearth (tavernrules FIRE)");
  assert.deepEqual(tav[0][5], KINDS.fire.rgb);
  const hall = placeLights("hall", { share: 1 }), champ = placeLights("hall", { share: 1, champion: true });
  assert.equal(hall.length, 2, "the two braziers");
  assert.notDeepEqual(hall[1].slice(0, 2), champ[1].slice(0, 2), "beside the champion's dais the brazier stands elsewhere");
  assert.ok(placeLights("room", { share: 0 })[0][3] < placeLights("room", { share: 1 })[0][3], "a fire shows more as the room darkens");
});

test("the sun through a window: a patch on the floor that moves with the hour, faint blue at night", () => {
  const morning = windowLight("room", 8.5, nightShare(8.5)), evening = windowLight("room", 17.4, nightShare(17.4));
  assert.ok(morning.length && evening.length);
  assert.ok(morning[0].quad[2][0] !== evening[0].quad[2][0], "it moves");
  assert.ok(Math.sign(morning[0].quad[3][0] - PLACES.room.windows[0].x0) !== Math.sign(evening[0].quad[3][0] - PLACES.room.windows[0].x0), "falling one way in the morning, the other in the evening");
  assert.ok(evening[0].rgb[2] < evening[0].rgb[0] - 60, "golden late in the day");
  const night = windowLight("room", 23, 1);
  assert.ok(night.length && night[0].rgb[2] > night[0].rgb[0] && night[0].a <= 0.1, "a faint blue patch of moonlight");
  assert.equal(windowLight("room", 12, 0, { ...STYLE, window: "A" }).length, 0);
});

test("the tavern's window by the time of day, each look fading into the next", () => {
  assert.deepEqual(TAVERN_WINDOW, { x: 139, y: 35, looks: ["dawn", "day", "dusk", "night"] });
  assert.deepEqual(windowLooks(12), [{ look: "day", a: 1 }]);
  assert.deepEqual(windowLooks(23), [{ look: "night", a: 1 }]);
  assert.equal(windowLooks(6.6)[0].look, "dawn");
  assert.equal(windowLooks(18.5)[0].look, "dusk");
  for (let h = 0; h < 24; h += 0.05) { const w = windowLooks(h); assert.ok(w.length >= 1 && w.length <= 2 && w[0].a === 1 && w.every((x) => x.a >= 0 && x.a <= 1), String(h)); }
});

test("drawn over everything in the room, in place of the flat night shade, with the same setting and step-down", () => {
  const hab = src("game/habitat.js"), tav = src("game/tavern.js");
  // (not under a sheet over the whole window: nobody sees those frames, habitat.js underSheet)
  assert.match(hab, /const indoorLv = \(now\) => \(\(inRoom\(\) \|\| inHall\(\)\) && feature\("indoor_lighting"\) && !underSheet \? lightLevel\(now\) : "off"\);/);
  assert.match(hab, /if \(dark && !outside\(\) && indoorLv\(now\) === "off"\) nightShade\(/, "lit: no flat shade under the furniture");
  assert.match(hab, /if \(dark && indoorLv\(now\) === "off"\) nightShade\(ctx, 0, 0, W, H, dark \* 0\.45\);/);
  const front = hab.indexOf("for (const it of yardItems) if (it.y > feet) { if (under(it)) beside(it.draw, false); else it.draw(); }"), lit = hab.indexOf("else if (ilv !== \"off\") indoorLight(ctx, {");
  assert.ok(front > 0 && lit > front, "after the furniture and the creature: they are lit too");
  assert.match(hab, /champion: inHall\(\) && championOn\(\)/);
  assert.ok(tav.indexOf("indoorLight(ctx, { place: \"tavern\"") < tav.indexOf("if (shown) placeSay();"), "the tavern: lit before the name over a creature");
  assert.ok(tav.indexOf("windowLooks(hour)") < tav.indexOf("if (art.fire) {"), "the window's sky first, then the fire, then the light");
  assert.match(tav, /if \(now - lastTs < FRAME_MIN_MS\) return;/, "60 a second at most");
  assert.match(tav, /lightWatch\.add\(/, "the fair step-down");
  const ui = src("game/indoor-ui.js");
  assert.match(ui, /if \(!calm\) for \(let i = 0; i < 9; i\+\+\)/, "no drifting dust with reduce motion");
  assert.match(ui, /ctx\.imageSmoothingEnabled = false;\n {2}ctx\.globalCompositeOperation = "multiply";/, "each art pixel lit as one: sharp");
});

test("the cottage's candles and chandelier light the room (prototype cottage_decor), not glowing twice", () => {
  const cu = src("game/cottage-ui.js"), hab = src("game/habitat.js");
  assert.match(cu, /export function decorLights\(game, now, still = false\)/);
  assert.match(cu, /if \(dark > 0\.05 && glow\) \{/, "its own glow only when the room isn't lit");
  assert.match(hab, /decorAfter\(ctx, game, now, dark, indoorLv\(now\) === "off"\)/);
  assert.match(hab, /extra: inRoom\(\) \? decorLights\(game, now, calm\(\)\) : \[\]/);
  // the what's-new line waits in every language for its notes() line at the release
  const line = readFileSync(new URL("../../tools/i18n/tr/de/indoor-lighting-release.txt", import.meta.url), "utf8");
  assert.match(line, /\nab77f06a\t\S/);
});

test("no patch of sun from a door (the owner, 2026-11-30: \"The light being let in from the door in the cottage doesn't make any sense\")", () => {
  for (const [place, P] of Object.entries(PLACES)) for (const w of P.windows) assert.ok(!w.door, `${place}: windows only`);
  assert.equal(PLACES.room.windows.length, 1, "the cottage: its window, not its shut door in the back wall");
  assert.equal(PLACES.hall.windows.length, 0, "the hall: its door is in the front wall, below the view");
  for (const h of [7, 9, 13, 17.4, 22]) {
    const p = windowLight("room", h, nightShare(h));
    assert.ok(p.every((x) => x.from === PLACES.room.windows[0]), `${h}: only from the window`);
    assert.equal(windowLight("hall", h, nightShare(h)).length, 0);
  }
});

test("the sun's patch lies on the floor under the creature, cast from the window's panes (the owner, 2026-11-30)", () => {
  // "the creature is walking in front of the light while the light is coming from the window but the light is shown in front of the creature"
  const hab = src("game/habitat.js"), tav = src("game/tavern.js"), ui = src("game/indoor-ui.js");
  const floor = hab.indexOf("else floorLight(ctx, { place: \"room\""), pieces = hab.indexOf("const pieces = inRoom() ? furniture() : [];");
  assert.ok(floor > 0 && pieces > floor, "on the floor before the furniture and the creature");
  assert.ok(tav.indexOf("floorLight(ctx, { place: \"tavern\"") < tav.indexOf("const things = [...PROPS.map("), "the tavern: before its tables and creatures");
  const lit = ui.slice(ui.indexOf("export function indoorLight("));
  assert.ok(!/soft-light/.test(lit.slice(0, lit.indexOf("// the window's beam"))), "nothing of the patch drawn over the lit room");
  // its shape follows from the window above: each pane cast out from the foot of the wall, in front of the window
  const W = PLACES.room.windows[0];
  for (const h of [8.5, 13, 17.4]) {
    const p = windowLight("room", h, nightShare(h));
    assert.equal(p.length, 4, `${h}: the four panes`);
    for (const { quad } of p) for (const [, y] of quad) assert.ok(y > W.floorLine && y < 144, `${h}: on the floor (${y})`);
    const xs = p.flatMap((x) => x.quad.map(([x0]) => x0));
    assert.ok(Math.min(...xs) > W.x0 - 40 && Math.max(...xs) < W.x1 + 40, `${h}: in front of the window`);
  }
  const reach = (h) => Math.max(...windowLight("room", h, nightShare(h)).flatMap((x) => x.quad.map(([, y]) => y)));
  assert.ok(reach(17.4) > reach(13), "a low sun throws it further into the room");
  const top = windowLight("room", 13, 0)[0].quad, bottom = windowLight("room", 13, 0)[2].quad;
  assert.ok(Math.min(...top.map(([, y]) => y)) > Math.max(...bottom.map(([, y]) => y)), "the top panes' light lands further out than the bottom ones'");
});
