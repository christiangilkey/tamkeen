// Lighting and atmosphere over the game's outdoor scenes (prototype "hd_lighting"; the owner, 2026-11-29, after an
// HD-2D game's night: "Is there any way we can get some daytime effects, lighting effects like this?"). The rules only,
// no page code (the tests run it without a browser); lighting-ui.js does the drawing.
//
// Everything is done in code over the art as drawn: nothing is redrawn and the art is never scaled smooth. The light is
// worked out per art pixel (a 320 x 144 light map the scene is multiplied by), so each art pixel stays one sharp block.
// The owner's picks (decision pictures lighting-decision-1..8, 2026-11-29): the strong time-of-day colour (1C), a cool
// blue night with warm lamp light (2B), smooth lamp light (3A), soft focus on the top edge only (4B), dust, fireflies and
// light shafts (5C), Full by default stepping down on slow phones (6A), rays, leaf shadows and haze at midday (7C), and
// the lens fringe with a sun glint (8C).

/** The settings: "full" (everything), "simple" (the colours, the lamps' light and the vignette: for slower phones) and
 * "off" (the scenes as before). A setting of this device, not the account: it is about how fast this device is. */
export const LEVELS = ["full", "simple", "off"];
export const LEVEL_KEY = "tamkeen.lighting";
/** Where the automatic step-down keeps the level it stepped down to (cleared when a level is picked by hand). */
export const AUTO_KEY = "tamkeen.lightingAuto";
const store = () => { try { return typeof localStorage === "object" ? localStorage : null; } catch { return null; } };
const read = (k) => { try { return store()?.getItem(k) || null; } catch { return null; } };
const write = (k, v) => { try { if (v == null) store()?.removeItem(k); else store()?.setItem(k, v); } catch { /* private window */ } };
/** The choices in Settings (the owner, 2026-11-30: "A but add an auto button there too"): "auto", the game picks the
 * level for this device and steps it down and back up by itself (the default, and everyone who never picked one), or a
 * level picked by hand, which the game never changes. */
export const CHOICES = ["auto", ...LEVELS];
/** What is chosen in Settings: "auto" unless a level was picked by hand. */
export const chosenSetting = () => (CHOICES.includes(read(LEVEL_KEY)) ? read(LEVEL_KEY) : "auto");
/** The highest level allowed: Full on Auto, else the level picked by hand. */
export const chosenLevel = () => (chosenSetting() === "auto" ? "full" : chosenSetting());
// The automatic step-down. The owner, 2026-11-30: "I have a really beefy phone and I feel like I should be able to run
// the full setting". It used to step down after any 3 seconds of slow frames (a place loading its pictures, the village
// drawing on under the pond's sheet) and never came back up, so one slow moment cost Full for good. Now it judges only a
// steady average once a place has opened and loaded, never lowers a level picked by hand in Settings, and tries the
// level above again once the frames have room to spare. What it stepped down to is kept as {"v":2,"level":...}: a
// step-down saved by the old rule (a bare level) is forgotten, so every device is judged again.
/** Was a level picked by hand in Settings? (Auto, or none picked: the game decides.) */
export const pickedByHand = () => chosenSetting() !== "auto";
/** The level stepped down to by itself, or null. */
export function autoLevel() {
  try { const a = JSON.parse(read(AUTO_KEY)); return a && a.v === 2 && LEVELS.includes(a.level) ? a.level : null; } catch { return null; }
}
/** The level in use: the one chosen, or lower if this device stepped down by itself (not below one picked by hand). */
export function lightingLevel() {
  const c = chosenLevel(), a = pickedByHand() ? null : autoLevel();
  return a && LEVELS.indexOf(a) > LEVELS.indexOf(c) ? a : c;
}
/** Choose in Settings: "auto" or a level picked by hand. Either way it forgets any automatic step-down (Auto starts
 * again from Full and judges this device afresh). */
export function setLightingLevel(level) {
  write(LEVEL_KEY, CHOICES.includes(level) ? level : "auto");
  write(AUTO_KEY, null);
}
/** Steps closer together than this count as one: two scenes drawing at once, each with its own watch, see the same
 * slow spell. */
