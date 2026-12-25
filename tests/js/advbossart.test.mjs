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
