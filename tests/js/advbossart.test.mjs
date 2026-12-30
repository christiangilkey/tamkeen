// The Ifrit put out and the leviathan on its back (web/js/game/advboss-dress.js; pictures of 2026-12-25, boss/ifrit/out.png
// and boss/tide_leviathan/stranded.png): which frame shows when, that beaten they stay down, and that until the picture
// is there (its switch off, or still loading) the old stand-in shows.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TIDE } from "../../web/js/game/advboss-tide.js";
import { artSwitches } from "../../web/js/game/artgate.js";
import { bossDress } from "../../web/js/game/advboss-dress.js";
import { SHEETS } from "../../web/js/game/advboss-art.js";

const drew = [];
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === "drawImage") drew.push(a); }), set: (t, k, v) => { t[k] = v; return true; } });
const OUT = { name: "out", width: 672, height: 96 }, BACK = { name: "back", width: 896, height: 96 }, FALL = { name: "fall", width: 576, height: 96 };
const made = (has) => {
  const want = (f) => (f === "boss/ifrit/out.png" && has ? OUT : f === "boss/tide_leviathan/stranded.png" && has ? BACK : /faint|attack/.test(f) ? FALL : null);
  return bossDress({ ctx, want, strip: (f) => { const img = want(f); return img && { img, n: img.width / img.height, size: img.height }; } });
};
const ifrit = (show, more = {}) => ({ boss: "ifrit", x: 100, y: 100, face: -1, show: { fire: "burns", vents: [], now: 1, t: 1, ...show }, ...more });
const lev = (show, more = {}) => ({ boss: "tide_leviathan", x: 100, y: 100, face: -1, show: { tide: "dry", now: 1, t: 0.5, ...show }, ...more });

test("the Ifrit put out: three frames as the fire dies, four round, 200 ms each, and back up the same way", () => {
  const D = made(true), at = (show, now = 0) => D.frame(ifrit(show), now).sx / 96;
  assert.deepEqual([0, 0.05, 0.1].map((t) => at({ fire: "out", t })), [0, 1, 2]);
  assert.deepEqual([0, 200, 400, 600, 800].map((now) => at({ fire: "out", t: 0.5 }, now)), [3, 4, 5, 6, 3]);
  assert.deepEqual([0.1, 0.3, 0.5].map((t) => at({ fire: "flares", t })), [2, 1, 0]);
  assert.equal(D.frame(ifrit({ fire: "flares", t: 0.9 }), 0).img, FALL);
  assert.equal(D.frame(ifrit({ fire: "burns" }), 0), null, "burning, its usual picture");
});

test("the leviathan on its back: 128 wide, four round, three as it is hit, its feet where they were", () => {
  const D = made(true), at = (f, now = 0) => D.frame(f, now);
  assert.deepEqual([0, 200, 400, 600, 800].map((now) => at(lev(), now).sx / 128), [0, 1, 2, 3, 0]);
  assert.deepEqual([0, 0.4, 0.9, 1].map((hurtT) => at(lev({}, { hurt: true, hurtT })).sx / 128), [4, 5, 6, 6]);
  drew.length = 0;
  const tall = D.picture(lev(), 0, at(lev()), 100, 100);
  assert.deepEqual(drew[0], [BACK, 0, 0, 128, 96, -64, -90, 128, 96], "whole, in the middle, on the line every guardian stands on");
  assert.ok(tall > 40 && tall < 64, "its bar is just over its legs");
  assert.equal(D.noShadow(lev()), true, "its own long shadow, not the round one too");
});

test("beaten while it is down it stays down; beaten standing it falls as before", () => {
  const D = made(true);
  assert.equal(D.falls(ifrit({ fire: "out", t: 0.6 }, { leaving: true }), 0).img, OUT);
  assert.equal(D.falls(lev({}, { leaving: true, hurt: true, hurtT: 0.5 }), 0).sx, 0, "no rolling as it goes");
  assert.equal(D.falls(ifrit({ fire: "burns" }, { leaving: true }), 0), null);
  assert.equal(D.falls(lev({ tide: "swim" }, { leaving: true }), 0), null);
  assert.equal(D.falls({ boss: "forgetting", x: 0, y: 0 }, 0), null, "a boss with no such fight");
});