export const STEP_GAP = 5000;
/** A level stepped back up to that can't keep up within this long is not tried again until the app is next opened. */
export const RETRY_MS = 30000;
let lastStep = -Infinity, lastUp = -Infinity;
const failedUp = new Set(); // (levels tried again this session that couldn't keep up)
/** Step down one level by itself (a slow device); returns the level now. `now`: ms, any steady clock. Never below a
 * level picked by hand. */
export function stepDown(now = Date.now()) {
  if (pickedByHand() || now - lastStep < STEP_GAP) return lightingLevel();
  const from = lightingLevel();
  if (now - lastUp < RETRY_MS) failedUp.add(from); // (back up too soon: it can't hold it, this session)
  lastStep = now;
  const next = LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(from) + 1)];
  write(AUTO_KEY, JSON.stringify({ v: 2, level: next }));
  return next;
}
/** The level a step back up would go to, or null (not stepped down, already tried this session). */
export function upLevel() {
  const a = pickedByHand() ? null : autoLevel();
  if (!a) return null;
  const up = LEVELS[LEVELS.indexOf(a) - 1];
  return failedUp.has(up) ? null : up;
}
/** Step back up one level (the frames have room to spare); returns the level now. */
export function stepUp(now = Date.now()) {
  const up = upLevel();
  if (!up || now - lastStep < STEP_GAP) return lightingLevel();
  lastStep = lastUp = now;
  write(AUTO_KEY, up === chosenLevel() ? null : JSON.stringify({ v: 2, level: up }));
  return lightingLevel();
}
/** Levels uneven frames stepped down from this session to no avail (Off was no quicker): not stepped down from again
 * for uneven frames alone until the app is next opened. */
const notTheLight = new Set();
/** Put the lighting back to `level` (stepping down to Off didn't make the frames quicker: the lighting wasn't what slowed
 * them, so it goes back as it was) and leave it there for uneven frames. */
export function stepBack(level, now = Date.now()) {
  if (pickedByHand() || !LEVELS.includes(level)) return lightingLevel();
  notTheLight.add(level);
  lastStep = now;
  write(AUTO_KEY, level === chosenLevel() ? null : JSON.stringify({ v: 2, level }));
  return lightingLevel();
}
/** Forget this session's tries (tests). */
export function resetSteps() { lastStep = lastUp = -Infinity; failedUp.clear(); notTheLight.clear(); }

/** The scenes draw no more than about 60 frames a second: a frame comes at least this many ms after the last (a 120 Hz
 * screen draws every other one; 60 and 90 Hz, every one). The art moves in whole pixels, so twice as many frames looked
 * the same and cost twice as much. */
export const FRAME_MIN_MS = 11;

/** When to step down: frames slower than SLOW_FRAME ms on average (under ~40 a second) while the scene's own drawing
 * takes more than BUSY_MS of each (so a phone held at 30 a second by its battery saver, drawing quickly, is left
 * alone), in SLOW_SPANS spans of SPAN_MS in a row (one slow span, a card flip or a GC, is not enough), counted only
 * WARM_MS after the place opened, loaded or came back into view. When to step back up: ROOMY_SPANS spans in a row
 * with frames under ROOMY_FRAME ms and the drawing under ROOMY_BUSY ms. */
export const SLOW_FRAME = 24, BUSY_MS = 9, SPAN_MS = 2000, SLOW_SPANS = 3, WARM_MS = 4000;
export const ROOMY_FRAME = 20, ROOMY_BUSY = 6, ROOMY_SPANS = 10;
/** Uneven frames count as slow too, however quick the drawing looks (the owner's pick A, 2026-12-03, for battles on
 * Safari). Safari and Chrome draw a canvas after the scene's code has run, so on a device that can't keep up the
 * drawing reads well under BUSY_MS while the frames go 17, 33, 17, 33 ms (the "jitter" students saw). A battery saver's
 * 30 a second is a steady 33: next to no frame differs from the one before it. A frame differs when it is more than
 * JUMP of the longer of the two apart; a span is uneven when at least UNEVEN of its frames differ. Uneven spans count
 * from UNEVEN_FRAME ms on average (under 50 a second: the farm on a slow phone went 17, 33, 17 at 43 a second, just
 * inside SLOW_FRAME), which is where a step back up stops (ROOMY_FRAME). */
