// The Muffles: the village's folk (prototype "habitat_room"; the owner, 2026-11-25: "The Villagers are called Muffles").
// Pure: no screen code (habitat.js draws them and their speech bubbles; the art is tools/game_art/muffles.py).
//
// The lore (the owner's): the Muffles once spoke a language so full their village sang, until their words faded. Every
// word you learn wakes one of theirs. So a Muffle talks to you in the language you are learning, about where it is (the
// market, the tavern, the hall, the pier, the square), and the owner's rule: "every word they say will only show as
// random symbols unless the user knows that word, once a user knows that word it will show in the speech bubble".
// A word is known when it is one of your saved words that you know: remembered in the flashcards, or well known from
// battles (rules.js knownWords). Unknown words show as letters of their forgotten script (glyphs.png), the same letters
// every time for the same word.

import { wordKey } from "../coursedata.js";
import { wordRanges } from "../languages.js";
import { SCRIPT, SCRIPT_LANGS, fits } from "./muffle-script.js";

/** Who lives where: each keeps its station (yard.js STATIONS) or walks about. x, y: where it stands (its feet, world
 * px); `walk`: the box it wanders in instead. `place`: what it talks about. */
export const FOLK = [
  { id: "grocer", x: 24 * 16 + 4, y: 66, place: "market" },
  { id: "tailor", x: 27 * 16 + 4, y: 66, place: "market" },
  { id: "baker", x: 30 * 16 + 4, y: 66, place: "market" },
  { id: "florist", x: 29 * 16 + 8, y: 124, place: "market" },
  { id: "barkeep", x: 36 * 16 + 10, y: 74, place: "tavern" },
  { id: "herald", x: 42 * 16, y: 74, place: "hall" },
  { id: "fisher", x: 54 * 16 + 10, y: 104, place: "pier" },
  { id: "villager1", x: 25 * 16, y: 118, place: "square", walk: [23 * 16, 114, 31 * 16, 122] }, // (in front of the square's fountain, never in its water: yard.js FOUNTAIN)
  { id: "villager2", x: 40 * 16, y: 96, place: "square", walk: [33 * 16, 88, 48 * 16, 100] },
  // The market, alive (the owner, 2026-11-26: "muffles eating things on benches, cooking things, playing music (not
  // audible to player), dancing"): `act` is what each is busy with (POSE), at the bench, the pot, by the fountain (the well until 2026-11-29).
  { id: "diner1", x: 22 * 16 + 9, y: 104, place: "market", act: "eat" },
  { id: "diner2", x: 23 * 16 + 9, y: 104, place: "square", act: "eat", phase: 0.5 },
  { id: "cook", x: 24 * 16 + 10, y: 124, place: "market", act: "cook" },
  { id: "musician", x: 28 * 16 + 6, y: 92, place: "square", act: "lute" },
  { id: "dancer1", x: 27 * 16 + 12, y: 120, place: "square", act: "dance" }, // (just in front of the fountain's rim)
  { id: "dancer2", x: 29 * 16, y: 106, place: "square", act: "dance", phase: 0.5 },
  // Inside the championship hall (hall.js): the custodian behind the counter, who keeps the gym register.
  { id: "custodian", x: 9 * 16 + 8, y: 44, place: "hall", scene: "hall" },
  // The village elder by the Story Circle's fire (the Wellspring Glyph's chapter at 1,500 known words, glyphrewards.js
  // FIRE): only there once that chapter is reached (`glyph`); tap him for a story (muffle-stories.js).
  { id: "elder", x: 248, y: 111, place: "square", glyph: "stories", frames: 3 }, // (his own strip: standing, telling x 2)
  // Lantern Cove's folk (the owner, 2026-11-29: "new muffles look good"; spots from the cove's plan, glyphcove.js world
  // px): Ebb the lighthouse keeper on its rock by the door, only once the lighthouse is lit (The Lantern Tower, 2,000
  // known words); Dory by the boathouse, Clem in the flowers by the balcony house, Tolly by the long house with her
  // hand bell. Shown only in the cove (habitat.js folkHere, scene "cove").
  { id: "lampkeeper", x: 578, y: 134, place: "cove", scene: "cove", glyph: "lighthouse" }, // (on the rock left of the steps, in front: glyphcove-ui.js sorts the lighthouse by its plinth)
  { id: "boatbuilder", x: 464, y: 118, place: "cove", scene: "cove" },
  { id: "gardener", x: 270, y: 128, place: "cove", scene: "cove" },
  { id: "bellringer", x: 300, y: 80, place: "cove", scene: "cove" },
  // Bix at the village gate on the cove's south side (prototype "adventure"; the owner's pick, 2026-12-12: "Bix
  // guards"), behind the low wall beside the gate (glyphcove.js GATE.bix); the lines are the script's place
  // "gate". Only while the gate is there (habitat.js folkHere, `adventure`).
  { id: "diner1", x: 34, y: 122, place: "gate", scene: "cove", adventure: true },
  // Lantern Cove alive (prototype "cove_life", the owner's Decision 5, 2026-12-12; `life`: only with it, habitat.js
  // folk): Gus fishing from the sand at the beach's edge, his float in the shallows.
  { id: "shorefisher", x: 522, y: 86, place: "cove", scene: "cove", act: "fish", life: true },
  // Hettie with her basket, up and down the lane from the beach path to the square; Moss running round the well
  // (`speed`: px a second, habitat.js folkTick) while Pebble hops beside it (the strip's two hop frames, as "dance").
  { id: "basket", x: 120, y: 88, place: "cove", scene: "cove", walk: [60, 84, 290, 92], life: true },
  { id: "child1", x: 168, y: 92, place: "cove", scene: "cove", walk: [160, 84, 232, 100], speed: 20, life: true },
  { id: "child2", x: 216, y: 90, place: "cove", scene: "cove", act: "dance", phase: 0.3, life: true },
];

