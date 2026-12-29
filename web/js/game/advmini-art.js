// The mini bosses in their drawn pictures (prototype "adv_mini_art", on top of adv_minibosses): how a drawn body takes the
// place of the stand-in rig in advmini-*.js. Only pictures: the fights, their times and where they hurt stay as they are.
// Till every picture of a boss is in, or with the switch off, its rig draws it as before. The first: the Bluecap.
//
// A new boss: its files in MINI_ART (one canvas size and one anchor for all of them, the anchor on its place on the ground;
// 1 art px = 1 game px), and a row in BODY: `parts(s)` gives what is drawn, back to front, from what it is doing. That is all
// facts and sums; the canvas comes in only in `miniArt` below. artgate.js holds the files back till the switch is on.

export const MINI_ART = {
  bluecap: { dir: "boss/mini_bluecap/", cell: 128, at: [64, 124], tall: 108, files: ["cap", "cap_fall", "flame_die", "flame_loop", "flame_narrow", "flame_streak", "gloves", "gloves_fist", "gloves_push", "lamp", "lamp_blue", "lamp_dark", "pick", "pick_spin"] },
};
export const miniArtFiles = (id = null) => Object.entries(MINI_ART).filter(([k]) => !id || k === id).flatMap(([, b]) => b.files.map((n) => `${b.dir}${n}.png`));

const clamp = (k) => Math.max(0, Math.min(1, k)), FRAME = 0.11; // (s: the time a frame stands)
// ---------- the Bluecap: a flame on a lamp, and a cap, two gloves and a pick that nothing joins to it ----------
export const BLUECAP_ART = {
  tops: [3, 0, 14, 12, 18, 18, 16, 15], // where the flame's tip is in each frame of its loop: the cap rides on it, up to 6 px down
  other: 64,                             // the left hand's things from the right's, px across
  rest: 34,                              // asleep it burns low, over the bare ground
  back: [-34, 12], ahead: [14, -4],      // the throwing hand: behind the flame, and as it lets go
  lie: 3, sinks: 56, pickSinks: 62,      // beaten: the pick's frame on the ground; how far the gloves and the pick have to go
};
/** Where its loose things want to be, px from their place in the picture: {cap, l, r, pick: [x, y]}, and which gloves they are;
 * `side`: the hand that has the pick (1 right, -1 left). `u`: of the attack, 0 to 1 at the moment it lets go, more after it. */
export function bluecapGear({ pose = "stand", u = 0, dir = 1, clock = 0, calm = false }) {
  const A = BLUECAP_ART, bob = (n) => (calm ? 0 : Math.round(Math.sin(clock * 3 + n * 1.9) * 2)), i = calm ? 0 : Math.floor(clock / FRAME) % 8;
  const g = { cap: [0, Math.min(6, Math.max(0, A.tops[i] - 15)) + bob(1)], l: [0, bob(2)], r: [0, bob(3)], pick: [0, bob(3)], left: "gloves", right: "gloves_fist", side: 1, behind: false, thrown: false };
  const knock = !calm && Math.floor(clock / (FRAME * 2)) % 2;
  if (pose === "rest") return { ...g, cap: [0, g.cap[1] + A.rest], l: [6, A.rest + 20], r: [-6, A.rest + 20], pick: [2, A.rest + 26] };
  if (pose === "push") { const x = u < 1 ? -dir * 16 * Math.min(1, u * 2) : dir * 18, y = u < 1 ? 8 : 14; return { ...g, l: [x, y], r: [x, y], left: "gloves_push", right: "gloves_push" }; }
  if (pose === "knock" || pose === "caught") return { ...g, l: [0, knock ? -5 : 0], r: [0, knock ? 0 : -5], left: "gloves_fist" };
  if (pose === "throw") {
    const k = Math.min(1, u * 1.6), hand = u < 1 ? [A.back[0] * k, A.back[1] * k] : A.ahead, h = [Math.round(hand[0]) * dir, Math.round(hand[1])], grip = u < 1 ? "gloves_fist" : "gloves_push";
    return dir > 0 ? { ...g, r: h, pick: h, right: grip, behind: u < 1, thrown: u >= 1 } : { ...g, l: h, pick: [h[0] - A.other, h[1]], left: grip, right: "gloves", side: -1, behind: u < 1, thrown: u >= 1 };
  }
  return g;
}
/** Beaten, `k` 0 to 1: what is drawn, back to front ({file, i, x, y, half}). The flame goes out, the cap drops, the rest sinks. */
export function bluecapEnd(k) {
  const A = BLUECAP_ART, i = Math.min(7, Math.floor(k * 8)), q = k * k, R = Math.round;
  return [...(i < 7 ? [{ file: "flame_die", i, x: 0, y: 0 }] : []), { file: "cap_fall", i, x: R(-26 * k), y: 16 }, { file: "gloves", x: R(-4 * k), y: R(A.sinks * q), half: "l" }, i < 7 ? { file: "pick_spin", i: i % 4, x: R(10 * k), y: R(A.pickSinks * q) } : { file: "pick_spin", i: A.lie, x: 10, y: A.pickSinks }, { file: "gloves", x: R(6 * k), y: R(A.sinks * q), half: "r" }];
}
/** The lamp's picture: blue only while the flame is in it. */
export const lampFile = (t, home = true) => (!t.lit || (t.blue && !home) ? "lamp_dark" : t.blue ? "lamp_blue" : "lamp");

