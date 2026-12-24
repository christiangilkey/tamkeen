// Adventure mode: how Cíbola, the canyon, is drawn until its art lands (advcanyon.js lays it out; the pieces asked of
// the art chat are in the notes, adventure-canyon-art-brief.md). STAND-INS, all of it, drawn by code in the palette's
// reds and sandstones: the rock (its top, and a two-tile face wherever lower ground lies to the south), the caves'
// mouths in that face, the sand pits, the shrine house on the temple's top with its doorway, the rock arch over the
// neck, the ring in the court's paving where the guardian stands, and the ways out of the insides.
//
// The rock is still, so it is drawn once into pictures of CHUNK px square and those are laid down each frame (at most
// KEEP of them are kept: a weak phone's memory). Everything that moves (the pits, a glint) is a few shapes a frame.
//
//   const cn = canyonDrawer({ ctx });   cn.ground(adv, now, calm)   cn.things(adv, put, seen)   cn.thing(t, now, calm)
import { KIND, T } from "./advcanyon.js";

const CHUNK = 256, KEEP = 12;
// Resurrect 64, as the art brief lists them: red rock dark to light, the temple's sandstone, the insides' dark
const RED = { deep: "#45293f", d2: "#6e2727", d1: "#7a3045", mid: "#9e4539", hi: "#b33831", rim: "#cd683d", glow: "#e6904e", pale: "#fdcbb0", sand: "#fbb954" };
const STONE = { shade: "#625565", dark: "#3e3546", base: "#ab947a", mid: "#966c6c", hi: "#fdcbb0", gold: "#f9c22b", ink: "#2e222f" };
// A wash of colour over a ground's stand-in tile, until the canyon's own grounds are drawn: the grey paving reads as
// sandstone, the caves' dark floor as red rock, the dirt a little redder.
const WASH = { court_flags: "rgba(240, 190, 120, 0.38)", temple_floor: "rgba(240, 190, 120, 0.34)",
  red_cave_floor: "rgba(158, 69, 57, 0.42)", red_earth: "rgba(179, 56, 49, 0.16)", slickrock: "rgba(179, 56, 49, 0.16)", river_bed: "rgba(230, 144, 78, 0.2)" };