test("without the pictures, the stand-ins of before", () => {
  const D = made(false);
  assert.equal(D.frame(ifrit({ fire: "out", t: 0.5 }), 0).img, FALL);
  assert.equal(D.frame(lev(), 0).img, FALL);
  assert.equal(D.falls(lev({}, { leaving: true }), 0), null);
  assert.equal(D.noShadow(lev()), false);
});

const FX = { "boss/ifrit/flare_up.png": { name: "flare", width: 672, height: 112 }, "adventure/things/ifrit_vent.png": { name: "vent", width: 192, height: 48 }, "adventure/fx/ifrit_steam.png": { name: "steam", width: 576, height: 96 } };
/** The drawer with these of his effects in; every file asked for, and how many circles were drawn. */
const withFx = (...have) => {
  const asked = new Set(), n = { arcs: 0 }, pics = [];
  const c = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === "drawImage") pics.push(a); if (k === "arc") n.arcs++; }), set: (t, k, v) => { t[k] = v; return true; } });
  const want = (f) => { asked.add(f); return FX[f] && have.includes(FX[f].name) ? FX[f] : f === "boss/ifrit/out.png" ? OUT : /faint/.test(f) ? FALL : null; };
  return { D: bossDress({ ctx: c, want, strip: (f) => { const img = want(f); return img && { img, n: img.width / img.height, size: img.height }; } }), asked, n, pics };
};
const seen = (f) => ({ adv: { foes: [f] } });

test("the Ifrit's vents, 48 x 48 with the ground on row 44: ready breathes, boiling, dry; by code until the picture is there", () => {
  const f = ifrit({ vents: [{ x: 60, y: 80, ready: true, boils: false }, { x: 90, y: 80, ready: true, boils: true }, { x: 120, y: 80, ready: false, boils: false }] });
  const w = withFx("vent"); w.D.ground(seen(f), 0); w.D.ground(seen(f), 200);
  assert.deepEqual(w.pics.map((p) => p[1] / 48), [0, 2, 3, 1, 2, 3]);
  assert.deepEqual(w.pics[0].slice(3), [48, 48, 36, 36, 48, 48], "its ground line where the vent is, its middle on it");
  w.D.fx(seen(f), 0); assert.equal(w.n.arcs, 0, "its breath is in the picture");
  const o = withFx(); o.D.ground(seen(f), 0); o.D.fx(seen(f), 0);
  assert.ok(o.pics.length === 0 && o.n.arcs > 0, "the stand-in");
});

test("the steam that puts him out: once, on the ground layer, his feet on row 93; no smoke of ours, ever", () => {
  const out = (after) => ifrit({ fire: "out", now: 10 + after, outAt: 10, t: 0.01 }), w = withFx("steam");
  for (const t of [0, 0.13, 0.7, 0.8]) w.D.ground(seen(out(t)), 0);
  assert.deepEqual(w.pics.map((p) => p[1] / 96), [0, 1, 5], "six frames, then gone");
  assert.deepEqual(w.pics[0].slice(5), [52, 7, 96, 96]);
  w.D.fx(seen(out(0)), 0); assert.equal(w.n.arcs, 0);
  for (const have of [[], ["steam"], ["steam", "vent", "flare"]]) for (const t of [0.2, 0.5, 0.9]) {
    const q = withFx(...have), f = ifrit({ fire: "out", now: 14, outAt: 10, t });
    q.D.ground(seen(f), 0); q.D.frame(f, 0); q.D.fx(seen(f), 0);
    assert.equal(q.n.arcs, 0, "out: his own picture has his smoke");
    assert.ok(![...q.asked].some((x) => /smoke/.test(x)), "and no picture of smoke is asked for");
  }
});

test("flaring up: his six pictures once, 112 px, feet on row 106; until they are there, up the way he went down", () => {
  const w = withFx("flare"), at = (t) => w.D.frame(ifrit({ fire: "flares", t }), 0);
  assert.deepEqual([0, 0.2, 0.4, 0.6, 0.9, 1].map((t) => at(t).sx / 112), [0, 1, 2, 3, 5, 5]);
  w.D.picture(ifrit({ fire: "flares", t: 0.5 }), 0, at(0.5), 100, 100);
  assert.deepEqual(w.pics[0].slice(3), [112, 112, -56, -106, 112, 112]);
  w.D.fx(seen(ifrit({ fire: "flares", t: 0.5 })), 0); assert.equal(w.n.arcs, 0);
  assert.equal(withFx().D.frame(ifrit({ fire: "flares", t: 0.1 }), 0).img, OUT);
});