/** On one screen. `want(file)`: its picture loader. Each of these answers falsy where the stand-in is to draw. */
export function miniArt({ ctx, want, wantsCalm = () => false }) { // (`wantsCalm()`: less movement asked for)
  const memos = new Map(), whole = new Set(), R = Math.round;
  const ready = (id) => { const b = MINI_ART[id]; if (!b) return false; if (whole.has(id)) return true; const got = b.files.map((n) => want(`${b.dir}${n}.png`)); if (!got.every(Boolean)) return false; whole.add(id); return true; };
  const pic = (id, n) => want(`${MINI_ART[id].dir}${n}.png`);
  /** One picture of `id`, its anchor at (x, y). `half`: only the left or the right hand's. */
  function put(id, { file, i = 0, half = null, flip = false }, x, y) {
    const b = MINI_ART[id], img = pic(id, file), c = b.cell, x0 = half === "r" ? b.at[0] : 0, w = half ? (half === "r" ? c - b.at[0] : b.at[0]) : c; if (!img) return;
    if (flip) { ctx.save(); ctx.translate(R(x), R(y)); ctx.scale(-1, 1); ctx.drawImage(img, i * c + x0, 0, w, c, x0 - b.at[0], -b.at[1], w, c); ctx.restore(); } else ctx.drawImage(img, i * c + x0, 0, w, c, R(x) - b.at[0] + x0, R(y) - b.at[1], w, c);
  }
  const NAMES = ["cap", "l", "r", "pick"];
  /** Its things glide to where they want to be, in the level's own places, so they trail behind the flame as it flies. */
  function glide(f, x, y, g, now, rate) {
    let m = memos.get(f.id); const calm = wantsCalm(), dt = m ? Math.min(0.1, Math.max(0, (now - m.now) / 1000)) : 0;
    if (!m || now - m.now > 1500) { memos.set(f.id, (m = { now, at: {} })); if (memos.size > 6) memos.delete(memos.keys().next().value); }
    m.now = now;
    for (const n of NAMES) { const to = [x + g[n][0], y + g[n][1]], p = m.at[n]; m.at[n] = !p || calm ? to : [p[0] + (to[0] - p[0]) * (1 - Math.exp(-rate * dt)), p[1] + (to[1] - p[1]) * (1 - Math.exp(-rate * dt))]; }
    return m;
  }
  /** Cap, gloves and pick where they are now. `part`: "behind" the flame or "front". */
  function gear(id, m, g, part) {
    const at = m.at, hand = g.side > 0 ? "r" : "l";
    const holds = () => { if (!g.thrown) put(id, { file: "pick" }, ...at.pick); put(id, { file: hand === "r" ? g.right : g.left, half: hand }, ...at[hand]); };
    if (part === "behind") { if (g.behind) holds(); return; }
    put(id, { file: "cap" }, ...at.cap); const o = hand === "r" ? "l" : "r"; put(id, { file: o === "r" ? g.right : g.left, half: o }, ...at[o]); if (!g.behind) holds();
  }
  const shine = (v, x, y, r, k) => { if (v && v.adv && v.adv.shine) v.adv.shine.push({ x, y, r, k }); };

  const BODY = {
    bluecap(f, now, inp, v) {
      const x = f.x, y = f.y, calm = wantsCalm(), clock = now / 1000;
      if (f.leaving) {
        const k = clamp((f.leaveT || 0) / 0.8); if (k > 0.72) put("bluecap", { file: "lamp_dark" }, x, y);
        for (const p of bluecapEnd(calm ? 1 : k)) put("bluecap", p, x + p.x, y + p.y);
        if (k < 0.7) shine(v, x, y - 70, 70 * (1 - k), 0.6);
        return 108;
      }
      const g = bluecapGear({ pose: inp.pose, u: inp.at ? (inp.t || 0) / inp.at : 0, dir: inp.dir || 1, clock, calm }), m = glide(f, x, y, g, now, inp.pose === "throw" || inp.pose === "push" ? 22 : 12), low = inp.pose === "rest" ? BLUECAP_ART.rest : 0;
      gear("bluecap", m, g, "behind");
      put("bluecap", inp.pose === "caught" ? { file: "flame_narrow" } : { file: "flame_loop", i: calm ? 0 : Math.floor(clock / FRAME) % 8 }, x, y + low);
      gear("bluecap", m, g, "front"); shine(v, x, y - 70 + low, 90, 0.6);
      return MINI_ART.bluecap.tall - low;
    },
  };
  /** Between two lamps: the flame streaks along, and its things come after it. */
  const HIDDEN = {
    bluecap(f, now, v) {
      const S = f.show; if (!S.from || !S.to || !(S.k < 1)) return;
      const k = clamp(S.k), x = S.from.x + (S.to.x - S.from.x) * k, y = S.from.y + (S.to.y - S.from.y) * k, flip = S.to.x < S.from.x;
      const g = bluecapGear({ clock: now / 1000, calm: wantsCalm() }), m = glide(f, x, y, g, now, 7);
      put("bluecap", { file: "flame_streak", flip }, x, y + 8 - R(Math.sin(Math.PI * k) * 10)); gear("bluecap", m, { ...g, thrown: false }, "front"); shine(v, x, y - 62, 90, 0.6);
    },
  };
  const THINGS = {
    miner_lamp: ["bluecap", (t, v) => {
      const home = !v || !v.adv || v.adv.foes.some((f) => f.show && f.show.rig === "bluecap" && !(f.leaving && f.leaveT > 0.58)), file = lampFile(t, home), x = R(t.x), y = R(t.y);
      if (file !== "lamp_dark") { ctx.fillStyle = file === "lamp_blue" ? "rgba(77, 155, 230, .16)" : "rgba(249, 194, 43, .12)"; for (const r of [30, 19]) { ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); } }
      ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x, y, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      put("bluecap", { file }, x, y); if (file === "lamp") shine(v, x, y - 20, 44, 0.45);
    }],
  };
  /** An attack's own pieces: `k` 0 to 1 after it landed, `left`: s till it does. */
  const FX = {
    bluecap_picks: ["bluecap", (z, k, left, calm) => { // the pick, spinning down onto each mark
      if (left > 0.35 || k >= 0.5) return;
      const A = MINI_ART.bluecap; if (left <= 0) ctx.globalAlpha = 1 - k * 2; put("bluecap", { file: "pick_spin", i: left > 0 && !calm ? Math.floor(left / 0.055) % 16 : BLUECAP_ART.lie }, z.x + A.at[0] - 97, z.y + 2 + A.at[1] - 40 - (left > 0 ? left * 230 : 0)); ctx.globalAlpha = 1;
    }],
  };
  return {
    foe(f, now, inp, v) { const id = f.show && f.show.rig; return BODY[id] && ready(id) ? BODY[id](f, now, inp, v) : 0; },
    hidden(f, now, v) { const id = f.show && f.show.rig; if (!HIDDEN[id] || !ready(id)) return false; HIDDEN[id](f, now, v); return true; },
    thing(kind, t, v) { const o = THINGS[kind]; if (!o || !ready(o[0])) return false; o[1](t, v); return true; },
    fx(z, k, left, calm) { const o = FX[z.move]; if (!o || !ready(o[0])) return false; o[1](z, k, left, calm); return true; },
  };
}
