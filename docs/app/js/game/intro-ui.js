// The knock at the door, on screen (prototype "door_knock"; the rules and timing are intro.js, habitat.js plays it).
// In the cottage the door rattles a pixel with each knock and little marks fly off it; outside, the first time, the
// scene: a Muffle waiting by the door turns, talks in its forgotten glyphs, the creature's "?" box pops up and fades,
// the Muffle startles and runs off out of sight. Art (hand-drawn in Aseprite, game/art-src/intro/): intro/knock.png
// (3 frames of 20 x 21), intro/ask.png (3 of 15 x 15), intro/dust.png (3 of 8 x 6), muffle/villager1_run.png (3 of 40 x 40).

import { BEATS, KNOCK_MS, beatAt, introSpots, knockAt, lostLine } from "./intro.js";

/** The door's leaf this moment: how far it is nudged (0 or 1 px) and which knock mark shows ({frame, at} or null).
 * `ms`: since the room was shown. */
export function knockLook(ms) {
  const k = knockAt(ms);
  if (k.knock < 0) return { dx: 0, mark: null, knock: -1, round: k.round };
  const frame = Math.min(2, Math.floor((k.t / KNOCK_MS) * 3));
  return { dx: k.t < 90 ? 1 : 0, mark: { frame, knock: k.knock }, knock: k.knock, round: k.round, start: k.t < 34 };
}

/** The knock marks beside the door (drawn after the door's leaf; `door`: room.js ROOM.door). */
export function drawKnock(ctx, img, look, door) {
  if (!img || !look.mark) return;
  const y = door.y0 + 21 + (look.mark.knock === 1 ? -3 : look.mark.knock === 2 ? 3 : 0); // (each knock a little apart)
  const sx = look.mark.frame * 20; // (20 x 21 since 2026-11-29: the owner asked for them a little bigger)
  // on the plaster either side of the door's stone arch (on the dark stone they were lost), the right side mirrored
  ctx.drawImage(img, sx, 0, 20, 21, door.x0 - 24, y, 20, 21);
  ctx.save();
  ctx.translate(door.x1 + 21, y); // (3 px nearer than on the left: the room ends 21 px past the doorway)
  ctx.scale(-1, 1);
  ctx.drawImage(img, sx, 0, 20, 21, 0, 0, 20, 21);
  ctx.restore();
}

/** The scene outside the door. `o`: {door: where the creature comes out (yard.js YARD_DOOR_SPOT), say(actor, words):
 * shows the Muffle's bubble of glyphs over `actor` ({x, y}), unsay(), sfx(kind), camRight(): the right edge of the view
 * (world px), done(): control back}. Returns {tick(dt), scene(out, d), t, over}. */
