// "Press W A S D to move": the see-through hint in a battle on a computer (prototype "walk_hint"; the owner,
// 2026-12-18: "its not obvious to students in the battles ... that they can move around with wasd"). livebattle-ui.js
// draws it. This decides when it shows: once a battle, from the first moment the player can walk, for WALK_HINT_S
// seconds, away at once when they walk by any means. Someone who has walked with the keys in LEARNED battles on this
// device knows it, and never sees it again.

export const WALK_HINT_S = 4;
export const LEARNED = 2;
const KEY = "tamkeenWalkKeys"; // localStorage: how many battles they walked in with the keys (counts up to LEARNED)
const JUMP_KEY = "tamkeenJumpKeys"; // ...and how many they jumped in with Space (jumpHint)

/** The battles walked with the keys on this device. A browser that keeps nothing counts none. */
export function walkedWithKeys(store = globalThis.localStorage) { return times(store, KEY); }
export function jumpedWithSpace(store = globalThis.localStorage) { return times(store, JUMP_KEY); }
function times(store, key) {
  try { return Math.max(0, parseInt(store.getItem(key), 10) || 0); } catch { return 0; }
}

/** One battle's hint. `frame(dt, can)` each frame: is it on screen now? `can`: the player could walk this moment, with
 *  a keyboard (no card in the way, nothing paused, no finger, no controller). A card that opens hides it, and it comes
 *  back for the seconds it had left. `walked(keys)`: they walked, with the keys or some other way. */
export function walkHint(store = globalThis.localStorage) { return hintOf(store, KEY); }
/** The Space key's part of it, in a battle with a jump (prototype adv_jump; the owner, 2026-12-28: "Have that show in the
 *  wasd temporary thing we made too"). It counts apart: whoever knows the four keys has not seen Space yet, and walking off
 *  doesn't take it along. `walked(keys)` here: they jumped, with Space or some other way. */
export function jumpHint(store = globalThis.localStorage) { return hintOf(store, JUMP_KEY); }
function hintOf(store, key) {
  const before = times(store, key);
  let left = before >= LEARNED ? 0 : WALK_HINT_S;
  let counted = false;
  return {
    frame(dt, can) {
      if (!can || left <= 0) return false;
      left -= dt;
      return left > 0;
    },
    walked(keys) {
      left = 0;
      if (!keys || counted || before >= LEARNED) return;
      counted = true;
      try { store.setItem(key, String(before + 1)); } catch { /* it shows again next battle */ }
    },
  };
}

/** The four walking keys as this keyboard prints them (the owner, 2026-12-20: French keyboard letters). The game reads
 *  where the keys are, not what is printed on them, so on a French (AZERTY) keyboard the same four keys say Z Q S D.
 *  The browser's keyboard map says so where it can (Chrome, Edge); elsewhere a French or Belgian browser guesses
 *  AZERTY; anything else, or a map that can't be read, keeps W A S D. Always four single capitals. */
export const WASD = ["W", "A", "S", "D"];
const AZERTY = ["Z", "Q", "S", "D"];
export async function walkKeys(nav = globalThis.navigator) {
  try {
    const map = await nav?.keyboard?.getLayoutMap?.();
    if (map) {
      const keys = ["KeyW", "KeyA", "KeyS", "KeyD"].map((c) => String(map.get(c) || "").toUpperCase());
      if (keys.every((k) => /^\p{L}$/u.test(k))) return keys;
    }
  } catch { /* not allowed here (a frame, an old browser): guess below */ }
  const lang = String(nav?.language || "").toLowerCase();
  return lang === "fr" || lang === "fr-fr" || lang === "fr-be" ? AZERTY : WASD;
}

/** The hint's sentence with these keys in place of "W A S D" (every translation keeps those four letters as they are). */
export const walkSay = (said, keys) => String(said).replace("W A S D", keys.join(" "));