const LEAP = "boss/tide_leviathan/leap.png";
/** `fn` with the leap's strip in, though it waits to be redrawn; `row`: with another strip's row. */
const withLeap = (fn, row = {}) => { const was = SHEETS[LEAP]; SHEETS[LEAP] = { ...was, waits: false, ...row }; try { return fn(); } finally { SHEETS[LEAP] = was; } };

// The rest of the finished pictures (2026-12-25): the leviathan in the water and in the air, the Marid's rods and his throw.
const SIZES = { "boss/tide_leviathan/swim.png": [512, 96], "boss/tide_leviathan/dive.png": [640, 96], "boss/tide_leviathan/leap.png": [512, 96], "boss/tide_leviathan/wake.png": [512, 32], "boss/tide_leviathan/splash.png": [576, 64], "boss/tide_leviathan/stranded.png": [896, 96],
  "boss/marid/struck.png": [384, 96], "boss/marid/throw.png": [640, 96], "adventure/things/storm_rod.png": [192, 80], "adventure/things/storm_rod_bent.png": [256, 48], "adventure/fx/storm_rod_fly.png": [32, 48], "adventure/things/iron_rod.png": [32, 48], "boss/ifrit/flare_up.png": [672, 112], "adventure/things/ifrit_vent.png": [192, 48], "adventure/fx/ifrit_steam.png": [576, 96] };
const pngSize = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
/** The drawer with every picture in: what it draws, each as [file, its frame's left edge, ...where], and the turns it makes. */
const all = () => {
  const drew = [], turns = [], c = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === "drawImage") drew.push([a[0].file, ...a.slice(1)]); if (k === "rotate") turns.push(a[0]); if (k === "scale") turns.push(`x${a[0]}`); }), set: (t, k, v) => { t[k] = v; return true; } });
  const want = (f) => (SIZES[f] ? { file: f, width: SIZES[f][0], height: SIZES[f][1] } : null);
  return { D: bossDress({ ctx: c, want, strip: (f) => { const img = want(f); return img && { img, n: img.width / img.height, size: img.height }; } }), drew, turns };
};

test("the strips in the game are the sizes the code cuts them by, each behind the switch", () => {
  for (const [f, row] of Object.entries(SHEETS)) { // (its row in advboss-art.js: whole pictures, and as many as its moments name)
    if (row.waits) { assert.ok(!fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), `${f} is in: take its waits out`); continue; }
    const [w, h] = pngSize(f); assert.equal(h, row.h, f); assert.equal(w % row.w, 0, f); if (row.parts) assert.equal(w / row.w, row.parts.length, f);
  }
  for (const [f, size] of Object.entries(SIZES)) if (!(SHEETS[f] || {}).waits) { assert.deepEqual(pngSize(f), size, f); if (!/iron_rod/.test(f)) assert.deepEqual(artSwitches(f), ["adv_boss_ideas"], f); }
});

test("the leviathan's dive: its tail standing up is held longest, inside the same warning; then the leap, and flat on the sand", () => withLeap(() => {
  const { D } = all(), W = 1.7, up = W - TIDE.flyS, at = (t) => D.frame(lev({ tide: "swim", under: { t, till: up }, fly: t >= up ? 1 - (W - t) / TIDE.flyS : null }), 0), held = {};
  for (let t = 0; t < W; t += 0.01) { const fr = at(t), k = `${fr.name}${fr.i + 1}`; held[k] = (held[k] || 0) + 1; }
  assert.deepEqual(Object.keys(held), ["dive1", "dive2", "dive3", "dive4", "dive5", "leap1", "leap2", "leap3"]);
  assert.ok(held.dive4 >= 80 && Object.entries(held).every(([k, n]) => k === "dive4" || n < 20), JSON.stringify(held));
  const down = D.frame(lev({ t: 0.01 }), 0), after = D.frame(lev({ t: 0.1 }), 0);
  assert.equal(`${down.name}${down.i}`, "leap3"); assert.match(after.img.file, /stranded/);
  const foot = (fr) => { const q = all(); q.D.picture(lev({ t: 0.1 }), 0, fr, 100, 100); return q.drew[0].slice(5, 7); };
  assert.deepEqual(foot(down), foot(after), "and rolls over where it lies: no jump");
}));

