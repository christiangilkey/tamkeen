// The creatures drawn afresh in a fight (prototype "creatures_new_art"): with "battle_motion" on as well, nothing turns
// them over or hides their drawn blow (motiondraw.js), and a hit lights them up in their own colours (hitlook.js).
import "./fixtures/before-new-year.mjs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { install } from "./minicanvas.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { setPrototype } = await import("../../web/js/prototype.js");
const { MOVES } = await import("../../web/js/game/data.js");
const { NEW_LOOKS } = await import("../../web/js/game/beasts_new.js");
const { FRAME, composeCreature } = await import("../../web/js/game/render.js");
const { attackDrawer, strikeFrame } = await import("../../web/js/game/drawnattack.js");
const { DRAWN_ALPHA, motionDrawer } = await import("../../web/js/game/motiondraw.js");
const { HIT_EVERY_MS, HIT_MS, hitWatch } = await import("../../web/js/game/hitlook.js");
const { PALETTE, lighter } = await import("../../web/js/game/skins.js");
const { lumOf } = await import("../../web/js/game/darkrim.js");
install();
beforeEach(() => kept.clear());

const hitMove = MOVES.find((m) => m.kind === "attack").id;
const EVENTS = [];
for (const element of ["plain", "ember", "grove", "stone", "spark", "tide", "dusk", "frost"]) {
  for (const form of ["shot", "homing", "orb"]) EVENTS.push({ kind: "projectile", form, element, id: 7 });
  for (const form of ["orb", "beam"]) EVENTS.push({ kind: "charge", form, element, total: 0.6 });
  for (const form of ["drop", "ring"]) EVENTS.push({ kind: "area", form, element, warn: 0.5 });
  EVENTS.push({ kind: "beam", element, warn: 0.3 }, { kind: "cone", element, warn: 0.4 });
  for (const form of ["slam", "dash", "slash"]) EVENTS.push({ kind: "dash", form, element });
}

test("a creature with a drawn attack is never turned, spun or faded by battle_motion, and its blow is always seen", () => {
  setPrototype(true);
  const look = { beast: "dragon_whelp", size: "m", stage: "juvenile", tint: null, equipped: {} };
  const k = strikeFrame(NEW_LOOKS.dragon_whelp.anims.attack);
  let turnedOld = 0;
  for (const species of ["quad", "biped", "floater", "blob"]) for (const winged of [false, true]) for (const ev of EVENTS) {
    const who = `${species} ${winged} ${JSON.stringify(ev)}`;
    let now = 1;
    const opts = { looks: true, time: () => now, species: () => species, fx: () => [{ kind: "projectile", id: 7, side: "me", x: 40, y: 0 }] };
    const md = motionDrawer({ ...opts, drawn: () => true }), old = motionDrawer(opts), da = attackDrawer({ time: () => now });
    for (const e of [{ kind: "attack", move: hitMove }, { dir: { x: 1, y: 0 }, x: 0, y: 0, ...ev }]) for (const d of [md, old, da]) d.on({ side: "me", move: hitMove, ...e });
    const seen = new Set();
    for (; now < 3; now += 1 / 60) {
      const c = { x: 0, y: 0, face: 1, act: null, air: null, moving: ev.kind === "dash" && now < 1.4, dashing: ev.kind === "dash" && now < 1.4 };
      const body = md.pose("me", c, { winged, face: 1 }), before = old.pose("me", c, { winged, face: 1 });
      if (before && (Math.abs(before.turn) > 0.35 || before.flip !== 1)) turnedOld++;
      if (body) {
        assert.equal(body.turn, 0, who); assert.equal(body.flip, 1, who); assert.ok(body.alpha >= DRAWN_ALPHA, who);
        for (const g of body.ghosts) assert.equal(g.turn, 0, who);
      }
      if (ev.kind === "dash" && ev.form !== "slash") assert.equal(body, null, `${who}: a body slam is the drawn blow alone`);
      const p = da.pose("me", look, c, 0, body);
      if (p) seen.add(p.frame);
    }
    assert.ok(seen.has(k), `${who}: the blow is seen`);
  }
  assert.ok(turnedOld > 100, "(the others still flip, spin and roll)");
});

test("a dive, a leap and a dig keep it upright too", () => {
  let now = 1;
  const md = motionDrawer({ looks: true, time: () => now, drawn: () => true });
  for (const move of ["skydive", "leap"]) {
    md.on({ side: "me", kind: "skydive", move });
    for (let t = 0.02; t < 1; t += 0.05) { now += 0.02; const p = md.pose("me", { x: 0, y: 0, face: 1, air: { t, rise: 0.5, from: { x: 0, y: 0 }, to: { x: 60, y: 0 } } }); if (p) assert.equal(p.turn, 0, move); }
  }
  md.on({ side: "me", kind: "burrow", x: 0, y: 0 });
  for (let t = 0; t < 12; t++) { now += 0.02; const p = md.pose("me", { x: 0, y: 0, face: 1, under: true }); if (p) assert.equal(p.turn, 0); }
});

