// Adventure's tells: the small sign that a thing can be used (the owner, 2026-12-23: "Things that are interactable, they
// should have some small animation or something that makes you suspect that it might be interactable"). One shared set,
// so every usable thing hints the same way; the other builders use it too (adventure-contracts.md, "World", 1).
//
//   glint   a four-point spark: anything that holds something (chests, metal, glass, a buried thing's edge)
//   dust    three tan specks puff up from the foot: anything in or under the ground
//   wobble  the thing shivers: anything shut with something in it, or that can be pushed
//   leaf    one leaf comes loose and drifts down: plants
//   eyes    two small lights come on and go out: anything carved
//   lamp    a warm unsteady light behind a gap: somebody is inside
//
// Quiet on purpose, so that finding a thing still feels like finding it: nothing at all past FAR, about every five
// seconds from there, every two and a half close up, half a second long, and no two at once (each starts at its own
// moment, by its id). With reduced motion a small mark stays lit instead: nothing blinks and nothing moves. Never red
// (red is danger), never an arrow, never a word. A foe that pretends to be a thing wears none: a tell is a promise.
//
//   tellAt(now, {id, d, still})                    -> 0..1 through this tell, or -1 for "nothing now" (pure)
//   wobbleOf(now, {id, d, still})                  -> px to shift the thing by (0 most of the time)
//   drawTell(g, kind, x, y, now, {id, d, still, h}) draws it: (x, y) the thing's feet, h its height, world px
//   tellFor(thing)                                 -> which tell an existing thing of the game wears, or null

export const TELL_KINDS = ["glint", "dust", "wobble", "leaf", "eyes", "lamp"];
export const FAR = 170, NEAR = 70;          // px from the player's creature
export const EVERY = 5000, EVERY_NEAR = 2500, LASTS = 520; // ms

/** Where in its tell a thing is now: 0..1 while it shows, -1 the rest of the time. `still`: 0.5 all the time in range. */
export function tellAt(now, { id = 0, d = 0, still = false } = {}) {
  if (!(d <= FAR)) return -1;
  if (still) return 0.5;
  // (the close-up beat is twice the far one, so walking up to a thing only adds tells between: it never skips or doubles)
  const at = (now + ((Math.abs(Math.floor(id)) * 1367) % EVERY)) % (d <= NEAR ? EVERY_NEAR : EVERY);
  return at < LASTS ? at / LASTS : -1;
}
/** How far a thing that wobbles is shifted, px: a pixel left and right, three times. */
export function wobbleOf(now, o = {}) {
  const k = o.still ? -1 : tellAt(now, o);
  return k < 0 ? 0 : [1, -1, 1, -1, 1, 0][Math.min(5, Math.floor(k * 6))];
}

