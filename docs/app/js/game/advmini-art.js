// The mini bosses in their drawn pictures (prototype "adv_mini_art", on top of adv_minibosses): how a drawn body takes the
// place of the stand-in rig in advmini-*.js. Only pictures: the fights, their times and where they hurt stay as they are.
// Till every picture of a boss is in, or with the switch off, its rig draws it as before. The first: the Bluecap.
//
// A new boss: its files in MINI_ART (one canvas size and one anchor for all of them, the anchor on its place on the ground;
// 1 art px = 1 game px), and a row in BODY: `parts(s)` gives what is drawn, back to front, from what it is doing. That is all
// facts and sums; the canvas comes in only in `miniArt` below. artgate.js holds the files back till the switch is on.

import { soft as lightOn } from "./bosshints-draw.js"; // (the hints' own light on the ground)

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

// ---------- bodies drawn whole, one strip for each thing they do ----------
/** What the Amphisbaena does with both its heads. */
const COILS = { rest: ["rest", 5, 0.22, "loop"], dizzy: ["dizzy", 8, 0.14, "loop"], fall: ["fall", 8, 0.12, "once"], coil: { warn: ["coil", 0, 3], go: ["coil", 3, 5, 0.1] }, hoop: { warn: ["hoop_in", 0, 4], go: ["hoop", 0, 8, 0.07] } };
/** For each pose of a fight (advboss-draw.js) its strip: [file, frames, s a frame, "loop" or "once" (its last frame stays), the frame its loop
 * goes back to, its first frame in the file]. An attack: `warn` [file, first frame, frames], spread over its whole warning, and `go` [file, first,
 * frames, s], from the hit on; it plays out though the fight has gone on (`opens`: from this share of the warning on, for one whose
 * shot is in the air before it lands). `rare`: now and then instead of `stand`. `hurt`: a flinch, only as it stands or walks. `faces`: which way
 * they are drawn (-1 left); the other way they are mirrored. `sets`: a folder of its own for each step of its glow, and `only` what is in
 * them. A row waits here until its files are in MINI_ART: till then its rig is drawn. */
