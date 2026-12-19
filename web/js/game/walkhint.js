// "Press W A S D to move": the see-through hint in a battle on a computer (prototype "walk_hint"; the owner,
// 2026-12-18: "its not obvious to students in the battles ... that they can move around with wasd"). livebattle-ui.js
// draws it. This decides when it shows: once a battle, from the first moment the player can walk, for WALK_HINT_S
// seconds, away at once when they walk by any means. Someone who has walked with the keys in LEARNED battles on this
// device knows it, and never sees it again.

export const WALK_HINT_S = 4;
export const LEARNED = 2;
const KEY = "tamkeenWalkKeys"; // localStorage: how many battles they walked in with the keys (counts up to LEARNED)

/** The battles walked with the keys on this device. A browser that keeps nothing counts none. */
export function walkedWithKeys(store = globalThis.localStorage) {
  try { return Math.max(0, parseInt(store.getItem(KEY), 10) || 0); } catch { return 0; }
}

/** One battle's hint. `frame(dt, can)` each frame: is it on screen now? `can`: the player could walk this moment, with
 *  a keyboard (no card in the way, nothing paused, no finger, no controller). A card that opens hides it, and it comes
 *  back for the seconds it had left. `walked(keys)`: they walked, with the keys or some other way. */
export function walkHint(store = globalThis.localStorage) {
  const before = walkedWithKeys(store);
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
      try { store.setItem(KEY, String(before + 1)); } catch { /* it shows again next battle */ }
    },
  };
}