test("until its leap is redrawn: never asked for, its old picture carried over whole in an arc; and a new strip needs only its row", () => {
  const f = (fly) => lev({ tide: "swim", fly }), q = all(), asked = new Set();
  assert.equal(SHEETS[LEAP].waits, true); assert.equal(artSwitches(LEAP), null, "and not named in artgate.js");
  const D = bossDress({ ctx: {}, want: (file) => { asked.add(file); return null; }, strip: () => null }); D.ground({ adv: { foes: [lev({ tide: "gone" })] } }, 0); D.frame(f(0.5), 0); D.frame(lev({ t: 0.01 }), 0); D.noShadow(lev({ tide: "back" }));
  assert.ok(asked.has("boss/tide_leviathan/swim.png") && !asked.has(LEAP));
  const at = (fly) => { q.drew.length = 0; const fr = { img: { file: "old" }, sx: 192, size: 96 }; const tall = q.D.picture(f(fly), 0, fr, 100, 100); return [q.drew.length, q.drew[0].slice(3, 5), tall]; };
  assert.deepEqual(at(0), [1, [96, 96], 90]); assert.deepEqual(at(0.5), [1, [96, 96], 124], "whole, lifted off the ground");
  assert.match(q.D.frame(lev({ t: 0.01 }), 0).img.file, /stranded/, "it comes down straight onto its back");
  // a strip of 6 pictures, 160 x 112, its ground line on row 100: the row says so, and the drawing follows
  const old = SIZES[LEAP]; SIZES[LEAP] = [960, 112];
  try { withLeap(() => { const p = all(), show = (fly) => p.D.frame(f(fly), 0); assert.deepEqual([0, 0.25, 0.5, 0.7, 0.9].map((t) => show(t).i), [0, 1, 2, 3, 4]); assert.equal(p.D.frame(lev({ t: 0.01 }), 0).i, 5); p.D.picture(f(0.5), 0, show(0.5), 100, 100); assert.deepEqual(p.drew[0], [LEAP, 320, 0, 160, 112, -80, -100, 160, 112]); }, { w: 160, h: 112, mid: 80, row: 100, air: [0.2, 0.4, 0.6, 0.8] }); } finally { SIZES[LEAP] = old; }
});

test("in the water its waterline is on its spot, the wake only where it stands in it, and no coil of it over dry sand", () => {
  const swim = (wet, more = {}) => { const q = all(), f = lev({ tide: "swim", wet, nudge: 0 }, more); q.D.picture(f, 0, q.D.frame(f, 0), 100, 100); return q; };
  const q = swim(Array(16).fill(true)), body = q.drew.filter((d) => /swim/.test(d[0])), wake = q.drew.filter((d) => /wake/.test(d[0]));
  assert.equal(body.length, 3); assert.ok(body.every((d) => d[6] === -90), "row 90 on the water"); assert.ok(wake.every((d) => d[6] === -14 && d[4] === 32), "row 14 there too");
  assert.ok(wake.reduce((n, d) => n + d[3], 0) < 115, "not a stripe from end to end");
  const dry = Array.from({ length: 16 }, (_, i) => i < 12), part = swim(dry); // (the last quarter of it over sand)
  assert.equal(part.drew.filter((d) => /swim/.test(d[0])).length, 1, "the coils there stay under"); assert.equal(part.drew[0][1], 0, "its neck always shows");
  assert.ok(swim(null, { face: 1 }).turns.includes("x-1"), "the other way round, mirrored");
  const s = all(); s.D.fx({ adv: { foes: [lev({ tide: "swim", now: 5.15, splash: { x: 40, y: 80, at: 5 } })] } }, 0); assert.deepEqual(s.drew[0], ["boss/tide_leviathan/splash.png", 96, 0, 96, 64, -8, 20, 96, 64]);
});

