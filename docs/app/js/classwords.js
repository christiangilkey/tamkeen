// The words side of the Class tab's content in stages (prototype "class_start"; supabase/v24-dli-class-content.sql;
// the owner's answers to the Class decisions, 2026-12-03/04). No page and no other module's screen here:
// tests/js/classwords.test.mjs runs it without a browser.
//
//   Saved for later   Before review a student can't see a meaning, but can save a word (decision 1: a popup with only
//                     "Save"; 19 B: for audio and video, a blank box of the line being said). Saved words stay on the
//                     student's device (3 A; a guest's in their browser, 24 A), by item. At review they show in
//                     "Words you saved" with their meanings and "Add to vocab" (10, 36 B with "Add all").
//   Meanings          the teacher's meaning first, then the dictionary's (38 A); up to 3 shown, "More" for the rest (39 A).
//   Word folders      a classroom item of kind "words": its notes are the words with their meanings (12). No test
//                     stage: draft, then shared (review). A lesson can carry one as its glossary (item.glossary),
//                     shown always open above it (40 B). The teacher's battle folder is one of them (16 A).
//   New items         a dot on the Class tab for what opened since the student last looked (18 A).

import { noteKey } from "./classnotes.js";

export const SAVED_KEY = "tamkeenClassSaved";       // item id -> [saved words], on this device only
export const SEEN_KEY = "tamkeenClassSeen";         // item id -> the stage it was in when I last looked
export const SAVED_PER_ITEM = 300;
export const MEANINGS_SHOWN = 3;                    // 39 A
export const BATTLE_MIN_WORDS = 4;                  // a question needs four different meanings (rules.js pickQuestion)

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const line = (v, max) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const whole = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);

/** One saved word, made safe. Two kinds: a word tapped in text ({ w, s }), or a blank box of a line of audio or video
 *  ({ line, word, t }: which line, which word in it, when; the word itself only comes at review). */
export function cleanSaved(x) {
  if (!x || typeof x !== "object") return null;
  const at = typeof x.t === "number" && Number.isFinite(x.t) && x.t >= 0 && x.t <= 86400 ? Math.round(x.t * 10) / 10 : 0;
  if (x.line != null || x.word != null) {
    const l = whole(x.line, 0, 2999), w = whole(x.word, 0, 199);
    return l === null || w === null ? null : { line: l, word: w, t: at };
  }
  const w = line(x.w, 80);
  return noteKey(w) ? { w, s: line(x.s, 400) } : null;
}
const sameSaved = (a, b) => (a.w != null ? b.w != null && noteKey(a.w) === noteKey(b.w) : a.line === b.line && a.word === b.word);

/** Everything saved on this device: { item id: [saved] }. */
export function cleanSavedMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, list] of Object.entries(raw).slice(-300)) {
    if (!ID.test(id) || !Array.isArray(list)) continue;
    const kept = [];
    for (const x of list) { const c = cleanSaved(x); if (c && !kept.some((k) => sameSaved(k, c))) kept.push(c); }
    if (kept.length) out[id] = kept.slice(0, SAVED_PER_ITEM);
  }
  return out;
}
/** The map with one more saved word (once each). */
export function addSaved(map, item, x) {
  const c = cleanSaved(x);
  const next = cleanSavedMap(map);
  if (!c || !ID.test(String(item))) return next;
  const list = next[item] || [];
  if (!list.some((k) => sameSaved(k, c)) && list.length < SAVED_PER_ITEM) next[item] = [...list, c];
  return next;
}
/** The map without one saved word. */
export function dropSaved(map, item, x) {
  const c = cleanSaved(x);
  const next = cleanSavedMap(map);
  if (!c || !next[item]) return next;
  next[item] = next[item].filter((k) => !sameSaved(k, c));
  if (!next[item].length) delete next[item];
  return next;
}
export const isSaved = (map, item, x) => { const c = cleanSaved(x); return !!c && (cleanSavedMap(map)[item] || []).some((k) => sameSaved(k, c)); };

/** Which line is being said at `t` seconds (an index into the shape), or -1 between lines. A line stays a moment
 *  after it ends, so the boxes don't vanish before a student can tap one. */
export function lineAt(shape, t, linger = 1.5) {
  let found = -1;
  for (let i = 0; i < (shape || []).length; i++) {
    const s = shape[i];
    if (s.s <= t && t <= s.e + linger) found = i;
    if (s.s > t) break;
  }
  return found;
}

/** A transcript's shape, as the teacher's app sends it (v24 dli_room_shape): per line its start, end and number of
 *  words, never the words. `segments`: [{ start, end, text, words: [[s, e, text]] }] (sharetext.js). */
export function shapeOf(segments) {
  return (Array.isArray(segments) ? segments : []).slice(0, 3000).map((s) => {
    const n = Array.isArray(s.words) && s.words.length ? s.words.length : String(s.text || "").trim().split(/\s+/).filter(Boolean).length;
    const sec = (v) => Math.round(Math.max(0, Math.min(86400, Number(v) || 0)) * 100) / 100;
    const st = sec(s.start);
    return { s: st, e: Math.max(st, sec(s.end)), n: Math.min(200, n) };
  });
}

