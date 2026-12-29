// Drawing the Wellspring Glyph's chapter rewards (glyphrewards.js says where everything is; habitat.js calls these as it
// draws the village, the trail, the Overlook and the cave). Every picture is hand-drawn (game-art/glyph/, from
// game/art-src/glyph/*.aseprite; the elder is game-art/muffle/elder.png); the code only places them, picks a frame and
// lays the light on.
//
// A reward's MOMENT (its first showing on this device: the birds flying in, the fire catching, the steps uncovered, the
// ring rising) plays once per device (localStorage `glyphMoment:<id>`); the chapter's card (glyph-ui.js
// celebrateChapters) plays once per game. With "reduce motion" the moments are skipped and nothing flutters or turns.

import { feature } from "../prototype.js";
import { calm, glows } from "./daylight-ui.js";
import { NIGHT_DARK } from "./daylight.js";
import { signStone } from "./newprops.js";
import { FIRE, HUT, LOGS, MOMENT_MS, OVERLOOK_WAYSTONE, PERCHES, RING, STEPS, TELESCOPE, arriving, flyers, perchFrame,
  ringAt } from "./glyphrewards.js";

const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
const began = {};
/** How far through its moment chapter `id`'s reward is (0..1; 1 when its moment has played on this device). The first
 * call on a device starts it. */
export function momentOf(id, now) {
  if (began[id] !== undefined) return Math.min(1, (now - began[id]) / MOMENT_MS[id]);
  if (calm() || lsGet(`glyphMoment:${id}`)) return 1;
  lsSet(`glyphMoment:${id}`, "1");
  began[id] = now;
  return 0;
}

/** A picture standing on its foot (x the middle, y the bottom), optionally a frame of a strip and mirrored. */
function stand(ctx, pic, x, y, frame = 0, fw = pic.width, flip = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(pic, frame * fw, 0, fw, pic.height, -Math.round(fw / 2), -pic.height, fw, pic.height);
  ctx.restore();
}

// ---------- 500: Songs Return ----------
/** The village's songbirds (on their perches, singing now and then; a pair flying over now and then; on the first
 * visit after the chapter, the flock flying in) and the notes rising from the musician (`musician`: where it stands).
 * `width`: the field's. */
export function songScene(out, { ctx, img, now, width, musician = null }) {
  const bird = img("glyph/songbird.png");
  if (bird) {
    const k = momentOf("songs", now);
    PERCHES.forEach((p, i) => {
      let x = p.x, y = p.y, frame = calm() ? 0 : perchFrame(i, now), flip = !!p.flip;
      if (k < 1) {
        const a = arriving(p, i, k);
        x = a.x; y = a.y;
        if (!a.landed) { frame = 2 + ((Math.floor(now / 120) + i) % 2); flip = false; }
      }
      out.push({ y: p.y > 60 ? p.y : 400, draw: () => stand(ctx, bird, x, y, frame, 8, flip) }); // (on the roofs: over everything)
    });
    if (!calm()) for (const f of flyers(now, width)) out.push({ y: 400, draw: () => stand(ctx, bird, f.x, f.y, f.frame, 8, f.flip) });
  }
  const notes = img("glyph/notes.png");
  if (notes && musician && !calm()) {
    out.push({ y: musician.y + 0.5, draw: () => {
      for (let i = 0; i < 3; i++) { // three notes in turn, each rising and drifting for 2.4 s
        const t = ((now / 2400) + i / 3) % 1;
        ctx.globalAlpha = Math.max(0, 1 - t * 1.2);
        stand(ctx, notes, musician.x + 6 + Math.sin(t * 6 + i) * 4 + t * 6, musician.y - 30 - t * 22, i % 2, 6);
      }
      ctx.globalAlpha = 1;
    } });
  }
}

