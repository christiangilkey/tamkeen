// The battle screen stays still while a fight goes on. The owner, 2026-12-18, on their phone: "there's a lot of screen
// jumping, especially when locking onto new enemies, when new enemies come, when it switches the health bar". A move
// that came in or out of reach made its button 4 px taller or shorter, which resized the arena, and every new size put
// the camera straight on the creature: 33 jolts in 48 seconds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../web/${p}`, import.meta.url), "utf8");
const css = read("css/app.css"), ui = read("js/game/livebattle-ui.js");
const rule = (sel) => {
  const m = css.match(new RegExp(`^${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`, "m"));
  assert.ok(m, `no rule for ${sel}`);
  return m[1];
};
const part = (from, to) => { const i = ui.indexOf(from); assert.ok(i >= 0, from); return ui.slice(i, ui.indexOf(to, i)); };

test("the line under a move's name is as high as its pill, with the pill or without it", () => {
  const pill = rule(".lb-pill");
  assert.match(pill, /border: 2px/);
  assert.match(pill, /font-size: var\(--fs-12\)/);
  assert.match(rule(".lb-sub"), /[^-]height: calc\(var\(--fs-12\) \* var\(--lh-text\) \+ 4px\)/);
});

test("a name a size smaller keeps its row's height", () => {
  assert.match(rule(".lb-name"), /min-height: calc\(var\(--fs-16\) \* var\(--lh-text\)\)/);
});

test("another size of the arena leaves the camera where it is, unless the zoom changed", () => {
  const fit = part("  function fit() {", "const ro = new ResizeObserver");
  assert.doesNotMatch(fit, /if \(resized\) cam\.ready = false/);
  assert.match(fit, /if \(closer \|\| calm\(\)\) cam\.ready = false;/);
  assert.match(fit, /cam\.x = inArena\(cam\.x, w, 0, W\); cam\.y = inArena\(cam\.y, h, -TOP, H\)/);
});

test("Adventure's cards opening beside the arena never change its zoom", () => {
  assert.match(part("  function fit() {", "const ro = new ResizeObserver"), /const cards = \(ADV \|\| SAME\) && zoom && !!el\.closest\("\.rp-on"\);\s+if \(!zoom \|\| \(!cards && /);
});

test("with no foe in the fight its card keeps the last one's health, or none once it is beaten", () => {
  const src = part("  function lastFoe() {", "  function paintHud() {");
  const make = new Function("ADV", "v", "hud", `${src}; return lastFoe();`);
  const foes = [{ id: 7, hp: 12, max: 40 }, { id: 8, hp: 0, max: 30, leaving: true }];
  const hud = { foe: null };
  assert.deepEqual(make(true, { adv: { engaged: null, foes } }, hud), { hp: 0, max: 1 }); // none met yet
  assert.equal(make(true, { adv: { engaged: 7, foes } }, hud), null);
  assert.equal(hud.foe, 7);
  assert.deepEqual(make(true, { adv: { engaged: null, foes } }, hud), { hp: 12, max: 40 }); // left behind
  assert.equal(make(true, { adv: { engaged: 8, foes } }, hud), null);
  assert.deepEqual(make(true, { adv: { engaged: null, foes } }, hud), { hp: 0, max: 1 }); // beaten
  assert.equal(make(false, { adv: null }, { foe: null }), null); // (other battles: as they were)
});
