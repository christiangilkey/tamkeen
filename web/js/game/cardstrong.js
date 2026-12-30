// The living border of a strong attack's flashcard (prototype card_words; the owner, 2026-12-29, of a held attack: "there should be
// an actual indication on like the answering thing, like maybe I don't know, a magic animation around the border to show that
// like this is a heavy attack. This is not a normal attack"). It runs round the frame of the papyrus only, in the attack's own
// element; the word and the answers stay as they are. In gold it is a finishing move's.
//
// A small canvas of its own on the card, in the sheet's own pixels, so it flies, turns and burns with it. It breaks out of the
// four corner stones, then runs quietly, PER_S pictures a second. Less movement asked for: one still picture.
// No size is asked of the page: it takes the sheet's, as cardpaper.js wrote it.

/** Each border's colours, dark to light, all of the game's 68; `kind` how it moves. */
export const LOOKS = {
  grove: { kind: "vine", c: ["#165a4c", "#239063", "#1ebc73", "#91db69", "#cddf6c"] },
  ember: { kind: "flame", c: ["#ae2334", "#e83b3b", "#fb6b1d", "#f79617", "#f9c22b"] },
  tide: { kind: "drop", c: ["#4d65b4", "#4d9be6", "#8fd3ff", "#8fd3ff", "#ffffff"] },
  spark: { kind: "bolt", c: ["#cd683d", "#f79617", "#f9c22b", "#fbff86", "#ffffff"] },
  stone: { kind: "dust", c: ["#694f62", "#966c6c", "#ab947a", "#c7dcd0", "#ffffff"] },
  dusk: { kind: "wisp", c: ["#45293f", "#6b3e75", "#905ea9", "#a884f3", "#eaaded"] },
  plain: { kind: "star", c: ["#7f708a", "#9babb2", "#c7dcd0", "#ffffff", "#ffffff"] },
  gold: { kind: "star", c: ["#9e4539", "#f79617", "#f9c22b", "#fbff86", "#ffffff"] },
};
export const lookOf = (name) => LOOKS[name] || LOOKS.plain;
export const PER_S = 12;
/** s: breaking out of the corners. */
export const OUT_S = 0.45;
/** Game pixels it may stand out over the sheet, and how far in the frame's middle lies. */
export const EDGE = 5, IN = 4;
/** Where the head line lies on the sheet (css/stone.css .pc-band), kept clear. */
const BAND = { x: 8, y: 7, h: 21 };

const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** Round a frame of `w` by `h`: how long it is, the place at `d` along it {x, y, nx, ny: outwards}, and how far that is from the nearest corner. */
export function wayRound(w, h) {
  const L = 2 * (w + h);
  return {
    L,
    at(d0) {
      const d = ((d0 % L) + L) % L;
      if (d < w) return { x: d, y: 0, nx: 0, ny: -1 };
      if (d < w + h) return { x: w, y: d - w, nx: 1, ny: 0 };
      if (d < 2 * w + h) return { x: 2 * w + h - d, y: h, nx: 0, ny: 1 };
      return { x: 0, y: L - d, nx: -1, ny: 0 };
    },
    corner(d0) { const d = ((d0 % L) + L) % L; return Math.min(...[0, w, w + h, 2 * w + h, L].map((c) => Math.abs(d - c))); },
  };
}