test("beaten in the water it goes under; heaving itself back it lies on its belly", () => {
  const { D } = all(), at = (leaveT) => D.falls(lev({ tide: "swim" }, { leaving: true, leaveT }), 0);
  assert.deepEqual([0, 0.15, 0.25, 0.5, 0.9].map((t) => at(t).i), [0, 1, 2, 3, 4]); assert.ok([0, 0.9].every((t) => at(t).name === "dive"));
  withLeap(() => { assert.equal(D.frame(lev({ tide: "back" }), 0).name, "leap"); assert.equal(D.noShadow(lev({ tide: "back" })), true); });
});

const storm = (show = {}, more = {}) => ({ id: 7, boss: "marid", x: 200, y: 100, face: -1, show: { storm: "well", rods: [], back: null, now: 10, ...show }, ...more });
test("the Marid's rods stand in their places among the creatures, the ground on row 79: ready, called, falling, lying, coming up", () => {
  const { D, drew } = all(), rod = (r, now = 0) => { drew.length = 0; const f = storm({ rods: [{ id: 1, x: 60, y: 80, state: "up", at: 0, until: 0, called: false, ...r }] }); const put = []; D.things({ adv: { foes: [f] } }, (y, k, o) => put.push([y, o]), () => true); assert.equal(put[0][0], 80, "sorted by its foot"); D.thing(put[0][1], now); return drew[0]; };
  assert.deepEqual(rod({}), ["adventure/things/storm_rod.png", 0, 0, 48, 80, 36, 1, 48, 80]); assert.equal(rod({}, 160)[1], 48);
  assert.equal(rod({ called: true })[1], 96); assert.equal(rod({ called: true }, 160)[1], 144);
  const bent = (at, until, now) => rod({ state: "bent", at, until }, now);
  assert.deepEqual(bent(9.9, 17), ["adventure/things/storm_rod_bent.png", 0, 0, 64, 48, 48, 33, 64, 48], "its foot at x 12, the ground on row 47");
  assert.deepEqual([bent(8, 17)[1], bent(8, 17, 300)[1], bent(3, 10.2)[1], rod({ state: "stuck", at: 10, until: 10.3 })[1]], [64, 128, 192, 192]);
});

test("struck, his four pictures once; his throw held over his head for most of the warning, and the rod flies from his hand to its circle, either way round", () => {
  const { D } = all();
  assert.deepEqual([0, 0.12, 0.24, 0.4].map((t) => D.frame(storm({ storm: "jolt", back: { x0: 0, y0: 0, at: 10 - t } }), 0).sx / 96), [0, 1, 2, 3]);
  const act = (u, face = -1) => storm({}, { face, act: { move: "marid_throw", t: u * 0.8, warnEnd: 0.8 } }), n = [0, 0, 0, 0, 0];
  for (let u = 0; u < 1.2; u += 0.01) n[D.frame(act(u), 0).sx / 128]++;
  assert.ok(n.every((k) => k > 5) && n[2] > 50, n.join());
  for (const face of [-1, 1]) {
    const q = all(), moves = [], c = { x: 200 + face * 90, y: 96 };
    for (const u of [0.781, 0.999]) { q.drew.length = q.turns.length = 0; q.at = []; q.D.fx({ adv: { foes: [act(u, face)] }, zones: [{ move: "marid_throw", foe: 7, x: c.x, y: c.y, landed: false }] }, 0); assert.match(q.drew[0][0], /rod_fly/); moves.push(q.turns[0]); }
    assert.ok(Math.sign(Math.sin(moves[0])) === face && Math.cos(moves[1]) < 0, `point first, then down: ${moves}`);
  }
  const torn = []; // (torn out, each keeps its place among the creatures: one behind him never crosses his face)
  D.things({ adv: { foes: [storm({ rods: [], pull: { at: 9.5, rods: [{ x: 180, y: 60 }, { x: 180, y: 130 }] } })] } }, (y, n, t) => torn.push([y, !!t.r.fly]), () => true);
  assert.deepEqual(torn, [[60, true], [130, true]]);
  assert.equal(all().D.frame(storm({ pull: { at: 9.9, rods: [] } }), 0).sx, 0); assert.equal(all().D.frame(storm({ pull: { at: 9.5, rods: [] } }), 0).sx, 128);
});
