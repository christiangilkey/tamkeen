// How the guardians with one idea each are drawn (prototype "adv_boss_ideas"; the fights: advboss-tide.js). Made once a battle by adventure-draw.js. Each wears its own finished pictures (game-art/boss/); what
// is painted by code here is a STAND-IN for the art chat (side-session-notes boss-art-needed.md lists every one).
import { calm as wantsCalm } from "./daylight-ui.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v));
const FOAM = "#c7dcd0", SEA = "#4d9be6"; // (Resurrect 64)
export const dressOf = (f) => (f && f.boss && f.show && (f.show.tide ? "tide" : null)) || null;

export function bossDress({ ctx, strip }) {
  const cut = (file, i) => { const s = strip(file); return s ? { img: s.img, sx: Math.min(s.n - 1, i) * s.size, size: s.size } : null; };
  const DRESS = {
    tide: {
      /** Lying on the sand: the last pictures of its fall, its mouth opening and closing (they were drawn for a beaten one). */
      frame(f, now) {
        const s = f.show;
        if (s.tide === "dry") return cut("boss/tide_leviathan/faint.png", s.t < 0.04 ? 3 : wantsCalm() ? 4 : 4 + (Math.floor(now / 420) % 2));
        if (s.tide === "back") return cut("boss/tide_leviathan/attack.png", 2);
        return null;
      },
      /** In the water its picture is cut off at the waterline, foam round it; diving, it goes down to the tips of its fins. */
      picture(f, now, fr, x, y) {
        const s = f.show;
        if (s.tide === "gone") return 0;
        if (s.tide !== "swim") return null;
        const calm = wantsCalm(), dip = R(24 + 46 * (s.dive || 0) + (calm ? 0 : Math.sin(now / 420) * 1.5)), h = fr.size - 6 - dip;
        ctx.save(); ctx.translate(x, y); if (f.face > 0) ctx.scale(-1, 1);
        ctx.drawImage(fr.img, fr.sx, 0, fr.size, h, -R(fr.size / 2), -h, fr.size, h);
        ctx.restore();
        const wide = 40 - 14 * (s.dive || 0);
        for (const [k, col] of [[0, FOAM], [1, SEA]]) for (let q = 0; q < 26; q++) { // broken rings of foam at the waterline
          const a = (q / 26) * Math.PI * 2, wob = calm ? 0 : Math.sin(now / 260 + q * 1.7) * 1.5;
          if ((q + k + (calm ? 0 : Math.floor(now / 300))) % 4 === 0) continue;
          ctx.fillStyle = col; ctx.fillRect(R(x + Math.cos(a) * (wide + k * 6 + wob)) - 2, R(y - 1 + Math.sin(a) * (wide * 0.26 + k * 3)), 5, 1 + (k ? 0 : 1));
        }
        return h;
      },
      /** The splash as it dives in or comes up; the sand thrown up round it on the beach. */
      over(f, now) {
        const s = f.show, b = s.splash;
        if (s.tide === "dry" && s.t < 0.1) {
          const t = s.t / 0.1;
          for (let q = 0; q < 18; q++) { const a = q * 2.4, d = 24 + 30 * t; ctx.fillStyle = q % 2 ? "#e6904e" : "#f9c22b"; ctx.fillRect(R(f.x + Math.cos(a) * d), R(f.y + Math.sin(a) * d * 0.4 - 14 * Math.sin(Math.PI * t)), 3, 2); }
        }
        if (!b) return;
        const t = clamp((s.now - b.at) / 0.6);
        if (t >= 1) return;
        for (let q = 0; q < 24; q++) {
          const a = (q / 24) * Math.PI * 2, d = 18 + 34 * t, up = (26 + (q % 5) * 7) * Math.sin(Math.PI * t);
          ctx.fillStyle = q % 3 ? FOAM : SEA; const w = t > 0.7 ? 2 : 4;
          ctx.fillRect(R(b.x + Math.cos(a) * d), R(b.y + Math.sin(a) * d * 0.35 - up), w, w);
        }
      },
      wet: (f) => f.show.tide === "swim" || f.show.tide === "gone",
    },
  };
  return {
    /** Its own picture for this moment, or null for the usual one. */
    frame: (f, now) => { const d = DRESS[dressOf(f)]; return d && d.frame ? d.frame(f, now) : null; },
    /** Draws it itself and gives how tall it stands, or null: drawn as any guardian. */
    picture: (f, now, fr, x, y) => { const d = DRESS[dressOf(f)]; return d && d.picture ? d.picture(f, now, fr, x, y) : null; },
    /** Whether it wears the usual health bar. */
    bar: (f) => { const d = DRESS[dressOf(f)]; return !d || d.bar !== false; },
    /** The Waystone's slab at `p` with the leviathan's water over part of it: `draw` once faint all over, then as it is
     * on the tiles that are still dry. False when there is no such water (the slab is drawn as usual). */
    slab(v, p, draw) {
      const h = v.adv && v.adv.hazard && v.adv.hazard.tide;
      if (!h || h.state !== "flood" || !h.map || !(v.adv.foes || []).some((f) => dressOf(f) === "tide" && !f.leaving)) return false;
      ctx.save(); ctx.globalAlpha = 0.4; draw(); ctx.restore();
      ctx.save(); ctx.beginPath();
      for (let ty = Math.floor((p.y - 24) / 16); ty <= Math.floor((p.y + 25) / 16); ty++) for (let tx = Math.floor((p.x - 72) / 16); tx <= Math.floor((p.x + 72) / 16); tx++) if (!h.low.has(ty * h.map.cols + tx)) ctx.rect(tx * 16, ty * 16, 16, 16);
      ctx.clip(); draw(); ctx.restore();
      return true;
    },
    /** Beaten, it goes on lying there as it is: no other picture of it. */
    stays: (f) => { const d = DRESS[dressOf(f)]; return !!(d && d.stays && d.stays(f)); },
    noShadow: (f) => { const d = DRESS[dressOf(f)]; return !!(d && d.wet && d.wet(f)); },
    ground(v, now) { for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[dressOf(f)]; if (d && d.ground && (!f.leaving || (d.stays && d.stays(f)))) d.ground(f, now, v); } },
    fx(v, now) { for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[dressOf(f)]; if (d && d.over && !f.leaving) d.over(f, now, v); } },
  };
}