export const JUMP = 0.2, UNEVEN = 0.25, UNEVEN_FRAME = 20;
/** Uneven frames aren't always the lighting's doing (the farm on a slow phone: as uneven with it off). So once uneven
 * frames have stepped a scene all the way down to Off, the watch compares: unless Off's frames come in at most HELPS of
 * the time they took when it first stepped down (a fifth quicker or better), or under UNEVEN_FRAME (smooth), the lighting
 * goes back to where it was (stepBack) and stays there. */
export const HELPS = 0.8;
/** A watch over the frames: `add(frameMs, workMs, now?)` for each frame, true when it is time to step down (the caller
 * calls stepDown). Stepping back up it does itself (stepUp), when there is room. `rest()`: the place has just opened,
 * is loading or came back into view: the next WARM_MS don't count. A gap (a hidden window, a long pause) is a rest. */
export function frameWatch() {
  let warm = 0, span = 0, sumF = 0, sumW = 0, n = 0, slow = 0, slowF = 0, roomy = 0, prev = 0, jumps = 0;
  const rest = () => { warm = span = sumF = sumW = n = slow = slowF = roomy = prev = jumps = 0; };
  // (uneven frames stepping the lighting down: the level they started from, the frame time then, and Off's spans so far)
  let chain = null;
  return {
    rest,
    add(frameMs, workMs, now = Date.now()) {
      if (!(frameMs > 0) || frameMs > 250) { rest(); return false; } // (a gap, not a slow frame)
      if (warm < WARM_MS) { warm += frameMs; prev = frameMs; return false; }
      if (prev && Math.abs(frameMs - prev) > JUMP * Math.max(frameMs, prev)) jumps++;
      prev = frameMs;
      span += frameMs; sumF += frameMs; sumW += workMs; n++;
      if (span < SPAN_MS) return false;
      const f = sumF / n, w = sumW / n, uneven = jumps >= UNEVEN * n; // (a span's steady average, and how even it was)
      span = sumF = sumW = n = jumps = 0;
      const level = lightingLevel(), busy = w > BUSY_MS;
      if (chain && level === "off") { // (stepped all the way down for uneven frames: did it help?)
        chain.n++; chain.sum += f;
        if (chain.n >= SLOW_SPANS) {
          const off = chain.sum / chain.n, helped = off <= HELPS * chain.f || off <= UNEVEN_FRAME; // (or smooth now: 60 a second is as quick as the scenes go)
          if (!helped) { stepBack(chain.from, now); rest(); }
          chain = null;
          if (!helped) return false;
        }
      } else if (chain && level === chain.from) chain = null; // (put back, by hand or otherwise)
      const isSlow = (f > SLOW_FRAME && busy) || (f > UNEVEN_FRAME && uneven && !notTheLight.has(level));
      slow = isSlow ? slow + 1 : 0; slowF = isSlow ? slowF + f : 0;
      roomy = f < ROOMY_FRAME && w < ROOMY_BUSY ? roomy + 1 : 0;
      if (slow >= SLOW_SPANS) { // (the next level gets a moment to settle)
        if (!busy && !chain && level !== "off") chain = { from: level, f: slowF / slow, n: 0, sum: 0 };
        rest(); warm = WARM_MS / 2; return true;
      }
      if (roomy >= ROOMY_SPANS && upLevel()) { stepUp(now); rest(); }
      return false;
    },
  };
}

