// The Forgetting in a raid in his drawn pictures (prototype raid_boss_art; web/js/game/raidforget-draw.js, raidbossart.js):
// the files wait for their switch, the drained ground is exactly where it hurts, how he comes, holds words and goes.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { PROTOTYPES, feature } = await import("../../web/js/prototype.js"), { artSwitches, artWaits } = await import("../../web/js/game/artgate.js");
const A = await import("../../web/js/game/raidbossart.js"), F = await import("../../web/js/game/raidforget-draw.js"), { BOSS_MOVES, RAID_BOSSES, RAID_TIME_S } = await import("../../web/js/game/raid.js");
const { strikes } = await import("../../web/js/game/groundwarn.js"), { LOOKS: RAID_VARIANTS, RAID_EXTRA } = await import("../../web/js/game/raidvariants.js"), { bodyOf } = await import("../../web/js/game/raidbody.js"), { solveRig } = await import("../../web/js/game/bossrig.js"), { THEMES } = await import("../../web/js/game/battlemap.js");
const ROOT = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ROOT)));

test("switched off: hidden, and not one of his files is ever asked for", () => {
  assert.equal(ON.raid_boss_art, true); assert.equal(feature("raid_boss_art"), false);
  for (const f of A.raidArtFiles()) { assert.deepEqual(artSwitches(f), ["raid_boss_art"], f); assert.ok(artWaits(f), f); }
  const ui = fs.readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /const FORG = RAID && !ADV && RAID_ART_ON && /); for (const l of ui.split("\n")) if (/\bFORG\b/.test(l) && !/const FORG/.test(l)) assert.match(l, /if \(FORG|FORG \?|FORG &&|\(FORG/, l.trim().slice(0, 90)); // (each use asks for it first)
});
test("his files are there, in the palette, cut as the code reads them", () => {
  const { dir } = A.RAID_ART.forgetting; assert.deepEqual(fs.readdirSync(new URL(dir, ROOT)).filter((f) => f.endsWith(".png")).map((f) => dir + f).sort(), A.raidArtFiles().sort());
  const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`));
  for (const f of A.raidArtFiles()) { const { px } = read(f); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) assert.ok(px[i + 3] === 255 && pal.has(`${px[i]},${px[i + 1]},${px[i + 2]}`), f); }
  for (const [n, w, h] of [["cloak", 352, 120], ["fall", 528, 120], ["heap", 78, 28], ["hood", 304, 228], ["hand", 1440, 120], ["point", 37, 36], ["fog", 1020, 240], ["wisp", 120, 24], ["page", 216, 54], ["wall", 800, 192], ["tears", 720, 528]]) { const p = read(`${dir}${n}.png`); assert.deepEqual([p.w, p.h], [w, h], n); }
});
test("every one of his attacks has its warning here, and nobody else's has", () => {
  const b = RAID_BOSSES.forgetting, his = new Set([...b.moves, b.rage, ...b.patterns, ...(RAID_EXTRA.forgetting || [])]);
  for (const m of BOSS_MOVES) assert.equal(F.takes({ move: m.id }), his.has(m.id), m.id);
  assert.deepEqual([-0.1, 0, 2.99, 3, 3.25, 3.6].map((t) => F.standing(t, 3)), [0, 1, 1, 1, 0.5, 0], "the fog that stays is there for as long as it hurts"); assert.equal(F.standing(1, 0), 0);
});

// a canvas that keeps its dots: drawImage and putImageData with whole numbers, the three ways of laying one over another
function canvas(w, h) {
  const px = new Uint32Array(w * h), c = { width: w, height: h, px }; let op = "source-over", ox = 0;
  c.getContext = () => ({ canvas: c, globalAlpha: 1, fillStyle: "", get globalCompositeOperation() { return op; }, set globalCompositeOperation(v) { op = v; },
    save() {}, clip() {}, rect() {}, arc() {}, stroke() {}, moveTo() {}, lineTo() {}, closePath() {}, restore() { ox = 0; }, translate(x) { ox += x; }, scale() {}, beginPath() {}, ellipse() {}, fill() {}, fillRect() {}, clearRect() { px.fill(0); },
    createImageData: (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), getImageData: (x, y, a, b) => { const d = new Uint32Array(a * b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) d[j * a + i] = px[(y + j) * w + x + i] || 0; return { data: new Uint8ClampedArray(d.buffer) }; },
    putImageData: (d) => px.set(new Uint32Array(d.data.buffer)),
    drawImage(img, ...q) {
      const [sx, sy, sw, sh, dx, dy] = q.length > 4 ? q : [0, 0, img.width, img.height, q[0], q[1]], hit = new Set();
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const X = Math.floor(dx + ox + i), Y = Math.floor(dy + j), s = img.px && sx + i < img.width && sy + j < img.height ? img.px[(sy + j) * img.width + sx + i] : 0; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; hit.add(k); if (op === "source-over") { if (s) px[k] = s; } else if (op === "source-in") px[k] = px[k] ? s : 0; else if (op === "destination-in") { if (!s) px[k] = 0; } }
      if (op !== "source-over") for (let k = 0; k < px.length; k++) if (!hit.has(k)) px[k] = 0;
    } });
  return c;
}
const GRASS = 0xff3a6a2a, W = 300, H = 260, view = { x0: 0, y0: 0, x1: W, y1: H };
function stage(calm = false, art = () => null) {
  const arena = canvas(W, H), ground = canvas(W, H), asked = new Set(); ground.px.fill(GRASS); arena.px.fill(GRASS);
  return { arena, asked, D: F.forgettingDrawer({ ctx: arena.getContext("2d"), want: (f) => { asked.add(f); return art(f); }, calm: () => calm, ground: () => ground, canvas }) };
}
const lattice = (o = {}) => ({ id: 4, move: "word_lattice", kind: "checker", x: 150, y: 130, angle: 0, cell: 48, par: 0, warn: 1.4, t: 0.1, landed: false, ...o }), bank = (o = {}) => ({ id: 5, move: "fog_bank", kind: "circle", x: 120, y: 110, r: 34, warn: 1, t: 0.1, landed: false, ...o });

test("the ground is drained exactly where it will hurt, whole before it does, and edged from the first moment", () => {
  for (const make of [lattice, bank]) for (const u of [0.02, 0.5, 0.9, 0.999]) {
    const { arena, D } = stage(), z = make(); z.t = z.warn * u; const hit = strikes(z); D.under({ zones: [z] }, view, false);
    let in_ = 0, all = 0, rim = 0, edges = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const on = arena.px[y * W + x] !== GRASS, h = hit(x + 0.5, y + 0.5); if (on) assert.ok(h, `${z.move} ${u}: ${x},${y} is marked and safe`); if (h) { all++; in_ += on; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => hit(x + a + 0.5, y + b + 0.5))) { edges++; rim += on; } } }
    assert.equal(rim, edges, "the whole edge, from the start"); if (u > 0.98) assert.equal(in_, all, "all of it, before it hits"); if (u < 0.1) assert.ok(in_ < all * 0.5, "it grows: the time left can be seen");
  }
});
test("nothing blinks, the bright cracks come once, a late square is never first; less movement: four still steps", () => {
  for (const calm of [false, true]) for (const b of [false, true]) {
    const seen = []; for (let t = 0; t < 3; t += 0.02) seen.push(F.drainedAt({ t, warn: 1, bank: b, far: 0.3, late: b ? 0 : 0.2, calm }));
    const on = seen.map((o) => !!(o && o.bright)); assert.equal(on.filter((v, i) => v && !on[i - 1]).length, 1); assert.equal(seen.at(-1), null);
    const g = seen.slice(0, 50).map((o) => o.grey); assert.ok(g.every((v, i) => !i || v >= g[i - 1])); assert.equal(g.at(-1), F.STEPS); if (calm) assert.ok(new Set(g).size <= 4);
  }
  for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) assert.ok(F.rippleAt(i, j) >= 0 && F.rippleAt(i, j) <= 0.45);
  assert.equal(F.drainedGreys(90).length, 3); assert.notDeepEqual(F.drainedGreys(30), F.drainedGreys(90), "lighter greys on dark ground");
});
test("he is all there before his first attack, and only then; beaten, the fog goes and he does not come back", () => {
  assert.ok(F.COME.all < 3); assert.deepEqual(F.presence(0), { fog: 0, risen: 0, hands: 0, eyes: false }); assert.deepEqual(F.presence(200), { fog: 1, risen: 1, hands: 1, eyes: true });
  let was = F.presence(0); for (let t = 0; t < 3; t += 0.05) { const p = F.presence(t); for (const k of ["fog", "risen", "hands"]) assert.ok(p[k] >= was[k]); was = p; }
  assert.equal(F.presence(200, 0).fog, 1); assert.equal(F.presence(200, 2.5).fog, 0); assert.ok(new Set(Array.from({ length: 60 }, (_, i) => F.presence(i / 20, null, true).risen)).size === 2);
});
test("how many words he holds is his health; he is solid only when he can be hurt, and never hides my creature", () => {
  assert.deepEqual([100, 99, 50, 1, 0].map((h) => F.heldAt(h, 100)), [8, 8, 4, 1, 0]);
  const st = (n) => Array.from({ length: 4 }, (_, i) => ({ lit: i < n })); assert.deepEqual([0, 2, 4].map((n) => F.solid({ shield: true, stones: st(n) })), [0.55, 0.7000000000000001, 0.8500000000000001]); assert.equal(F.solid({}), 1); assert.equal(F.solid({ hides: true }), 0.5);
  assert.ok(F.hides(100, 200, { x: 110, y: 150 })); assert.ok(!F.hides(100, 200, { x: 110, y: 210 }));
});
const raid = (o = {}, f = {}) => ({ me: { x: 60, y: 200, hp: 50, max: 50 }, allies: [], stones: [], zones: [], raid: { timeLeft: RAID_TIME_S - 20, rage: false, ...o }, foe: { id: "forgetting", x: 150, y: 150, face: -1, hp: 100, max: 100, ...f } });
test("hurt by him, a word flies to him and goes blank; a blow on him sends one back, written again", () => {
  const { D, asked } = stage(), v = raid(); D.update(v, 0.02, 1000); assert.equal(asked.size, A.raidArtFiles().length); assert.equal(D.pages.length, 0);
  v.me = { ...v.me, hp: 40 }; D.update(v, 0.02, 1020); assert.equal(D.pages.length, 2); const p = D.pages[0]; assert.deepEqual([F.pageAt(p, 0).row, F.pageAt(p, 1).row], [0, 1]); assert.equal(Math.round(F.pageAt(p, 1).x), 156);
  D.update(raid({}, { hurt: true, hp: 90 }), 0.02, 3000); const q = D.pages[0]; assert.ok(q.back); assert.deepEqual([F.pageAt(q, 0).row, F.pageAt(q, 1).row], [1, 0]); assert.equal(F.pageAt(q, 1).x, 53);
  D.update(raid({}, { hurt: true, shield: true }), 0.02, 9000); assert.equal(D.pages.length, 0, "nothing comes back while the stones are dark");
  D.update(raid({}, { fainted: true, hp: 0 }), 0.02, 10000); assert.equal(D.pages.length, F.HELD.length, "beaten: every word goes free"); D.update(raid({}, { fainted: true, hp: 0 }), 0.02, 14000); assert.equal(D.pages.length, 0);
});
test("he is drawn in every state, both ways round, and his body is his alone", () => {
  const strip = (f) => { const { w, h } = read(f); return { width: w, height: h }; }, art = new Map(), { D } = stage(false, (f) => { if (!art.has(f)) art.set(f, f.startsWith("boss/forgetting_cloak/") ? strip(f) : null); return art.get(f); });
  let ms = 0; for (const f of [{}, { face: 1 }, { shield: true }, { stunned: true }, { fainted: true, hp: 0 }]) for (const z of [null, ...BOSS_MOVES.filter((m) => F.takes({ move: m.id }))]) { const v = raid({ rage: true }, f); if (z) v.zones = [{ id: 1, move: z.id, kind: z.zone.kind, x: 100, y: 200, r: 30, cell: 32, glyph: 0, warn: 1, t: 0.7, landed: false }]; ms += 100; D.update(v, 0.1, ms); D.under(v, { ...view, y0: v.foe.y - 100 }, false); assert.equal(D.body(v), true); D.under(v, view, false); assert.equal(D.body(v), true); D.over(v, view); assert.ok(D.lights(v).length); }
  assert.equal(stage().D.body(raid()), false, "until his pictures are in: the screen's own shape");
  const old = bodyOf("forgetting").update({ ...raid(), raid: { timeLeft: 100 } }); assert.ok(solveRig(old).some((o) => o.part === "heap"), "the small body is as it was");
});

test("a low window: he sinks into his fog so that his face stays in it, and stands tall wherever there is room", () => {
  assert.equal(F.sunk(400, 100), 0); assert.equal(F.sunk(400, 238), 0); assert.equal(F.sunk(400, 260), 22); assert.equal(F.sunk(400, 330), 84, "never less than his hood");
  for (let top = 230; top < 326; top++) assert.ok(400 - 158 + F.sunk(400, top) >= top, `his hood is under the window's top (${top})`);
});

const PALETTE = new Set([...fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => m.slice(1).map((n) => (+n).toString(16).padStart(2, "0")).join("")), "d4ac6a", "855341", "2a6a3c", "3a8443"]); // (64 and the 4 shared ones)
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), light = (h) => { const [r, g, b] = rgb(h); return 0.299 * r + 0.587 * g + 0.114 * b; };
const count = (f) => { const { px } = read(f), m = {}; for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const h = [px[i], px[i + 1], px[i + 2]].map((n) => n.toString(16).padStart(2, "0")).join(""); m[h] = (m[h] || 0) + 1; } return m; };
const mean = (c, map = {}) => { let n = 0; const s = [0, 0, 0]; for (const [h, k] of Object.entries(c)) { rgb(map[h] || h).forEach((v, i) => { s[i] += v * k; }); n += k; } return s.map((v) => v / n); };
const VIOLET = ["6b3e75", "905ea9", "a884f3", "eaaded"], his = (n) => count(`boss/forgetting_cloak/${n}.png`), art = { cloak: ["cloak", "fall", "heap", "hood"], fog: ["fog", "wisp", "wall"], hand: ["hand", "point"], cracks: ["tears"] };
const sum = (cs) => { const m = {}; for (const c of cs) for (const [h, k] of Object.entries(c)) m[h] = (m[h] || 0) + k; return m; };