/** The Muffles met in Adventure (prototype "adventure"; WORLD-BIBLE 12.7, 12.8): Bix keeps the camp fire at the fog's
 * edge and Kip sneaks out to it; the Quiet Market's Wayfarers are Hollin, Lark (Tuck's daughter) and Wick (his son).
 * The Adventure screen speaks for them with lineFor and readLine, as the village does. `art`: the strip to draw. */
export const ADV_FOLK = [
  { id: "diner1", place: "camp", art: "diner1" },
  { id: "villager1", place: "camp", art: "villager1" },
  { id: "wayfarer", place: "caravan", art: "wayfarer" },
  { id: "singer", place: "caravan", art: "singer" },
  { id: "trader", place: "caravan", art: "trader" },
];

/** Which frame of a Muffle's strip (tools/game_art/muffles.py POSES, 40 x 40 each) shows what. */
export const POSE = {
  front: 0, frontWalk: [1, 2], side: 3, sideWalk: [4, 5], back: 6, backWalk: [7, 8],
  eat: [9, 10], cook: [11, 12], lute: [13, 14], dance: [15, 16],
  fish: [9, 10], catch: [11, 12], // (Gus's own strip, muffle/shorefisher.png: the line out, the float bobbing; a fish pulled up)
  tell: [1, 2], // (the elder's own strip, muffle/elder.png: 0 standing, 1-2 telling a story with his staff and mitten)
};
/** How long each frame of a busy Muffle lasts (ms). */
export const ACT_MS = { eat: 900, cook: 380, lute: 320, dance: 420, tell: 650, fish: 600, catch: 250 };
/** How often a fisher pulls up a fish (ms), and for how long it wriggles on the line. */
export const FISH_CYCLE = 11000, FISH_PULL = 1500;
/** The frame a Muffle shows at time `now` (ms) and which way it faces (1 right, -1 left): busy with its `act`; walking
 * (`move`: {dx, dy}, the way it is going) side on, away or towards you, a step every 180 ms; else standing, facing you. */
