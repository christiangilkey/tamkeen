// The Geode warden's own pictures in his fight with one idea (advboss-geode.js), behind the switch "adv_geode_look". Only
// the drawing: the fight, its warnings and its times are advboss-geode.js's and don't know of it.
//
// In plain words. He has nine crystals on his back, and each one that breaks off in the fight is gone from his back too. So
// each movement is one sheet with ten rows: a row for each number of crystals already off (none in the first, all nine in the
// last), its frames side by side, 128 px each. The pictures: web/game-art/boss/geode_beast/ (not his own name: a folder of that name is read as one-row strips, livebattle-ui.js bossFrame; the approved PixelLab strips
// in the 64 colours, notes pixellab-clean/geode). Until a sheet is in, he is drawn as before (advboss-dress2.js dome).
import { lowPose } from "./advstun.js";
export const DIR = "boss/geode_beast/", CELL = 128, FOOT = 110, OFF = 9;
/** Each sheet's frames. */
export const STRIPS = { idle: 8, move: 8, slam: 14, claws: 10, shell: 12, crouch: 8, hurt: 6, leave: 8 };
/** Which movement goes with which attack, and how many of its frames are the warning; the rest play as it lands. */
export const ATTACKS = { geode_slam: ["slam", 7], geode_sprout: ["claws", 5], geode_dark: ["shell", 6] };
const at = (k, n) => Math.max(0, Math.min(n - 1, Math.floor(k * n)));

/** Which sheet and frame he shows: {strip, i, row}. `f`: the foe as the battle's picture has it (its `show`: advboss-geode.js);
 * `f.rise` (bossplace-ui.js): 0 lying as a hill, 1 on his feet. Pure. */
export function frameOf(f, now, calm = false) {
  const s = f.show || {}, row = Math.max(0, Math.min(OFF, OFF - (s.left == null ? OFF : s.left))), T = s.now || 0, turn = (ms, n) => (calm ? 0 : Math.floor(now / ms) % n);
  if (f.leaving) return { strip: "leave", i: at(f.leaveT, 8), row };
  if (f.rise != null && f.rise < 1) return { strip: "leave", i: 7 - at(f.rise, 8), row };
  const low = lowPose("geode_warden", f.fin, now, calm); if (low) return { ...low, row };
  if (s.geode === "curls") return { strip: "crouch", i: s.t < 0.12 ? at(s.t / 0.12, 5) : 5 + turn(260, 3), row };
  if (f.act && ATTACKS[f.act.move]) {
    const [strip, w] = ATTACKS[f.act.move], n = STRIPS[strip], e = f.act.warnEnd;
    return { strip, i: f.act.t < e ? at(f.act.t / e, w) : w + at((f.act.t - e) / Math.max(0.01, 1 - e), n - w), row };
  }
  if (s.crack && T - s.crack.at < 0.6) return { strip: "hurt", i: at((T - s.crack.at) / 0.6, 6), row };
  return { strip: f.moving ? "move" : "idle", i: turn(f.moving ? 110 : 160, 8), row };
}
/** Draws him with his feet at (x, y); how tall he stands, or null while a sheet is not in. */
export function geodeBody({ ctx, want, calm }) {
  return (f, now, x, y) => {
    const q = frameOf(f, now, calm()), img = want(`${DIR}${q.strip}.png`) || want(`${DIR}idle.png`);
    if (!img) return null;
    const lay = () => ctx.drawImage(img, Math.min(q.i, Math.round(img.width / CELL) - 1) * CELL, q.row * CELL, CELL, CELL, -CELL / 2, -FOOT, CELL, CELL);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (f.face > 0) ctx.scale(-1, 1); // (he is drawn facing left)
    if (f.leaving) ctx.globalAlpha = Math.min(1, (1 - f.leaveT) * 2.5);
    lay();
    if (f.hurt) { ctx.globalAlpha *= 0.28; ctx.globalCompositeOperation = "lighter"; lay(); } // (a soft glow, not a white flash over a body this large)
    ctx.restore();
    return 84;
  };
}

/** What his attacks leave in the air and on the floor. Nothing of it covers a warning: the dust and the crystals come as the
 * attack lands. Each returns whether its picture was there (else the caller draws the stand-in). `share`: 0 to 1 of the time a
 * landed attack is shown. */
export function geodeFx({ ctx, want, calm, shown = 0.5 }) {
  const fx = (n) => want(`adventure/fx/${n}.png`), R = Math.round, share = (z) => Math.max(0, Math.min(1, (z.t - z.warn) / shown));
  const mine = (f, v, move, landed) => (v.zones || []).filter((z) => z.foe === f.id && z.move === move && z.landed === landed);
  return {
    dust(f, v) { // where the slam landed
      const img = fx("geode_slam_dust"); if (!img) return;
      for (const z of mine(f, v, "geode_slam", true)) { // (kept inside the circle that was warned of: it never looks as if it hurt further out)
        ctx.save(); ctx.beginPath(); ctx.arc(R(z.x), R(z.y), z.r || 42, 0, Math.PI * 2); ctx.clip(); ctx.globalAlpha = Math.min(1, (1 - share(z)) * 2);
        ctx.drawImage(img, at(share(z), 3) * 96, 0, 96, 96, R(z.x) - 48, R(z.y) - 48, 96, 96); ctx.restore();
      }
    },
    sprouts(f, v) { // up along the line, a moment, and down
      const img = fx("geode_sprout"); if (!img) return;
      for (const z of mine(f, v, "geode_sprout", true)) for (let d = 26, k = 0; d < z.len; d += 44, k++) {
        const p = share(z), i = calm() ? 5 : p < 0.45 ? at(p / 0.45, 6) : p < 0.7 ? 5 : 5 - at((p - 0.7) / 0.3, 6);
        ctx.drawImage(img, i * 48, (k % 3) * 64, 48, 64, R(z.x + z.dx * d) - 24, R(z.y + z.dy * d) - 56, 48, 64);
      }
    },
    dark(f, now, z) { // clouds of the dark coming out of the open shell while it is warned of
      const img = fx("geode_dark"); if (!img) return false;
      for (let q = 0; q < 5; q++) {
        const t = calm() ? 0.55 : (z.warnT * 1.4 + q / 5) % 1, a = q * 2.4;
        ctx.save(); ctx.globalAlpha = 0.85 * Math.min(1, t * 5, (1 - t) * 3);
        ctx.drawImage(img, (calm() ? q : Math.floor(now / 110) + q * 3) % 8 * 64, 0, 64, 64, R(f.x + Math.cos(a) * 58 * t) - 32, R(f.y - 30 + Math.sin(a) * 34 * t) - 36, 64, 64); ctx.restore();
      }
      return true;
    },
    crack(f, c) { // a crystal off his back, for good
      const img = fx("geode_crack"); if (!img) return false;
      ctx.drawImage(img, at(c, 5) * 96, 0, 96, 96, R(f.x) - 48, R(f.y - 34) - 58, 96, 96);
      return true;
    },
  };
}
