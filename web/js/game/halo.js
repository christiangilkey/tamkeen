// The freed letters (Chris, 2026-12-30: "a cosmetic that unlocks for only that creature after beating the final boss"): seven letters
// of the language its player learns, in the game's teal (Chris: teal is the good, purple the bad) with a rim and sparks in the
// creature's element, slowly circling it wherever it is drawn
// (render.js drawLiving). Looks only: no strength, no money, nothing by chance.
//
// In the save each creature keeps its own: `cw`, when it beat the Word Collector (seconds; the earlier copy's win is kept,
// merge.js), and `halo`, the language of the letters it wears now, "" when they are taken off. Both are on the creature itself,
// so they stay as it grows and leave with it. Friends see them as one more thing it wears (`equipped.letters`), which the
// server's check of a shared creature lets through and an older app passes over.

import { beastOf, formOf } from "./genome.js";

/** The letters by language: simple shapes that can be told apart at eleven pixels. Any other language: the Latin ones. */
const LATIN = ["A", "B", "E", "G", "K", "R", "S"];
export const LETTERS = {
  ar: ["أ", "ب", "ك", "س", "ل", "ن", "و"], fa: ["آ", "ب", "چ", "س", "ل", "ن", "گ"],
  ja: ["あ", "い", "う", "か", "つ", "の", "り"], zh: ["人", "大", "山", "水", "日", "月", "木"], ko: ["ㄱ", "ㄴ", "ㅁ", "ㅅ", "ㅇ", "ㅈ", "ㅎ"],
  ru: ["Б", "Г", "Д", "И", "Ф", "Я", "Ю"], hi: ["अ", "क", "ग", "न", "म", "र", "स"], th: ["ก", "ข", "ง", "ด", "น", "ม", "ร"],
  es: ["A", "B", "E", "G", "Ñ", "R", "S"], fr: ["A", "Ç", "E", "É", "G", "R", "S"], de: ["Ä", "B", "E", "G", "Ö", "R", "S"], pt: ["A", "Ã", "Ç", "E", "G", "R", "S"],
};
const CODE = /^[a-z]{2,8}$/;
export const lettersOf = (lang) => LETTERS[lang] || LATIN;

/** Whether creature `c` has won them. */
export const hasHalo = (c) => Number(c && c.cw) > 0;
/** The language of the letters `c` wears now, or "". */
export const haloOf = (c) => (hasHalo(c) && typeof c.halo === "string" && CODE.test(c.halo) ? c.halo : "");
/** Every creature of `team` that hasn't yet beaten the Word Collector has now: returns those that won it with this. */
export function winHalo(team, now = Date.now()) {
  const fresh = (team || []).filter((c) => c && !hasHalo(c) && formOf(c).id !== "egg");
  for (const c of fresh) c.cw = Math.max(1, Math.floor(now / 1000));
  return fresh;
}
/** Put them on in language `lang`, or take them off (`lang` ""). True when it is as asked. */
export function wearHalo(c, lang) {
  if (!hasHalo(c) || (lang && !CODE.test(lang))) return false;
  c.halo = lang || "";
  return true;
}
/** What is shared with friends of a creature's things: what it wears, and its letters. */
export const sharedWear = (c) => ({ ...((c && c.equipped) || {}), ...(haloOf(c) ? { letters: `letters/${haloOf(c)}` } : {}) });
/** ...and read again from a friend's (untrusted): the language, or "". */
export const sharedHalo = (worn) => { const v = worn && typeof worn === "object" && Object.hasOwn(worn, "letters") ? worn.letters : "", m = typeof v === "string" && /^letters\/([a-z]{2,8})$/.exec(v); return m ? m[1] : ""; };

/** The kinds of creature that have beaten him, of how many there are: the ones here and the ones that left. */
export function winners(state, all) {
  const kinds = new Set();
  for (const c of [...((state && state.roster) || []), ...((state && state.idle && state.idle.released) || [])]) if (hasHalo(c)) kinds.add(beastOf(c).id);
  return { won: kinds.size, of: all };
}