/** The words of a line of a transcript, as a student taps them: the timed words when there are, else the text's. */
export function lineWords(seg) {
  if (!seg) return [];
  if (Array.isArray(seg.words) && seg.words.length) return seg.words.map((w) => String(w[2] || ""));
  return String(seg.text || "").trim().split(/\s+/).filter(Boolean);
}

/** At review: what was saved, as words with the sentence each came from, once each, in the order saved. A blank
 *  box is looked up in the transcript the teacher opened (`segments`); one that can't be found (the teacher changed
 *  the lines) is left out. */
export function savedWords(list, segments = []) {
  const out = [];
  const seen = new Set();
  for (const x of Array.isArray(list) ? list : []) {
    let w = "", s = "";
    if (x.w != null) { w = x.w; s = x.s || ""; } else {
      const seg = segments[x.line];
      w = lineWords(seg)[x.word] || "";
      s = seg ? String(seg.text || "").trim() : "";
    }
    w = line(w.replace(/^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu, ""), 80);
    const key = noteKey(w);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ w, s: line(s, 400) });
  }
  return out;
}

/** A word's meanings, for "Words you saved" and the glossary: the teacher's first (from the item's notes, or the
 *  word folder), then the dictionary's (`dict`: meanings.js's answer, { meaning, other_meanings }), each once.
 *  { shown: up to 3, more: the rest, teacher: whether the first is the teacher's }. */
export function meaningsOf(word, notes = [], dict = null) {
  const key = noteKey(word);
  const mine = (Array.isArray(notes) ? notes : []).find((n) => noteKey(n.w) === key);
  const all = [];
  const add = (m) => {
    const v = line(m, 300);
    if (v && !all.some((x) => x.toLowerCase() === v.toLowerCase())) all.push(v);
  };
  if (mine && mine.meaning) add(mine.meaning);
  if (dict && typeof dict === "object") {
    add(dict.meaning);
    for (const m of Array.isArray(dict.other_meanings) ? dict.other_meanings : []) add(typeof m === "string" ? m : m && (m.meaning || m.text));
  }
  return { shown: all.slice(0, MEANINGS_SHOWN), more: all.slice(MEANINGS_SHOWN), teacher: !!(mine && mine.meaning) };
}

/** A word folder's words (a "words" item's notes): [{ w, meaning }], each once, in the teacher's order. */
export function folderWords(notes) {
  const out = [];
  const seen = new Set();
  for (const n of Array.isArray(notes) ? notes : []) {
    const w = line(n && n.w, 80);
    const key = noteKey(w);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ w, meaning: line(n.meaning, 300) });
  }
  return out.slice(0, 300);
}
/** A word folder as it is sent (v17 notes): every word important (they are the glossary), with its meaning. */
export function folderNotes(words) {
  return folderWords(words).map((x) => ({ w: x.w, important: true, meaning: x.meaning, note: "", s: "" }));
}

/** The class battle's question words, from the battle folder (16 A): only words with a meaning, as the battle's
 *  "challenge" words (never added to the student's cards; rules.js isChallengeWord). Empty when there are fewer than
 *  four different meanings, too few for a question. */
export function battleWords(notes) {
  const words = folderWords(notes).filter((x) => x.meaning)
    .map((x) => ({ uid: `challenge:${x.w}`, text: x.w, meaning: x.meaning, sentence: "" }));
  return new Set(words.map((x) => x.meaning.toLowerCase())).size >= BATTLE_MIN_WORDS ? words : [];
}

/** The glossary attached to an item (40 B): the word folder it names, when the student can see it (shared). */
export function glossaryOf(item, items) {
  const id = item && item.item && item.item.glossary;
  if (!id) return null;
  const g = (items || []).find((x) => x.id === id && x.item.kind === "words" && x.stage === "review");
  return g || null;
}

/** Classroom items a student hasn't looked at in the stage they are in now (the dot, 18 A). `seen`: { id: stage }. */
export function unseen(items, seen) {
  const s = seen && typeof seen === "object" ? seen : {};
  return (items || []).filter((x) => x.stage !== "draft" && s[x.id] !== x.stage);
}
/** The seen map after looking at these items, kept small. */
export function markSeen(seen, items) {
  const next = { ...(seen && typeof seen === "object" ? seen : {}) };
  for (const x of items || []) if (x.stage !== "draft") next[x.id] = x.stage;
  return Object.fromEntries(Object.entries(next).filter(([k, v]) => ID.test(k) && typeof v === "string").slice(-600));
}