export const STRIP_BODY = {
  alicanto: { faces: -1, sets: ["hungry/", "waking/", "", "blazing/"], stand: ["stand", 5, 0.22, "loop"], rare: ["stand2", 5, 0.16, "once"], walk: ["walk", 8, 0.11, "loop"], hurt: ["hurt", 4, 0.09, "once"], eat: ["eat", 8, 0.12, "loop", 4], doze: ["eat", 1, 1, "once", 0, 3],
    run: ["run", 8, 0.08, "loop"], drag: ["drag", 9, 0.14, "loop"], fall: ["fall", 8, 0.12, "once"],
    dash: { warn: ["dash", 0, 3], go: ["dash", 3, 4, 0.09] }, beat: { warn: ["beat", 0, 4], go: ["beat", 4, 4, 0.11] }, spit: { warn: ["spit", 0, 3], go: ["spit", 3, 5, 0.13], opens: 0.5 } },
  karkadann: { faces: -1, shade: [46, 9], stand: ["stand", 5, 0.18, "loop"], walk: ["walk", 8, 0.12, "loop"], rest: ["rest", 8, 0.14, "once"], fall: ["fall", 8, 0.12, "once"], broken: ["fall", 8, 0.07, "once"],
    charge: { warn: ["paw", 0, 7], go: ["charge", 0, 6, 0.06] }, stamp: { warn: ["stamp", 0, 5], go: ["stamp", 5, 3, 0.11] }, rake: { warn: ["rake", 0, 4], go: ["rake", 4, 4, 0.11] } },
  // (it looks at you: only its two blows are mirrored, to the side they come down on. Its three bodies: as it is, swollen (pour), emptied)
  berberoka: { faces: 0, shade: [44, 9], turns: ["slap", "sling"], stand: ["stand", 5, 0.2, "loop"], rest: ["rest", 4, 0.22, "once"], drink: ["drink", 8, 0.13, "loop", 3], choke: ["choke", 8, 0.07, "once"], empty: ["stand_empty", 5, 0.2, "loop"], fall: ["fall", 8, 0.13, "once"],
    slap: { warn: ["slap", 0, 5], go: ["slap", 5, 3, 0.11] }, sling: { warn: ["sling", 0, 4], go: ["sling", 4, 4, 0.11], opens: 0.7 }, pour: { warn: ["pour", 0, 5], go: ["pour", 5, 3, 0.13], then: ["flow", 0, 5, 0.09] } },
  // (it only hops; its light in four steps. In the air it is lifted off its shadow by the code)
  kui: { faces: 1, sets: ["glow0/", "glow1/", "", "glow3/"], shade: [19, 5], stand: ["stand", 6, 0.18, "loop"], walk: ["hop", 6, 0.09, "loop"], rest: ["rest", 6, 0.22, "loop"], wobble: ["wobble", 8, 0.11, "loop"], fall: ["fall", 6, 0.13, "once"],
    hop: { warn: ["crouch", 0, 4], go: ["leap", 0, 5, 0.05] }, land: { warn: ["land", 0, 2], go: ["land", 2, 3, 0.11] }, bellow: { warn: ["bellow", 0, 4], go: ["bellow", 4, 4, 0.11] }, call: { warn: ["call", 0, 4], go: ["call", 4, 2, 0.25] } },
  // (`faces`: the side its WAKING head is drawn on. The crested one wakes here, the scarred one in `amphisbaena_b`)
  amphisbaena: { faces: -1, shade: [48, 9], stand: ["stand_a", 4, 0.2, "loop"], turn: ["hoop_in", 3, 0.07, "once"], bite: ["bite", 6, 0.11, "once"], ...COILS,
    lunge: { warn: ["lunge_a", 0, 4], go: ["lunge_a", 4, 3, 0.1], opens: 0.88 }, spit: { warn: ["spit_a", 0, 4], go: ["spit_a", 4, 4, 0.12], opens: 0.6 } },
  amphisbaena_b: { faces: 1, shade: [48, 9], stand: ["stand_b", 7, 0.18, "loop"], turn: ["hoop_in", 3, 0.07, "once"], bite: ["bite_b", 6, 0.11, "once"], ...COILS,
    lunge: { warn: ["lunge_b", 0, 4], go: ["lunge_b", 4, 3, 0.1], opens: 0.88 }, spit: { warn: ["spit_b", 0, 3], go: ["spit_b", 3, 5, 0.12], opens: 0.6 } },
  // (it is toppled by its own short legs: `down` runs on into its kicking, and it gets up the way it went over. `up`: those frames, s each)
  dahu: { faces: -1, shade: [42, 8], stand: ["stand", 4, 0.22, "loop"], walk: ["run", 8, 0.08, "loop"], rest: ["rest", 7, 0.18, "loop", 3], run: ["run", 8, 0.08, "loop"], down: ["down", 10, 0.11, "loop", 6], up: ["down", 3, 0.09], fall: ["fall", 4, 0.16, "once"],
    charge: { warn: ["charge", 0, 8], go: ["charge", 8, 1, 0.09], then: ["run", 0, 5, 0.07] }, kick: { warn: ["kick", 0, 3], go: ["kick", 3, 4, 0.09], opens: 0.6 } },
  // (drawn with its bad leg on the screen's right; its right leg is the bad one, so it is mirrored as it faces you: `show.side`)
  dokkaebi: { faces: 0, bad: 1, shade: [34, 8], stand: ["stand", 3, 0.26, "loop"], walk: ["walk", 8, 0.12, "loop"], rest: ["rest", 7, 0.15, "loop", 3], down: ["tumble", 8, 0.08, "once"], crawl: ["crawl", 7, 0.1, "loop", 3], laugh: ["laugh", 8, 0.1, "loop", 4], fall: ["laugh", 8, 0.12, "once"],
    slam: { warn: ["slam", 0, 5], go: ["slam", 5, 4, 0.1] }, grab: { warn: ["grab", 0, 5], go: ["grab", 5, 3, 0.07] } },
};
/** The Alicanto's: its beak on the gold is so far in front of its feet (px); its eyes, seen when its light is out; its open beak. */
export const BEAK = 50, EYES = [-25, -68], SPITS = [-58, -89];
/** The strips of the Alicanto by colour: only what it can wear in each (hungry it fights; from its first bite on it eats, drags itself and spits). */
const FULL = ["eat", "drag", "spit", "fall"];
MINI_ART.alicanto = { dir: "boss/mini_alicanto/", cell: 160, at: [80, 151], tall: 116, files: [...["stand", "stand2", "walk", "run", "dash", "beat", "hurt", "fall"].map((n) => `hungry/${n}`), ...FULL.map((n) => `waking/${n}`), ...FULL, ...FULL.map((n) => `blazing/${n}`), "gold_lump", "ore"] };
MINI_ART.karkadann = { dir: "boss/mini_karkadann/", cell: 160, at: [80, 151], tall: 84, files: ["stand", "walk", "rest", "paw", "charge", "stamp", "rake", "fall", "stones", "fx_earth"] };
MINI_ART.berberoka = { dir: "boss/mini_berberoka/", cell: 160, h: 128, at: [80, 122], tall: 104, files: ["stand", "stand_empty", "rest", "slap", "sling", "drink", "pour", "flow", "choke", "fall", "bait_fish", "mud_ball", "mud_splat", "dry_pool_sign"] };
MINI_ART.kui = { dir: "boss/mini_kui/", cell: 192, h: 160, at: [96, 151], tall: 95, files: [...STRIP_BODY.kui.sets.flatMap((g) => ["stand", "rest", "hop", "crouch", "leap", "land", "bellow", "call", "wobble", "fall"].map((n) => g + n)), "hoof_print"] };
MINI_ART.dokkaebi = { dir: "boss/mini_dokkaebi/", cell: 160, at: [80, 151], tall: 104, files: ["stand", "walk", "rest", "slam", "grab", "tumble", "crawl", "laugh", "hat", "hat_roll", "jelly_sign", "prints"] };
MINI_ART.amphisbaena = { dir: "boss/mini_amphisbaena/", cell: 160, h: 128, at: [80, 118], tall: 78, files: ["stand_a", "stand_b", "rest", "lunge_a", "lunge_b", "spit_a", "spit_b", "coil", "bite", "bite_b", "hoop_in", "hoop", "dizzy", "fall"] };
MINI_ART.dahu = { dir: "boss/mini_dahu/", cell: 160, at: [80, 151], tall: 96, files: ["stand", "rest", "run", "charge", "kick", "down", "fall", "hoofprints", "track_sign"] };
/** Its hind hooves as they kick out, from its feet (px, as drawn: to the right). */
export const HOOVES = [52, -120];
/** Its open mouths, from its middle: the crested head's, the scarred one's (px, as drawn). */
export const MOUTHS = { a: [-66, -72], b: [40, -73] };
/** How high the Kui is in each picture of its small hop (px), and where the crown of the Dokkaebi's head is while it still wears its hat. */
export const HOPS = [0, 0, 2, 7, 0, 0], CROWN = { rest: [[85, 54], [85, 67], [85, 60], [83, 56], [82, 54], [82, 54], [82, 56]], grab: [[87, 60], [85, 57], [83, 54], [83, 55], [82, 57], [81, 60], [82, 57], [81, 53]] };
/** What is seen of a fight that its pose doesn't say: the Dokkaebi laughing, or on its knees after its hat. */
const SEEN = { dahu: (pose, f) => (f.fin && f.fin.worn != null ? "down" : pose), amphisbaena: (pose, f) => (pose === "stand" && f.show.turnK != null ? "turn" : pose), dokkaebi: (pose, f, v) => (pose !== "stand" ? pose : f.show.laugh ? "laugh" : v && v.adv && (v.adv.things || []).some((t) => t.kind === "magic_hat" && t.of === f.id) ? "crawl" : pose) };
/** The Dahu's kick: how far its stop runs on past its stones' coming down (DAHU.stopS to their warning). */
const KICKS = 1.25;
/** What a fight goes into while its blow still plays out: the pose, and the blow. */
const LATE = { shake: "charge", /* (the stone's top goes over onto it) */ empty: "pour" };
/** The standing stones in stones.png (32 x 64, the foot on the bottom row), and how high up the Karkadann's back is (px). */
export const STONES = { whole: 0, scored: 1, cracked: 2, stump: 3, top: 4, rubble: 5 }, BACK = 62;
/** Which stone is drawn, `since` s after it broke (null: it stands). */
export const stoneFrame = (since) => (since == null ? STONES.whole : since < 0.07 ? STONES.cracked : STONES.stump);
/** Which frame it wears: {file, i}. `m`: what is kept of it from frame to frame (`{}` at first); `pose`, `u` (of an attack: 0 to 1 at the hit,
 * more after), `moving`, `now` (ms). With less movement asked for: the frame that says most, held. */