// ---- the time of day's colour ----
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
/** How strong the colour of the light is (the owner picked the strong one, 1C: 1.45 times the medium). */
export const GRADE = 1.45;
// The grade through the day, hour -> ambient (the light map's colour, multiplied over the scene), wash [r, g, b, a] (warm
// soft light from the sun's side), cool [r, g, b, a] (soft light on the far, shaded side: warm light and cool shade),
// pop (the scene laid over itself: richer colour and contrast), sun (how high it is, 0..1).
const NIGHT = { amb: [80, 94, 142], wash: [255, 190, 120, 0], cool: [40, 60, 120, 0.25], pop: 0.1, sun: 0 };
export const KEYS = [
  [0, NIGHT],
  [5.2, NIGHT],
  [6.4, { amb: [236, 206, 214], wash: [255, 170, 140, 0.45], cool: [70, 80, 150, 0.3], pop: 0.1, sun: 0.15 }], // dawn: rose
  [8.2, { amb: [255, 250, 240], wash: [255, 226, 170, 0.3], cool: [60, 90, 150, 0.15], pop: 0.12, sun: 0.7 }],
  [14.5, { amb: [255, 253, 246], wash: [255, 236, 190, 0.22], cool: [60, 90, 150, 0.12], pop: 0.12, sun: 1 }], // day
  [17.2, { amb: [255, 238, 222], wash: [255, 168, 96, 0.42], cool: [70, 60, 140, 0.22], pop: 0.32, sun: 0.35 }], // golden hour
  [18.9, { amb: [214, 182, 196], wash: [255, 130, 80, 0.5], cool: [50, 50, 130, 0.35], pop: 0.25, sun: 0.1 }], // dusk
  [20.2, NIGHT],
  [24, NIGHT],
];
/** The grade at `hour` (0-24, eased between the keys), at strength `k` (GRADE). The strength is for the day's colours
 * (the owner picked it on golden hour); the night stays as picked (2B, at strength 1: the strong strength turned it
 * nearly black), easing from one to the other through the dusk and the dawn. */
export function gradeAt(hour, k0 = GRADE) {
  const h = ((Number(hour) % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
  const [h0, a] = KEYS[i], [h1, b] = KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (h - h0) / (h1 - h0 || 1)));
  const nightness = (a === NIGHT ? 1 - t : 0) + (b === NIGHT ? t : 0);
  const k = lerp(k0, 1, nightness);
  const g = { amb: mix(a.amb, b.amb, t), wash: mix(a.wash, b.wash, t), cool: mix(a.cool, b.cool, t), pop: lerp(a.pop, b.pop, t), sun: lerp(a.sun, b.sun, t) };
  return {
    amb: g.amb.map((v) => Math.max(0, Math.min(255, 255 - (255 - v) * k))),
    wash: [...g.wash.slice(0, 3), Math.min(1, g.wash[3] * k)],
    cool: [...g.cool.slice(0, 3), Math.min(1, g.cool[3] * k)],
    pop: Math.min(0.6, g.pop * k),
    sun: g.sun,
  };
}
/** The light shafts in a view `VW` art pixels wide whose left edge is at `cam`: columns standing in the world, all leaning
 * the same way (`lean`, toward the sun). `bx`: where one meets the ground, `tx`: its top, both on the screen; `wid`, `a`:
 * its width and strength. A shaft keeps its place over the ground from top to bottom. (Its top used to lean out from the
 * middle of the view: walking left or right it slid over the ground by a seventh of every step, in little jumps, and the
 * light looked as if it shook; up and down it didn't.) Every shaft any part of which is in the view is in the list, so
 * none comes or goes at the picture's edge. */
export function beamsAt(cam, VW, lean, sway = 0) {
  const span = 130, hash = (k, n) => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }, out = [];
  for (let k = Math.floor((cam - 80) / span) - 1; k <= Math.floor((cam + VW + lean) / span) + 1; k++) {
    const bx = k * span + hash(k, 3) * 70 - cam + sway;
    out.push({ k, bx, tx: bx - lean, wid: 10 + hash(k, 1) * 24, a: 0.12 + hash(k, 2) * 0.12 });
  }
  return out;
}