// ---------- class battles (4 A, 16 A, 17 A, 27-28 A, 32 A, 33 B) ----------
// Who is in the class's battle room comes from Realtime presence on the channel `class-<class id>`: each open room
// tracks { key, name, guest, growth, cards }. Anything can arrive there, so it is checked before it is shown or used.
export const STARTERS = ["chick", "axolotl", "fawn", "firefly", "pebble", "winged_fox"]; // each element's first (32 A)
export const GUEST_PICKS = 3;                                                          // 33 B
export const PICKS_KEY = "tamkeenClassPicks";
const KEY = /^[0-9a-f-]{36}$/;

/** One player in the battle room, made safe; null when it isn't one. */
export function cleanPlayer(p) {
  if (!p || typeof p !== "object" || !KEY.test(String(p.key || ""))) return null;
  const name = line(p.name, 40);
  if (!name) return null;
  const g = Number(p.growth);
  const c = Number(p.cards);
  return { key: p.key, name, guest: p.guest === true, growth: Number.isFinite(g) ? Math.max(0.04, Math.min(1, g)) : 0.3,
    cards: Number.isFinite(c) ? Math.max(0, Math.min(100000, Math.round(c))) : 0 };
}
/** The others in the room, from a Realtime presenceState(): each tab once, me left out, by name. */
export function roomPlayers(presence, myKey) {
  const seen = new Map();
  for (const list of Object.values(presence && typeof presence === "object" ? presence : {})) {
    for (const p of Array.isArray(list) ? list : []) {
      const c = cleanPlayer(p);
      if (c && c.key !== myKey && !seen.has(c.key)) seen.set(c.key, c);
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 80);
}
/** A battle's arena seed from its match id: the same on both devices. */
export function seedOf(matchId) {
  let h = 2166136261;
  for (const ch of String(matchId || "")) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** How grown a team is, on average (for matching a guest's creatures to the team they fight, 28 A). */
export function teamGrowth(team) {
  const list = (Array.isArray(team) ? team : []).map((g) => Number(g && g.growth)).filter((n) => Number.isFinite(n));
  return list.length ? Math.max(0.04, Math.min(1, list.reduce((a, b) => a + b, 0) / list.length)) : 0.3;
}
/** A guest's picks: three different starters, in the order picked; a missing one is filled from the list. */
export function cleanPicks(v) {
  const out = [...new Set((Array.isArray(v) ? v : []).filter((x) => STARTERS.includes(x)))].slice(0, GUEST_PICKS);
  for (const s of STARTERS) if (out.length < GUEST_PICKS && !out.includes(s)) out.push(s);
  return out;
}
/** A challenge message on the room's channel, made safe: { t: "ask" | "yes" | "no" | "off", from, to, match, name }. */
export function cleanCall(m) {
  if (!m || typeof m !== "object" || !["ask", "yes", "no", "off"].includes(m.t)) return null;
  if (![m.from, m.to, m.match].every((x) => KEY.test(String(x || "")))) return null;
  return { t: m.t, from: m.from, to: m.to, match: m.match, name: line(m.name, 40) };
}

// ---------- a teacher's own recording, shared through their Google Drive (44 A via Drive, 45 A, 46 A) ----------
// app/classmedia.py and mobile/src/js/classmedia.js do the sharing; the class item keeps only the copy's Drive id
// (`drive`) and its type (`mime`). Students are never shown a Drive link.
export const CLASS_MEDIA_FOLDER = "Tamkeen class files";
/** A Drive file id as Google makes them, or false. */
export const driveFileIdOk = (v) => /^[A-Za-z0-9_-]{10,200}$/.test(String(v ?? ""));
/** The copy's name in the teacher's Drive: the item's title (what the teacher sees there) and its kind. */
export function classMediaName(title, ext) {
  const base = String(title ?? "").replace(/[\x5c/:*?"<>|\u0000-\u001f]+/g, " ").split(/\s+/).join(" ").trim().slice(0, 120).trim() || "Tamkeen recording";
  return base + (/^\.[A-Za-z0-9]{1,5}$/.test(String(ext || "")) ? String(ext).toLowerCase() : "");
}
/** One of my own audio or video files from my library (an episode of "My videos" or "My audio"): what is shared
 *  through Drive when a teacher adds it to a class. */
export const ownRecording = (ep) => !!ep && ["local:videos", "local:audio"].includes(ep.feed_url) && /^(audio|video)\//.test(String(ep.audio_type || ""));
/** The type of a shared recording, as kept on its class item ("" when it isn't one). */
export const recordingMime = (v) => (/^(audio|video)\/[A-Za-z0-9.+-]{1,60}$/.test(String(v ?? "")) ? String(v) : "");
/** A shared recording (47 A) is kind "recording" on its class item: played from the teacher's Drive in Tamkeen's
 *  own player. Taken into my library it goes as its words (kind "text"), as before. */
export function asWords(item) {
  if (!item || item.kind !== "recording") return item;
  const { drive: _drive, mime: _mime, ...rest } = item;
  return { ...rest, kind: "text" };
}
/** The icon of a classroom item: a recording's by its type. */
export const recordingIcon = (item) => (item && item.kind === "recording" ? (/^video\//.test(String(item.mime || "")) ? "video" : "podcast") : "");
