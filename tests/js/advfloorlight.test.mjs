// Adventure: the light of the levels with a second floor (prototype adv_floors, web/js/game/advfloorlight.js; the hub,
// 2026-12-24: at phone size they were too dark to enjoy). Off, every level is lit as before.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as FT from "../../web/js/game/advfloorlight.js";
import * as FL from "../../web/js/game/advfloors.js";
import * as LT from "../../web/js/game/advlight.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as HZ from "../../web/js/game/advhazards.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const area = (id, seed = 5, floors = true) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, v2: true, level: 1, ask: () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false }),
  rand: rng(seed + 1), seed: seed * 977, auto: false, jump: true, floors,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const dark = { id: null, light: "dark", weather: "none" };
const net = (a) => ({ get battle() { return a; }, view: () => AB.view(a), look: () => null, sky: () => null, lights: () => [] });
const lit = (id, a) => FT.lightFloors(net(a), { area: id, look: dark, sky: LT.lookSky });
const go = (a, at) => { const p = a.floors.links[0][at ? "down" : "up"], m = a.inst.mine[a.inst.me]; a.floors.at = at; m.x = p.x + 40; m.y = p.y; };
const sum = (c) => c[0] + c[1] + c[2];

test("only asked under adv_floors, in an area with a second floor; the other levels keep their hooks", () => {
  const ui = src("adventure-ui.js"), lb = src("livebattle-ui.js"), hz = src("advhazards-draw.js");
  assert.match(ui, /if \(feature\("adv_floors"\) && FLOORS\.FLOOR_AREAS\[area\]\) lightFloors\(net, /);
  assert.equal(ui.match(/lightFloors\(/g).length, 1);
  assert.match(lb, /const lined = !!\(img && side === "me" && NET && NET\.rim && !\(body && body\.hide\)\), glassy = lined && isGlass\(img\);[^\n]*\n\s*if \(lined && !glassy\) NET\.rim\(ctx, img, FRAME\);/, "no rim unless the net has one (nor round the glass skin, which brings its own)");
  assert.equal(lb.match(/NET\.rim\(/g).length, 1, "asked nowhere else");
  assert.match(src("adventure-draw.js"), /if \(adv\.glows\) floorGlows\(adv\.glows\);/);
  assert.match(hz, /rgba\(C\.ink, dark\.veil \|\| 0\.94\)/, "no veil given: the grotto's dark as it was");
  for (const f of fs.readdirSync(new URL("../../web/js/game/", import.meta.url))) if (/\.js$/.test(f) && !["adventure-ui.js", "advfloorlight.js", "adventure-draw.js", "advboss-draw.js", "advboss-marid-draw.js", "advboss-mumbler-draw.js", "advboss-nasnas-draw.js", "advboss-page-draw.js", "advboss-static-draw.js", "stripart.js"].includes(f)) assert.ok(!src(f).includes("advfloorlight.js\""), f);
  const n = net(null), keep = { ...n };
  assert.equal(FT.lightFloors(n, { area: "willow", look: dark, sky: LT.lookSky }), n);
  for (const k of ["view", "look", "sky", "lights"]) assert.equal(n[k], keep[k], `willow: ${k}`);
  assert.equal(n.rim, undefined);
});

test("with the switch off the grotto's dark is what it was: 76 px, no veil of its own", () => {
  assert.deepEqual([HZ.HAZARD.dark.see, HZ.HAZARD.dark.crystal, HZ.HAZARD.dark.lantern, HZ.HAZARD.dark.moss], [76, 44, 60, 26]);
  const v = AB.view(area("grotto", 5, false));
  assert.equal(v.adv.hazard.dark.see, 76);
  assert.equal(v.adv.hazard.dark.veil, undefined);
});

test("every floor is lighter than the level is today, the second no darker than the first, the grotto the darkest", () => {
  assert.deepEqual(Object.keys(FT.FLOOR_LIGHT).sort(), Object.keys(FL.FLOOR_AREAS).sort());
  for (const id of ["mines", "grotto", "dungeon", "archive"]) {
    const a = area(id), n = lit(id, a), today = sum(LT.lookSky(a.map, { light: a.map.light === "purple" ? "purple" : "dark" }).ambient);
    const got = [0, 1].map((at) => { a.floors.at = at; const s = n.sky(); assert.ok(s.indoor && !s.rain); return sum(s.ambient); });
    assert.ok(got[0] > today * 1.2 && got[1] >= got[0], `${id}: ${got} against ${today}`);
    assert.ok(got[1] < 255 * 3 * 0.8, `${id}: still a dim place`);
  }
  const g = FT.FLOOR_LIGHT.grotto, away = (f) => sum(f.ambient) * (1 - (f.veil || 0)); // (away from every light)
  for (const at of [0, 1]) for (const id of ["mines", "dungeon", "archive"]) assert.ok(away(g[at]) < away(FT.FLOOR_LIGHT[id][at]), `floor ${at + 1}: the grotto is darker than the ${id}`);
  for (const f of g) assert.ok(f.veil < 0.94 && f.veil > 0.5 && f.see > HZ.HAZARD.dark.see);
});

test("the ways between the floors, the holes and the chests glow; an open chest, a hidden one or a secret does not", () => {
  for (const id of ["mines", "grotto", "dungeon", "archive"]) for (const at of [0, 1]) for (const seed of [3, 5, 9]) {
    const a = area(id, seed); go(a, at);
    const v = AB.view(a), glows = FT.glowsOf(v), here = (p) => glows.some((g) => g.x === p.x && Math.abs(g.y - p.y) < 8);
    const link = a.floors.links[0][at ? "down" : "up"];
    assert.ok(here(link), `${id}, seed ${seed}, floor ${at + 1}: the way beside the creature glows`);
    for (const t of v.adv.things) if (t.secret || t.open || t.hidden) assert.ok(!glows.some((g) => g.x === t.x && g.y === t.y - 6), `${id}: ${t.kind}`);
    for (const g of glows) assert.ok(g.r > 0 && g.a > 0 && g.a <= 1 && g.rgb.length === 3 && Math.abs(g.y - v.me.y) < 470, "on the creature's own floor");
  }
  // the grotto's island chest
  let seen = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const a = area("grotto", seed), t = a.things.find((x) => ["big", "vault", "shrine", "cart"].includes(x.kind) && x.y > a.map.floors[1].y0 * 16 && !x.hidden && !x.secret);
    if (!t) continue;
    seen++;
    const m = a.inst.mine[a.inst.me]; a.floors.at = 1; m.x = t.x; m.y = t.y + 40;
    assert.ok(FT.glowsOf(AB.view(a)).some((g) => g.x === t.x && g.y === t.y - 6), `seed ${seed}: ${t.kind}`);
  }
  assert.ok(seen >= 6, `${seen} of 12 lakes with a chest seen`);
});

test("the creature carries a wide light, and in the grotto the glows make holes in the dark", () => {
  for (const id of ["mines", "grotto", "dungeon", "archive"]) {
    const a = area(id); go(a, 1);
    const n = lit(id, a), v = n.view(), out = n.lights(v, 1);
    const mine = out.find((l) => l[0] === Math.round(v.me.x) && l[2] >= 120);
    assert.ok(mine && mine[2] > 34 * 3, `${id}: ${mine}`);
    assert.deepEqual(v.adv.glows.map((g) => [g.x, g.y]), FT.glowsOf(v).map((g) => [g.x, g.y]), "a pool of light on the ground under each");
    assert.ok(v.adv.glows.every((g) => g.paint > 0 && g.paint <= FT.FLOOR_LIGHT.grotto[1].paint), "strongest in the grotto");
    assert.equal(AB.view(a).adv.glows, undefined, "none unless the level is lit this way");
    if (id !== "grotto") continue;
    const raw = AB.view(a).adv.hazard.dark;
    assert.deepEqual([v.adv.hazard.dark.see, v.adv.hazard.dark.veil], [FT.FLOOR_LIGHT.grotto[1].see, FT.FLOOR_LIGHT.grotto[1].veil]);
    assert.equal(v.adv.hazard.dark.lights.length, raw.lights.length + FT.glowsOf(v).length);
    assert.equal(raw.see, 76, "the battle's own dark, which the foes go by, is as it was");
  }
});

test("a foe in these levels has the same pale line, always fainter than the player's; none anywhere else", () => {
  const dr = src("adventure-draw.js"), fl = src("advfloorlight.js"), mine = Number(/RIM_A = ([\d.]+)/.exec(fl)[1]);
  for (const [id, row] of Object.entries(FT.FLOOR_LIGHT)) for (const f of row) assert.ok(f.foe > 0.3 && f.foe <= mine - 0.2, `${id}: ${f.foe} against ${mine}`);
  assert.match(dr, /foeRim = adv\.foeRim \|\| 0;/);
  assert.equal(dr.match(/if \(foeRim && /g).length, 4, "a drawn foe and a stand-in one, a guardian drawn and stood in for");
  const a = area("mines");
  assert.equal(AB.view(a).adv.foeRim, undefined);
  assert.equal(lit("mines", a).view().adv.foeRim, FT.FLOOR_LIGHT.mines[0].foe);
});

test("arriving near a floor's top edge, the line goes low, off the creature", () => {
  const ui = src("adventure-ui.js");
  assert.match(ui, /case "floor": speak\(.+ if \(FLOORS\.nearTop\(a\.map, e\.floor, e\.y\)\) \{ say\.classList\.add\("low"\); place\(\); \} break;/);
  assert.match(ui, /classList\.remove\("has-card", "near", "low", "foot"\)/, "the next line is back at the top");
  let near = 0;
  for (let seed = 1; seed <= 20; seed++) { const m = area("mines", seed), F = m.map.floors; for (const l of m.floors.links) if (FL.nearTop(m.map, 1, l.down.y)) { near++; assert.ok(l.down.y - F[1].y0 * 16 < 144); } }
  assert.ok(near > 0, "it happens in Echo mines");
  assert.equal(FL.nearTop({}, 0, 5), false);
});

test("a foe or guardian built from parts gets the line too: round every part, before any part is drawn over it", async () => {
  const { rigDrawer } = await import("../../web/js/game/advboss-draw.js");
  const was = globalThis.document, drawn = [];
  const ctxOf = (log) => new Proxy({ globalAlpha: 1, createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), drawImage(img, ...at) { if (log) log.push({ img, a: this.globalAlpha }); } }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, x) => { t[k] = x; return true; } });
  globalThis.document = { createElement: () => { const c = { width: 0, height: 0 }, g = ctxOf(null); c.getContext = () => g; return c; } };
  try {
    for (const rig of ["golem", "witness", "alicanto"]) {
      const at = (foeRim, leaving = false) => { drawn.length = 0; rigDrawer({ ctx: ctxOf(drawn), want: () => null }).foe({ id: 1, x: 100, y: 100, face: 1, show: { rig }, leaving, leaveT: 0 }, 1000, { me: { x: 60, y: 100 }, zones: [], adv: { foeRim } }); return drawn.slice(); };
      const plain = at(0), lined = at(0.5);
      assert.ok(plain.length > 2 && plain.every((d) => d.a === 1), rig);
      assert.equal(lined.length, plain.length * 2, `${rig}: a line for each part`);
      assert.ok(lined.slice(0, plain.length).every((d) => d.a === 0.5) && lined.slice(plain.length).every((d) => d.a === 1), `${rig}: the faint lines first`);
      assert.equal(at(0.5, true).length, at(0, true).length, `${rig}: none as it leaves`);
    }
  } finally { globalThis.document = was; }
});
