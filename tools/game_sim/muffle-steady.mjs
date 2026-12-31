// How steadily the Muffles walk (Chris, 2026-12-29: "The muffles walks are like super jittery and weird"). Twenty seconds of a
// player's walk (along, a wave, diagonals, short taps, stops) with both kinds of follower behind the creature, on open ground,
// with the camera of the fights (livebattle-ui.js moveCamera). Counted for each as it is drawn:
//   starts   how often it goes from standing to walking (or back) in a second
//   turns    how often it looks the other way in a second
//   poses    how often the row of its picture changes (front, side, back) in a second
//   shakes   how often its place on the screen goes a pixel one way and back within a tenth of a second, in a second
//   stride   px walked for each walking frame shown: the least and the most (the feet slide when these are far apart)
//   node tools/game_sim/muffle-steady.mjs [folder of a checkout] [frames a second]
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";

/** Where the creature is at `t`: px, at `v` px a second. */
export function walkOf(v) {
  const legs = [[3, 1, 0], [0.5, 0, 0], [2.5, 0.7, 0.7], [2, 1, 0, 1], [0.4, 0, 0], [0.12, -1, 0], [0.3, 0, 0], [0.12, 1, 0], [0.3, 0, 0], [0.15, 0, 1], [0.4, 0, 0], [2.5, -1, 0], [2, 0, -1], [2, -0.7, 0.7], [0.6, 0, 0], [3.11, 1, 0, 1]];
  let x = 600, y = 500;
  return (t, h) => {
    let k = t; for (const [s, dx, dy, wave] of legs) { if (k < s) { x += dx * v * h; y += (dy + (wave ? Math.sin(k * 5) * 0.6 : 0)) * v * h; break; } k -= s; }
    return { x, y };
  };
}
export async function measure(root, { fps = 60, v = 95, seconds = 20, kinds = ["till", "siraj"] } = {}) {
  const CW = await import(pathToFileURL(join(root, "web/js/game/advcrew.js"))), D = await import(pathToFileURL(join(root, "web/js/game/advcrew-draw.js")));
  const m = { x: 600, y: 500, type: "ember" }, a = { inst: { time: 0 }, run: { crew: kinds, crewHome: [] }, things: [], drops: [], zones: [], foes: [], calm: true, engaged: null, rand: Math.random, stillFor: 0 };
  const api = { me: () => m, stand: () => true, level: () => true, blocked: () => false, shielded: () => false, focused: () => false, hurt() {}, rooted: () => false };
  CW.begin(a, 1, api);
  // the picture shown, read off the drawing itself
  let at = [0, 0]; const calls = [], ctx = new Proxy({}, { get: (_, k) => (k === "translate" ? (x, y) => { if (!calls.some((c) => c[0] === "img")) at = [at[0] + x, at[1] + y]; } : k === "scale" ? (x) => { calls.push(["scale", x]); } : k === "drawImage" ? (...q) => calls.push(["img", q[1] / 40]) : () => {}), set: () => true });
  const crew = D.crewDrawer({ ctx, want: () => ({ width: 680, height: 40 }) }), go = walkOf(v), out = kinds.map(() => []), cam = { x: 450, y: 376, vx: 0, vy: 0 }, h = 1 / fps, frames = [];
  for (let i = 0; i < seconds * fps; i++) {
    const was = { x: m.x, y: m.y }; Object.assign(m, go(i * h, h)); a.inst.time += h; CW.tick(a, h, [], api);
    const k = Math.min(1, h * 2.5), f = 1 - Math.exp(-h * 5); cam.vx += ((m.x - was.x) / h - cam.vx) * k; cam.vy += ((m.y - was.y) / h - cam.vy) * k;
    cam.x += (m.x + Math.max(-36, Math.min(36, cam.vx * 0.3)) - 150 - cam.x) * f; cam.y += (m.y - 24 + Math.max(-24, Math.min(24, cam.vy * 0.3)) - 100 - cam.y) * f;
    const list = CW.view(a).list; frames.push({ me: { ...m }, cam: { x: Math.round(cam.x), y: Math.round(cam.y) }, list: [] });
    list.forEach((o, n) => {
      calls.length = 0; at = [0, 0]; crew.draw(o, a.inst.time * 1000, { adv: { crew: {}, things: [], cam } });
      const im = calls.findIndex((c) => c[0] === "img"), dir = calls.slice(0, im).some((c) => c[0] === "scale" && c[1] < 0) ? -1 : 1, frame = calls[im][1];
      const [px, py] = at, e = { x: px, y: py, rx: o.x, ry: o.y, dir, look: o.gait ? o.gait.look : o.face, frame, walk: o.gait ? o.gait.walking : ![0, 3, 6, 9].includes(frame), sx: px - Math.round(cam.x), sy: py - Math.round(cam.y) }; out[n].push(e); frames.at(-1).list.push(e);
    });
  }
  const row = (f) => (f < 3 ? 0 : f < 6 ? 1 : 2), rate = (n) => +(n / seconds).toFixed(2);
  return { frames, who: kinds.map((kind, n) => {
    const L = out[n]; let starts = 0, turns = 0, poses = 0, shakes = 0, back = 0; const strides = [], q = Math.round(fps / 10), last = { sx: null, sy: null }; let gone = 0;
    for (let i = 1; i < L.length; i++) {
      const p = L[i - 1], c = L[i];
      if (p.walk !== c.walk) starts++; if (p.look !== c.look) turns++; if (row(p.frame) !== row(c.frame)) poses++;
      gone += Math.hypot(c.rx - p.rx, c.ry - p.ry);
      if (c.frame !== p.frame) { if (c.walk && p.walk && row(p.frame) === row(c.frame)) strides.push(gone); gone = 0; }
      for (const s of ["sx", "sy"]) { const d = c[s] - p[s]; if (!d) continue; if (last[s] && last[s].d === -Math.sign(d) && i - last[s].i <= q) shakes++; last[s] = { d: Math.sign(d), i }; }
      const w = 3; if (i > w && (Math.sign(c.x - p.x) * Math.sign(p.x - L[i - w].x) < 0)) back++;
    }
    strides.sort((x, y) => x - y); const pick = (k) => +(strides[Math.floor(strides.length * k)] || 0).toFixed(1);
    return { kind, starts: rate(starts), turns: rate(turns), poses: rate(poses), shakes: rate(shakes), back: rate(back), stride: `${pick(0.1)} to ${pick(0.9)}` };
  }) };
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
  const root = resolve(process.argv[2] || "."), rates = process.argv[3] ? [Number(process.argv[3])] : [60, 30];
  for (const fps of rates) for (const v of [60, 95]) { console.log(`${fps} frames a second, ${v} px a second`); console.table((await measure(root, { fps, v })).who); }
}