const PATCH = 6; // (tiles between the points the earth's wide patches are drawn from)
const hash = (x, y, k = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function canyonDrawer({ ctx }) {
  let of = null; // (the plan the kept pictures are of)
  const chunks = new Map();

  /** 0..1, changing smoothly over a few tiles: where the earth is paler or darker. */
  function patch(tx, ty) {
    const gx = tx / PATCH, gy = ty / PATCH, x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(x0, y0, 31), b = hash(x0 + 1, y0, 31), c2 = hash(x0, y0 + 1, 31), d = hash(x0 + 1, y0 + 1, 31);
    return (a + (b - a) * sx) * (1 - sy) + (c2 + (d - c2) * sx) * sy;
  }
  /** One square of rock, drawn once. */
  function chunkPic(plan, cols, rows, cx, cy, tiles = null, known = null) {
    const pic = document.createElement("canvas");
    pic.width = CHUNK; pic.height = CHUNK;
    const c = pic.getContext("2d"), K = plan.kind;
    const kAt = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? KIND.top : K[y * cols + x]);
    const x0 = (cx * CHUNK) / T, y0 = (cy * CHUNK) / T, n = CHUNK / T;
    for (let ty = y0 - 1; ty < y0 + n; ty++) for (let tx = x0; tx < x0 + n; tx++) {
      const k = kAt(tx, ty), x = (tx - x0) * T, y = (ty - y0) * T, r = hash(tx, ty);
      if (k === KIND.open) {
        const gAt = (ax, ay) => (tiles && ax >= 0 && ay >= 0 && ax < cols && ay < rows ? tiles[ay * cols + ax] : null);
        const g0 = gAt(tx, ty);
        if (g0 && WASH[g0] && !(known && known(g0))) { // (not once the ground has its own picture)
          c.fillStyle = WASH[g0]; c.fillRect(x, y, T, T);
          if (g0 === "red_earth" || g0 === "slickrock") {
            // wide patches, paler where sand has blown in, darker where the earth is packed: no one brown field. Drawn
            // in 4 px bits, each asking for itself with a little chance thrown in, so a patch's edge is ragged and
            // never follows the tiles; bare rock is a paler tone that frays the same way where it meets the earth.
            const rock = g0 === "slickrock";
            for (let by = 0; by < T; by += 4) for (let bx = 0; bx < T; bx += 4) {
              const px = tx * 4 + bx / 4, py = ty * 4 + by / 4, j = hash(px, py, 33);
              const v = patch(tx + bx / T, ty + by / T) + (j - 0.5) * 0.16;
              if (v > 0.6) { c.fillStyle = `rgba(253, 203, 176, ${Math.min(0.34, (v - 0.6) * 1.5).toFixed(3)})`; c.fillRect(x + bx, y + by, 4, 4); }
              else if (v < 0.4) { c.fillStyle = `rgba(110, 39, 39, ${Math.min(0.3, (0.4 - v) * 1.4).toFixed(3)})`; c.fillRect(x + bx, y + by, 4, 4); }
              if (rock) {
                // (how deep this bit lies in the rock: at its rim only some bits are rock, so the rim is ragged)
                const ex = bx < 4 ? gAt(tx - 1, ty) !== g0 : bx >= 12 ? gAt(tx + 1, ty) !== g0 : false;
                const ey = by < 4 ? gAt(tx, ty - 1) !== g0 : by >= 12 ? gAt(tx, ty + 1) !== g0 : false;
                if (!((ex || ey) && j < (ex && ey ? 0.75 : 0.45))) { c.fillStyle = "rgba(251, 185, 84, 0.2)"; c.fillRect(x + bx, y + by, 4, 4); }
              }
            }
            if (rock && r < 0.3) { c.fillStyle = "rgba(110, 39, 39, 0.25)"; c.fillRect(x + 2 + Math.floor(r * 30), y + 5 + Math.floor(hash(tx, ty, 9) * 6), 5, 1); }
          } else if (g0 === "court_flags" && plan.court && plan.boss) {
            // the court's paving, laid out: a darker band round its edge, a paler way from the arch to the stair, wide
            // flags marked by their joints, and red earth blown in where the paving ends
            const ct = plan.court, ex = Math.min(tx - ct.x0, ct.x0 + ct.w - 1 - tx), ey = Math.min(ty - ct.y0, ct.y0 + ct.h - 1 - ty);
            const inCourt = ex >= 0 && ey >= 0, bx = Math.floor(plan.boss.x / T);
            if (inCourt && Math.min(ex, ey) === 1) { c.fillStyle = "rgba(98, 85, 101, 0.3)"; c.fillRect(x, y, T, T); }
            else if (Math.abs(tx - bx) <= 1) { c.fillStyle = "rgba(253, 203, 176, 0.22)"; c.fillRect(x, y, T, T); }
            c.fillStyle = "rgba(62, 53, 70, 0.22)";
            if (tx % 3 === 0) c.fillRect(x, y, 1, T);
            if (ty % 3 === 0) c.fillRect(x, y, T, 1);
            let edge = false;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = gAt(tx + dx, ty + dy); if (q === "red_earth" || q === "slickrock" || q === "river_bed") edge = true; }
            if (edge || (inCourt && Math.min(ex, ey) <= 2 && r < 0.3)) {
              c.fillStyle = "rgba(179, 86, 61, 0.5)";
              for (let k = 0; k < (edge ? 9 : 4); k++) c.fillRect(x + Math.floor(hash(tx, ty, 20 + k) * 14), y + Math.floor(hash(tx, ty, 40 + k) * 14), 2 + Math.floor(hash(tx, ty, 60 + k) * 3), 2);
            }
          }
        }
        // the shadow a face throws on the ground at its foot
        if (kAt(tx, ty - 1) === KIND.face) { const g = c.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, "rgba(46, 34, 47, 0.55)"); g.addColorStop(1, "rgba(46, 34, 47, 0)"); c.fillStyle = g; c.fillRect(x, y, T, 12); }
        continue;
      }
      if (k === KIND.inside) { // the rock round a cave or a room: dark, with a lit wall face where a floor lies to its south
        c.fillStyle = STONE.ink; c.fillRect(x, y, T, T);
        if (kAt(tx, ty + 1) === KIND.open) {
          const temple = ty >= plan.inside && tx >= plan.templeIn.x0 && tx < plan.templeIn.x1;
          c.fillStyle = temple ? STONE.mid : RED.d1; c.fillRect(x, y + 2, T, T - 2);
          c.fillStyle = temple ? STONE.base : RED.mid; c.fillRect(x, y + 2, T, 5);
          c.fillStyle = temple ? STONE.hi : RED.rim; c.fillRect(x, y + 2, T, 1);
          c.fillStyle = temple ? STONE.shade : RED.deep;
          if (temple) { c.fillRect(x + ((tx % 2) ? 0 : 8), y + 7, 1, 9); c.fillRect(x, y + 11, T, 1); } // (dressed blocks)
          else c.fillRect(x + 3 + Math.floor(r * 9), y + 8, 1, 6);
          c.fillRect(x, y + T - 1, T, 1);
        }
        continue;
      }
      if (k === KIND.top) { // the top of the rock: flat red, flecked, with a bright rim where it looks out over lower ground
        c.fillStyle = RED.mid; c.fillRect(x, y, T, T);
        c.fillStyle = RED.d1; c.fillRect(x + Math.floor(r * 12), y + Math.floor(hash(tx, ty, 1) * 13), 3, 1); c.fillRect(x + Math.floor(hash(tx, ty, 2) * 13), y + Math.floor(hash(tx, ty, 3) * 12), 1, 2);
        c.fillStyle = RED.hi; c.fillRect(x + Math.floor(hash(tx, ty, 4) * 11), y + Math.floor(hash(tx, ty, 5) * 14), 4, 1);
        const o = (dx, dy) => { const q = kAt(tx + dx, ty + dy); return q === KIND.open || q === KIND.face; };
        c.fillStyle = RED.rim;
        if (o(0, 1)) c.fillRect(x, y + T - 3, T, 3);
        if (o(-1, 0)) c.fillRect(x, y, 2, T);
        if (o(1, 0)) c.fillRect(x + T - 2, y, 2, T);
        if (o(0, -1)) c.fillRect(x, y, T, 2);
        c.fillStyle = RED.deep;
        if (kAt(tx - 1, ty) === KIND.open) c.fillRect(x, y, 1, T);
        if (kAt(tx + 1, ty) === KIND.open) c.fillRect(x + T - 1, y, 1, T);
        if (kAt(tx, ty - 1) === KIND.open) c.fillRect(x, y, T, 1);
        continue;
      }
      // a face: layered rock, up to three tiles high. Its top row carries the bright lip and the pale band, the rows
      // between are strata, its bottom row the dark foot.
      const lower = kAt(tx, ty + 1) === KIND.open;
      const upper = kAt(tx, ty - 1) !== KIND.face;
      c.fillStyle = lower ? RED.d1 : RED.hi; c.fillRect(x, y, T, T);
      if (upper) {
        c.fillStyle = RED.glow; c.fillRect(x, y, T, 2);
        c.fillStyle = RED.rim; c.fillRect(x, y + 2, T, 3);
        c.fillStyle = RED.pale; c.fillRect(x, y + 9, T, 2);
        c.fillStyle = RED.mid; c.fillRect(x, y + 11, T, 5);
      } else if (!lower) { // a row of strata between the lip and the foot
        c.fillStyle = RED.mid; c.fillRect(x, y, T, 4);
        c.fillStyle = RED.rim; c.fillRect(x, y + 4, T, 1);
        c.fillStyle = RED.d1; c.fillRect(x, y + 10, T, 3);
        c.fillStyle = RED.pale; c.fillRect(x, y + 13, T, 1);
      }
      if (lower) {
        if (!upper) { c.fillStyle = RED.mid; c.fillRect(x, y, T, 3); c.fillStyle = RED.rim; c.fillRect(x, y + 3, T, 1); }
        c.fillStyle = RED.d2; c.fillRect(x, y + 9, T, 5);
        c.fillStyle = RED.deep; c.fillRect(x, y + 14, T, 2);
      }
      c.fillStyle = RED.deep; // the cracks that run down it, and its sides where the face ends
      const cr = 2 + Math.floor(r * 11); c.fillRect(x + cr, y + (upper ? 5 : 0), 1, lower ? 10 : T - 5);
      if (hash(tx, ty, 7) < 0.4) c.fillRect(x + ((cr + 7) % 14), y + 4, 1, 7);
      if (kAt(tx - 1, ty) === KIND.open) c.fillRect(x, y, 1, T);
      if (kAt(tx + 1, ty) === KIND.open) c.fillRect(x + T - 1, y, 1, T);
    }
    return pic;
  }
  function chunk(adv, cx, cy) {
    const key = cx + "," + cy;
    let pic = chunks.get(key);
    if (pic) { chunks.delete(key); chunks.set(key, pic); return pic; } // (used again: the last to go)
    pic = chunkPic(adv.canyon.plan, adv.canyon.cols, adv.canyon.rows, cx, cy, adv.canyon.tiles, adv.canyon.drawn);
    chunks.set(key, pic);
    if (chunks.size > KEEP) chunks.delete(chunks.keys().next().value);
    return pic;
  }
  /** What of the world is on screen (world px), read off the canvas's own transform. */
  function sight() {
    const m = ctx.getTransform(), w = ctx.canvas.width / m.a, h = ctx.canvas.height / m.d;
    return { x: -m.e / m.a, y: -m.f / m.d, w, h };
  }

  /** A sand pit: a funnel of rings turning toward its middle; the nearer someone is to being swallowed, the darker. */
  function pit(p, now, calm) {
    const x = Math.round(p.x), y = Math.round(p.y), turn = calm ? 0 : now / 2600;
    ctx.fillStyle = "rgba(205, 104, 61, 0.28)"; ctx.beginPath(); ctx.ellipse(x, y, p.reach, p.reach * 0.86, 0, 0, Math.PI * 2); ctx.fill(); // (its reach: a faint stain on the sand)
    const rings = [[1, RED.sand], [0.78, "#e6904e"], [0.55, RED.rim], [0.34, RED.mid], [0.16, RED.d2]];
    for (const [k, col] of rings) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + (1 - k) * 2, p.r * k, p.r * k * 0.86, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "rgba(69, 41, 63, 0.55)"; ctx.lineWidth = 1; // the grains sliding in: three curved lines, turning
    for (let a = 0; a < 3; a++) {
      ctx.beginPath();
      for (let s = 0; s <= 10; s++) { const k = 1 - s / 11, ang = turn * (1 + s * 0.12) + (a * Math.PI * 2) / 3 + s * 0.42; const px = x + Math.cos(ang) * p.r * k, py = y + Math.sin(ang) * p.r * k * 0.86; if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.ellipse(x, y + 2, 3 + p.r * 0.06 + p.sink * p.r * 0.3, 2 + p.r * 0.05 + p.sink * p.r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = RED.deep; ctx.beginPath(); ctx.ellipse(x, y, p.r, p.r * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  }
  /** A cave's mouth in the cliff face: a dark arch two tiles wide and nearly two high, its foot on the ground. */
  function mouth(l, shut, now) {
    const x = Math.round(l.up.x), foot = Math.round(l.up.y - T / 2);
    ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.moveTo(x - 17, foot); ctx.lineTo(x - 17, foot - 15); ctx.quadraticCurveTo(x - 15, foot - 30, x, foot - 31); ctx.quadraticCurveTo(x + 15, foot - 30, x + 17, foot - 15); ctx.lineTo(x + 17, foot); ctx.fill();
    ctx.fillStyle = "#1b1420"; ctx.beginPath(); ctx.moveTo(x - 14, foot); ctx.lineTo(x - 14, foot - 14); ctx.quadraticCurveTo(x - 12, foot - 27, x, foot - 28); ctx.quadraticCurveTo(x + 12, foot - 27, x + 14, foot - 14); ctx.lineTo(x + 14, foot); ctx.fill();
    ctx.fillStyle = RED.glow; ctx.fillRect(x - 14, foot - 1, 28, 1); // the sill, lit
    if (shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(x, foot - 12, 13, 13, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  /** The way back out, from inside: daylight lying on the floor at the foot of the south wall. */
  function wayOut(l, shut, now) {
    const x = Math.round(l.down.x), y = Math.round(l.down.y);
    ctx.fillStyle = "rgba(143, 211, 255, 0.16)"; ctx.beginPath(); ctx.ellipse(x, y + 2, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)"; ctx.beginPath(); ctx.ellipse(x, y + 5, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c7dcd0"; ctx.fillRect(x - 3, y + 4, 6, 1); ctx.fillRect(x - 2, y + 5, 4, 1); ctx.fillRect(x - 1, y + 6, 2, 1); // an arrowhead: out is this way
    if (shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(x, y + 2, 21, 11, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  /** Under everything that stands: the rock, the court's ring, the pits, the caves' mouths and the ways out. */
  function ground(adv, now, calm = false) {
    const cv = adv.canyon;
    if (!cv || typeof document === "undefined") return;
    const plan = cv.plan;
    if (of !== plan) { chunks.clear(); of = plan; }
    const s = sight();
    for (let cy = Math.max(0, Math.floor(s.y / CHUNK)); cy * CHUNK < s.y + s.h && cy * CHUNK < cv.rows * T; cy++)
      for (let cx = Math.max(0, Math.floor(s.x / CHUNK)); cx * CHUNK < s.x + s.w && cx * CHUNK < cv.cols * T; cx++) ctx.drawImage(chunk(adv, cx, cy), cx * CHUNK, cy * CHUNK);
    const near = (p, r) => p.x > s.x - r && p.x < s.x + s.w + r && p.y > s.y - r && p.y < s.y + s.h + r;
    if (near(plan.boss, 60)) { // where the guardian stands: a ring set in the court's paving
      const x = Math.round(plan.boss.x), y = Math.round(plan.boss.y);
      ctx.strokeStyle = "rgba(62, 53, 70, 0.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 46, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(253, 203, 176, 0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, 42, 27, 0, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; ctx.fillStyle = "rgba(62, 53, 70, 0.55)"; ctx.fillRect(Math.round(x + Math.cos(a) * 44) - 1, Math.round(y + Math.sin(a) * 28.5) - 1, 3, 3); }
    }
    for (const p of cv.pits) if (near(p, p.reach + 4)) pit(p, now, calm);
    const fl = adv.floors;
    if (fl) for (const l of fl.links) {
      if (fl.at === 0 && l.look === "cave" && near(l.up, 40)) mouth(l, fl.shut, now);
      if (fl.at !== 0 && near(l.down, 40)) wayOut(l, fl.shut, now);
    }
  }

  /** What stands and is sorted among the creatures: the shrine house, the rock arch over the neck. */
  const shrine = { kind: "canyon_shrine" }, arch = { kind: "canyon_arch" }, monument = { kind: "canyon_monument" };
  function things(adv, put, seen) {
    const plan = adv.canyon && adv.canyon.plan;
    if (!plan) return;
    const sh = plan.shrine, x = sh.x0 * T, foot = (sh.y + 1) * T;
    if (seen(x - 8, foot - 76, x + sh.w * T + 8, foot)) { Object.assign(shrine, { x: x + (sh.w * T) / 2, y: foot, w: sh.w * T, plan, shut: !!(adv.floors && adv.floors.shut) }); put(foot - 1, 11, shrine); }
    const a = plan.arch;
    if (seen(a.x - 70, a.y - 60, a.x + 70, a.y + 8)) { Object.assign(arch, { x: a.x, y: a.y }); put(a.y + 6, 11, arch); }
    // the carved monument in the court. It stands only until the guardian wakes: the guardian is the monument come
    // alive (the foes session's), so once woken, or beaten, the court's middle is bare. Only a picture: the boss's
    // spot stays open ground, as that session asked. With El Testigo in the game (adv_bosses_new) he is the monument.
    const b = plan.boss;
    if (adv.phase === "explore" && seen(b.x - 32, b.y - 76, b.x + 32, b.y + 10) && !adv.things.some((o) => o.kind === "sleeping_boss")) { Object.assign(monument, { x: b.x, y: b.y }); put(b.y, 11, monument); }
  }
  function thing(t, now, calm = false) {
    const x = Math.round(t.x), y = Math.round(t.y);
    if (t.kind === "canyon_monument") { // a stand-in: a tall carved pillar on a stepped foot, its own world's marks cut in it
      // (broad and squat, a watcher's shape: a stepped foot, a wide body with shoulders, a head block with two hollows)
      ctx.fillStyle = "rgba(46, 34, 47, 0.28)"; ctx.beginPath(); ctx.ellipse(x, y + 1, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = STONE.shade; ctx.fillRect(x - 26, y - 6, 52, 7);
      ctx.fillStyle = STONE.mid; ctx.fillRect(x - 22, y - 12, 44, 7);
      ctx.fillStyle = STONE.base; ctx.fillRect(x - 18, y - 44, 36, 33); // the body
      ctx.fillStyle = STONE.hi; ctx.fillRect(x - 18, y - 44, 3, 33); ctx.fillRect(x - 22, y - 48, 44, 5); // its lit side, its shoulders
      ctx.fillStyle = STONE.mid; ctx.fillRect(x + 13, y - 43, 5, 32); ctx.fillRect(x - 22, y - 44, 44, 1);
      ctx.fillStyle = STONE.base; ctx.fillRect(x - 11, y - 64, 22, 16); // the head
      ctx.fillStyle = STONE.hi; ctx.fillRect(x - 11, y - 64, 3, 16); ctx.fillRect(x - 13, y - 67, 26, 4);
      ctx.fillStyle = STONE.mid; ctx.fillRect(x + 7, y - 63, 4, 15);
      ctx.fillStyle = STONE.dark; // the carving: two hollows in the head, a ring and three bars on the body
      ctx.fillRect(x - 7, y - 58, 4, 3); ctx.fillRect(x + 3, y - 58, 4, 3);
      ctx.fillRect(x - 5, y - 40, 10, 1); ctx.fillRect(x - 5, y - 32, 10, 1); ctx.fillRect(x - 6, y - 39, 1, 7); ctx.fillRect(x + 5, y - 39, 1, 7);
      for (let k = 0; k < 3; k++) ctx.fillRect(x - 10, y - 27 + k * 5, 20, 2);
      ctx.fillStyle = STONE.gold; ctx.fillRect(x - 1, y - 37, 2, 2);
      return;
    }
    if (t.kind === "canyon_arch") { // a span of red rock from wall to wall, a creature's height up: walked under
      ctx.fillStyle = "rgba(46, 34, 47, 0.25)"; ctx.fillRect(x - 52, y - 2, 104, 5); // its shadow on the ground
      ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.moveTo(x - 58, y - 30); ctx.quadraticCurveTo(x, y - 60, x + 58, y - 30); ctx.lineTo(x + 58, y - 44); ctx.quadraticCurveTo(x, y - 76, x - 58, y - 44); ctx.fill();
      ctx.fillStyle = RED.hi; ctx.beginPath(); ctx.moveTo(x - 57, y - 32); ctx.quadraticCurveTo(x, y - 61, x + 57, y - 32); ctx.lineTo(x + 57, y - 42); ctx.quadraticCurveTo(x, y - 73, x - 57, y - 42); ctx.fill();
      ctx.fillStyle = RED.glow; ctx.beginPath(); ctx.moveTo(x - 57, y - 40); ctx.quadraticCurveTo(x, y - 71, x + 57, y - 40); ctx.lineTo(x + 57, y - 42); ctx.quadraticCurveTo(x, y - 73, x - 57, y - 42); ctx.fill();
      ctx.fillStyle = RED.pale; ctx.beginPath(); ctx.moveTo(x - 57, y - 36); ctx.quadraticCurveTo(x, y - 66, x + 57, y - 36); ctx.lineTo(x + 57, y - 37.5); ctx.quadraticCurveTo(x, y - 67.5, x - 57, y - 37.5); ctx.fill();
      return;
    }
    if (t.kind !== "canyon_shrine") return;
    // the shrine house: thick sandstone walls leaning in a little, a flat roof with a stepped comb, a wide dark doorway
    const w = t.w, l = x - w / 2;
    ctx.fillStyle = "rgba(46, 34, 47, 0.3)"; ctx.fillRect(l + 2, y - 2, w, 5);
    ctx.fillStyle = STONE.ink; ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(l + 4, y - 44); ctx.lineTo(l + w - 4, y - 44); ctx.lineTo(l + w, y); ctx.fill();
    ctx.fillStyle = STONE.base; ctx.beginPath(); ctx.moveTo(l + 1, y - 1); ctx.lineTo(l + 5, y - 43); ctx.lineTo(l + w - 5, y - 43); ctx.lineTo(l + w - 1, y - 1); ctx.fill();
    ctx.fillStyle = STONE.mid; for (let r = 0; r < 4; r++) { ctx.fillRect(l + 3, y - 11 - r * 10, w - 6, 1); for (let b = (r % 2) * 8 + 8; b < w - 8; b += 16) ctx.fillRect(l + b, y - 10 - r * 10, 1, 9); }
    ctx.fillStyle = STONE.hi; ctx.fillRect(l + 5, y - 43, w - 10, 2);
    ctx.fillStyle = STONE.ink; ctx.fillRect(l + 2, y - 50, w - 4, 7); // the roof's edge
    ctx.fillStyle = STONE.mid; ctx.fillRect(l + 3, y - 49, w - 6, 5);
    ctx.fillStyle = STONE.hi; ctx.fillRect(l + 3, y - 49, w - 6, 1);
    for (const [dx, dw, dh] of [[-30, 60, 6], [-20, 40, 12], [-10, 20, 18]]) { // the comb: three steps up to its middle
      ctx.fillStyle = STONE.ink; ctx.fillRect(x + dx - 1, y - 50 - dh - 1, dw + 2, dh + 1);
      ctx.fillStyle = STONE.base; ctx.fillRect(x + dx, y - 50 - dh, dw, dh);
      ctx.fillStyle = STONE.hi; ctx.fillRect(x + dx, y - 50 - dh, dw, 1);
    }
    ctx.fillStyle = STONE.gold; ctx.beginPath(); ctx.arc(x, y - 60, 3, 0, Math.PI * 2); ctx.fill(); // the disc of pale gold in the comb
    ctx.fillStyle = STONE.mid; ctx.fillRect(x - 1, y - 61, 2, 2);
    ctx.fillStyle = STONE.ink; ctx.fillRect(x - 17, y - 30, 34, 30); // the doorway, under a heavy lintel
    ctx.fillStyle = "#1b1420"; ctx.fillRect(x - 14, y - 27, 28, 27);
    ctx.fillStyle = STONE.hi; ctx.fillRect(x - 19, y - 33, 38, 3);
    ctx.fillStyle = STONE.shade; ctx.fillRect(x - 19, y - 30, 38, 1);
    if (t.shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400)).toFixed(2)})`; ctx.fillRect(x - 14, y - 27, 28, 27); }
    if (t.plan.golden) { // late in the day the disc catches the sun: a glint, now and then
      const k = calm ? 0.6 : Math.max(0, Math.sin(now / 900)) ** 6;
      if (k > 0.02) { ctx.fillStyle = `rgba(255, 255, 255, ${k.toFixed(2)})`; ctx.fillRect(x - 1, y - 60 - 9 * k - 1, 2, 18 * k + 2); ctx.fillRect(x - 9 * k - 1, y - 61, 18 * k + 2, 2); ctx.fillStyle = `rgba(249, 194, 43, ${(k * 0.5).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y - 60, 3 + 5 * k, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  return { ground, things, thing };
}