// ---------- 1,500: The Story Circle ----------
/** The campfire and its log seats; the fire lit (`lit`: the evening), and on the first showing sparks flying up. */
export function circleScene(out, { ctx, img, now, lit }) {
  const log = img("glyph/log.png");
  if (log) for (const l of LOGS) out.push({ y: l.y - 1, draw: () => stand(ctx, log, l.x, l.y, 0, 16, !!l.flip) });
  const fire = img("glyph/campfire.png");
  if (!fire) return;
  const k = momentOf("stories", now);
  const frame = lit || k < 1 ? 1 + (calm() ? 0 : Math.floor(now / 140) % 3) : 0;
  out.push({ y: FIRE.y, draw: () => {
    stand(ctx, fire, FIRE.x, FIRE.y + 2, frame, 16);
    if (k < 1) { // (catching: sparks up from it)
      ctx.fillStyle = `rgba(255, 216, 96, ${(1 - k).toFixed(2)})`;
      for (let i = 0; i < 10; i++) ctx.fillRect(Math.round(FIRE.x - 8 + ((i * 7) % 17)), Math.round(FIRE.y - 12 - k * 30 - ((i * 5) % 11)), 1, 1);
    }
  } });
}
/** The fire's warm light after dark (and in the evening): [x, y, radius, strength]. */
export const fireLight = () => [FIRE.x, FIRE.y - 8, 34, 0.7];

// ---------- 1,000: The North Road ----------
/** The steps up the hill between the trail's pillars (on the first showing: uncovered, the grass and stones fading
 * off them, dust rising). */
export function stepsScene(out, { ctx, img, now }) {
  const steps = img("glyph/steps.png");
  if (!steps) return;
  const k = momentOf("north", now);
  out.push({ y: STEPS.y - 1, draw: () => {
    ctx.globalAlpha = Math.min(1, k * 1.4);
    stand(ctx, steps, STEPS.x, STEPS.y + 1);
    ctx.globalAlpha = 1;
    if (k < 1) {
      ctx.fillStyle = `rgba(200, 184, 180, ${(0.8 * (1 - k)).toFixed(2)})`;
      for (let i = 0; i < 12; i++) ctx.fillRect(Math.round(STEPS.x - 14 + ((i * 9) % 29)), Math.round(STEPS.y - 4 - k * 16 - ((i * 7) % 20)), 2, 2);
    }
  } });
}
/** The Overlook's pieces: the elder's hut, the telescope, the waystone at the top of the path (always lit). */
export function overlookScene(out, { ctx, img, snow = false }) {
  const fresh = feature("new_ground") && img(`village/elder_house${snow ? "_snow" : ""}.png`); // (the approved house: 5 px of shadow under its foot)
  const hut = fresh || img("glyph/hut.png"), scope = img("glyph/telescope.png");
  if (hut) out.push({ y: HUT.y - 1, draw: () => stand(ctx, hut, HUT.x, HUT.y + (fresh ? 7 : 2)) });
  if (scope) out.push({ y: TELESCOPE.y - 1, draw: () => stand(ctx, scope, TELESCOPE.x, TELESCOPE.y + 2) });
  out.push({ y: OVERLOOK_WAYSTONE.y - 1, draw: () => signStone(ctx, img, { lit: true, x: OVERLOOK_WAYSTONE.x, foot: OVERLOOK_WAYSTONE.y }) });
}
/** The Overlook's lights after dark: the hut's two windows (warm) and the waystone's (blue). */
export function overlookLights(ctx, dark) {
  glows(ctx, [[HUT.x - 13, HUT.y - 14, 12, 0.5], [HUT.x + 12, HUT.y - 16, 8, 0.4]], dark);
  glows(ctx, [[OVERLOOK_WAYSTONE.x, OVERLOOK_WAYSTONE.y - 20, 14, 0.45]], dark, [110, 230, 255]);
}

// ---------- 3,000: The Glyph Awakens ----------
/** The ring risen from the glyph stone, turning in the air above it (on the first showing: rising from the stone). */
export function ringScene(out, { ctx, img, now }) {
  const ring = img("glyph/ring.png");
  if (!ring) return;
  const k = momentOf("awaken", now);
  const at = ringAt(calm() ? 0 : now, k);
  const frame = calm() ? 0 : Math.floor(now / 260) % 4;
  out.push({ y: 101, draw: () => ctx.drawImage(ring, frame * RING.size, 0, RING.size, RING.size, Math.round(at.x - RING.size / 2), Math.round(at.y - RING.size / 2), RING.size, RING.size) });
}
/** The awakened glyph's light: the ring's halo and a brighter cave (over the cave's own light, glyphcave-ui caveLight). */
export function awakenLight(ctx, now) {
  const at = ringAt(calm() ? 0 : now, momentOf("awaken", now));
  const pulse = calm() ? 1 : 1 + 0.12 * Math.sin(now / 500);
  glows(ctx, [[at.x, at.y, 26, 0.42 * pulse]], NIGHT_DARK, [130, 240, 255]);
  glows(ctx, [[160, 70, 150, 0.16]], NIGHT_DARK, [90, 190, 255]);
}
