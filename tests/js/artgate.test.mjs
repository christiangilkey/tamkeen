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
const DIRS = ["battle/terrain", "adventure/fx", "adventure/things", "adventure/cliffs"]; // (where a level's pictures live)
const files = DIRS.flatMap((d) => (fs.existsSync(new URL(d, ART)) ? fs.readdirSync(new URL(d, ART)).filter((f) => f.endsWith(".png")).map((f) => `${d}/${f}`) : []));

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
  // held back even with the switches on: the marks today's drawing would cut up wrongly (empty once boss-ideas is joined)
  assert.deepEqual(waitingArt().filter((f) => !artSwitches(f).length).sort(), ["adventure/fx/rail_spark.png", "adventure/fx/rockfall.png", "adventure/fx/strike_mark.png"]);
});

test("the eleven that would have shown at once are held back", () => {
  for (const f of ["things/water_gate", "things/water_gate_v", "things/runaway_cart", "fx/ink_wave", "fx/falling_books", "fx/rockfall", "fx/rail_spark", "fx/drips", "fx/crystal_glint", "fx/dust", "fx/jar_dust"]) assert.equal(artWaits(`adventure/${f}.png`), true, f);
});

test("a picture that waits is never asked of the server, and is as good as missing; switched on, it loads", async () => {
  assert.equal(await render.loadImage("adventure/fx/ink_wave.png"), null);
  assert.equal(render.artState("adventure/fx/ink_wave.png"), "missing", "no scene waits for it");
  assert.equal(render.artReady(["adventure/fx/ink_wave.png"]), true);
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
  const css = fs.readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  for (const m of css.matchAll(/game-art\/((?:battle\/terrain|adventure\/(?:fx|things|cliffs))\/[^)"']*)/g)) assert.ok(live.has(m[1]), m[1]);
  const doors = [...fs.readFileSync(new URL("advdoors-ui.js", dir), "utf8").matchAll(/"([a-z_]+\.png)"/g)].map((m) => `adventure/things/${m[1]}`);
  assert.ok(doors.length >= 5);
  for (const f of doors) assert.equal(artSwitches(f), null, `${f}: the doors ask for theirs by address`);
});