// Resurrect 64
const C = { ink: "#2e222f", spark: "#ffffff", gold: "#fbb954", dust: "#c7a27a", leaf: "#91db69", leafDark: "#239063", eyes: "#8ff8e2", lamp: "#f9c22b" };
C.dust = "#ab947a"; // (the ramp's own tan)
export function drawTell(g, kind, x, y, now, o = {}) {
  const k = tellAt(now, o);
  if (k < 0) return false;
  const X = Math.round(x), Y = Math.round(y), h = o.h || 14, still = !!o.still;
  const up = Math.sin(Math.PI * k); // (in and out)
  g.save();
  if (kind === "glint") {
    const gx = X + 4, gy = Y - Math.round(h * 0.75), r = still ? 1 : Math.round(up * 3);
    g.globalAlpha = still ? 0.8 : 0.4 + 0.6 * up;
    g.fillStyle = C.gold; g.fillRect(gx - r, gy, r * 2 + 1, 1); g.fillRect(gx, gy - r, 1, r * 2 + 1);
    g.fillStyle = C.spark; g.fillRect(gx, gy, 1, 1);
  } else if (kind === "dust") {
    g.fillStyle = C.dust; g.globalAlpha = still ? 0.7 : 0.8 * (1 - k * 0.6);
    for (const [dx, rise, s] of [[-6, 5, 1], [0, 8, 2], [6, 6, 1]]) g.fillRect(X + dx + (still ? 0 : Math.round(dx * k * 0.4)), Y - 1 - (still ? 2 : Math.round(rise * k)), s, s);
  } else if (kind === "wobble") { // (the thing's own drawing shifts by wobbleOf; these two ticks at its sides show it where it can't)
    const s = still ? 0 : wobbleOf(now, o), w = o.w ? Math.round(o.w / 2) + 2 : 11;
    g.fillStyle = C.spark; g.globalAlpha = still ? 0.55 : 0.75;
    g.fillRect(X - w - s, Y - Math.round(h * 0.7), 1, 3); g.fillRect(X + w + s, Y - Math.round(h * 0.7), 1, 3);
  } else if (kind === "leaf") {
    const lx = X + 5 + (still ? 0 : Math.round(Math.sin(k * 6) * 3)), ly = Y - h + (still ? 2 : Math.round(k * h * 0.8));
    g.globalAlpha = still ? 0.85 : k > 0.8 ? (1 - k) * 5 : 1;
    g.fillStyle = C.leafDark; g.fillRect(lx, ly + 1, 3, 1); g.fillStyle = C.leaf; g.fillRect(lx, ly, 2, 1);
  } else if (kind === "eyes") {
    const ey = Y - Math.round(h * 0.78);
    g.globalAlpha = still ? 0.7 : up; g.fillStyle = C.eyes;
    g.fillRect(X - 3, ey, 2, 1); g.fillRect(X + 2, ey, 2, 1);
  } else if (kind === "lamp") {
    g.globalAlpha = (still ? 0.6 : 0.35 + 0.5 * up); g.fillStyle = C.lamp;
    g.fillRect(X - 5, Y - Math.round(h * 0.5), 10, 1);
    g.globalAlpha *= 0.35; g.fillRect(X - 7, Y - Math.round(h * 0.5) - 2, 14, 5);
  } else { g.restore(); return false; }
  g.restore();
  return true;
}

/** The tell each thing already in the game wears: [kind, its height]. Things that show themselves anyway (the Waystone,
 * the doors, a portal) wear none. */
const OF = {
  satchel: ["glint", 12], big: ["glint", 20], vault: ["glint", 24], cloaked: ["glint", 12], cracked_jar: ["glint", 16], capsule: ["glint", 10],
  cart: ["wobble", 24], shrine: ["eyes", 30], altar: ["eyes", 26], stone: ["eyes", 16], lantern: ["lamp", 22],
  tunnel: ["leaf", 24], fairy: ["leaf", 8], falls: ["glint", 10], wreck: ["wobble", 20], mound: ["dust", 6], stair: ["glint", 8],
  kiln: ["lamp", 30], bathhouse: ["lamp", 24], lava_tube: ["dust", 6], cairn: ["dust", 8], postern: ["dust", 8], shaft: ["dust", 8],
  ink_shaft: ["glint", 8], half_jar: ["glint", 16], grate: ["wobble", 6], desk: ["wobble", 18], wash: ["glint", 24], plates: ["dust", 6],
};
/** A chain secret's markers each wear one until they are lit. */
const MARKS = { beacon: "dust", bells: "wobble", echo: "glint", ring: "eyes", sluice: "wobble", map_room: "wobble", chalk: "dust", tide_gates: "wobble" };
export const tellFor = (t) => (t && OF[t.kind]) || null;
export const markTell = (kind) => MARKS[kind] || null;

/** Every existing usable thing's tell, over the world (adventure-draw.js calls it once a frame): `things` from the view,
 * `me` the player's creature. Nothing for a hidden, open or used thing. */
export function drawTells(g, things, me, now, still = false, k = 1) { // (k: seen from this many times as far, Jamshid's cup)
  if (!me) return 0;
  let n = 0;
  const near = (p) => { const dx = (p.x - me.x) / k, dy = (p.y - me.y) / k; return Math.abs(dx) > FAR || Math.abs(dy) > FAR ? 1e9 : Math.hypot(dx, dy); };
  for (const t of things) {
    if (t.hidden || t.open || t.lit || t.spent || t.done) continue;
    const mk = t.marks && MARKS[t.kind];
    if (mk) { t.marks.forEach((m, i) => { const d = near(m); if (!m.lit && d <= FAR && drawTell(g, mk, m.x, m.y, now, { id: t.id * 7 + i, d, still, h: 14 })) n++; }); continue; }
    const w = OF[t.kind];
    if (!w) continue;
    const d = near(t);
    if (d <= FAR && drawTell(g, w[0], t.x, t.y, now, { id: t.id, d, still, h: w[1] })) n++;
  }
  return n;
}
