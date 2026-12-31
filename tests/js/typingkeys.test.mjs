// Letters typed on a card during a game are letters (Chris, 2026-12-31: "it won't consistently put in the letter that I put
// in"): J and K are moves on a keyboard, and at a chest's card the fight's keys took them out of the notes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { typingIn } from "../../web/js/game/jumpkey.js";

const src = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
const body = src.match(/const onKey = \(e\) => \{([\s\S]*?)\n  \};\n  const onKeyUp/)[1];
const steer = src.match(/const STEER_KEYS = (\{.*?\});/)[1], places = src.match(/const PLACES = (\[[\s\S]*?\]);/)[1];
/** The battle's own key handler, run on one key in one place: did it take the key away? */
function takes(key, code, target, quiz = null) {
  let took = false; const no = () => {};
  const e = { key, code, target, repeat: false, preventDefault() { took = true; } };
  new Function("e", "closed", "document", "bigMap", "STEER_KEYS", "PLACES", "typingIn", "setDevice", "b", "WALK", "held", "press", "use", "useHint", "drinkPotion", "aimNow", "shoot", "feature", "cancelQuestion", "pause", body)(
    e, false, { querySelector: () => null }, null, eval(`(${steer})`), eval(places), typingIn, no, { quiz, over: false, aiming: false }, true, new Set(), no, no, no, no, no, no, () => true, no, no);
  return took;
}
const box = { closest: () => ({}) }, ground = { closest: () => null };
test("every letter and number typed into a box stays there", () => {
  for (const quiz of [null, {}]) for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ") for (const code of ["", /[a-z]/i.test(c) ? `Key${c.toUpperCase()}` : "Digit1"])
    assert.equal(takes(c, code, box, quiz), false, `"${c}" is taken`);
});
test("on the ground the keys still play", () => {
  for (const [k, code] of [["j", "KeyJ"], ["k", "KeyK"], ["u", "KeyU"], ["i", "KeyI"], ["w", "KeyW"], ["1", "Digit1"]]) assert.equal(takes(k, code, ground), true, k);
  assert.equal(takes("Escape", "Escape", box), true, "Escape works from a box too");
});