/** A rainy day's light: a little greyer and cooler. */
export const rainyGrade = (g) => ({ ...g, amb: [g.amb[0] * 0.8, g.amb[1] * 0.86, g.amb[2] * 0.98] });
/** How much of the day it is, 0 at night to 1 at noon (`share`: daylight.js nightShare): the daytime-only effects. */
export const dayOf = (g, share) => (1 - share) * Math.max(0, Math.min(1, (g.sun - 0.1) / 0.5));
/** Golden hour (around 5:30 pm) and the morning (around 7 am), 0..1: the long, warm shafts of light. */
export const goldenOf = (hour) => Math.max(0, 1 - Math.abs(hour - 17.6) / 1.8);
export const morningOf = (hour) => Math.max(0, 1 - Math.abs(hour - 7.2) / 1.4);
/** How far up the fireflies are (the owner, 2026-11-30: "they should only be a nighttime thing ... few and far
 * between"): none by day, at golden hour or early dusk; they come out as the night falls (from about 7:30 pm) and are
 * gone by about 6:45 am. `share`: daylight.js nightShare. */
export const fireflyShare = (share) => Math.max(0, Math.min(1, (share - 0.6) / 0.3));
/** One firefly to every FIREFLY_SPAN art pixels of the world (a phone-width scene, 320 px, holds 5 places, of which 2
 * to 4 are lit at a time): each place glows softly for a few seconds, fades, and comes back somewhere else in its own
 * stretch, so they never bunch up. */
export const FIREFLY_SPAN = 64;
const ffHash = (k, n) => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
/** The fireflies lit at `now` (ms) in a view `w` x `h` art pixels starting at `cam` in the world: [{ x, y, a }] in the
 * world's pixels, `a` how bright (0..1, before fireflyShare). */
export function firefliesAt(now, cam, w, h) {
  const out = [];
  for (let k = Math.floor(cam / FIREFLY_SPAN) - 1; k <= Math.floor((cam + w) / FIREFLY_SPAN) + 1; k++) {
    const period = 10000 + ffHash(k, 1) * 5000, t = now + ffHash(k, 2) * period;
    const round = Math.floor(t / period), age = t % period;
    const fadeIn = 1400, hold = 2500 + ffHash(k * 31 + round, 5) * 2500, fadeOut = 1600;
    if (age > fadeIn + hold + fadeOut) continue; // (dark for the rest of its round)
    const env = age < fadeIn ? age / fadeIn : age < fadeIn + hold ? 1 : 1 - (age - fadeIn - hold) / fadeOut;
    const x = k * FIREFLY_SPAN + (0.25 + 0.5 * ffHash(k * 7 + round, 3)) * FIREFLY_SPAN + Math.sin(now / 2000 + k) * 4;
    const y = 14 + ffHash(k * 13 + round, 4) * (h - 28) + Math.sin(now / 1400 + k * 1.3) * 3;
    out.push({ x, y, a: env * (0.85 + 0.15 * Math.sin(now / 500 + k)) });
  }
  return out.filter((f) => f.x >= cam - 4 && f.x <= cam + w + 4);
}
/** The shafts at midday (paler, steeper), 0..0.9. */
export const middayOf = (g, share) => Math.max(0, Math.min(1, (g.sun - 0.4) / 0.4)) * (1 - share) * 0.9;

// ---- battles (the owner, 2026-11-30: "All the weather and lighting upgrades should be shown during battles too") ----
// An arena's sky follows its theme (battlemap.js THEMES `light`): "day" arenas are outdoors, lit by the hour and rained on
// on a rainy day (not the desert, the snowfield or the volcano); "night" is always night; "warm" (the volcano) never
// rains; "dim" arenas (the dungeon, the crystal cave) are indoors: their own darkness, lit by their braziers, torches
// and crystals, no sun and no weather. A battle on this device follows its clock and weather, as the village does; a
// battle between two people takes both from the arena's seed, so it looks the same on both screens (each person's own
// lighting setting aside).
const NO_RAIN = new Set(["desert", "snow", "volcanic"]);
/** The hours a battle between two people may fall at (picked by the arena's seed): mostly day, sometimes golden hour,
 * dusk or night. */