// ---------- drawing ----------
/** [the letter's light, its body, the rim] by element; all of the 68. */
export const LIGHT = ["#8ff8e2", "#30e1b9"];
export const RIM = { ember: "#ae2334", tide: "#484a77", grove: "#165a4c", spark: "#9e4539", stone: "#45293f", dusk: "#6b3e75" };
export const GLOW = { ember: "#fb6b1d", tide: "#4d9be6", grove: "#1ebc73", spark: "#f9c22b", stone: "#c7dcd0", dusk: "#a884f3" };
const TURN_S = 11, BOB = 1.5, HIGH = 11; // s once round; px up and down; px a letter is tall at most
const made = new Map(); // "lang|element|k" -> a canvas
let fonts = false;
/** One letter as pixels: the game's pixel font where it has the letter, else the app's own, made hard-edged. */
function letter(lang, element, k) {
  const id = `${lang}|${element}|${k}|${LIGHT[1]}`;
  if (made.has(id)) return made.get(id);
  const ch = lettersOf(lang)[k], S = 32, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  let box = null, on = null;
  for (let px = 18; px >= 8; px--) { // (as large as fits)
    g.clearRect(0, 0, S, S);
    g.font = `600 ${px}px "Pixelify Sans", "Commissioner", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.fillText(ch, S / 2, S / 2);
    const d = g.getImageData(0, 0, S, S).data;
    on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 120;
    box = [S, S, -1, -1];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y)) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    if (box[3] - box[1] + 1 <= HIGH && box[2] - box[0] + 1 <= HIGH + 2) break;
  }
  if (!box || box[2] < 0) { made.set(id, null); return null; }
  const w = box[2] - box[0] + 3, high = box[3] - box[1] + 3, out = document.createElement("canvas");
  out.width = w; out.height = high;
  const o = out.getContext("2d");
  for (let y = 0; y < high; y++) for (let x = 0; x < w; x++) {
    const X = x + box[0] - 1, Y = y + box[1] - 1;
    if (on(X, Y)) o.fillStyle = LIGHT[y > high * 0.55 ? 1 : 0];
    else if (on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1)) o.fillStyle = RIM[element] || RIM.dusk;
    else continue;
    o.fillRect(x, y, 1, 1);
  }
  made.set(id, out);
  return out;
}
/** Where the letters are at `now` (ms) round a creature whose box is `box` [x0, y0, x1, y1] in a frame `size` square, feet at
 * (0, 0): [{k, x, y, front}], the ones behind it first. `still`: they don't move. */
export function haloAt(box, size, now, { still = false, seed = 0 } = {}) {
  const wide = Math.min(size / 2 - 7, (box[2] - box[0]) / 2 + 11), tall = Math.max(5, Math.round(wide * 0.42)), high = box[3] - box[1];
  const cx = (box[0] + box[2]) / 2 - size / 2, cy = box[3] - size - Math.max(12, high * 0.5), t = still ? 0 : now / 1000;
  const out = [];
  for (let k = 0; k < 7; k++) {
    const a = ((k / 7) + (still ? 0.07 : t / TURN_S) + (seed % 97) / 97) * Math.PI * 2, x = Math.max(-size / 2 + 6, Math.min(size / 2 - 6, cx + Math.cos(a) * wide));
    out.push({ k, x: Math.round(x), y: Math.round(cy + Math.sin(a) * tall + (still ? 0 : Math.sin(t * 1.7 + k * 1.9) * BOB)), front: Math.sin(a) >= 0 });
  }
  return out.sort((p, q) => p.y - q.y);
}
/** Draw the letters behind (`front` false) or before the creature, its feet at (0, 0). */
export function drawHalo(ctx, look, box, size, now, front, still = false) {
  if (!look || !look.halo) return;
  if (!fonts && document.fonts) { fonts = true; document.fonts.load('600 14px "Pixelify Sans"').then(() => made.clear(), () => {}); } // (drawn anew once the pixel font is there)
  const alpha = ctx.globalAlpha, turned = ctx.getTransform && ctx.getTransform().a < 0; // (a creature facing the other way is drawn mirrored; its letters never are)
  for (const p of haloAt(box, size, now, { still, seed: look.seed || 0 })) {
    if (p.front !== front) continue;
    const pic = letter(look.halo, look.type, p.k);
    if (!pic) continue;
    ctx.globalAlpha = alpha * (front ? 1 : 0.8);
    if (turned) { ctx.save(); ctx.scale(-1, 1); ctx.drawImage(pic, -p.x - (pic.width >> 1), p.y - (pic.height >> 1)); ctx.restore(); }
    else ctx.drawImage(pic, p.x - (pic.width >> 1), p.y - (pic.height >> 1));
    if (front && !still && Math.floor(now / 140 + p.k * 5) % 23 === 0) { ctx.fillStyle = GLOW[look.type] || GLOW.dusk; ctx.fillRect(p.x + (pic.width >> 1), p.y - (pic.height >> 1) - 2, 1, 1); ctx.fillRect(p.x - (pic.width >> 1) - 1, p.y + 2, 1, 1); } // (a glint now and then, in its element's colour)
  }
  ctx.globalAlpha = alpha;
}
