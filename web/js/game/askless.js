// Asking the page for a size makes the browser lay the page out there and then, and what the fight writes after it makes
// it do so again: on a phone 5 to 10 ms each time, several times a frame while a card is open (measured 2026-12-29, the
// lag in fights). So what is placed by such sizes each frame asks again only when something that can move it has changed,
// for the few frames that takes to settle, and otherwise now and then.

/** A frame's question "ask again?": ask(key) is true for `settle` frames from each new `key` on, then every `every` frames. */
export function askLess({ settle = 6, every = 10 } = {}) {
  let last = null, left = 0, n = 0;
  return (key) => {
    if (key !== last) { last = key; left = settle; }
    if (left > 0) { left--; n = 0; return true; }
    if (++n < every) return false;
    n = 0;
    return true;
  };
}