export function stripFrame(row, m, { pose = "stand", u = null, moving = false, now = 0, leaveT = null, calm = false, hurt = false }) {
  const known = row[pose] ? pose : "stand", act = !Array.isArray(row[known]) && row[known];
  if (act) {
    const k = u == null ? null : u / (act.opens || 1); if (k != null && k < 1) { m.go = null; m.pose = known; const [file, from, n] = act.warn; return { file, i: from + (calm ? n - 1 : Math.min(n - 1, Math.floor(Math.max(0, k) * n))) }; }
    if (!m.go || m.go.pose !== known) m.go = { pose: known, at: now };
  }
  if (m.go && leaveT == null && (act || known === "stand" || LATE[known] === m.go.pose)) { const { go: [file, from, n, s], then } = row[m.go.pose], i = Math.floor((now - m.go.at) / 1000 / s), j = then ? Math.floor((now - m.go.at - n * s * 1000) / 1000 / then[3]) : 9; if (then && i >= n && j < then[2]) return { file: then[0], i: then[1] + (calm ? 0 : j) }; if (i < n || act) return { file, i: from + (calm ? 0 : Math.min(n - 1, i)) }; }
  m.go = null;
  if (known === "rest" && m.pose === undefined) { m.pose = "rest"; m.at = now - 1e5; } // (come upon asleep: it lies there already)
  if (row.rest && row.rest[0] === "rest" && leaveT == null) { const [file, n] = row.rest; if (known === "rest") m.lay = true; else if (m.lay && row.rest[3] === "once") { m.lay = false; m.rose = now; } const i = Math.floor((now - (m.rose ?? -1e9)) / 60); if (known === "stand" && !calm && i < n - 1) return { file, i: n - 1 - i }; } // (and gets up the way it lay down)
  if (hurt && !m.hurt && row.hurt && known === "stand" && !calm && now - (m.hurtAt ?? -1e9) > 900) m.hurtAt = now; m.hurt = hurt;
  if (row.hurt && known === "stand" && now - (m.hurtAt ?? -1e9) < row.hurt[1] * row.hurt[2] * 1000) return { file: row.hurt[0], i: Math.floor((now - m.hurtAt) / 1000 / row.hurt[2]) };
  const name = known === "stand" && moving && row.walk ? "walk" : act ? "stand" : known; if (m.pose !== name) { m.pose = name; m.at = now; }
  const [file, n, s, how, again = 0, first = 0] = row[name], since = (now - (m.at || 0)) / 1000;
  if (name === "stand" && row.rare && !calm && since % 7 > 7 - row.rare[1] * row.rare[2]) return { file: row.rare[0], i: Math.min(row.rare[1] - 1, Math.floor((since % 7 - 7 + row.rare[1] * row.rare[2]) / row.rare[2])) };
  if (leaveT != null && how === "once") return { file, i: calm ? n - 1 : Math.min(n - 1, Math.floor(leaveT * 1.25 * n)) };
  const i = Math.floor(since / s); return { file, i: first + (how === "loop" ? (calm ? again : i < n ? i : again + ((i - again) % (n - again))) : calm ? n - 1 : Math.min(n - 1, i)) };
}

