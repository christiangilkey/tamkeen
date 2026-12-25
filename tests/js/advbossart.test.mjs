// The Ifrit put out and the leviathan on its back (web/js/game/advboss-dress.js; pictures of 2026-12-25, boss/ifrit/out.png
// and boss/tide_leviathan/stranded.png): which frame shows when, that beaten they stay down, and that until the picture
// is there (its switch off, or still loading) the old stand-in shows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bossDress } from "../../web/js/game/advboss-dress.js";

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

test("the Marid's rods: seven short bolts round the head when ready, one tall one when called, nothing on one that is bent or stuck", () => {
  const paths = []; let p = null;
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === "beginPath") paths.push((p = [])); if (p && (k === "moveTo" || k === "lineTo")) p.push([k, ...a]); }), set: (t, k, v) => { t[k] = v; return true; } });
  const D = bossDress({ ctx: g, want: () => null, strip: () => null });
  const lit = (more, now = 0, foe = {}) => { paths.length = 0; const r = { id: 1, x: 100, y: 100, state: "up", called: false, ...more }; D.aglow({ adv: { foes: [{ boss: "marid", x: 0, y: 0, show: { storm: "well", rods: [r] }, ...foe }] } }, now); return paths[0] || []; };
  for (const now of [0, 140, 280, 420]) {
    const ready = lit({}, now), xs = ready.map((q) => q[1] - 100), ys = ready.map((q) => q[2] - 60);
    assert.equal(ready.filter((q) => q[0] === "moveTo").length, 7);
    const wide = Math.max(...xs) - Math.min(...xs); assert.ok(wide >= 22 && wide <= 32, `about 28 across: ${wide}`);
    const ends = ready.filter((q, i) => !ready[i + 1] || ready[i + 1][0] === "moveTo").map((q) => [q[1] - 100, q[2] - 60]);
    assert.ok(ends.some(([x, y]) => !ends.some(([u, w]) => Math.hypot(u + x, w - y) < 3)), "not the same left and right");
    assert.ok(Math.max(...ys) < 14, "never down the pole");
    const called = lit({ called: true }, now); assert.equal(called.filter((q) => q[0] === "moveTo").length, 1);
    assert.equal(Math.min(...called.map((q) => q[2])), 20, "40 px straight up from the head");
  }
  assert.equal(lit({ state: "bent" }).length, 0); assert.equal(lit({ state: "stuck" }).length, 0); assert.equal(lit({}, 0, { leaving: true }).length, 0);
  paths.length = 0; D.aglow({ adv: { foes: [{ boss: "marid", x: 0, y: 0 }] } }, 0); D.aglow({}, 0); assert.equal(paths.length, 0, "today's Marid has none");
});
