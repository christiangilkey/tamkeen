// For tests that draw on a stand-in canvas: the real one refuses a circle with a radius under 0, and the frame is lost.
// (Blank Page's floor gap did that on its first frame, 2026-12-24, with every ordinary test green.)
const ok = (...r) => { if (r.some((v) => !(v >= 0))) throw new RangeError(`a circle's radius is ${r.join(", ")}`); };
export const ROUND = { arc: (x, y, r) => ok(r), ellipse: (x, y, a, b) => ok(a, b) };
