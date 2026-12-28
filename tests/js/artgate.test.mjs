// The gate in front of new level pictures (web/js/game/artgate.js; the hub, 2026-12-24: "With every switch off, the game
// must load exactly the pictures main loads"). The game asks for pictures by name and draws without a missing one, so a
// new file under a name the live code already asks for would show for everyone the moment it is joined.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const asked = [];
globalThis.Image = class { set src(url) { asked.push(String(url).replace(/^.*game-art\//, "").replace(/\?.*$/, "")); setTimeout(() => this.onload && this.onload(), 1); } };
globalThis.fetch = async () => ({ status: 404 });
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { artSwitches, artWaits, waitingArt } = await import("../../web/js/game/artgate.js");
const { PROTOTYPES, feature, setPrototype } = await import("../../web/js/prototype.js");
const render = await import("../../web/js/game/render.js");

const ART = new URL("../../web/game-art/", import.meta.url);
const live = new Set(fs.readFileSync(new URL("fixtures/live-level-art.txt", import.meta.url), "utf8").trim().split(/\r?\n/));
const DIRS = ["battle/terrain", "battle/surface", "battle/props", "adventure/fx", "adventure/things", "adventure/cliffs"]; // (where a level's pictures live)
const DEEP = ["adventure/foes", "boss"]; // (and the foes' and bosses', a folder each)
const pngs = (d, all = false) => (fs.existsSync(new URL(d, ART)) ? fs.readdirSync(new URL(d, ART), { recursive: all }).map((f) => String(f).replace(/\\/g, "/")).filter((f) => f.endsWith(".png")).map((f) => `${d}/${f}`) : []);
const files = [...DIRS.flatMap((d) => pngs(d)), ...DEEP.flatMap((d) => pngs(d, true))];

/** The new pictures with no gate: neither one of today's, nor waiting for a switch. */
const ungated = (list) => list.filter((f) => !live.has(f) && !artSwitches(f));

test("every new level picture waits for a switch, or is on the list of today's live pictures", () => {
  assert.ok(files.length > 200 && live.size > 200);
  assert.deepEqual(ungated(files), [], "a new picture anyone would see: list it in web/js/game/artgate.js with its switch (or, if everyone may see it now, in tests/js/fixtures/live-level-art.txt)");
  // and the check does find one: a new file under a name the live code asks for, and any other
  assert.deepEqual(ungated([...files, "adventure/fx/new_thing.png", "battle/terrain/grass_new.png"]), ["adventure/fx/new_thing.png", "battle/terrain/grass_new.png"]);
});

test("the switches are real and hidden, and with them off nothing of theirs is shown", () => {
  for (const f of [...waitingArt(), ...files.filter((x) => artSwitches(x))]) {
    assert.ok(!live.has(f), `${f}: a live picture may not be hidden`);
    for (const id of artSwitches(f)) { assert.ok(PROTOTYPES[id], id); assert.equal(PROTOTYPES[id].released, false, id); }
    assert.equal(artWaits(f), true, f);
  }
  for (const f of live) assert.equal(artWaits(f), false, f);
  assert.equal(artWaits("adventure/foes/inkling/idle.png"), false);
  assert.deepEqual(waitingArt().filter((f) => !artSwitches(f).length), [], "nothing is held back whatever the switches say");
  assert.deepEqual(artSwitches("boss/silat/sprout.png"), ["adv_boss_ideas"]);
  for (const f of ["boss/ifrit/flare_up.png", "adventure/things/ifrit_vent.png", "adventure/fx/ifrit_steam.png"]) assert.deepEqual(artSwitches(f), ["adv_boss_ideas"], `${f}: listed before it is drawn`);
});

test("the eleven that would have shown at once are held back", () => {
  for (const f of ["things/water_gate", "things/water_gate_v", "things/runaway_cart", "fx/ink_wave", "fx/falling_books", "fx/rockfall", "fx/rail_spark", "fx/drips", "fx/crystal_glint", "fx/dust", "fx/jar_dust"]) assert.equal(artWaits(`adventure/${f}.png`), true, f);
});

test("the pictures of 2026-12-25 are in, in frames of the right size, and wait: four foes, the leviathan stranded, the Ifrit put out", () => {
  const size = (f) => { const b = fs.readFileSync(new URL(f, ART)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const six = { idle: 4, move: 4, warn: 3, attack: 4, hurt: 2, leave: 5 }, jar = { idle: 4, hurt: 2, leave: 5 };
  for (const [id, px, strips] of [["quill_knight", 64, six], ["shelf_golem", 64, six], ["index_mites", 32, six], ["collector_jar", 32, jar]]) {
    assert.deepEqual(files.filter((f) => f.startsWith(`adventure/foes/${id}/`)).sort(), Object.keys(strips).map((a) => `adventure/foes/${id}/${a}.png`).sort(), "the strips and nothing else (no standing sample)");
    for (const [anim, n] of Object.entries(strips)) {
      const f = `adventure/foes/${id}/${anim}.png`;
      assert.deepEqual(size(f), [n * px, px], f);
      assert.deepEqual(artSwitches(f), ["adv_level_art"]);
      assert.equal(artWaits(f), true, f);
    }
  }
  for (const [f, w] of [["boss/tide_leviathan/stranded.png", 7 * 128], ["boss/ifrit/out.png", 7 * 96]]) { assert.deepEqual(size(f), [w, 96]); assert.deepEqual(artSwitches(f), ["adv_boss_ideas"]); assert.equal(artWaits(f), true); }
});

test("a picture that waits is never asked of the server, and is as good as missing; switched on, it loads", async () => {
  assert.equal(await render.loadImage("adventure/fx/ink_wave.png"), null);
  assert.equal(render.artState("adventure/fx/ink_wave.png"), "missing", "no scene waits for it");
  assert.equal(render.artReady(["adventure/fx/ink_wave.png"]), true);
  for (const f of ["adventure/foes/quill_knight/idle.png", "adventure/foes/shelf_golem/warn.png", "adventure/foes/collector_jar/leave.png", "boss/ifrit/out.png", "boss/tide_leviathan/stranded.png"]) assert.equal(await render.loadImage(f), null);
  assert.deepEqual(asked, []);
  assert.ok(await render.loadImage("adventure/things/waystone.png"));
  assert.deepEqual(asked, ["adventure/things/waystone.png"]);
  setPrototype(true);
  assert.ok(feature("adv_level_art"));
  assert.ok(await render.loadImage("adventure/fx/ink_wave.png"));
  setPrototype(false);
});

test("every level picture is asked for through the gate: no page puts one on screen by its address", () => {
  const dir = new URL("../../web/js/game/", import.meta.url);
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".js")) for (const m of fs.readFileSync(new URL(f, dir), "utf8").matchAll(/(?:src = |url\("?)`?(?:\$\{ART\}|game-art\/)((?:battle\/terrain|adventure\/(?:fx|things|cliffs))\/[^`"?]*)/g)) assert.ok(live.has(m[1]), `${f}: ${m[1]}`);
  const own = /(?:src = |url\("?)`?(?:\$\{ART\}|game-art\/)((?:adventure\/foes|boss)\/[^`"?]*)/g;
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".js")) for (const m of fs.readFileSync(new URL(f, dir), "utf8").matchAll(own)) assert.ok(live.has(m[1]), `${f}: ${m[1]}`);
  const css = fs.readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  for (const m of css.matchAll(/game-art\/((?:battle\/terrain|adventure\/(?:fx|things|cliffs))\/[^)"']*)/g)) assert.ok(live.has(m[1]), m[1]);
  const doors = [...fs.readFileSync(new URL("advdoors-ui.js", dir), "utf8").matchAll(/"([a-z_]+\.png)"/g)].map((m) => `adventure/things/${m[1]}`);
  assert.ok(doors.length >= 5);
  for (const f of doors) assert.equal(artSwitches(f), null, `${f}: the doors ask for theirs by address`);
});

test("a foe's beaten picture is asked for as the foe appears, with the level art on; with it off, only as one falls, as ever", async () => {
  const { advDrawer } = await import("../../web/js/game/adventure-draw.js");
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const wants = (kinds, more = {}, has = () => true) => {
    const list = [], D = advDrawer({ ctx, want: (f) => { list.push(f); return has(f) ? { width: 256, height: 64 } : null; }, bossFrame: () => null, foes: [] });
    list.length = 0;
    for (const kind of [...kinds, ...kinds]) D.drawThing(10, { id: 1, kind, size: 64, x: 50, y: 50, face: 1, hp: 9, max: 9, act: null, ...more }, 0, { adv: { target: false } });
    return list.filter((f) => /leave/.test(f));
  };
  assert.equal(feature("adv_level_art"), false);
  assert.deepEqual(wants(["quill_knight", "inkling"]), []);
  assert.deepEqual([...new Set(wants(["inkling"], { leaving: true, leaveT: 0.2 }))], ["adventure/foes/inkling/leave.png"]);
  setPrototype(true);
  assert.deepEqual(wants(["quill_knight", "collector_jar"]), ["adventure/foes/quill_knight/leave.png", "adventure/foes/collector_jar/leave.png"], "once each");
  assert.deepEqual(wants(["lantern_eel"], {}, () => false), [], "none for a foe with no pictures at all yet");
  setPrototype(false);
});