/** One picture of it at `t` s round the frame whose middle runs from (x0, y0), `w` by `h`. */
export function drawBorder(g, x0, y0, w, h, look, t, { small = false } = {}) {
  const { kind, c } = look, R = wayRound(w, h), far = Math.max(w, h) / 2, out = Math.min(1, t / OUT_S), reach = out >= 1 ? Infinity : far * out;
  const dot = (d, off, colour, a = 1, b = a) => { if (R.corner(d) > reach) return; const p = R.at(d); g.fillStyle = colour; g.fillRect(Math.round(x0 + p.x + p.nx * off), Math.round(y0 + p.y + p.ny * off), a, b); };
  const step = small ? 9 : 11, n = Math.floor(R.L / step), beat = Math.floor(t * PER_S);
  if (kind === "vine") {
    if (!small) for (let d = 0; d < R.L; d += 2) dot(d, Math.sin(d / 7) * 2, c[Math.floor(d / 2) % 5 ? 1 : 0], 2);
    for (let i = 0; i < n; i++) { // (leaves: open as the vine reaches them, then sway)
      const d = i * step + hash(i) * 6, side = hash(i * 3) < 0.5 ? 1 : -1, sway = Math.sin(t * 2 + i * 1.7) > 0 ? 1 : 0, big = !small && hash(i * 7) > 0.35;
      dot(d, side * 2, c[1], 2); dot(d + 1, side * 3, c[2], big ? 3 : 2);
      if (big) { dot(d + 1 + sway, side * 5, c[3], 3); dot(d + 3 + sway, side * 6, c[4], 1); } else dot(d + 1 + sway, side * 4, c[3], 2);
    }
  } else if (kind === "flame") {
    for (let i = 0; i < R.L / (small ? 7 : 6); i++) {
      const d = i * (small ? 7 : 6), p = R.at(d), high = 2 + Math.floor(hash(i * 7 + Math.floor(beat / 2) * 13) * (small ? 3 : 5));
      if (R.corner(d) > reach) continue;
      const x = Math.round(x0 + p.x), y = Math.round(y0 + p.y);
      g.fillStyle = c[1]; g.fillRect(x - 1, y, 3, 1);
      for (let k = 1; k <= high; k++) { g.fillStyle = k === high ? c[4] : k > high / 2 ? c[3] : c[2]; g.fillRect(k < high - 1 ? x - 1 : x, y - k, k < high - 1 ? 2 : 1, 1); }
    }
  } else if (kind === "drop") {
    for (let d = 0; d < R.L; d += 2) { const wave = Math.sin(d / 9 - t * 3); dot(d, wave * 2, c[wave > 0.5 ? 2 : wave > -0.5 ? 1 : 0], 2); }
    for (let i = 0; i < n / 2; i++) { const p = hash(i * 3) * R.L, up = (t * 0.9 + hash(i)) % 1; dot(p, 1 + up * 4, up < 0.6 ? c[2] : c[1], up < 0.6 ? 2 : 1); }
  } else if (kind === "bolt") {
    for (let i = 0; i < (small ? 3 : 7); i++) { // (each strikes a while at one place, then at another)
      const life = Math.floor(t * 4 + hash(i) * 4), d = hash(i * 31 + life * 17) * R.L;
      for (let k = 0; k < (small ? 12 : 26); k += 2) dot(d + k, ((Math.floor(k / 4) % 2) * 2 - 1) * (2 + (k % 4) / 2), k % 8 < 4 ? c[3] : c[2], 2);
    }
  } else if (kind === "dust") {
    for (let i = 0; i < n; i++) { const p = (t * (0.25 + hash(i) * 0.2) + hash(i * 5)) % 1; dot(i * step + p * 8, -3 + p * 8, c[p < 0.3 ? 3 : p < 0.7 ? 2 : 1], p < 0.6 ? 2 : 1); dot(i * step + 4, 0, c[i % 2 ? 1 : 2], 2); }
  } else if (kind === "wisp") {
    for (let i = 0; i < (small ? 4 : 9); i++) for (let k = 0; k < (small ? 8 : 15); k++) { const d = (i / (small ? 4 : 9)) * R.L + t * 22 - k * 1.5; dot(d, Math.sin(d / 8 + i) * (1 + k / 5), c[k < 2 ? 4 : k < 6 ? 3 : k < 10 ? 2 : 1], k < 6 ? 2 : 1); }
  } else {
    for (let i = 0; i < n; i++) { // (stars: a pixel, a small cross, a pixel)
      const p = (t * 0.6 + hash(i * 3)) % 1, d = i * step + hash(i) * 6, off = (hash(i * 9) - 0.5) * 7, k = p < 0.2 || p > 0.7 ? 0 : p < 0.35 || p > 0.55 ? 1 : 2;
      if (R.corner(d) > reach) continue;
      const q = R.at(d), x = Math.round(x0 + q.x + q.nx * off), y = Math.round(y0 + q.y + q.ny * off);
      g.fillStyle = c[k ? 3 : 2]; g.fillRect(x - k, y, 2 * k + 1, 1); g.fillRect(x, y - k, 1, 2 * k + 1);
    }
  }
  // the light that runs round in it; as it breaks out, one from each corner both ways
  const tail = small ? 5 : 12;
  for (let i = 0; i < (small ? 2 : 4); i++) for (let k = 0; k < tail; k++) dot((i / (small ? 2 : 4)) * R.L + t * (small ? 34 : 60) - k, 0, c[k < 3 ? 4 : 3], k < 3 ? 2 : 1);
  if (out < 1) for (const corner of [0, w, w + h, 2 * w + h]) for (const way of [-1, 1]) for (let k = 0; k < tail; k++) dot(corner + way * Math.max(0, reach - k - 1), 0, c[k < 4 ? 4 : 3], 2);
  if (small) return;
  // the corner stones light up from within, in three steps, and nothing blinks
  const step3 = Math.floor(t * 2.5) % 4;
  for (const x of [x0, x0 + w]) for (const y of [y0, y0 + h]) { g.fillStyle = c[1]; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = c[step3 === 2 ? 4 : 3]; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = c[step3 % 2 ? 3 : 4]; g.fillRect(x - 2, y - 2, 4, 4); }
}