export function poseOf(f, now, move = null) {
  const t = now + (f.phase || 0) * 1000;
  if (f.act && POSE[f.act]) {
    const k = Math.floor(t / ACT_MS[f.act]);
    if (f.act === "dance") return { frame: POSE.dance[k % 2], dir: k % 4 === 3 ? -1 : 1 }; // (it turns as it dances)
    if (f.act === "fish" && t % FISH_CYCLE >= FISH_CYCLE - FISH_PULL) return { frame: POSE.catch[Math.floor(t / ACT_MS.catch) % 2], dir: 1 }; // (now and then a fish)
    return { frame: POSE[f.act][k % 2], dir: 1 };
  }
  if (move && (move.dx || move.dy)) {
    const step = Math.floor(t / 180) % 2;
    if (Math.abs(move.dx) >= Math.abs(move.dy) * 0.8) return { frame: POSE.sideWalk[step], dir: move.dx < 0 ? -1 : 1 };
    return { frame: (move.dy < 0 ? POSE.backWalk : POSE.frontWalk)[step], dir: 1 };
  }
  return { frame: POSE.front, dir: 1 };
}

// What they say: the Muffle script (muffle-script.js: every line, who says it, where and when, in every language
// Tamkeen teaches). A language with none: the Muffles speak only their own forgotten words (the whole line in glyphs).
/** The script's lines by language and place, said by anyone there at any time: {ar: {market: [...]}} (as muffle-lines.js
 * kept them before the script, 2026-11-28). */
export const LINES = {};
for (const e of SCRIPT) {
  if (e.who !== "anyone" || e.when) continue;
  for (const lang of SCRIPT_LANGS) {
    const text = e[lang];
    if (typeof text !== "string" || (e.langs && !e.langs.includes(lang))) continue;
    ((LINES[lang] ||= {})[e.place] ||= []).push(text);
  }
}

