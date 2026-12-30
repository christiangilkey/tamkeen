// The mini bosses' drawn pictures (prototype adv_mini_art; web/js/game/advmini-art.js): the files, the gate, the colours, and
// how the Bluecap is put together from its loose parts, on a canvas that only writes down what is asked of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { MINI_ART, STONES, stoneFrame, BLUECAP_ART, bluecapEnd, bluecapGear, lampFile, miniArt, BEAK, STRIP_BODY, stripFrame, miniArtFiles } = await import("../../web/js/game/advmini-art.js");
const { artSwitches, artWaits } = await import("../../web/js/game/artgate.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));

test("every file is there, is listed, waits for its switch, is a row of whole cells, and has only the palette's colours", () => {
  const there = Object.values(MINI_ART).flatMap(({ dir }) => fs.readdirSync(new URL(dir, ART), { recursive: true }).map((f) => dir + String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".png"))); assert.deepEqual(there.sort(), miniArtFiles().sort());
  const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`));
  for (const b of Object.values(MINI_ART)) for (const n of b.files) {
    const f = `${b.dir}${n}.png`, p = read(f); assert.deepEqual(artSwitches(f), ["adv_mini_art"]); assert.equal(artWaits(f), !PROTOTYPES.adv_mini_art.released); if (!/gold_lump|ore|stones|fx_earth|bait_fish|mud_|dry_pool|hoof_print|^prints$|hoofprints|track_sign|hat|jelly/.test(n)) { assert.equal(p.h, b.h || b.cell, f); assert.equal(p.w % b.cell, 0, f); }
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
  assert.ok(M.thing("miner_lamp", { x: 1, y: 1, lit: true, blue: true }, v)); assert.equal(M.foe({ id: 2, x: 0, y: 0, show: { rig: "golem" } }, 0, { pose: "stand" }, v), 0);
  for (const [f, sx, sy, w, h] of drawn) assert.ok(sx >= 0 && sy === 0 && sx + w <= sizes[f].w && h === sizes[f].h, `${f} ${sx}`);
  assert.ok(v.adv.shine.every((s) => s.r > 0 && [s.x, s.y].every(Number.isFinite)));
});
test("bodies drawn whole: the warning's frames fill the warning, the hit comes on its own frame, the rest plays out; loops go round, a fall stays down", () => {
  for (const [id, row] of Object.entries(STRIP_BODY)) for (const [pose, r] of Object.entries(row)) {
    if (["faces", "sets", "rare", "hurt", "shade", "turns", "bad"].includes(pose)) continue; const m = {}, at = (o) => stripFrame(row, m, o);
    if (!Array.isArray(r)) {
      const warn = Array.from({ length: 100 }, (_, i) => at({ pose, u: (i / 100) * (r.opens || 1), now: i * 10 })), [file, from, n] = r.warn, go = r.go;
      assert.deepEqual([...new Set(warn.map((q) => q.i))], Array.from({ length: n }, (_, i) => from + i), `${id} ${pose}`); assert.ok(warn.every((q) => q.file === file));
      assert.deepEqual(at({ pose, u: 1, now: 1000 }), { file: go[0], i: go[1] }, "the hit"); at({ pose, u: 1.2, now: 1100 });
      assert.equal(at({ pose: "stand", now: 1000 + (go[2] - 0.5) * go[3] * 1000 }).file, go[0], "it plays out"); const over = go[2] * go[3] + (r.then ? r.then[2] * r.then[3] : 0); if (r.then) assert.equal(at({ pose: "stand", now: 1000 + (go[2] * go[3] + 0.01) * 1000 }).file, r.then[0]); assert.equal(at({ pose: "stand", now: 1000 + over * 1000 + 40 }).file, row.stand[0], "and is over");
      assert.equal(stripFrame(row, {}, { pose, u: 0.2, calm: true }).i, from + n - 1);
    } else {
      const seen = Array.from({ length: 300 }, (_, i) => at({ pose, now: i * 20, moving: pose === "walk" })); if (pose !== "walk") assert.equal(seen[299].file, r[0]);
      if (r[3] === "once") assert.equal(seen[299].i, (r[5] || 0) + r[1] - 1); else if (pose !== "stand") { if (pose !== "rest") assert.equal(new Set(seen.map((q) => q.i)).size, r[1], `${id} ${pose}`); assert.ok(seen.slice(150).every((q) => q.i >= (r[4] || 0))); }
    }
  }
  assert.equal(stripFrame(STRIP_BODY.alicanto, {}, { pose: "fall", leaveT: 1 }).i, 7); assert.equal(stripFrame(STRIP_BODY.alicanto, {}, { pose: "stand", moving: true }).file, "walk");
});
test("the Alicanto: a file for all it can wear in each colour, whole cells of as many frames as its row says; a flinch and a ruffle only as it stands", () => {
  const row = STRIP_BODY.alicanto, files = MINI_ART.alicanto.files, n = (f) => read(`${MINI_ART.alicanto.dir}${f}.png`).w / 160;
  for (const [pose, r] of Object.entries(row)) if (Array.isArray(r) && pose !== "sets") { const has = row.sets.map((d) => d + r[0]).filter((f) => files.includes(f)); assert.ok(has.length, pose); for (const f of has) assert.ok(n(f) >= (r[5] || 0) + r[1], f); }
    else if (r.go) for (const f of row.sets.map((d) => d + r.go[0]).filter((q) => files.includes(q))) assert.equal(n(f), r.go[1] + r.go[2], f);
  for (const s of ["waking/", "", "blazing/"]) for (const f of ["eat", "drag", "spit", "fall"]) assert.ok(files.includes(s + f));
  const m = {}, at = (now, o = {}) => stripFrame(row, m, { now, ...o }); at(0); assert.equal(at(100, { hurt: true }).file, "hurt"); assert.equal(at(300, { hurt: true }).file, "hurt"); assert.equal(at(500, { hurt: true }).file, "stand"); assert.equal(at(600).file, "stand"); assert.equal(at(700, { hurt: true }).file, "stand", "not twice in a second");
  assert.equal(at(6500).file, "stand2"); assert.equal(at(7100).file, "stand"); assert.equal(stripFrame(row, {}, { pose: "drag", hurt: true }).file, "drag");
});
test("the Alicanto in the real fight stands beside its gold, its beak on it, and eats as it always did", async () => {
  const { open, play, place, stands } = await import("./bosshints-kit.mjs"); let ate = 0;
  for (let seed = 1; seed <= 12; seed++) for (const art of [false, true]) {
    const G = open("alicanto", seed); G.a.miniArt = art; let first = null, when = null, face = 0; const f = G.f;
    assert.ok(play(G, 1.5, () => {}) === false); { const p = [[70, 0], [-70, 0], [0, 70], [0, -70], [50, 50], [-50, 50]].map(([x, y]) => ({ x: f.x + x, y: f.y + y })).find((q) => stands(G, q.x, q.y)); if (p) place(G, p.x, p.y); }
    play(G, 25, (t) => { if (f.adv.mode === "eating" && !first) { const l = G.a.things.find((q) => q.id === f.adv.lump); first = [f.x - l.x, f.y - l.y]; when = t; face = f.face; } return !!first && f.adv.mode === "full"; });
    if (!first) continue; if (!art) { assert.ok(Math.hypot(...first) < 16); continue; }
    ate++; const side = f.adv.eats.side; assert.ok(Math.abs(first[0] - side * BEAK) < 9 && Math.abs(first[1]) < 11, `${seed}: ${first}`); if (side) assert.equal(face, -side); assert.equal(f.adv.mode, "full"); assert.ok(when < 20);
  }
  assert.ok(ate >= 10, `${ate} of 12`);
});
test("the Karkadann: its strips have the frames its row says; it lies there when you come and gets up; a stone stops it at a gallop; the stones and the earth are drawn whole", () => {
  const row = STRIP_BODY.karkadann, D = MINI_ART.karkadann.dir, n = (f) => read(`${D}${f}.png`).w / 160;
  for (const [pose, r] of Object.entries(row)) if (Array.isArray(r) && pose !== "shade") assert.equal(n(r[0]), r[1], pose); else if (r.go) { assert.ok(n(r.go[0]) >= r.go[1] + r.go[2], pose); assert.ok(n(r.warn[0]) >= r.warn[1] + r.warn[2], pose); }
  assert.equal(read(`${D}stones.png`).w, 32 * Object.keys(STONES).length); assert.equal(read(`${D}fx_earth.png`).w, 48 * 5); assert.deepEqual([null, 0, 0.1, 9].map(stoneFrame), [STONES.whole, STONES.cracked, STONES.stump, STONES.stump]);
  const m = {}, at = (now, pose) => stripFrame(row, m, { pose, now }); assert.deepEqual(at(0, "rest"), { file: "rest", i: 7 }); assert.deepEqual([at(100, "stand"), at(300, "stand"), at(700, "stand")].map((q) => [q.file, q.i]), [["rest", 7], ["rest", 4], ["stand", 0]]);
  const drawn = [], dust = [], rings = [], sizes = Object.fromEntries(miniArtFiles("karkadann").map((f) => [f, read(f)])), ctx = new Proxy({ drawImage: (img, ...q) => drawn.push([img.f, ...q]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  const M = miniArt({ ctx, want: (f) => ({ f }), puff: (...q) => dust.push(q), ring: (...q) => rings.push(q) }), foe = { id: 1, x: 200, y: 100, face: 1, show: { rig: "karkadann" } }, v = { adv: { time: 5, foes: [], shine: [] } }, file = () => drawn[drawn.length - 1][0].split("/").pop();
  for (let i = 0; i < 20; i++) M.foe(foe, 1000 + i * 45, { pose: "charge", t: i / 20, at: 1, dir: 1 }, v); assert.equal(file(), "paw.png"); assert.ok(dust.length); const d0 = dust.length;
  M.foe(foe, 1950, { pose: "shake" }, v); assert.equal(file(), "charge.png"); for (let i = 1; i < 6; i++) M.foe(foe, 1950 + i * 60, { pose: "shake" }, v); assert.ok(dust.length > d0); M.foe(foe, 2500, { pose: "shake" }, v); assert.equal(file(), "stand.png");
  const t = { kind: "horn_stone", x: 90, y: 90, hits: 0 }; assert.ok(M.thing("horn_stone", t, v)); assert.equal(drawn[drawn.length - 1][1], 0); assert.ok(M.over(t, 0, false, 5, { up: true })); assert.equal(rings.length, 0, "no ring: a light on the ground");
  Object.assign(t, { hits: 2, fell: { at: 4.8, x: 60, y: 92 } }); const q0 = drawn.length; M.over(t, 0, false, 5, { up: true }); assert.equal(drawn[q0][1], STONES.top * 32); M.over(t, 0, false, 9, {}); assert.equal(drawn.length, q0 + 1);
  assert.equal(M.fx({ move: "karkadann_charge" }, 0, 0, false, v), false); for (const k of [0, 0.5, 0.99]) assert.ok(M.fx({ move: "karkadann_rake", x: 0, y: 0, dx: -1, dy: 0, r: 86, half: 0.66 }, k, 0, false, v)); assert.equal(M.over({ kind: "gold_lump" }, 0), false);
  for (const [f, sx, sy, w, h] of drawn) assert.ok(sx >= 0 && sy >= 0 && sx + w <= sizes[f].w && sy + h <= sizes[f].h, `${f} ${sx}`);
});
test("the Berberoka: its strips have the frames its row says; emptied while the flood still pours; its blows to the side they land on, the rest never mirrored; a flash when hit", () => {
  const row = STRIP_BODY.berberoka, D = MINI_ART.berberoka.dir, n = (f) => read(`${D}${f}.png`).w / 160;
  for (const [pose, r] of Object.entries(row)) if (Array.isArray(r) && !["shade", "turns"].includes(pose)) assert.equal(n(r[0]), r[1], pose); else if (r.go) assert.equal(n(r.go[0]), r.go[1] + r.go[2], pose); assert.equal(n(row.pour.then[0]), row.pour.then[2]);
  const drawn = [], scales = [], ctx = new Proxy({ drawImage: (img, ...q) => drawn.push([img.f, img.lit, ...q]), scale: (x) => scales.push(x) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  const M = miniArt({ ctx, want: (f) => ({ f }), litOf: (img) => ({ ...img, lit: true }) }), f = { id: 1, x: 200, y: 100, face: 1, show: { rig: "berberoka", now: 0 } }, v = { adv: { foes: [], shine: [] } }, last = () => drawn[drawn.length - 1], file = () => last()[0].split("/").pop();
  assert.ok(M.has("berberoka")); M.foe(f, 1000, { pose: "stand", dir: 1 }, v); assert.equal(scales.length, 0); M.foe(f, 1100, { pose: "slap", t: 0.5, at: 1, dir: -1 }, v); assert.equal(scales.length, 0); M.foe(f, 1200, { pose: "slap", t: 0.6, at: 1, dir: 1 }, v); assert.deepEqual(scales, [-1]);
  M.foe(f, 1300, { pose: "drink" }, v); assert.equal(file(), "drink.png"); f.show.choke = 5; f.show.now = 5.2; M.foe(f, 1400, { pose: "drink" }, v); assert.equal(file(), "choke.png"); f.show.now = 6; M.foe(f, 2300, { pose: "drink" }, v); assert.equal(file(), "drink.png");
  M.foe(f, 3000, { pose: "pour", t: 0.9, at: 1 }, v); assert.equal(file(), "pour.png"); const seen = []; for (let t = 3050; t < 4400; t += 50) { M.foe(f, t, { pose: "empty" }, v); if (seen[seen.length - 1] !== file()) seen.push(file()); } assert.deepEqual(seen, ["pour.png", "flow.png", "stand_empty.png"]);
  assert.ok(drawn.every((d) => d[5] === 128));
  assert.ok(M.thing("bait_fish", { x: 5, y: 5, n: 1 }, v, 400)); assert.ok(M.thing("bait_fish", { x: 5, y: 5, n: 1, fed: { at: 0, x: 50, y: 50 } }, { adv: { time: 0.2 } }, 400)); assert.ok(M.thing("dry_pool", { x: 5, y: 5 }, v)); assert.equal(file(), "dry_pool_sign.png");
  const mud = { id: 3, foe: 1, move: "berberoka_mud", x: 90, y: 90, warn: 1 }, w = { adv: { foes: [f] } }, q0 = drawn.length; assert.ok(M.fx(mud, 0, 0.6, false, w)); assert.equal(drawn.length, q0, "still in its hand"); assert.ok(M.fx(mud, 0, 0.1, false, w)); assert.equal(file(), "mud_ball.png"); assert.equal(M.fx(mud, 0.2, 0, false, w), false); assert.equal(file(), "mud_splat.png");
  M.foe({ ...f, hurt: true }, 5000, { pose: "stand" }, v); assert.ok(last()[1]); M.foe({ ...f, hurt: true }, 5200, { pose: "stand" }, v); assert.ok(!last()[1]);
});
test("the Kui and the Dokkaebi: strips of as many frames as their rows say; the Kui off its shadow only in the air, facing the way it goes; the Dokkaebi's bad leg on its own right, its hat on only till it rolls off", () => {
  for (const id of ["kui", "dokkaebi"]) { const row = STRIP_BODY[id], n = (f) => read(`${MINI_ART[id].dir}${f}.png`).w / MINI_ART[id].cell; for (const [pose, r] of Object.entries(row)) if (Array.isArray(r) && !["sets", "shade"].includes(pose)) assert.equal(n(r[0]), r[1], pose); else if (r.go) { assert.ok(n(r.warn[0]) >= r.warn[1] + r.warn[2], pose); assert.equal(n(r.go[0]), r.go[1] + r.go[2], pose); } }
  for (const g of STRIP_BODY.kui.sets) assert.equal(MINI_ART.kui.files.filter((f) => f.startsWith(g) && f !== "hoof_print" && (g || !f.includes("/"))).length, 10);
  const drawn = [], scales = [], rings = [], ctx = new Proxy({ drawImage: (img, ...q) => drawn.push([img.f.split("mini_")[1], ...q]), scale: (x) => scales.push(x) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  const M = miniArt({ ctx, want: (f) => ({ f }), ring: (...q) => rings.push(q) }), v = { adv: { time: 3, foes: [], things: [], shine: [] } }, last = () => drawn[drawn.length - 1], k = { id: 1, x: 200, y: 200, face: 1, show: { rig: "kui", glow: 3, air: -1 } };
  M.foe(k, 1000, { pose: "stand", dir: 1 }, v); assert.equal(last()[0], "kui/glow3/stand.png"); assert.equal(scales.length, 0); assert.equal(last()[6], 200 - 151); M.foe({ ...k, face: -1 }, 1050, { pose: "stand", dir: -1 }, v); assert.deepEqual(scales, [-1]);
  M.foe({ ...k, hop: 34, show: { ...k.show, glow: 0, air: 0.5 } }, 1200, { pose: "hop", t: 1, at: 1, dir: 1 }, v); assert.equal(last()[0], "kui/glow0/leap.png"); assert.equal(last()[1], 2 * 192); assert.equal(last()[6], 200 - 151 - 34);
  M.foe(k, 1300, { pose: "land", t: 0.1, at: 0.3, dir: 1 }, v); assert.equal(last()[0], "kui/glow3/land.png"); assert.equal(last()[1], 0); assert.ok(M.thing("one_print", { x: 1, y: 1 }, v));
  const d = { id: 2, x: 200, y: 200, face: 1, show: { rig: "dokkaebi", side: -1 } }, name = () => last()[0].slice(9); scales.length = 0;
  M.foe(d, 1000, { pose: "stand", dir: 1 }, v); assert.equal(name(), "stand.png"); assert.deepEqual(scales, [-1], "its right leg, on the screen's left"); M.foe(d, 1100, { pose: "rest" }, v); assert.equal(name(), "hat.png"); M.foe(d, 1200, { pose: "down" }, v); assert.equal(name(), "tumble.png");
  v.adv.things = [{ kind: "magic_hat", of: 2, x: 240, y: 200, from: { x: 200, y: 200, at: 2.8 } }]; M.foe(d, 2200, { pose: "stand" }, v); assert.equal(name(), "crawl.png"); M.thing("magic_hat", v.adv.things[0], v, 100); assert.ok(last()[1] > 0); assert.equal(rings.length, 0); M.over(v.adv.things[0], 100, false, 9); assert.equal(last()[1], 0); assert.equal(rings.length, 1);
  v.adv.things = []; M.foe({ ...d, show: { ...d.show, laugh: true } }, 3000, { pose: "stand" }, v); assert.equal(name(), "laugh.png"); assert.ok(M.thing("jelly_bowl", { x: 1, y: 1 }, v)); assert.equal(name(), "jelly_sign.png");
});
test("the Amphisbaena: its waking head drawn on the side it is on, whichever of the two it is; it turns over curled up; in the real fight it lies left or right, both heads where they are drawn, and the trick still works", async () => {
  const D = MINI_ART.amphisbaena.dir, n = (f) => read(`${D}${f}.png`).w / 160; for (const id of ["amphisbaena", "amphisbaena_b"]) for (const [pose, r] of Object.entries(STRIP_BODY[id])) if (Array.isArray(r) && pose !== "shade") assert.ok(n(r[0]) >= r[1], `${id} ${pose}`); else if (r.go) assert.equal(n(r.go[0]), r.go[1] + r.go[2], `${id} ${pose}`);
  const drawn = [], scales = [], ctx = new Proxy({ drawImage: (img, ...q) => drawn.push([img.f.split("/").pop(), ...q]), scale: (x) => scales.push(x) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }), M = miniArt({ ctx, want: (f) => ({ f }) }), v = { adv: { foes: [], shine: [] } };
  for (const [end, ang, file, flips] of [[1, 180, "stand_a.png", 0], [1, 0, "stand_a.png", 1], [-1, 0, "stand_b.png", 0], [-1, 180, "stand_b.png", 1]]) { scales.length = 0; M.foe({ id: `${end}${ang}`, x: 100, y: 100, show: { rig: "amphisbaena", end, ang } }, 1000, { pose: "stand" }, v); assert.equal(drawn[drawn.length - 1][0], file); assert.equal(scales.length, flips, `${end} ${ang}`); }
  const seen = [0, 0.2, 0.45, 0.55, 0.8, 0.95].map((turnK) => { M.foe({ id: 9, x: 100, y: 100, show: { rig: "amphisbaena", end: 1, ang: 0, turnK } }, 1000, { pose: "stand" }, v); const d = drawn[drawn.length - 1]; return [d[0], d[1] / 160]; }); assert.ok(seen.every((q) => q[0] === "hoop_in.png")); assert.deepEqual(seen.map((q) => q[1]), [0, 1, 2, 2, 1, 0]);
  const { open, play, place, stands } = await import("./bosshints-kit.mjs"), AB = await import("../../web/js/game/advbattle.js"); let bites = 0, turns = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const G = open("amphisbaena", seed), f = G.f; G.a.miniArt = true; f.adv = null; f.show = null; const near = (x, y) => { const p = [[0, 0], [0, 8], [0, -8], [8, 0], [-8, 0]].map(([u, w]) => ({ x: x + u, y: y + w })).find((q) => stands(G, q.x, q.y)); if (p) place(G, p.x, p.y); return !!p; };
    play(G, 1, () => {}); const s0 = f.adv; if (!s0 || !s0.c) continue; near(s0.c.x + 70, s0.c.y) || near(s0.c.x - 70, s0.c.y); let end = null, flat = null, turning = false;
    play(G, 60, () => { const s = f.adv; if (!s || s.mode === "rest" || !s.c) return false; assert.ok(s.flat === 0 || s.flat === Math.PI, "left or right"); assert.ok(Math.abs(f.y - s.c.y) < 9, "level with its middle");
      if (end != null && s.end !== end) { bites++; } else if (flat != null && s.flat !== flat && s.mode === "up" && f.show.turnK != null) { turns++; assert.ok(!f.act, "never as it strikes"); } end = s.end; flat = s.flat; turning = f.show.turnK != null;
      f.hp = f.max; if (Math.floor(G.a.inst.time / 20) % 2) { near(s.c.x - Math.cos(s.flat) * 60, s.c.y + 4); if (s.mode === "up" && s.on === -1 && !turning) AB.hurtFoe(G.a, f, 5, []); } else near(s.c.x - Math.cos(s.flat) * 66, s.c.y - 6); return bites > 12 && turns > 2; });
  }
  assert.ok(bites > 4, `bites ${bites}`); assert.ok(turns > 1, `turns ${turns}`);
});
test("the Amphisbaena, drawn: it lies down where it fits, never in a wall; lean on its coils and you climb over, so it can't shut you in", async () => {
  const { open, play, place, stands } = await import("./bosshints-kit.mjs"); let fits = 0, n = 0, over = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const G = open("amphisbaena", seed), f = G.f; G.a.miniArt = true; f.adv = null; f.show = null; play(G, 0.1, () => {}); const s = f.adv; if (!s || !s.c) continue; n++;
    assert.ok(stands(G, s.c.x, s.c.y), `seed ${seed}: its middle in a wall`); if (stands(G, s.c.x + 46, s.c.y) && stands(G, s.c.x - 46, s.c.y)) fits++;
    if (!over && stands(G, s.c.x, s.c.y + 30)) { place(G, s.c.x, s.c.y + 30); play(G, 0.4, () => {}); let near = 99; play(G, 2, () => { const m = G.a.inst.mine[G.a.inst.me]; near = Math.min(near, Math.hypot(m.x - s.c.x, m.y - s.c.y)); if (T(G) < (s.climb || 0)) { over = 1; return true; } place(G, s.c.x, s.c.y + 12); return false; }); }
  }
  assert.ok(n > 10 && fits >= n - 1, `${fits} of ${n}`); assert.ok(over, "climbs over");
});
const T = (G) => G.a.inst.time;
test("the Amphisbaena's coil sweep, drawn: its warning reaches as far as the scarred head is seen to whip, on whichever side that head is", async () => {
  const { open, play, place, stands } = await import("./bosshints-kit.mjs"), seen = { 1: 0, "-1": 0 };
  for (let seed = 1; seed <= 12 && !(seen[1] && seen[-1]); seed++) {
    const G = open("amphisbaena", seed), f = G.f; G.a.miniArt = true; f.adv = null; f.show = null; const near = () => { const s = f.adv; if (s && s.c) for (const y of [30, -30]) if (stands(G, s.c.x, s.c.y + y)) return place(G, s.c.x, s.c.y + y); }; play(G, 0.1, () => {}); if (!f.adv || !f.adv.c) continue;
    play(G, 30, () => { f.hp = f.max; near(); const s = f.adv, z = G.a.zones.find((q) => q.move === "amphisbaena_coil" && !q.landed); if (!z || !s.c || s.mode !== "up") return false; const scar = -s.end * Math.cos(s.flat), out = (z.x - s.c.x) * scar + z.r; assert.ok(out >= 48 && out < 58, `reach ${out}`); assert.ok(z.y - z.r < s.c.y - 45, "as high as the head"); seen[s.end]++; if (seen[1] && s.end === 1) { s.end = -1; f.act = null; G.a.zones = []; return false; } return !!(seen[1] && seen[-1]); });
  }
  assert.ok(seen[1] && seen[-1], JSON.stringify(seen));
});
test("the Dokkaebi's footprints: toes the way it goes, the bandaged foot the light one; plain ones while the picture is not here", async () => {
  const { hatPrints } = await import("../../web/js/game/advmini-dokkaebi.js"), seen = [], ctx = new Proxy({ drawImage: (i, sx) => seen.push([i, sx]), rotate: (r) => seen.push(Math.round((r / Math.PI) * 2)), fillRect: () => seen.push("box") }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
  const row = (pts) => ({ prints: pts.map(([x, y], i) => ({ x, y, limp: i % 2 === 1, at: 1, row: 0, last: false })) });
  hatPrints(ctx, row([[0, 0], [20, 0], [0, 0], [0, 20], [0, 0]]), 1.2, false, () => "p"); assert.deepEqual(seen, [0, ["p", 0], 0, ["p", 28], 2, ["p", 0], 1, ["p", 28], 3, ["p", 0]]);
  seen.length = 0; hatPrints(ctx, row([[0, 0]]), 1.2, false, () => null); assert.ok(seen.length && seen.every((q) => q === "box"));
});
test("the Dahu: every strip as long as its row says; it goes over, kicks, and gets up the way it fell; its stones leave its hind hooves; no light on it", () => {
  const row = STRIP_BODY.dahu, n = (f) => read(`${MINI_ART.dahu.dir}${f}.png`).w / 160;
  for (const [pose, r] of Object.entries(row)) if (Array.isArray(r) && !["shade", "up"].includes(pose)) assert.equal(n(r[0]), r[1], pose); else if (r.go) assert.equal(n(r.go[0]), r.go[1] + r.go[2], pose);
  const drawn = [], ctx = new Proxy({ drawImage: (img, ...q) => drawn.push([img.f.split("/").pop(), q[0] / 160, ...q]), }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true }), puffs = [], v = { adv: { foes: [], shine: [] } }, M = miniArt({ ctx, want: (f) => ({ f }), puff: (...q) => puffs.push(q) });
  const f = { id: 3, x: 200, y: 200, face: 1, show: { rig: "dahu", air: -1 } }, at = (now, pose, t) => { M.foe(f, now, { pose, t }, v); return drawn[drawn.length - 1].slice(0, 2); };
  const seen = []; for (let t = 0; t < 2000; t += 55) seen.push(at(1000 + t, "down")[1]); assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(seen.slice(-14).every((i) => i >= 6)); assert.ok(puffs.length === 1, "the snow it falls in, once");
  assert.deepEqual([3010, 3100, 3190, 3300].map((t) => at(t, "stand").join()), ["down.png,2", "down.png,1", "down.png,0", "stand.png,1"].map((q, i) => (i < 3 ? q : at(3300, "stand").join())));
  assert.deepEqual(at(4000, "kick", 0), ["kick.png", 0]); assert.deepEqual(at(4100, "kick", 0.47), ["kick.png", 2]); assert.deepEqual(at(4200, "kick", 0.49), ["kick.png", 3]); assert.equal(v.adv.shine.length, 0, "no glow");
});
