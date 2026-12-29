// The mini bosses' drawn pictures (prototype adv_mini_art; web/js/game/advmini-art.js): the files, the gate, the colours, and
// how the Bluecap is put together from its loose parts, on a canvas that only writes down what is asked of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { MINI_ART, BLUECAP_ART, bluecapEnd, bluecapGear, lampFile, miniArt, STRIP_BODY, stripFrame, miniArtFiles } = await import("../../web/js/game/advmini-art.js");
const { artSwitches, artWaits } = await import("../../web/js/game/artgate.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));

test("every file is there, is listed, waits for its switch, is a row of whole cells, and has only the palette's colours", () => {
  assert.equal(PROTOTYPES.adv_mini_art.released, false);
  const there = Object.values(MINI_ART).flatMap(({ dir }) => fs.readdirSync(new URL(dir, ART)).map((f) => dir + f)); assert.deepEqual(there.sort(), miniArtFiles().sort());
  const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`));
  for (const b of Object.values(MINI_ART)) for (const n of b.files) {
    const f = `${b.dir}${n}.png`, p = read(f); assert.deepEqual(artSwitches(f), ["adv_mini_art"]); assert.ok(artWaits(f)); assert.equal(p.h, b.cell, f); assert.equal(p.w % b.cell, 0, f);
    const odd = new Set(); for (let i = 0; i < p.px.length; i += 4) { const a = p.px[i + 3]; assert.ok(a === 0 || a === 255, `${f}: soft edge`); if (a && !pal.has(`${p.px[i]},${p.px[i + 1]},${p.px[i + 2]}`)) odd.add([...p.px.slice(i, i + 3)].join()); }
    assert.deepEqual([...odd], [], f);
  }
});
test("the Bluecap's things: the hand with the pick goes back behind the flame, on the side away from you, and lets go; all of it falls down at the end", () => {
  for (const dir of [1, -1]) {
    const back = bluecapGear({ pose: "throw", u: 0.9, dir }), go = bluecapGear({ pose: "throw", u: 1.1, dir }), hand = dir > 0 ? "r" : "l";
    assert.ok(back.behind && !back.thrown && !go.behind && go.thrown); assert.equal(Math.sign(back[hand][0]), -dir); assert.equal(Math.sign(go[hand][0]), dir); assert.equal(back.pick[0], back[hand][0] + (dir > 0 ? 0 : -BLUECAP_ART.other));
    assert.equal(Math.sign(bluecapGear({ pose: "push", u: 0.8, dir }).l[0]), -dir); assert.equal(Math.sign(bluecapGear({ pose: "push", u: 1, dir }).l[0]), dir);
  }
  const still = [0, 5].map((clock) => bluecapGear({ clock, calm: true })); assert.deepEqual(still[0], still[1], "with less movement it hangs still");
  assert.equal(bluecapEnd(0).length, 5); assert.equal(bluecapEnd(0.99).length, 4); assert.ok(bluecapEnd(1).every((p) => p.y > 10));
  assert.deepEqual([lampFile({ lit: true }), lampFile({ lit: true, blue: true }), lampFile({ lit: false }), lampFile({ lit: true, blue: true }, false)], ["lamp", "lamp_blue", "lamp_dark", "lamp_dark"]);
});
test("on the canvas: every pose is drawn from inside the pictures; nothing at all till every picture is in", () => {
  const drawn = [], ctx = new Proxy({ drawImage: (img, ...n) => drawn.push([img.f, ...n]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }), sizes = Object.fromEntries(miniArtFiles().map((f) => [f, read(f)])); let missing = "boss/mini_bluecap/pick.png";
  const M = miniArt({ ctx, want: (f) => (f === missing ? null : { f, width: sizes[f].w }) }), v = { adv: { foes: [], shine: [] } }, foe = (o = {}) => ({ id: 1, x: 200, y: 100, show: { rig: "bluecap", ...o.show }, ...o });
  assert.equal(M.foe(foe(), 0, { pose: "stand" }, v), 0); assert.equal(M.hidden(foe({ show: { rig: "bluecap", from: { x: 0, y: 0 }, to: { x: 80, y: 0 }, k: 0.5 } }), 0, v), false); assert.equal(M.thing("miner_lamp", { x: 1, y: 1, lit: true }, v), false); assert.equal(drawn.length, 0);
  missing = null; let now = 0;
  for (const pose of ["stand", "rest", "push", "throw", "knock", "caught"]) for (const dir of [1, -1]) for (let t = 0; t <= 1; t += 0.05) { now += 50; const n = drawn.length; assert.ok(M.foe(foe(), now, { pose, dir, t, at: 0.7 }, v) > 60); const mine = drawn.slice(n).map((d) => d[0].split("/").pop()); assert.equal(mine.length, pose === "throw" && t >= 0.7 ? 4 : 5, `${pose} ${t}`); assert.ok(mine.some((q) => /^flame/.test(q))); }
  for (let k = 0; k <= 1; k += 0.05) { now += 40; assert.ok(M.foe(foe({ leaving: true, leaveT: k }), now, { pose: "fall" }, v)); if (k < 1) assert.ok(M.hidden(foe({ show: { rig: "bluecap", from: { x: 0, y: 0 }, to: { x: -80, y: 0 }, k } }), now, v)); }
  for (const left of [0.3, 0.1, 0]) assert.ok(M.fx({ move: "bluecap_picks", x: 50, y: 50 }, left ? 0 : 0.2, left, false)); assert.equal(M.fx({ move: "bluecap_tub" }, 0, 0, false), false);
  assert.ok(M.thing("miner_lamp", { x: 1, y: 1, lit: true, blue: true }, v)); assert.equal(M.foe({ id: 2, x: 0, y: 0, show: { rig: "kui" } }, 0, { pose: "stand" }, v), 0);
  for (const [f, sx, sy, w, h] of drawn) assert.ok(sx >= 0 && sy === 0 && sx + w <= sizes[f].w && h === sizes[f].h, `${f} ${sx}`);
  assert.ok(v.adv.shine.every((s) => s.r > 0 && [s.x, s.y].every(Number.isFinite)));
});
test("bodies drawn whole: the warning's frames fill the warning, the hit comes on its own frame, the rest plays out; loops go round, a fall stays down", () => {
  for (const [id, row] of Object.entries(STRIP_BODY)) for (const [pose, r] of Object.entries(row)) {
    if (pose === "faces") continue; const m = {}, at = (o) => stripFrame(row, m, o);
    if (!Array.isArray(r)) {
      const warn = Array.from({ length: 100 }, (_, i) => at({ pose, u: i / 100, now: i * 10 })), [file, from, n] = r.warn, go = r.go;
      assert.deepEqual([...new Set(warn.map((q) => q.i))], Array.from({ length: n }, (_, i) => from + i), `${id} ${pose}`); assert.ok(warn.every((q) => q.file === file));
      assert.deepEqual(at({ pose, u: 1, now: 1000 }), { file: go[0], i: go[1] }, "the hit"); at({ pose, u: 1.2, now: 1100 });
      assert.equal(at({ pose: "stand", now: 1000 + (go[2] - 0.5) * go[3] * 1000 }).file, go[0], "it plays out"); assert.equal(at({ pose: "stand", now: 1000 + (go[2] + 0.5) * go[3] * 1000 }).file, row.stand[0], "and is over");
      assert.equal(stripFrame(row, {}, { pose, u: 0.2, calm: true }).i, from + n - 1);
    } else {
      const seen = Array.from({ length: 300 }, (_, i) => at({ pose, now: i * 20, moving: pose === "walk" })); if (pose !== "walk") assert.equal(seen[299].file, r[0]);
      if (r[3] === "once") assert.equal(seen[299].i, r[1] - 1); else assert.equal(new Set(seen.map((q) => q.i)).size, r[1], `${id} ${pose}`);
    }
  }
  assert.equal(stripFrame(STRIP_BODY.alicanto, {}, { pose: "fall", leaveT: 1 }).i, 7); assert.equal(stripFrame(STRIP_BODY.alicanto, {}, { pose: "stand", moving: true }).file, "walk");
});
