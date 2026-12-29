// How the Si'lat who turns into you is drawn (prototype "adv_boss_ideas"; the fight is advboss-silat.js). Made once a battle
// by adventure-draw.js. She wears the player's own creature, picture for picture (`twin`, from livebattle-ui.js), so there
// is little art of hers here: the thorn sprouts where she steps are drawn (boss/silat/sprout.png). The rest are STAND-INS
// painted by code, waiting for the art chat: the whirl of leaves she turns in, and the thorn crest while she knows your attack. Her tell is never a colour or a sound:
// she has no shadow, sprouts come up at her feet, and the bush keeps perfectly still.
import { calm as wantsCalm } from "./daylight-ui.js";
import { drawLiving } from "./render.js";

const LEAF = ["#239063", "#91db69", "#165a4c", "#cddf6c"], R = Math.round; // (Resurrect 64)
/** Which of her pictures a foe wants from here: null for today's own (herself, and while her face shows). */
export const drawnAs = (f) => (f && f.show && ["turn", "you", "two", "bush", "hide"].includes(f.show.silat) ? f.show.silat : null);

export function silatDrawer({ ctx, twin, want = () => null, turning = null }) { // (`turning`: her new pictures' curtain, advboss-strips-draw.js)
  function leaves(x, y, t, calm, wide = 1) { // a whirl of leaves round a spot, `t` 0 to 1
    const thick = Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4 + (calm ? 0 : t * 9), up = (i * 37) % 48, r = (10 + ((i * 13) % 17)) * wide * (0.5 + 0.6 * thick);
      if (((i * 7) % 34) / 34 > thick) continue;
      ctx.fillStyle = LEAF[i % 4];
      ctx.fillRect(R(x + Math.cos(a) * r) - 2, R(y - up + Math.sin(a) * r * 0.35), 4, 2); ctx.fillRect(R(x + Math.cos(a) * r) - 1, R(y - up + Math.sin(a) * r * 0.35) - 1, 2, 4);
    }
  }
  function thorn(x, y, h) { // one thorn: a dark spike with a pale edge and a white tip, so it shows on dark ground and on pale
    for (let q = 0; q < h; q++) { const w = 1 + 2 * Math.floor(((h - q) * 2.4) / h); ctx.fillStyle = "#2e222f"; ctx.fillRect(R(x) - (w >> 1) - 1, R(y) - q, w + 2, 1); }
    for (let q = 0; q < h; q++) { const w = 1 + 2 * Math.floor(((h - q) * 1.6) / h); ctx.fillStyle = q > h * 0.6 ? "#ffffff" : "#91db69"; ctx.fillRect(R(x) - (w >> 1), R(y) - q, w, 1); }
  }
  const drawn = (img, x, y, n) => ctx.drawImage(img, n * 24, 0, 24, 16, R(x) - 12, R(y) - 14, 24, 16);
  function sprout(x, y, age, left) { // three thorns, up in a moment, sinking at the end: 5 frames of 24 x 16, the ground on row 14 (painted till the picture is in)
    const img = want("boss/silat/sprout.png");
    if (img) { if (age >= 0 && left > 0) drawn(img, x, y, age < 0.09 ? 0 : age < 0.18 ? 1 : left > 0.6 ? 2 : left > 0.3 ? 3 : 4); return; }
    const h = 9 * Math.min(1, age / 0.18, left / 0.6);
    for (const [dx, k] of [[-6, 0.7], [6, 0.75], [0, 1]]) if (h * k >= 2) thorn(x + dx, y, R(h * k));
  }
  function body(f, now, moving, still) {
    const p = twin && twin(now, moving, still); if (!p || !p.img) return 40;
    ctx.save(); ctx.translate(R(f.x), R(f.y)); if (p.k !== 1) ctx.scale(p.k, p.k); if (f.face < 0) ctx.scale(-1, 1);
    drawLiving(ctx, p.img, p.look, still ? 0 : now); ctx.restore();
    return (p.tall || 44) * p.k;
  }
  /** On the ground, under everything that stands: the sprouts where she stepped. */
  function ground(v) {
    for (const f of (v.adv && v.adv.foes) || []) if (f.show && f.show.steps && !f.leaving) for (const s of f.show.steps) sprout(s.x, s.y, f.show.now - s.at, 5 - (f.show.now - s.at));
  }
  /** Her, or the bush; gives how tall it stands. `shadow(x, y, rx)`: adventure-draw.js's own. */
  function foe(f, now, shadow) {
    const s = f.show, calm = wantsCalm(), as = drawnAs(f), x = R(f.x), y = R(f.y);
    if (as === "hide") { leaves(x, y, 0.35 + s.t * 0.65, calm, 1 + s.t); return 48; }
    if (as === "turn" && turning && s.t < 0.88 && turning(f, x, y, s.t, now)) { if (s.t > 0.74) leaves(x, y - 20, (s.t - 0.74) * 2, calm, 2.4); return 110; }
    if (as === "turn") { if (s.t > 0.5) body(f, now, false, true); leaves(x, y, turning ? 0.5 + (s.t - 0.88) * 4 : s.t, calm, turning ? 2.2 : 1.5); return 60; }
    if (as === "bush") { // a big plain shadow, and not a hair of it moves
      shadow(x, y, 23, 8); shadow(x, y, 19, 6);
      return body(f, now, false, true);
    }
    const top = body(f, now, as === "two" ? !!s.walks : f.moving && !f.act, false); // (no shadow: that is her)
    const img = want("boss/silat/sprout.png"); // (thorns at her feet, wherever she is: a drawn clump each side)
    if (img) for (const dx of [-15, 15]) drawn(img, x + dx, y + 4, 2);
    else for (const [dx, h] of [[-15, 8], [-7, 6], [9, 7], [16, 9]]) thorn(x + dx, y + 3 + (dx % 2 ? 0 : 1), h);
    if (s.knows && as === "you") for (let i = -2; i <= 2; i++) { // she knows your attack: a crest of thorns between you
      const a = (f.face < 0 ? Math.PI : 0) + i * 0.42, cx = x + Math.cos(a) * 21, cy = y - 15 + Math.sin(a) * 19;
      for (let q = 0; q < 10; q++) { ctx.fillStyle = q > 6 ? "#ffffff" : q > 3 ? "#91db69" : "#165a4c"; const w = q > 6 ? 1 : q > 3 ? 3 : 5; ctx.fillRect(R(cx + Math.cos(a) * q) - (w >> 1), R(cy + Math.sin(a) * q) - (w >> 1), w, w); }
    }
    return top;
  }
  /** Over everything: the bush flying apart. */
  function fx(v) {
    for (const f of (v.adv && v.adv.foes) || []) {
      const b = f.show && f.show.burst; if (!b) continue;
      const t = (f.show.now - b.at) / 0.6; if (t < 0 || t > 1) continue;
      ctx.save(); ctx.globalAlpha = 1 - t * t;
      for (let i = 0; i < 26; i++) { const a = i * 2.399, d = 6 + (14 + ((i * 11) % 22)) * t; ctx.fillStyle = LEAF[i % 4]; ctx.fillRect(R(b.x + Math.cos(a) * d), R(b.y - 14 + Math.sin(a) * d * 0.7 + 16 * t * t), 4, 2); }
      ctx.restore();
    }
  }
  return { ground, foe, fx };
}