test("a hit shows for about 0.15 s, at most twice a second, and as a rim with less movement", () => {
  const w = hitWatch(); let shown = 0, starts = 0, was = false;
  for (let now = 0; now < 3000; now += 10) { // hit again every 200 ms
    const on = w("me", true, (now % 200) / 200, now);
    if (on) shown += 10;
    if (on && !was) starts++;
    was = !!on;
  }
  assert.ok(starts <= 6 && starts >= 5, String(starts)); assert.equal(shown, starts * HIT_MS);
  assert.ok(HIT_EVERY_MS >= 500);
  const x = hitWatch();
  assert.equal(x("a", false, 0, 0), null); assert.equal(x("a", true, 0, 10), "light"); assert.equal(x("a", true, 0.5, 10 + HIT_MS), null);
  assert.equal(x("a", false, 0, 300), null); assert.equal(x("a", true, 0, 320), null, "too soon"); assert.equal(x("a", true, 0.9, 540), null, "nor late");
  assert.equal(x("b", true, 0, 320, true), "rim", "each on its own");
});

test("two steps lighter is a lighter colour of the game's, and the lightest stays", () => {
  for (const c of PALETTE) {
    const v = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)), to = lighter(v, 2);
    assert.ok(PALETTE.includes(to.map((n) => n.toString(16).padStart(2, "0")).join("")));
    assert.ok(lumOf(...to) > lumOf(...v) || to === v, `${c} -> ${to}`);
  }
});

test("in a fight a hit shows over a flying pose too, and with the switch off nothing asks for it", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /body\.fly && winged && !hit \?/);
  assert.equal(ui.match(/feature\("creatures_new_art"\) \? hits\(/g).length, 2);
});

const pixels = async (look, pose) => { const c = await composeCreature(look, pose); return { w: c.width, d: c.getContext("2d").getImageData(0, 0, c.width, c.height).data }; };
test("every new creature, hit: its shape, lines and eyes stay, its body lights up, and it isn't white", async () => {
  setPrototype(true);
  for (const id of Object.keys(NEW_LOOKS)) for (const size of ["m", "s"]) {
    const look = { beast: id, size, stage: size === "s" ? "hatchling" : "juvenile", tint: null, equipped: { hat: "hat/cap" } }, pose = { anim: "idle", frame: 0, act: "hurt", t: 0, eyes: "open" };
    const a = await pixels(look, pose), b = await pixels(look, { ...pose, hit: "light" }), r = await pixels(look, { ...pose, hit: "rim" });
    let all = 0, changed = 0, white = 0, rim = 0;
    for (let i = 0; i < a.d.length; i += 4) {
      assert.equal(a.d[i + 3], b.d[i + 3], `${id} ${size}: the same shape`);
      if (!a.d[i + 3] && r.d[i + 3]) rim++;
      if (a.d[i + 3]) for (let k = 0; k < 3; k++) assert.equal(r.d[i + k], a.d[i + k], "the rim leaves the body alone");
      if (!a.d[i + 3]) continue;
      all++;
      if (a.d[i] !== b.d[i] || a.d[i + 1] !== b.d[i + 1] || a.d[i + 2] !== b.d[i + 2]) { changed++; assert.ok(lumOf(b.d[i], b.d[i + 1], b.d[i + 2]) > lumOf(a.d[i], a.d[i + 1], a.d[i + 2]), `${id} ${size}`); }
      if (b.d[i] > 245 && b.d[i + 1] > 245 && b.d[i + 2] > 245) white++;
    }
    assert.ok(changed / all > 0.2, `${id} ${size}: seen (${(changed / all).toFixed(2)})`);
    assert.ok(white / all < 0.55, `${id} ${size}: not white (${(white / all).toFixed(2)})`);
    assert.ok(rim > 40, `${id} ${size}: the rim`);
  }
});

test("without the new looks a hit is the white flash it was", async () => {
  setPrototype(false);
  const look = { beast: "cat", size: "m", stage: "juvenile", tint: null, equipped: {} }, pose = { anim: "idle", frame: 0, act: "hurt", t: 0, eyes: "open" };
  const a = await pixels(look, { ...pose, act: null, eyes: "blink" }), b = await pixels(look, pose);
  const mean = (p) => { let s = 0, n = 0; for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]) { s += p.d[i]; n++; } return s / n; };
  assert.ok(mean(b) > 200 && mean(b) > mean(a) + 60, `${mean(a)} ${mean(b)} ${FRAME}`);
});
