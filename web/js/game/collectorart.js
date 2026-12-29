// The Word Collector's room in its drawn pieces (the owner, 2026-12-29: "the new ones for the word collector's room are better";
// prototype "adv_collector_room"): the great jar, his quill and the pools of ink, in place of what advboss-dress4.js painted by code.
// Till a picture is in, or with the switch off, that draws them as before. Facts, small sums, and the canvas handed in.
export const ROOM_DIR = "boss/collector_room/";
export const ROOM_ART = {
  great_jar: { w: 56, h: 80, at: [27, 79] },                 // shut, opens, open, bursts, burst
  great_jar_own_mark: { w: 56, h: 80, at: [27, 79] },        // shut, his own mark on its label
  great_quill: { w: 32, h: 48, at: [16, 45] },               // stands, hums, lies
  ink_pool: { w: 64, h: 40, at: [31, 19] },                  // four, round and round
};
export const roomArtFiles = () => Object.keys(ROOM_ART).map((n) => `${ROOM_DIR}${n}.png`);
/** The label on the jar, in its picture: x, y, w, h. His own mark lies there; a borrowed boss is drawn on the blank one. */
export const LABEL = [13, 47, 28, 21];
/** Which picture a jar wears `since` s after its state changed. */
export const jarFrame = (state, since, calm = false) => (state === "shut" ? 0 : state === "open" ? (since < 0.25 && !calm ? 1 : 2) : since < 0.25 && !calm ? 3 : 4);
/** A pool of ink as it is drawn is as wide and as deep as this (half of it, px): where the ink counts (advboss-collector.js). */
export const POOL = { rx: 22, ry: 12 };
export const inPool = (p, x, y) => (p.rx ? ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1 : Math.hypot(p.x - x, p.y - y) < p.r);

/** On one screen. Each answers false where the painted one is to stand. `ghost(id, x, y, size)`: a borrowed boss, small, in ink. */
export function collectorArt({ ctx, want, ghost, wantsCalm = () => false }) {
  const R = Math.round, pic = (n) => want(`${ROOM_DIR}${n}.png`);
  const cell = (n, i, x, y) => { const A = ROOM_ART[n], img = pic(n); if (img) ctx.drawImage(img, i * A.w, 0, A.w, A.h, R(x) - A.at[0], R(y) - A.at[1], A.w, A.h); return !!img; };
  const shade = (x, y, rx, ry) => { ctx.fillStyle = "rgba(20, 10, 38, .45)"; ctx.beginPath(); ctx.ellipse(R(x), R(y), rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  return {
    jar(j, now, T) {
      const own = j.trick.startsWith("own_"), mark = own && pic("great_jar_own_mark"); if (!pic("great_jar") || (own && !mark)) return false;
      const calm = wantsCalm(), i = jarFrame(j.state, T - j.at, calm), x = R(j.x) + (j.state === "open" && !calm ? R(Math.sin(now / 60) * 0.6) : 0), y = R(j.y), A = ROOM_ART.great_jar; if (i < 4) shade(j.x, j.y - 1, 20, 5);
      cell("great_jar", i, x, y); if (i > 2) return true;
      if (own) { const [u, v, w, h] = LABEL; ctx.drawImage(mark, u, v, w, h, x - A.at[0] + u, y - A.at[1] + v, w, h); } else ghost(j.trick, x, y - A.at[1] + LABEL[1] + LABEL[3] - 3, 16);
      return true;
    },
    /** `hot`: it is the one that caught his bolt, or the one to take: it hums, in a light. `born`: s since it came. */
    pen(x, y, hot, now, born = 9) {
      if (!pic("great_quill")) return false;
      const calm = wantsCalm(), i = born < 0.25 && !calm ? 2 : hot ? (calm || Math.floor(now / 90) % 2 ? 1 : 0) : 0; shade(x, y, 9, 3);
      if (hot) for (const [r, a] of [[24, 0.12], [15, 0.18]]) { ctx.fillStyle = `rgba(249, 194, 43, ${a})`; ctx.beginPath(); ctx.ellipse(R(x), R(y) - 22, r, r * 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
      return cell("great_quill", i, x + (hot && !calm && i ? 1 : 0), y);
    },
    /** `grow`: 0 to 1 as it wells up. */
    pool(p, grow, now) { if (!p.rx || !pic("ink_pool")) return false; ctx.save(); ctx.globalAlpha *= grow; cell("ink_pool", wantsCalm() ? 0 : Math.floor(now / 240 + Math.abs(p.x)) % 4, p.x, p.y); ctx.restore(); return true; },
  };
}