export function doorScene(o) {
  const at = introSpots(o.door).muffle; // (on the path, facing the creature: where the owner circled it)
  const m = { x: at.x, y: at.y, dir: -1, lift: 0 }; // the Muffle (its feet), on the path to the right of the door
  const s = { t: 0, over: false, said: false, asked: false, ran: false, hopped: false, startled: false, puffs: [], nextPuff: 0 };
  function finish() {
    if (s.over) return;
    s.over = true;
    o.unsay();
    o.done();
  }
  function tick(dt) {
    if (s.over) return;
    s.t += dt * 1000;
    const beat = beatAt(s.t);
    // a hop as it turns to the creature, a jump as it startles: a little arc of `lift` px
    const arc = (from, len, h) => (s.t >= from && s.t < from + len ? Math.sin(((s.t - from) / len) * Math.PI) * h : 0);
    m.lift = arc(BEATS.turn, 260, 3) + arc(BEATS.startle, 300, 6);
    if (!s.hopped && s.t >= BEATS.turn) { s.hopped = true; o.sfx("tick"); }
    if (!s.said && s.t >= BEATS.talk) { s.said = true; o.say(m, lostLine()); o.sfx("babble"); }
    if (!s.asked && s.t >= BEATS.ask) { s.asked = true; o.unsay(); o.sfx("huh"); }
    if (!s.startled && s.t >= BEATS.startle) { s.startled = true; o.sfx("surprise"); }
    if (beat === "run" || beat === "end") {
      if (!s.ran) { s.ran = true; m.dir = 1; }
      const k = Math.min(1, (s.t - BEATS.run) / 400); // (off the mark: up to speed in 0.4 s)
      m.x += 110 * k * dt;
      m.y += (at.y + 3 - m.y) * Math.min(1, dt * 2); // (along the path as it goes)
      if (s.t >= s.nextPuff) { s.nextPuff = s.t + 240; s.puffs.push({ x: m.x - 8, y: m.y, t: s.t }); }
      if (m.x > o.camRight() + 26) finish(); // out of sight
    }
    for (let i = s.puffs.length - 1; i >= 0; i--) if (s.t - s.puffs[i].t > 420) s.puffs.splice(i, 1);
    if (s.t >= BEATS.end) finish();
  }
  /** Adds the scene's drawables to the yard's list (habitat.js yardScene: drawn by `y`). `d`: {ctx, now, img, k,
   * shadow, pet: {x, head}} (head: the top of the creature's head, world px). */
  function scene(out, d) {
    if (s.over) return;
    const { ctx, img, k } = d;
    const walk = img("muffle/villager1.png"), run = img("muffle/villager1_run.png");
    const beat = beatAt(s.t);
    const running = beat === "run" || beat === "end";
    // its frame: facing you while it waits, side on (towards the creature) as it turns and talks, a front-on jump when
    // startled, then running (frames A B C B, 90 ms each)
    let sheet = walk, frame = 0, dir = 1;
    if (running && run) { sheet = run; frame = [0, 1, 2, 1][Math.floor(s.t / 90) % 4]; dir = 1; }
    else if (beat === "turn" || beat === "talk" || beat === "ask" || beat === "askFade") { frame = 3; dir = d.pet.x < m.x ? -1 : 1; } // (towards the creature: an egg sits further along)
    const bob = beat === "talk" ? Math.floor(s.t / 240) % 2 : 0; // (a little bounce as it talks)
    if (sheet) out.push({ y: m.y, draw: () => {
      ctx.save();
      ctx.translate(Math.round(m.x), Math.round(m.y));
      ctx.scale(k * dir, k);
      if (d.shadow) ctx.drawImage(d.shadow, -Math.round(d.shadow.width / 2), -Math.floor(d.shadow.height / 2));
      ctx.drawImage(sheet, frame * 40, 0, 40, 40, -20, -37 - Math.round(m.lift) - bob, 40, 40);
      ctx.restore();
    } });
    const dust = img("intro/dust.png");
    if (dust) for (const p of s.puffs) out.push({ y: p.y - 0.5, draw: () => {
      const f = Math.min(2, Math.floor((s.t - p.t) / 140));
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.scale(k, k);
      ctx.drawImage(dust, f * 8, 0, 8, 6, -4, -6, 8, 6);
      ctx.restore();
    } });
    // the creature's "?" box, over its head: pops up small, then the box wobbling its "?", then fading
    const ask = img("intro/ask.png");
    if (ask && s.t >= BEATS.ask && s.t < BEATS.startle) out.push({ y: 1e6, draw: () => {
      const into = s.t - BEATS.ask;
      const f = into < 110 ? 0 : 1 + (Math.floor(into / 320) % 2);
      ctx.save();
      ctx.globalAlpha = s.t < BEATS.askFade ? 1 : Math.max(0, 1 - (s.t - BEATS.askFade) / (BEATS.startle - BEATS.askFade));
      // (at the world's pixel size, not the creature's smaller one: a creature-sized box was too small to notice)
      ctx.drawImage(ask, f * 15, 0, 15, 15, Math.round(d.pet.x) - 7, Math.round(d.pet.head - 17 + (into < 110 ? 2 : 0)), 15, 15);
      ctx.restore();
    } });
  }
  return { tick, scene, skip: finish, get t() { return s.t; }, get over() { return s.over; }, muffle: m };
}