test("each version of the raid has colours all its own: the whole of him and his fog, shade for shade, in the game's palette", () => {
  assert.deepEqual(Object.keys(F.VERSIONS).sort(), Object.keys(RAID_VARIANTS.forgetting).sort());
  for (const [id, V] of Object.entries(F.VERSIONS)) for (const [part, files] of Object.entries(art)) {
    const there = sum(files.map(his)), map = V[part];
    for (const [from, to] of Object.entries(map)) { assert.ok(PALETTE.has(to), `${id} ${to}`); assert.notEqual(from, "2e222f", "the outline stays"); }
    for (const h of VIOLET) if (there[h]) assert.ok(map[h] && !VIOLET.includes(map[h]), `${id} ${part}: ${h} is left violet`);
    const ramp = ["45293f", "6b3e75", "905ea9", "a884f3", "eaaded"].map((h) => light(map[h] || h)).slice(0, part === "hand" ? 0 : 5); for (let i = 1; i < ramp.length; i++) if (part !== "cracks" || i < 4) assert.ok(ramp[i] >= ramp[i - 1], `${id} ${part}: light stays light`);
  }
});
test("three bosses' colours at a glance, and in light and dark alone", () => {
  const whole = Object.values(F.VERSIONS).map((V) => ({ body: mean(sum(art.cloak.map(his)), V.cloak), fog: mean(his("fog"), V.fog) })), L = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
  for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) {
    assert.ok(F.apart(whole[i].body, whole[j].body) > 12 && F.apart(whole[i].fog, whole[j].fog) > 25, `${i} ${j}: ${F.apart(whole[i].body, whole[j].body)} ${F.apart(whole[i].fog, whole[j].fog)}`);
    assert.ok(Math.abs(L(whole[i].fog) - L(whole[j].fog)) > 12, `without colour: ${whole.map((w) => Math.round(L(w.fog)))}`);
  }
});
test("in his version he is drawn in it from head to foot, in every state; without one he is as painted", () => {
  const n = (hex) => (0xff000000 | parseInt(hex.slice(4) + hex.slice(2, 4) + hex.slice(0, 2), 16)) >>> 0, pics = new Map(), pic = (f) => { if (!pics.has(f)) { const { w, h, px } = read(f); pics.set(f, { width: w, height: h, px: new Uint32Array(new Uint8Array(px).buffer) }); } return pics.get(f); };
  for (const look of ["base", undefined, ...Object.keys(F.VERSIONS)]) for (const [f, o] of [[{}, {}], [{ shield: true }, {}], [{ stunned: true }, { rage: true }], [{ fainted: true, hp: 0 }, {}]]) for (const z of [null, "oblivion", "lost_word", "closing_fog"]) {
    const { D, arena } = stage(false, pic), v = raid({ look, ...o }, f); if (z) v.zones = [{ id: 1, move: z, kind: BOSS_MOVES.find((m) => m.id === z).zone.kind, x: 100, y: 200, r: 60, cell: 32, glyph: 0, warn: 1, t: z === "closing_fog" ? 1.5 : 0.9, landed: z === "closing_fog", stay: z === "closing_fog" ? 3 : 0 }];
    D.update(v, 0.1, 100); D.under(v, view, false); D.body(v); if (f.fainted) { D.update(v, 0.6, 700); D.body(v); } D.over(v, view);
    const seen = new Set(arena.px), V = F.VERSIONS[look];
    if (!V) assert.ok(seen.has(n("6b3e75")) && seen.has(n("a884f3")), `${look}: as painted`); else { assert.ok(seen.has(n(V.cloak["6b3e75"])) && seen.has(n(V.fog.a884f3)), `${look} ${JSON.stringify(f)} ${z}`); for (const h of VIOLET) assert.ok(!seen.has(n(h)), `${look} ${JSON.stringify(f)} ${z}: violet ${h} is left`); }
  }
});
const GROUNDS = (() => { const ids = new Set(Object.values(THEMES).filter((t) => t.pick !== false).flatMap((t) => t.uses)); for (const id of ["lava", "carpet", "house_wall", "hall_wall", "dungeon_wall", "cracked_wall", "fort_wall", "wall", "fence", "spikes"]) ids.delete(id); return [...ids].map((id) => [id, mean(count(`battle/terrain/${id}_fill.png`))]); })(); // (what a creature stands on; walls stand up)
test("each version's warnings can be told from every ground of every arena", () => {
  const tile = count("adventure/warn/dusk_ground.png"), all = Object.values(tile).reduce((a, b) => a + b);
  for (const [id, V] of Object.entries(F.VERSIONS)) for (const [g, under] of GROUNDS) {
    const [colours, map] = V.ground, far = (Object.entries(tile).reduce((s, [h, k]) => s + k * F.apart(rgb(map[h] || h), under), 0) + (4096 - all) * F.apart(rgb(colours[0]), under)) / 4096; // (with the dark between its clouds)
    assert.ok(far > 31, `${id} on ${g}: its fog ${far.toFixed(0)}, violet's worst is 31`); assert.ok(Math.max(F.apart(rgb(colours[2]), under), F.apart(rgb("2e222f"), under)) > 45, `${id} on ${g}: its edge, light beside dark`);
    assert.ok(Math.max(...[V.ring.edge, V.ring.core].map((h) => F.apart(rgb(h.slice(1)), under))) > 36, `${id} on ${g}: the wave`);
    for (const h of [...colours, ...Object.values(map)]) assert.ok(PALETTE.has(h), h);
  }
});
test("where the ground is as dark as he is, or too like his cloak, he wears a thin light line; it never flickers", () => {
  for (const [id, V] of Object.entries(F.VERSIONS)) for (const [g, under] of GROUNDS) {
    const rim = F.needsRim(id, under); if (!rim) assert.ok(F.apart(rgb(V.cloak["6b3e75"]), under) >= 24, `${id} on ${g}`); else { assert.ok(F.needsRim(id, under, { on: true })); assert.ok(F.apart(rgb(V.rim), under) > 30, `${id} on ${g}: the line itself`); }
  }
  assert.equal(F.needsRim("base", [10, 10, 10]), false); assert.equal(F.needsRim("stolengold", [230, 200, 140], { night: true }), true);
  const of = (id) => GROUNDS.find(([g]) => g === id)[1]; assert.equal(F.needsRim("burningpages", of("grass")), false); assert.equal(F.needsRim("whiteout", of("cave_floor")), true);
});
test("Babble Wave rolls in his colours, or his version's, as wide as before", () => {
  const ui = fs.readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8"); assert.match(ui, /wave = FORG && ours\(z\) \? FORG\.ring\(\) : \{ edge: "#e5484d", core: look\.hi, band: look\.hi \}/); assert.match(ui, /\[RFX \? 4 : 8, rgba\(wave\.edge/);
  for (const look of ["base", ...Object.keys(F.VERSIONS)]) { const { D } = stage(); D.update(raid({ look }), 0.1, 100); assert.deepEqual(D.ring(), F.VERSIONS[look] ? F.VERSIONS[look].ring : { edge: "#6b3e75", core: "#eaaded", band: "#a884f3" }); assert.equal(D.look() ? D.look().id : null, F.VERSIONS[look] ? "dusk" : null); }
});