export const SHARED_HOURS = [9, 11, 13, 13, 15, 17.4, 19.2, 22];
const seedHash = (n, k) => { const x = Math.sin((Number(n) || 0) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
/** The sky over an arena: { indoor, hour, rain, ambient? }. `map`: battlemap.js's map (theme, light, seedNum);
 * `shared`: a battle between two people (hour and rain from the seed); else `hour` and `rain` are this device's. */
export function battleSky(map, { shared = false, hour = 12, rain = false } = {}) {
  const light = map && map.light, theme = map && map.theme;
  if (light === "dim") return { indoor: true, hour: 22.5, rain: false, ambient: theme === "cave" ? [92, 104, 150] : [96, 84, 92] };
  const h = light === "night" ? 22 : shared ? SHARED_HOURS[Math.floor(seedHash(map && map.seedNum, 1) * SHARED_HOURS.length)] : hour;
  const wet = !NO_RAIN.has(theme) && light !== "warm" && (shared ? seedHash(map && map.seedNum, 2) < 0.06 : !!rain);
  return { indoor: false, hour: h, rain: wet };
}
const OWN_GLOW = { hook_lantern: [19, 50, 0.7, [255, 206, 128]], drowned_candles: [10, 34, 0.6, [255, 190, 110]], glow_thread: [18, 34, 0.55, [150, 235, 220]],
  blue_caps: [8, 24, 0.5, [120, 190, 255]], hollin_wagon: [34, 70, 0.75, [255, 200, 120]], geode: [14, 36, 0.4, [230, 170, 220]] };
/** What gives light in an arena, in its world pixels: [x, y, r, strength, groundY?, rgb?] (the light map's lights).
 * Braziers, lamp posts and wall torches (lit after dark outside, always inside), crystal pillars (blue), and lava (one
 * warm glow to each patch of up to 3 x 3 tiles of it). `tile`: battlemap.js TILE. */
export function arenaLights(map, tile = 16) {
  if (!map) return [];
  const out = [];
  for (const p of map.props || []) {
    const x = p.x * tile + tile / 2, foot = (p.y + 1) * tile;
    if (p.id === "brazier") out.push([x, foot - 28, 56, 0.8, foot - 2, [255, 168, 88]]);
    else if (p.id === "lamp_post") out.push([x, foot - 44, 50, 0.7, foot - 2]);
    else if (p.id === "crystal") out.push([x, foot - 18, 40, 0.6, foot - 2, [150, 200, 255]]);
  }
  // (the Adventure levels' own drawn lamps and glowing things, prototype adv_level_art: [up from its foot, r, strength, colour])
  for (const p of map.props || []) { const g = OWN_GLOW[p.id]; if (g) { const x = (p.x + (p.w || 1) / 2) * tile, foot = (p.y + 1) * tile; out.push([x, foot - g[0], g[1], g[2], foot - 2, g[3]]); } }
  for (const d of map.decals || []) if (d.id === "moon_lily") out.push([d.x + tile / 2, d.y + tile / 2, 16, 0.35, undefined, [200, 210, 255]]);
  for (const o of map.ornaments || []) if (o.id === "torch") out.push([o.x + 8, o.y + 10, 44, 0.7, undefined, [255, 176, 96]]);
  const lava = new Map();
  (map.tiles || []).forEach((t, i) => {
    if (t !== "lava") return;
    const c = i % map.cols, r = Math.floor(i / map.cols), key = `${Math.floor(c / 3)},${Math.floor(r / 3)}`;
    const g = lava.get(key) || { x: 0, y: 0, n: 0 };
    g.x += c; g.y += r; g.n++; lava.set(key, g);
  });
  for (const g of lava.values()) out.push([(g.x / g.n + 0.5) * tile, (g.y / g.n + 0.5) * tile, 30 + g.n * 3, 0.55, undefined, [255, 120, 50]]);
  return out;
}