const cracks = new WeakMap();
/** Of a picture of the Karkadann only the ember lines in its hide, hot, a yellow core in orange: laid over it while that is broken. */
function cracksOf(img) {
  if (cracks.has(img)) return cracks.get(img);
  if (typeof document === "undefined" || !img.width) return null;
  const c = document.createElement("canvas"), w = (c.width = img.width), h = (c.height = img.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data, hot = new Uint8Array(w * h), out = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) hot[i] = p[i * 4 + 3] > 200 && p[i * 4] > 150 && p[i * 4 + 2] < 90 && p[i * 4] - p[i * 4 + 2] > 100 ? 1 : 0;
  for (let i = w; i < w * (h - 1); i++) { if (!p[i * 4 + 3]) continue; if (!hot[i]) continue; const n = hot[i - 1] + hot[i + 1] + hot[i - w] + hot[i + w]; out.data.set(n >= 3 ? [249, 194, 43, 255] : n === 2 ? [247, 150, 23, 255] : [251, 107, 29, 255], i * 4); }
  g.putImageData(out, 0, 0); cracks.set(img, c); return c;
}
/** On one screen. `want(file)`: its picture loader. Each of these answers falsy where the stand-in is to draw. */
export function miniArt({ ctx, want, wantsCalm = () => false, puff = () => {}, ring = () => {}, litOf = (img) => img }) { // (`wantsCalm()`: less movement asked for; `puff`, `ring`: the battle's own dust, its "stand here", and a picture one step lighter)
  const memos = new Map(), whole = new Set(), R = Math.round;
  const ready = (id) => { const b = MINI_ART[id]; if (!b) return false; if (whole.has(id)) return true; const got = b.files.map((n) => want(`${b.dir}${n}.png`)); if (!got.every(Boolean)) return false; whole.add(id); return true; };
  const pic = (id, n) => want(`${MINI_ART[id].dir}${n}.png`);
  /** One picture of `id`, its anchor at (x, y). `half`: only the left or the right hand's. */
  function put(id, { file, i = 0, half = null, flip = false, lit = false, through = null }, x, y) {
    const b = MINI_ART[id], got = pic(id, file), img = got && through ? through(got) : got && lit ? litOf(got) : got, c = b.cell, h = b.h || c, x0 = half === "r" ? b.at[0] : 0, w = half ? (half === "r" ? c - b.at[0] : b.at[0]) : c; if (!img) return;
    if (flip) { ctx.save(); ctx.translate(R(x), R(y)); ctx.scale(-1, 1); ctx.drawImage(img, i * c + x0, 0, w, h, x0 - b.at[0], -b.at[1], w, h); ctx.restore(); } else ctx.drawImage(img, i * c + x0, 0, w, h, R(x) - b.at[0] + x0, R(y) - b.at[1], w, h);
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
  const strips = new Map(); // (foe id -> what stripFrame keeps of it)
  /** A body drawn whole. */
  function wholeBody(id, f, now, inp, v) {
    if (SEEN[id] && !f.leaving) inp = { ...inp, pose: SEEN[id](inp.pose, f, v) };
    let m = strips.get(f.id); if (!m) { strips.set(f.id, (m = { face: f.face || 1 })); if (strips.size > 12) strips.delete(strips.keys().next().value); }
    const row = (f.show.end < 0 && STRIP_BODY[`${id}_b`]) || STRIP_BODY[id], fights = !Array.isArray(row[inp.pose] || []); m.face = f.show.ang != null && id === "amphisbaena" ? (Math.cos((f.show.ang * Math.PI) / 180) > 0 ? 1 : -1) : row.bad ? -row.bad * (f.show.side || -1) : row.turns ? (row.turns.includes(inp.pose) ? inp.dir || 1 : m.go && row.turns.includes(m.go.pose) ? m.face : 0) : f.leaving ? m.face : fights ? inp.dir || 1 : m.go ? m.face : f.face || m.face;
    if (LATE[inp.pose] && !m.late) { m.late = now; if (m.pose === LATE[inp.pose] && !m.go) m.go = { pose: m.pose, at: now }; } else if (!LATE[inp.pose]) m.late = null; // (a stone stopped its run: it still arrives at a gallop; and the flood still pours)
    const fr = stripFrame(row, m, { pose: inp.pose === "eat" && f.show.dozes ? "doze" : inp.pose === "drink" && f.show.choke && f.show.now - f.show.choke < 0.56 ? "choke" : inp.pose, u: id === "dahu" && inp.pose === "kick" ? (inp.t || 0) * KICKS : fights && inp.at ? (inp.t || 0) / inp.at : null, moving: !!f.moving, now, leaveT: f.leaving ? f.leaveT || 0 : null, calm: wantsCalm(), hurt: !!f.hurt });
    if (row.up && !f.leaving) { // (up again the way it went over)
      if (inp.pose === "down") m.over = now; else if (inp.pose === "stand" && m.over && !wantsCalm()) { const i = Math.floor((now - m.over) / 1000 / row.up[2]); if (i < row.up[1]) Object.assign(fr, { file: row.up[0], i: row.up[1] - 1 - i }); }
      const beat = `${fr.file}${fr.i}`; if (beat !== m.beat && !wantsCalm() && !(f.show.air >= 0)) { if (fr.file === "down" && fr.i === 4) puff(f.x, f.y, 18, 52, now); else if (fr.file === "run" && fr.i % 4 === 1) puff(f.x - 34 * m.face, f.y, 4, 10, now); else if (fr.file === "charge" && fr.i > 6) puff(f.x - 40 * m.face, f.y, 10, 18, now); } m.beat = beat; // (snow off its hooves, and all about it as it falls)
    }
    if (inp.pose === "turn") fr.i = Math.max(0, Math.min(2, Math.floor((f.show.turnK < 0.5 ? f.show.turnK : 1 - f.show.turnK) * 6))); // (curled up, and out the other way round)
    const up = f.show.air >= 0 ? f.hop || 0 : fr.file === "hop" && !wantsCalm() ? HOPS[fr.i] : 0; if (id === "kui" && f.show.air >= 0) Object.assign(fr, { file: "leap", i: wantsCalm() ? 2 : Math.min(4, Math.floor(f.show.air * 5)) }); // (off the ground)
    if (row.sets) { const g = Math.max(0, Math.min(3, f.show.glow | 0)), has = (k) => MINI_ART[id].files.includes(row.sets[k] + fr.file), k = [g, g + 1, g + 2, g - 1, g - 2, g - 3, g + 3].find((q) => row.sets[q] != null && has(q)); fr.file = row.sets[k] + fr.file; } // (the nearest colour that has it)
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(f.x) + 1, R(f.y), ...(row.shade || [26, 7]), 0, 0, Math.PI * 2); ctx.fill();
    if (id === "karkadann" && !wantsCalm()) { const beat = `${fr.file}${fr.i}`; if (beat !== m.beat && (fr.file === "charge" ? fr.i % 2 === 0 : (fr.file === "paw" && fr.i > 4) || (fr.file === "stamp" && fr.i === 5))) puff(f.x - (fr.file === "paw" ? -40 : fr.file === "stamp" ? -36 : 44) * m.face, f.y, fr.file === "stamp" ? 10 : 5, 16, now); m.beat = beat; } // (its hooves)
    if (id === "karkadann" && f.show.rise != null) Object.assign(fr, { file: "fall", i: Math.max(0, 7 - Math.floor(f.show.rise * 8)) }); // (up again the way it went down)
    const quake = inp.pose === "shake" && !m.go && !wantsCalm() ? [0, 2, 0, -2][Math.floor(now / 45) % 4] : 0; // (it shakes the stone off)
    if (f.hurt && !m.was) m.flash = now; m.was = !!f.hurt; // (one drawn without a flinch lights up a moment instead)
    put(id, { ...fr, flip: row.faces ? m.face !== row.faces : m.face > 0, lit: !row.hurt && !wantsCalm() && now - (m.flash ?? -1e9) < 110 }, f.x + quake, f.y - up); if (CROWN[fr.file] && id === "dokkaebi" && (fr.file !== "grab" || f.show.unseen || !f.leaving)) hatOn(CROWN[fr.file][fr.i], m.face > 0, f.x, f.y); if (f.show.glow) shine(v, f.x, f.y - 40, 48 + 14 * f.show.glow, 0.3 + 0.12 * f.show.glow);
    if (id === "karkadann" && inp.pose === "broken") { ctx.save(); ctx.globalAlpha = (1 - (f.show.rise || 0)) * (wantsCalm() ? 1 : 0.75 + 0.25 * Math.sin(now / 110)); put(id, { ...fr, flip: m.face !== row.faces, through: cracksOf }, f.x, f.y); ctx.restore(); shine(v, f.x, f.y - 30, 62, 0.5); return 58; } // (its hide broken: every crack in it glows; its stars go round where its head is now)
    return MINI_ART[id].tall;
  }
  /** The Dokkaebi's hat, on its head: `at` the crown, in the body's picture. */
  function hatOn([u, w], flip, x, y) { const img = pic("dokkaebi", "hat"), [ax, ay] = MINI_ART.dokkaebi.at; if (!img) return; ctx.save(); ctx.translate(R(x + (flip ? -1 : 1) * (u - ax)), R(y + w - ay)); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 73, 26, -37, -18, 73, 26); ctx.restore(); }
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
    /** A lump of its gold: whole, bitten, eaten. */
    gold_lump: ["alicanto", (t) => {
      const img = pic("alicanto", "gold_lump"), i = t.eaten ? 2 : t.bitten ? 1 : 0; if (!t.eaten) { ctx.fillStyle = "rgba(249, 194, 43, .14)"; ctx.beginPath(); ctx.ellipse(R(t.x), R(t.y), 22, 9, 0, 0, Math.PI * 2); ctx.fill(); }
      if (img) ctx.drawImage(img, i * 32, 0, 32, 24, R(t.x) - 16, R(t.y) - 21, 32, 24);
    }],
    miner_lamp: ["bluecap", (t, v) => {
      const home = !v || !v.adv || v.adv.foes.some((f) => f.show && f.show.rig === "bluecap" && !(f.leaving && f.leaveT > 0.58)), file = lampFile(t, home), x = R(t.x), y = R(t.y);
      if (file !== "lamp_dark") { ctx.fillStyle = file === "lamp_blue" ? "rgba(77, 155, 230, .16)" : "rgba(249, 194, 43, .12)"; for (const r of [30, 19]) { ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); } }
      ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x, y, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      put("bluecap", { file }, x, y); if (file === "lamp") shine(v, x, y - 20, 44, 0.45);
    }],
  };
  const stone = (i, x, y) => { const img = pic("karkadann", "stones"); if (img) ctx.drawImage(img, i * 32, 0, 32, 64, R(x) - 16, R(y) - 62, 32, 64); };
  /** The Karkadann's: a standing stone, whole or broken, with its top in pieces where it came down; and its sign, a stone it has scored. */
  THINGS.horn_stone = ["karkadann", (t, v) => {
    const since = t.fell && v && v.adv ? (v.adv.time || 0) - t.fell.at : null; ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(t.x) + 2, R(t.y), 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (t.hits < 2 && v && v.adv && v.adv.foes.some((f) => f.show && f.show.rig === "karkadann" && f.show.up && !f.leaving)) { lightOn(ctx, { x: t.x, y: t.y, r: 34 }, t.ready ? 1 : 0.45, !!t.ready); shine(v, t.x, t.y - 6, t.ready ? 60 : 40, t.ready ? 0.8 : 0.35); } // (a light on the ground, no ring; brighter where a charge at you would run into it)
    if (since > 0.4) stone(STONES.rubble, t.fell.x + (t.fell.x < t.x ? -8 : 8), t.fell.y + 2);
    stone(t.hits < 2 ? STONES.whole : stoneFrame(since ?? 9), t.x, t.y);
  }];
  THINGS.scored_rock = ["karkadann", (t) => { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(t.x) + 2, R(t.y), 17, 5, 0, 0, Math.PI * 2); ctx.fill(); stone(STONES.scored, t.x, t.y); }];
  /** The Berberoka's bait: a fish that hops on the bed, in its ring; kicked, it flies into the open mouth. And its sign. */
  THINGS.bait_fish = ["berberoka", (t, v, now = 0) => {
    const img = pic("berberoka", "bait_fish"), calm = wantsCalm(), k = t.fed && v && v.adv ? clamp(((v.adv.time || 0) - t.fed.at) / 0.35) : 0, up = t.fed ? Math.sin(Math.PI * k) * 22 : calm ? 0 : Math.max(0, Math.sin(now / 150 + (t.n || 0) * 2)) * 5;
    const x = t.x + (t.fed ? (t.fed.x - t.x) * k : 0), y = t.y + (t.fed ? (t.fed.y - t.y) * k : 0); if (!img) return;
    if (!t.fed) { ctx.fillStyle = "rgba(20, 10, 38, .35)"; ctx.beginPath(); ctx.ellipse(R(x), R(y), 11, 4, 0, 0, Math.PI * 2); ctx.fill(); ring(ctx, R(x), R(y), now, calm, { r: 17, up: 22 }); }
    ctx.drawImage(img, (calm ? 0 : Math.floor(now / 120 + (t.n || 0) * 2) % 5) * 32, 0, 32, 16, R(x) - 16, R(y - up) - 12, 32, 16);
  }];
  THINGS.lopsided_track = ["dahu", (t) => { const img = pic("dahu", "track_sign"); if (img) ctx.drawImage(img, R(t.x) - 16, R(t.y) - 12); }];
  THINGS.one_print = ["kui", (t) => { const img = pic("kui", "hoof_print"); if (img) ctx.drawImage(img, R(t.x) - 10, R(t.y) - 8); }];
  THINGS.jelly_bowl = ["dokkaebi", (t) => { const img = pic("dokkaebi", "jelly_sign"); ctx.fillStyle = "rgba(20, 10, 38, .35)"; ctx.beginPath(); ctx.ellipse(R(t.x), R(t.y), 8, 3, 0, 0, Math.PI * 2); ctx.fill(); if (img) ctx.drawImage(img, R(t.x) - 8, R(t.y) - 13); }];
  /** Its hat: rolling away from it, then lying there in a ring, to be taken. */
  THINGS.magic_hat = ["dokkaebi", (t, v, now = 0) => {
    const img = pic("dokkaebi", "hat_roll"), calm = wantsCalm(), k = t.from && v && v.adv ? clamp(((v.adv.time || 0) - t.from.at) / 0.4) : 1, x = t.from ? t.from.x + (t.x - t.from.x) * k : t.x, y = t.from ? t.from.y + (t.y - t.from.y) * k : t.y, up = k < 1 ? Math.sin(Math.PI * k) * 14 : calm ? 0 : Math.abs(Math.sin(now / 240)) * 3; if (!img) return;
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(x), R(y), 28, 7, 0, 0, Math.PI * 2); ctx.fill(); if (k >= 1) ring(ctx, R(x), R(y), now, calm, { r: 34, up: 32 });
    ctx.drawImage(img, (k < 1 && !calm ? 1 + (Math.floor(k * 12) % 6) : 0) * 80, 0, 80, 48, R(x) - 40, R(y - up) - 36, 80, 48);
  }];
  THINGS.dry_pool = ["berberoka", (t) => { const img = pic("berberoka", "dry_pool_sign"); if (img) ctx.drawImage(img, R(t.x) - 16, R(t.y) - 12); }];
  /** Over the night: the stones still standing while it is awake; and a broken one's top, going over onto its back. */
  const OVER = {
    horn_stone: ["karkadann", (t, now, calm, time, show) => {
      if (t.hits < 2) { if (show && show.up) { stone(STONES.whole, t.x, t.y); } return; }
      const k = t.fell ? (time - t.fell.at - 0.07) / 0.33 : 9; if (k < 0 || k >= 1) return;
      const u = calm ? 1 : k * k, img = pic("karkadann", "stones"), x = t.x + (t.fell.x - t.x) * u, y = t.y - 32 + (t.fell.y - BACK - t.y + 32) * u - Math.sin(Math.PI * k) * 14; if (!img) return;
      ctx.save(); ctx.translate(R(x), R(y)); if (u > 0.35) ctx.rotate(((t.fell.x < t.x ? -1 : 1) * Math.PI) / 2); ctx.drawImage(img, STONES.top * 32, 11, 32, 39, -16, -20, 32, 39); ctx.restore(); // (in quarter turns, so its pixels stay square)
    }],
    magic_hat: ["dokkaebi", (t, now, calm, time) => THINGS.magic_hat[1](t, { adv: { time } }, now)],
  };
  HIDDEN.alicanto = (f) => { // (its light out: two pale eyes, as high as they are in its head)
    const e = f.show.eyes; if (!e) return;
    for (const dx of [-4, 3]) { ctx.fillStyle = "#c7dcd0"; ctx.fillRect(R(e.x) + dx - 1, R(e.y) + EYES[1], 3, 3); ctx.fillStyle = "#ffffff"; ctx.fillRect(R(e.x) + dx, R(e.y) + EYES[1], 1, 1); }
  };
  /** An attack's own pieces: `k` 0 to 1 after it landed, `left`: s till it does. */
  const FX = {
    alicanto_spit: ["alicanto", (z, k, left, calm, v) => { // its ore, thrown up out of its beak and down onto each mark; as it lands the stand-in's sparks fly
      const f = ((v && v.adv && v.adv.foes) || []).find((o) => o.id === z.foe), u = 1 - left / (z.warn * (1 - STRIP_BODY.alicanto.spit.opens)); if (left <= 0) return true;
      if (u < 0 || !f) return false; const m = strips.get(f.id), side = m && m.face > 0 ? -1 : 1, x0 = f.x + SPITS[0] * side, y0 = f.y + SPITS[1], x = x0 + (z.x - x0) * u, y = y0 + (z.y + 4 - y0) * u - Math.sin(Math.PI * u) * 46, img = pic("alicanto", "ore");
      if (img && !calm) ctx.drawImage(img, R(x) - 8, R(y) - 14); return false;
    }],
    karkadann_charge: ["karkadann", () => true], karkadann_stamp: ["karkadann", () => true], // (the ground's own dust, as before)
    berberoka_flood: ["berberoka", () => true], berberoka_slap: ["berberoka", () => true],
    berberoka_mud: ["berberoka", (z, k, left, calm, v) => { // a ball of mud out of its hand onto each mark, and the splat it leaves
      if (left <= 0) { const img = pic("berberoka", "mud_splat"); if (img && k < 1) { ctx.globalAlpha = 1 - k * k; ctx.drawImage(img, R(z.x) - 17, R(z.y) - 4); ctx.globalAlpha = 1; } return true; }
      const f = ((v && v.adv && v.adv.foes) || []).find((o) => o.id === z.foe), u = 1 - left / (z.warn * (1 - STRIP_BODY.berberoka.sling.opens)), img = pic("berberoka", "mud_ball"); if (!f || u < 0 || !img || calm) return false;
      const m = strips.get(f.id), x0 = f.x + 45 * (m && m.face > 0 ? -1 : 1), y0 = f.y - 92; ctx.drawImage(img, (z.id & 1) * 16, 0, 16, 16, R(x0 + (z.x - x0) * u) - 8, R(y0 + (z.y + 4 - y0) * u - Math.sin(Math.PI * u) * 24) - 10, 16, 16); return false;
    }],
    dahu_stones: ["dahu", (z, k, left, calm, v) => { // the stones, off its hind hooves onto each mark
      const f = ((v && v.adv && v.adv.foes) || []).find((o) => o.id === z.foe), u = 1 - left / (z.warn * (1 - STRIP_BODY.dahu.kick.opens)); if (left <= 0) return true; if (u < 0 || !f || calm) return false;
      const x0 = f.x - HOOVES[0] * (f.face || 1), y0 = f.y + HOOVES[1], x = R(x0 + (z.x - x0) * u), y = R(y0 + (z.y + 4 - y0) * u - Math.sin(Math.PI * u) * 26);
      ctx.fillStyle = "#2e222f"; ctx.fillRect(x - 5, y - 4, 10, 8); ctx.fillRect(x - 4, y - 5, 8, 10); ctx.fillStyle = "#625565"; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = "#9babb2"; ctx.fillRect(x - 3, y - 4, 5, 3); return false;
    }],
    amphisbaena_spit: ["amphisbaena", (z, k, left, calm, v) => { // its venom, out of the open mouth onto each mark
      const f = ((v && v.adv && v.adv.foes) || []).find((o) => o.id === z.foe), u = 1 - left / (z.warn * (1 - STRIP_BODY.amphisbaena.spit.opens)); if (left <= 0) return true; if (u < 0 || !f || calm) return false;
      const S = f.show, b = S.end < 0, right = Math.cos(((S.ang || 0) * Math.PI) / 180) > 0, [mx, my] = MOUTHS[b ? "b" : "a"], at = S.mid || f, x0 = at.x + mx * (right === b ? 1 : -1), y0 = at.y + my, x = R(x0 + (z.x - x0) * u), y = R(y0 + (z.y + 4 - y0) * u - Math.sin(Math.PI * u) * 20);
      ctx.fillStyle = "#2e222f"; ctx.fillRect(x - 4, y - 5, 8, 9); ctx.fillStyle = "#a884f3"; ctx.fillRect(x - 3, y - 4, 6, 7); ctx.fillStyle = "#eaaded"; ctx.fillRect(x - 2, y - 3, 2, 3); return false;
    }],
    karkadann_rake: ["karkadann", (z, k, left) => { // clods of earth, over the whole of what it rips up
      const img = pic("karkadann", "fx_earth"); if (left > 0 || k >= 1 || !img) return; const a0 = Math.atan2(z.dy, z.dx), i = Math.min(4, Math.floor(k * 5));
      for (const [a, d] of [[0, 0.35], [-0.62, 0.72], [0.62, 0.72], [0, 0.85]]) { const g = a0 + a * z.half; ctx.save(); ctx.translate(R(z.x + Math.cos(g) * z.r * d), R(z.y + 4 + Math.sin(g) * z.r * d)); if (z.dx > 0) ctx.scale(-1, 1); ctx.drawImage(img, i * 48, 0, 48, 48, -24, -44, 48, 48); ctx.restore(); }
    }],
    bluecap_picks: ["bluecap", (z, k, left, calm) => { // the pick, spinning down onto each mark
      if (left > 0.35 || k >= 0.5) return;
      const A = MINI_ART.bluecap; if (left <= 0) ctx.globalAlpha = 1 - k * 2; put("bluecap", { file: "pick_spin", i: left > 0 && !calm ? Math.floor(left / 0.055) % 16 : BLUECAP_ART.lie }, z.x + A.at[0] - 97, z.y + 2 + A.at[1] - 40 - (left > 0 ? left * 230 : 0)); ctx.globalAlpha = 1;
    }],
  };
  return {
    /** Is the body of `id` drawn from its pictures now? */
    has: (id) => ready(id),
    /** The Dokkaebi's footprints, the newest a step lighter; null while its pictures are not here. */
    hoofs: () => (ready("dahu") ? pic("dahu", "hoofprints") : null),
    prints: (newest) => { const img = ready("dokkaebi") ? pic("dokkaebi", "prints") : null; return img && newest ? litOf(img) : img; },
    foe(f, now, inp, v) { const id = f.show && f.show.rig; if (!ready(id)) return 0; return BODY[id] ? BODY[id](f, now, inp, v) : STRIP_BODY[id] ? wholeBody(id, f, now, inp, v) : 0; },
    hidden(f, now, v) { const id = f.show && f.show.rig; if (!HIDDEN[id] || !ready(id)) return false; HIDDEN[id](f, now, v); return true; },
    thing(kind, t, v, now = 0) { const o = THINGS[kind]; if (!o || !ready(o[0])) return false; o[1](t, v, now); return true; },
    over(t, now, calm, time, show) { const o = OVER[t.kind]; if (!o || !ready(o[0])) return false; o[1](t, now, calm, time, show); return true; },
    /** True: the stand-in's own pieces are not wanted (one that answers true wants them too). */
    fx(z, k, left, calm, v) { const o = FX[z.move]; return !!o && ready(o[0]) && o[1](z, k, left, calm, v) !== true; },
    /** Does it wear this attack though its fight has a pose of its own for the while (the Alicanto spits as it drags itself)? */
    acts: (id, move) => move === "alicanto_spit" && ready(id),
  };
}
