// The controllers that are plugged in. Asking the browser costs a little each time, and a battle asks several times a
// frame: while there is none it is asked only now and then (a controller shows itself with its first press).
let there = false, turn = 0;
export function pads() {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return [];
  if (!there && turn++ % 20) return [];
  const all = [...navigator.getGamepads()].filter(Boolean);
  there = all.length > 0;
  return all;
}