/** Art pixels of the hand's card, and what stands out over it. */
const HELD_OUT = 4;
/** How far a card held down jogs to the side (art pixels) at `k`, 0..1 of the hold: still at first, more toward the end. */
export const jogAt = (k, ms) => (k < 0.5 ? 0 : Math.floor(ms / 45) % 2 ? 1 : k < 0.8 ? 0 : -1);
/**
 * Round the hand's card `card` while it is held down for a strong attack: the same border, rising from its foot as it charges
 * (--hold, livebattle-ui.js). Returns stop().
 */
export function chargeBorder(card, name, { calm = false, clock = () => performance.now() } = {}) {
  const art = 2, w = Math.round(card.offsetWidth / art), h = Math.round(card.offsetHeight / art);
  if (!(w > 0 && h > 0)) return () => {};
  const look = lookOf(name), c = document.createElement("canvas"), g = c.getContext("2d"), t0 = clock();
  c.className = "cw-charge";
  c.setAttribute("aria-hidden", "true");
  c.width = w + 2 * HELD_OUT; c.height = h + 2 * HELD_OUT;
  c.style.cssText = `width:${c.width * art}px;height:${c.height * art}px;left:${-HELD_OUT * art}px;top:${-HELD_OUT * art}px`;
  card.append(c);
  let timer = 0;
  const tick = () => {
    if (!c.isConnected) return;
    g.clearRect(0, 0, c.width, c.height);
    drawBorder(g, HELD_OUT, HELD_OUT, w - 1, h - 1, look, OUT_S + (calm ? 1 : (clock() - t0) / 1000), { small: true });
    if (!calm) timer = setTimeout(tick, 1000 / PER_S);
  };
  tick();
  return () => { clearTimeout(timer); c.remove(); };
}

/**
 * On the flashcard `card` (dressed: cardpaper.js). `name` its look, `calm` less movement. Returns stop(into): `into` true, the
 * light is drawn into the card, false it is gone at once.
 */
export function strongBorder(card, name, { calm = false, clock = () => performance.now() } = {}) {
  const sheet = card && card.querySelector && card.querySelector(".pc-paper");
  if (!sheet) return () => {};
  const look = lookOf(name), c = document.createElement("canvas"), g = c.getContext("2d");
  c.className = "pc-strong";
  c.setAttribute("aria-hidden", "true");
  sheet.after(c);
  let size = "", w = 0, h = 0, timer = 0, frame = 0, done = false;
  const t0 = clock();
  function paint() {
    const now = `${sheet.style.width}|${sheet.style.height}`;
    if (now !== size) { // (another side of the card, or the screen turned)
      const s = parseFloat((card.closest(".rp-dock") || card).style.getPropertyValue("--pc-s")) || 2, wide = parseFloat(sheet.style.width), high = parseFloat(sheet.style.height);
      if (!(wide > 0 && high > 0)) return;
      size = now; w = Math.round(wide / s); h = Math.round(high / s);
      c.width = w + 2 * EDGE; c.height = h + 2 * EDGE;
      c.style.width = `${c.width * s}px`; c.style.height = `${c.height * s}px`; c.style.top = `${-EDGE * s}px`;
    } else g.clearRect(0, 0, c.width, c.height);
    drawBorder(g, EDGE + IN, EDGE + IN, w - 2 * IN, h - 2 * IN, look, calm ? 1.2 : (clock() - t0) / 1000);
    g.clearRect(EDGE + BAND.x, EDGE + BAND.y, w - 2 * BAND.x, BAND.h); // (no leaf or star over the head line's words)
  }
  function tick() {
    if (done) return;
    if (!c.isConnected) { done = true; return; }
    paint();
    timer = setTimeout(() => { frame = requestAnimationFrame(tick); }, calm ? 400 : 1000 / PER_S - 8);
  }
  tick();
  return (into = false) => {
    if (done) return;
    done = true;
    clearTimeout(timer); cancelAnimationFrame(frame);
    if (!into || calm || !c.animate) { c.remove(); return; }
    const a = c.animate([{ scale: 1 }, { scale: 0.2 }], { duration: 200, easing: `steps(${5})` });
    a.finished.then(() => c.remove(), () => c.remove());
  };
}
