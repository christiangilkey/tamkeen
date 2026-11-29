// Walking the creature with the keyboard in the habitat's scenes (web/js/game/habitat.js): W A S D or the
// arrows held, E or Enter for what is in front; never while typing or with a box open.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "web", "js", "game", "habitat.js"), "utf8");

test("W A S D and the arrows walk it, by the key's place on the keyboard (any layout)", () => {
  for (const [code, dir] of [["KeyW", "0, -1"], ["ArrowUp", "0, -1"], ["KeyS", "0, 1"], ["ArrowDown", "0, 1"],
    ["KeyA", "-1, 0"], ["ArrowLeft", "-1, 0"], ["KeyD", "1, 0"], ["ArrowRight", "1, 0"]]) {
    assert.ok(src.includes(`${code}: [${dir}]`), code);
  }
  // held keys add up (diagonals), at its walking pace, round what tap-to-walk goes round
  assert.match(src, /for \(const k of keysHeld\) \{ vx \+= KEY_DIR\[k\]\[0\]; vy \+= KEY_DIR\[k\]\[1\]; \}/);
  assert.match(src, /const step = \(look\.size === "s" \? 15 : 22\) \* WALK_PACE \* dt;/);
  assert.match(src, /const cells = blocked\(\);/);
  assert.match(src, /if \(\(inRoom\(\) \|\| outside\(\)\) && !keyWalk\(dt, look\)\) roomWalk\(dt, look, asleep\);/);
  // pushing on past a scene's edge goes through, as the step-at-a-time arrows did
  assert.match(src, /edgeExit\(Math\.sign\(vx\), Math\.sign\(vy\)\)/);
});

test("E or Enter does what a tap just in front of it does", () => {
  assert.match(src, /\(e\.code === "KeyE" \|\| e\.key === "Enter"\) && !e\.repeat && keysOnScene\(\)/);
  assert.match(src, /function tapInFront\(\)/);
  assert.match(src, /canvas\.dispatchEvent\(new MouseEvent\("click", \{ \.\.\.at, detail: 1 \}\)\);/);
});

test("the keys never steal typing, act behind a box, or outlive the page", () => {
  assert.match(src, /if \(!e\.isTrusted \|\| e\.ctrlKey \|\| e\.metaKey \|\| e\.altKey\) return;/);
  assert.match(src, /if \(el && el !== document\.body && el !== canvas && el !== document\.documentElement\) return false;/);
  assert.match(src, /\.modal-back, dialog\[open\], \.rv, /);
  assert.match(src, /document\.removeEventListener\("keydown", onKeyDown\);/);
  assert.match(src, /document\.removeEventListener\("keyup", onKeyUp\);/);
  assert.match(src, /window\.addEventListener\("blur", keysLetGo\);/);
});
