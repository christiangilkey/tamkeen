// The magic shield (prototype magic_shield; Chris picked the pure dome of magic, 2026-12-29: "Just the magic tone. for the
// shield"): a dome in the creature's own element round it while its flashcard is open and while its guard move holds, in
// place of the teal ring, its circle in a raid and the guard's bubble. DRAWING ONLY: when one is safe, and for how long,
// is the battle's as ever. The pictures are map-art-rest/FINAL/shield_magic (LIST.md "SHIELD: READY FOR THE CODE HELPER"):
//   battle/shield_magic/<element>_<size>_<state>_<layer>.png   frames side by side
// The back layer (the magic circle, its light on the ground) is drawn just before the creature, the front one just after.
export const ELEMENTS = ["grove", "ember", "tide", "spark", "stone", "dusk"];
/** Each size's cell, where the feet go in it, and the largest creature it holds (px). */
export const SIZES = { S: { w: 56, h: 52, x: 28, y: 42, wide: 40, tall: 34 }, M: { w: 72, h: 68, x: 36, y: 56, wide: 56, tall: 46 }, L: { w: 96, h: 92, x: 48, y: 77, wide: 1e9, tall: 1e9 } };
/** Each state's frames, how long one shows (ms), and whether it goes round. */
export const STATES = { appear: { n: 4, ms: 80 }, stand: { n: 6, ms: 120, loop: true }, hit: { n: 3, ms: 100 }, away: { n: 3, ms: 120 }, still: { n: 1, ms: 1, loop: true } };
const LAYERS = ["back", "front"];
export const shieldFile = (element, size, state, layer) => `battle/shield_magic/${element}_${size}_${state}_${layer}.png`;
export const SHIELD_FILES = ELEMENTS.flatMap((e) => Object.keys(SIZES).flatMap((s) => Object.keys(STATES).flatMap((q) => LAYERS.map((l) => shieldFile(e, s, q, l)))));
/** The smallest dome that holds a creature `wide` x `tall` px. */
export const sizeFor = (wide, tall) => Object.keys(SIZES).find((k) => wide <= SIZES[k].wide && tall <= SIZES[k].tall);

/** look -> the size of its dome, from its drawing (render.js drawingOf); one that floats is as tall as its head is off the ground. */
export function sizesOf(drawing) {
  const kept = new Map();
  return (look) => { const key = look && `${look.beast}|${look.size}`; let z = kept.get(key); if (!z) { const d = look && drawing(look); if (!d || !d.box) return "M"; const [x0, y0, x1, y1] = d.box; kept.set(key, (z = sizeFor(x1 - x0 + 1, y1 - y0 + 1 + (d.hover || 0)))); } return z; };
}

/** The domes of a battle. `want(file)`: its picture or null; `calm()`: less movement (one still picture, nothing plays). */
export function magicShields({ want, calm = () => false }) {
  const all = new Map(); // (who -> { on, since, hitAt, right, gone, element, size })
  /** Tells how `who` stands now. `on`: its shield is up; `hit`: struck this moment, `right`: from the right. */
  function tell(who, { on, element, size, hit = false, right = false }, now) {
    let s = all.get(who); if (!s) { if (!on) return; all.set(who, (s = { on: false, since: -1e9, hitAt: -1e9, gone: -1e9 })); }
    if (on && !s.on) { s.since = now; s.hitAt = -1e9; } else if (!on && s.on) s.gone = now;
    s.on = on; if (on) { s.element = ELEMENTS.includes(element) ? element : "stone"; s.size = size; }
    if (hit && !s.struck) { s.hitAt = now; s.right = right; } s.struck = hit; // (once a blow, however long it is told)
  }
  /** A blow its guard took, told by the battle. */
  function struck(who, right, now) { const s = all.get(who); if (s) { s.hitAt = now; s.right = right; } }
  /** What shows of `who` now: { state, i, flip }, or null. */
  function shows(who, now) {
    const s = all.get(who); if (!s || !s.size) return null; const at = (state, t) => ({ state, i: Math.floor(t / STATES[state].ms) % STATES[state].n, flip: false }), lasts = (state) => STATES[state].n * STATES[state].ms;
    if (calm()) return s.on ? at("still", 0) : null;
    if (now - s.hitAt >= 0 && now - s.hitAt < lasts("hit")) return { ...at("hit", now - s.hitAt), flip: !!s.right };
    if (!s.on) { const t = now - Math.max(s.gone, s.hitAt + lasts("hit")); return t >= 0 && t < lasts("away") ? at("away", t) : null; }
    const t = now - s.since; return t < lasts("appear") ? at("appear", Math.max(0, t)) : at("stand", t);
  }
  /** One layer round the creature whose feet are at (x, y), `k` its size. True: drawn. */
  function draw(ctx, who, layer, x, y, now, { k = 1, alpha = 1 } = {}) {
    const q = shows(who, now); if (!q) return false; const s = all.get(who), z = SIZES[s.size], im = want(shieldFile(s.element, s.size, q.state, layer)) || (q.state !== "still" && want(shieldFile(s.element, s.size, "still", layer))); if (!im) return false;
    const i = im.width > q.i * z.w ? q.i : 0; x = Math.round(x); y = Math.round(y);
    if (k === 1 && !q.flip && alpha === 1) { ctx.drawImage(im, i * z.w, 0, z.w, z.h, x - z.x, y - z.y, z.w, z.h); return true; }
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(q.flip ? -k : k, k); ctx.drawImage(im, i * z.w, 0, z.w, z.h, -z.x, -z.y, z.w, z.h); ctx.restore(); return true;
  }
  /** The pictures one creature's dome needs, asked for before it is. */
  const files = (element, size) => (ELEMENTS.includes(element) ? Object.keys(STATES).flatMap((q) => LAYERS.map((l) => shieldFile(element, size, q, l))) : []);
  return { tell, struck, shows, draw, files, ahead: (element, size) => files(element, size).forEach((f) => want(f)) };
}