/** How many letters the forgotten script has (glyphs.png, 7 x 9 each, 1 apart). */
export const GLYPH_COUNT = 12;

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h; };
const PUNCT = /^[\s.,!?¡¿،؛؟:;"'«»()…\-–—]+|[\s.,!?¡¿،؛؟:;"'«»()…\-–—]+$/g;

/** The letters of the forgotten script an unknown word shows as: 2 to 6 of them, by its length, the same every time. */
export function glyphsFor(word) {
  const w = String(word).replace(PUNCT, "");
  const n = Math.max(2, Math.min(6, Math.round([...w].length * 0.8)));
  let h = hash(w);
  const out = [];
  for (let i = 0; i < n; i++) { out.push(h % GLYPH_COUNT); h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; }
  return out;
}

// What may be written onto a word, so the word saved on its own is still found: Arabic's "و" (and), "ال" (the) and the
// like in front ("والسوق" is "سوق" saved); French, Italian and Catalan's l', d', qu'... in front ("l'eau" is "eau");
// Korean's particles behind ("사과는" is "사과").
const AR_FRONT = ["وال", "بال", "فال", "كال", "لل", "ال", "و", "ف", "ب", "ل"];
const ELIDED = /^(?:l|d|j|m|n|s|t|c|qu|lorsqu|puisqu|dell|dall|nell|sull|all|un)['’]/;
const KO_BACK = ["에서", "으로", "하고", "은", "는", "이", "가", "을", "를", "에", "의", "도", "로", "와", "과", "요"];
/** The forms a word in a line may be saved as: itself, and without what is written onto it. */
function formsOf(word, lang) {
  const k = wordKey(String(word).replace(PUNCT, ""), lang);
  const out = new Set([k]);
  if (lang === "ar") for (const p of AR_FRONT) if (k.startsWith(p) && k.length - p.length >= 2) out.add(k.slice(p.length));
  if (lang === "fr" || lang === "it" || lang === "ca") { const m = ELIDED.exec(k); if (m && k.length > m[0].length + 1) out.add(k.slice(m[0].length)); }
  if (lang === "ko") for (const p of KO_BACK) if (k.endsWith(p) && k.length - p.length >= 1) out.add(k.slice(0, -p.length));
  return [...out];
}

/** The keys of the words the owner knows (wordKey): their saved words (`vocab`: [{uid, text}]) that are remembered in
 * the flashcards (`learned`: a Set of uids) or well known from battles (`review`: game.review, box at least `mature`). */
export function knownKeys(vocab, learned, review, lang, mature = 4) {
  const out = new Set();
  for (const v of vocab || []) {
    const uid = String(v.uid || v.id);
    const r = review && review[uid];
    if ((learned && learned.has(uid)) || (Array.isArray(r) && r[0] >= mature)) out.add(wordKey(String(v.text || "").trim(), lang));
  }
  return out;
}

// Marks that open what comes next ("¿Qué es esto? ¡Enséñame!"): written right against the word after them, with a space before;
// French's guillemet with a space after it too; Japanese and Chinese brackets, which have no spaces.
const OPENS = /\s(\S+|\u00ab\s)$|([\u300c\u300e\uff08\u3010\u300a]+)$/;
/** Where word `i` of a line starts as it is written: at the marks that open it, if any. */
function startOf(line, ranges, i) {
  if (!i) return 0;
  const m = OPENS.exec(line.slice(ranges[i - 1][1], ranges[i][0]));
  return ranges[i][0] - (m ? (m[1] || m[2]).length : 0);
}

/** A line as the bubble shows it: [{text, known, glyphs}] word by word (`text` with the punctuation around it), and how
 * many of its words are known. Its words are found as the app's word popups find them (languages.wordRanges: at the
 * spaces, or for Japanese, Chinese and Thai by the word breaker). */
export function readLine(line, known, lang, seen = null) {
  line = String(line);
  const ranges = wordRanges(line, lang);
  const out = ranges.map(([from, to], i) => {
    const word = line.slice(from, to);
    const text = line.slice(startOf(line, ranges, i), i + 1 < ranges.length ? startOf(line, ranges, i + 1) : line.length).trim();
    const forms = formsOf(word, lang);
    const ok = forms.some((k) => known.has(k)) || !!(seen && seen.has(i)); // (or seen in a text: seen.seenOf, by index)
    return { text, known: ok, glyphs: ok ? null : glyphsFor(word), key: forms[0] }; // (key: how a woken word is kept, farmuses.wake)
  });
  return { words: out, known: out.filter((w) => w.known).length, total: out.length };
}

/** A line's words, as readLine cuts them (for seen.seenOf, whose indexes readLine's `seen` takes). */
export const lineWords = (line, lang) => wordRanges(String(line), lang).map(([from, to]) => String(line).slice(from, to));

/** The script's lines a Muffle may say now in this language: its place's (anyone's) and its own, that fit the moment
 * (`ctx`: muffle-script.js fits), in the script's order. With `ctx.voices` (prototype muffle_voices, WORLD-BIBLE 7.5)
 * only its own: every Muffle has its own character, and each shared line went to the one whose voice fits it. */
export function linesFor(folk, lang, ctx = {}) {
  const out = [];
  for (const e of SCRIPT) {
    if (e.place !== folk.place || (e.who !== "anyone" && e.who !== folk.id)) continue;
    if (ctx.voices && e.who === "anyone") continue; // (prototype muffle_voices: every line is one Muffle's own, in its voice)
    if (typeof e[lang] !== "string" || (e.langs && !e.langs.includes(lang)) || !fits(e.when, ctx)) continue;
    out.push(e[lang]);
  }
  return out;
}

/** A Muffle's next line for this language, or null when there are none in it yet. `n`: how many it has said; `ctx`:
 * the moment ({hour, season, festival, known}: muffle-script.js fits). Each Muffle starts from a different line. */
export function lineFor(folk, lang, n = 0, ctx = {}) {
  const lines = linesFor(folk, lang, ctx);
  if (!lines.length) return null;
  return lines[(hash(folk.id) + n) % lines.length];
}
