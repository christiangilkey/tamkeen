// The wooden bridge (Chris, 2026-12-28; prototype new_ground): one drawn piece (game-art/battle/things/bridge_deck.png, 56 x 20:
// a rail above and below, planks between, posts at the corners) laid over each block of bridge tiles. Longer: its middle
// repeats. Wider: more rows of the same planks, never longer ones. Drawing only: the tiles stay bridge, the water runs on
// under them (softground.js softPlan). A block that is no plain rectangle (the pier with its deck) keeps today's tiles.
const T = 16, ENDS = 7, RAIL = 5, SLICE = 16, INK = "#2e222f";
export const DECK = "battle/things/bridge_deck.png";
/** What the deck's shadow makes of the water beside it (its colour times this), and how wide it is, px. */
const SHADE = "rgb(158,168,189)", WIDE = 3;

const known = new WeakMap();
/** The map's bridges: { list: [{x, y, w, h (tiles), up: one walks up and down over it, water: the ground it runs over}], at: Map(tile -> water) }, or null: none, or one that is no rectangle. */
export function decksOf(map, isWater) {
  const kept = known.get(map.tiles); if (kept !== undefined) return kept;
  const { cols, rows, tiles } = map, at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : tiles[y * cols + x]), seen = new Set(), list = []; let ok = true;
  tiles.forEach((id, i) => {
    if (id !== "bridge" || seen.has(i)) return;
    const all = [i]; seen.add(i); let x0 = cols, x1 = 0, y0 = rows, y1 = 0;
    for (let q = 0; q < all.length; q++) { const x = all[q] % cols, y = (all[q] - x) / cols; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (at(a, b) === "bridge" && !seen.has(b * cols + a)) { seen.add(b * cols + a); all.push(b * cols + a); } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, count = {}; let across = 0, along = 0;
    if (all.length !== w * h) { ok = false; return; }
    const meets = (id2) => { if (!isWater(id2)) return 0; count[id2] = (count[id2] || 0) + 1; return 1; };
    for (let x = x0; x <= x1; x++) across += meets(at(x, y0 - 1)) + meets(at(x, y1 + 1));
    for (let y = y0; y <= y1; y++) along += meets(at(x0 - 1, y)) + meets(at(x1 + 1, y));
    const water = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || null; if (!water) ok = false; // (planks laid on land)
    list.push({ x: x0, y: y0, w, h, up: across < along, water });
  });
  const got = ok && list.length ? { list, at: new Map(list.flatMap((d) => Array.from({ length: d.w * d.h }, (_, k) => [(d.y + Math.floor(k / d.w)) * cols + d.x + (k % d.w), d.water]))) } : null;
  known.set(map.tiles, got); return got;
}
/** Where deck `d` lies in the map's px. */
export function boxOf(d, tall = 20) { const wide = tall + ((d.up ? d.w : d.h) - 1) * T; return d.up ? { x: d.x * T + (d.w * T - wide) / 2, y: d.y * T, w: wide, h: d.h * T } : { x: d.x * T, y: d.y * T + (d.h * T - wide) / 2, w: d.w * T, h: wide }; }

/** The decks of one map, each made once. `image()`: the piece's picture. */
export function deckDrawer({ image, canvas }) {
  const made = new Map(); let from = -1;
  function slice(im) { // (the 16 px whose two ends match best)
    const c = canvas(im.width, im.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; let best = 8, least = 1e9;
    for (let x = 8; x < im.width - 24; x++) { let s = 0; for (let y = 0; y < im.height; y++) for (let k = 0; k < 4; k++) s += Math.abs(d[(y * im.width + x) * 4 + k] - d[(y * im.width + x + SLICE) * 4 + k]); if (s < least) { least = s; best = x; } }
    return best;
  }
  function make(d) {
    const im = image(), H = im.height, long = (d.up ? d.h : d.w) * T, more = ((d.up ? d.w : d.h) - 1) * T, one = canvas(long, H), g = one.getContext("2d"); if (from < 0) from = slice(im);
    for (let x = 0; x < long; x += SLICE) g.drawImage(im, from, 0, SLICE, H, x, 0, SLICE, H);
    for (const [sx, x] of [[0, 0], [im.width - ENDS, long - ENDS]]) { g.clearRect(x, 0, ENDS, H); g.drawImage(im, sx, 0, ENDS, H, x, 0, ENDS, H); }
    let all = one;
    if (more) {
      all = canvas(long, H + more); const q = all.getContext("2d"), body = H - 2 * RAIL, end = H + more - RAIL; q.drawImage(one, 0, 0, long, RAIL, 0, 0, long, RAIL); q.drawImage(one, 0, H - RAIL, long, RAIL, 0, end, long, RAIL);
      for (let y = RAIL, k = 0; y < end; y += body, k++) { const tall = Math.min(body, end - y), by = (k % 2) * 2; q.drawImage(one, by, RAIL, long - by, tall, 0, y, long - by, tall); if (by) q.drawImage(one, 0, RAIL, by, tall, long - by, y, by, tall); if (k) { q.fillStyle = INK; q.fillRect(2, y, long - 4, 1); } }
    }
    if (!d.up) return all;
    const c = canvas(all.height, all.width), t = c.getContext("2d"); t.translate(all.height, 0); t.rotate(Math.PI / 2); t.drawImage(all, 0, 0); return c;
  }
  const inView = (b, v) => b.x < v.x + v.w && b.y < v.y + v.h && b.x + b.w + WIDE > v.x && b.y + b.h + WIDE > v.y;
  return {
    /** The decks that reach into the view, onto `g` (in the map's px). */
    draw(g, decks, v) { for (const d of decks.list) { const b = boxOf(d); if (!inView(b, v)) continue; if (!made.has(d)) made.set(d, make(d)); g.drawImage(made.get(d), b.x, b.y); } },
    /** Their shadows on the water, over its moving picture. */
    shadows(g, decks, v) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = SHADE; for (const d of decks.list) { const b = boxOf(d); if (inView(b, v)) { if (d.up) g.fillRect(b.x + b.w, b.y + 2, WIDE, b.h - 2); else g.fillRect(b.x + 2, b.y + b.h, b.w - 2, WIDE); } } g.restore(); },
  };
}

/** Adventure's footbridges (three tiles long, one wide) from the same piece; rocking, it lies a pixel lower. (ctx, c) -> whether it drew `c`. */
export function crossingDrawer(image) {
  const made = {}, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, drawer = deckDrawer({ image, canvas });
  return (ctx, c) => {
    if (c.kind === "pad" || c.kind === "log" || !image()) return false;
    const up = c.kind === "bridge_v", d = made[up] || (made[up] = { x: 0, y: 0, w: up ? 1 : 3, h: up ? 3 : 1, up }), b = boxOf(d), one = { list: [d] }, view = { x: -99, y: -99, w: 999, h: 999 };
    ctx.save(); ctx.translate(Math.round(c.x) - b.w / 2 - b.x, Math.round(c.y) - b.h / 2 - b.y + (c.rock ? 1 : 0)); drawer.shadows(ctx, one, view); drawer.draw(ctx, one, view); ctx.restore();
    return true;
  };
}
