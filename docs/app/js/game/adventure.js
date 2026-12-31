// Adventure mode, the run's rules (prototype "adventure"; the plan: game/ADVENTURE-PLAN.md). No screen code: numbers,
// costs, the items and how they stack, the fog clock, and the Item book kept in the game save. advbattle.js plays an
// area with these; adventure-ui.js shows it.
//
// The reward rules hold here (the owner's, and the plan's section 13): items belong to the run and are gone when it
// ends (only the Item book remembers them); nothing bought with money; real flashcards count when they are answered,
// right or wrong, never only "Remembered", and however quickly; and cards
// never pay coins here (they pay what they always pay in the reviewer: glow, XP, rolls).

// ---------- the numbers ----------
export const WAYSTONE_CARDS = 5;        // real cards that open a boss fight (Chris, 2026-12-29: "The one to open up the boss makes sense to be more, but like maybe let's make it like 5"; was 10)
export const FIND_CARDS = 1;            // and everything one finds: chests, shrines, doors, Muffles, the stall (Chris, 2026-12-29: "Everything else should take one"; "you'll find things, and instead of being rewarded by it, you're hit with the check")
export const SATCHEL_CARDS = FIND_CARDS; // (a chest was 10, 13 with the finishing moves)
export const SATCHEL_LETTERS = 5;       // a satchel's letters at the start of a run; times fog^1.25 later (owner, decision 14 C, 2026-12-12: was 25)
/** Numbers a simulation may change for a test (A.TUNE.foeLetters = 1: the old letters). foeLetters: a beaten foe's
 * letters, times this (the owner's pick 9 A, 2026-12-12: half; runs ended with too many letters to spare). */
export const TUNE = { foeLetters: 0.5 };
export const LEVELS = { breeze: 1, rain: 2, storm: 3 }; // RoR2's Drizzle, Rainstorm, Monsoon
export const FOG_LABELS = ["Mist", "Haze", "Fog", "Thick fog", "Murk", "Deep fog", "The Forgetting"];

/** The difficulty number (RoR2's coefficient): (1 + minutes × 0.05 × level) × 1.15^areas cleared. Minutes count only
 * while you walk or fight. */
export const fogOf = (minutes, level = 1, cleared = 0) => (1 + Math.max(0, minutes) * 0.05 * level) * 1.15 ** Math.max(0, cleared);
/** A foe's strength at fog `fog`: health and attack × (1 + 0.3 × (fog − 1)). */
export const foeScale = (fog) => 1 + 0.3 * Math.max(0, fog - 1);
/** The level shown on a foe: 1 + (fog − 1) / 0.33. */
export const foeLevel = (fog) => Math.max(1, Math.floor(1 + Math.max(0, fog - 1) / 0.33));
/** The label across the top: one step every 0.33 of fog, after RoR2's "Easy … HAHAHAHA". */
export const fogLabel = (fog) => FOG_LABELS[Math.min(FOG_LABELS.length - 1, Math.floor(Math.max(0, fog - 1) / 0.33))];
/** A satchel's price in letters: 25 × fog^1.25, rounded. */
export const satchelCost = (fog) => Math.round(SATCHEL_LETTERS * Math.max(1, fog) ** 1.25);
/** The letters a beaten foe drops: its own number, a little more as the fog thickens (so prices keep up). */
export const lettersFor = (base, fog) => Math.max(1, Math.round(base * Math.max(1, fog) ** 1.15));

// ---------- items ----------
// The items live in advitems.js (the items team's file, with the hooks the engine calls); kept here by name so nothing
// that used them from adventure.js breaks.
export { TIERS, ITEMS, itemById, ITEM_IDS, stacked, amount, rollItem } from "./advitems.js";
import { ITEM_IDS, RELIC_IDS } from "./advitems.js";
import { AREAS, AREA_IDS } from "./advareas.js";
import { cleanCrew } from "./advcrew.js";

// ---------- real flashcards ----------
/**
 * A seal of real cards (a Waystone's 5, a satchel's 1): it fills on answers, right or wrong (never only on
 * "Remembered": the cards are self-graded, and paying for "Remembered" would teach players to lie). Every
 * answer counts, however quick (Chris, 2026-12-29). A practice answer (nothing due:
 * `again`) counts too: it is still study, and it never moves a schedule.
 */
export function newSeal(need, now = Date.now()) {
  return { need: Math.max(1, Math.floor(need)), got: 0, last: now };
}
/** One answer told (review.js onAnswer's payload); returns true when the seal is full. A taken-back answer (`redo`) is
 * counted once, as the first time. */
export function sealAnswer(seal, answer, now = Date.now()) {
  if (!seal || seal.got >= seal.need) return !!seal;
  seal.last = now;
  if (answer && answer.redo) return seal.got >= seal.need;
  seal.got++;
  return seal.got >= seal.need;
}

// ---------- the save: the Item book ----------
// The Item book lives in advbook.js (the items team's file, game save `adventure`); kept here by name.
import { cleanUps } from "./advmoveup.js";
import { cleanWords } from "./advending.js"; // (prototype last_ending)
export { newBook, cleanBook as cleanAdventure, recordRun, joinBooks } from "./advbook.js";
const count = (v) => Math.max(0, Math.min(1e6, Math.floor(Number(v) || 0)));

// ---------- the run across areas (phase 2) ----------
// A run: camp -> area -> Waystone and its guardian -> "Change words" -> two doors -> the next area ... -> the
// Archive (the plan, 3). The run is saved at every Waystone (game save `advRun`, a few hundred bytes; the plan, 10): an
// area left in the middle goes back to the last Waystone. The fog clock (`minutes`) and the areas cleared carry on, so
// the fog keeps thickening across the run, as in Risk of Rain 2.
export { RUN_STAGES, stageOf } from "./advareas.js"; // (how long a run is, and where it is)
export const HEAL_BETWEEN = 0.25, HEAL_ALONE = 0.6;        // at a Waystone each creature gets back this share of its health (fainted ones stand at it)

/** A new run, its first area `first` (advareas.js firstArea). */
export function newRun({ seed = (Math.random() * 2 ** 32) >>> 0, level = 1, first = "willow", now = Date.now() } = {}) {
  return { v: 1, seed: seed >>> 0, level: Math.max(1, Math.min(3, Math.floor(level) || 1)), area: first, seen: [first], cleared: 0, minutes: 0,
           letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0, sealedShown: false, stage: "area", won: false, at: now / 1000 };
}
/** This area's seed: the run's, moved on by the areas done (the same run plays the same maps on any device). */
export const areaSeed = (run) => (Math.imul((run.seed >>> 0) ^ 0x9e3779b9, run.cleared + 1 + 7 * run.seen.length) >>> 0);
/** What the area just played gave the run (advbattle result): letters, items, relic, cards, foes, the clock, health. */
export function areaDone(run, r, now = Date.now()) {
  const before = Number(run.minutes) || 0;
  Object.assign(run, { letters: count(r.letters), items: { ...(r.items || {}) }, relic: r.relic || null, cards: count(r.cards), beaten: { ...(r.beaten || {}) },
                       minutes: Math.max(0, Number(r.minutes) || 0), at: now / 1000, ...(r.ups ? { ups: { ...r.ups } } : {}), portal: r.portal || null }); // (portal: a fog portal woken in it, advsecrets)
  if (r.crew) { run.crew = cleanCrew(r.crew); run.crewHome = cleanCrew(r.crewHome, 20); } // (prototype adv_crew: the Muffles walking with it, and those gone home)
  run.fights = count(run.fights) + count(r.fightCards); // (the flashcards answered in fights, over the whole run: the clear screen says them)
  if (r.words) { // (prototype last_ending: the words answered so far, and the areas walked, to be shown at the run's end)
    run.words = cleanWords(r.words);
    run.walked = cleanWalked([...(run.walked || []), { a: run.area, s: areaSeed(run), m: Math.max(0, (Number(r.minutes) || 0) - before), b: r.won ? 1 : 0 }]);
  }
  delete run.mid; // (this area is behind it: prototype adv_resume)
  if (!r.won) { run.stage = "over"; run.won = false; return run; }
  run.cleared++;
  const rest = (r.hp || []).length === 1 && (run.cleared || 0) <= 2 ? HEAL_ALONE : HEAL_BETWEEN; // (a creature all alone has nobody to stand in for it: it rests better after the first two areas)
  run.hp = (r.hp || []).map((x) => Math.min(1, Math.max(rest, (Number(x) || 0) + rest)));
  const tier = (AREAS[run.area] || {}).tier;
  if (run.area === "archive" || tier === 5) { run.stage = "over"; run.won = true; return run; }
  delete run.fogged;
  run.stage = "doors";
  return run;
}
/** (prototype road_fork) A fork's roads as saved: {doors: [{area, fogged?, portal?}], sealed: {area, cards} or null}; null when it isn't one. */
export function cleanChoice(v) {
  if (!v || typeof v !== "object" || !Array.isArray(v.doors)) return null;
  const doors = v.doors.slice(0, 3).filter((d) => d && Object.hasOwn(AREAS, d.area)).map((d) => ({ area: d.area, ...(d.fogged === true ? { fogged: true } : {}), ...(d.portal === true ? { portal: true } : {}) }));
  const s = v.sealed, sealed = s && Object.hasOwn(AREAS, s.area) ? { area: s.area, cards: Math.max(1, Math.min(9, Math.round(Number(s.cards)) || 1)) } : null;
  return doors.length || sealed ? { doors, sealed } : null;
}
/** Through a door into `area` (a hidden place keeps the tier: it isn't counted as an area). */
export function enterArea(run, area, { sealed = false, fogged = false } = {}) {
  if (!AREAS[area]) return run;
  delete run.fogged; delete run.choice; if (fogged) run.fogged = true; // (prototype road_fork: the road under fog keeps its word, a harder guardian and one more big chest)
  run.area = area;
  if (!run.seen.includes(area)) run.seen.push(area);
  if (sealed) run.sealedShown = true;
  run.stage = "area";
  return run;
}
/** The run's current tier (advareas doorsFor reads `tier` for a hidden place). */
export const runTier = (run) => { const a = AREAS[run.area]; return a && a.tier ? a.tier : run.tier || 1; };
/** No door left after this one: the short run is done when tier 3 is cleared and the Archive isn't open. */
export const runOver = (run) => run.stage === "over";

/** (prototype last_ending) The areas a run walked: {a: area, s: its map's seed, m: minutes there, b: 1 once its boss was beaten}, checked. */
export const cleanWalked = (l) => (Array.isArray(l) ? l.filter((w) => w && Object.hasOwn(AREAS, w.a)).slice(-12).map((w) => ({ a: w.a, s: Number(w.s) >>> 0, m: Math.round(Math.max(0, Math.min(600, Number(w.m) || 0)) * 10) / 10, b: w.b ? 1 : 0 })) : []);

/** A saved run, checked (from the save, or another device): anything unknown is dropped; null if it isn't one. */
export function cleanRun(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || v.v !== 1 || !AREAS[v.area]) return null;
  const items = {};
  if (v.items && typeof v.items === "object") for (const [k, n] of Object.entries(v.items)) if (ITEM_IDS.includes(k) && count(n) > 0) items[k] = Math.min(99, count(n));
  const beaten = {};
  if (v.beaten && typeof v.beaten === "object") for (const [k, n] of Object.entries(v.beaten)) if (/^[a-z_]{2,24}$/.test(k)) beaten[k] = count(n);
  const crew = cleanCrew(v.crew), crewHome = cleanCrew(v.crewHome, 20);
  const seen = Array.isArray(v.seen) ? v.seen.filter((x) => AREA_IDS.includes(x)).slice(0, 20) : [];
  const ups = cleanUps(v.ups); // (prototype adv_move_ups: which attack each upgrade sits on; no field until there is one)
  return {
    ...(Object.keys(ups).length ? { ups } : {}),
    v: 1, seed: (Number(v.seed) >>> 0) || 1, level: Math.max(1, Math.min(3, Math.floor(Number(v.level)) || 1)), area: v.area, seen: seen.length ? seen : [v.area],
    cleared: Math.min(20, count(v.cleared)), minutes: Math.max(0, Math.min(600, Number(v.minutes) || 0)), letters: Math.min(1e6, count(v.letters)), items,
    relic: RELIC_IDS.includes(v.relic) ? v.relic : null, cards: count(v.cards), beaten,
    hp: Array.isArray(v.hp) ? v.hp.slice(0, 6).map((x) => Math.max(0, Math.min(1, Number(x) || 0))) : [],
    loop: Math.min(9, count(v.loop)), sealedShown: !!v.sealedShown, stage: ["area", "doors", "over"].includes(v.stage) ? v.stage : "doors",
    ...(v.stage === "doors" && cleanChoice(v.choice) ? { choice: cleanChoice(v.choice) } : {}), // (prototype road_fork: the roads this fork has, the same ones when one comes back to it)
    ...(v.fogged === true && v.stage === "area" ? { fogged: true } : {}), // (prototype road_fork)
    won: !!v.won, at: Number.isFinite(Number(v.at)) ? Math.max(0, Number(v.at)) : 0,
    ...(Array.isArray(v.words) && v.words.length ? { words: cleanWords(v.words) } : {}), ...(Array.isArray(v.walked) && v.walked.length ? { walked: cleanWalked(v.walked) } : {}), // (prototype last_ending)
    ...(crew.length ? { crew } : {}), ...(crewHome.length ? { crewHome } : {}), // (prototype adv_crew)
    ...(count(v.fights) ? { fights: count(v.fights) } : {}),
    portal: AREAS[v.portal] && AREAS[v.portal].hidden ? v.portal : null, // (a fog portal woken in the last area: a hidden place's id)
    ...(v.stage === "area" && cleanMid(v.mid) ? { mid: v.mid } : {}), // (prototype adv_resume: left in the middle of that area, advresume.js)
  };
}
/** (prototype adv_resume) The area a run was left in the middle of, as advresume.js writes it: checked for its shape only
 * (its contents are tried when it is put back). One of a later version is kept as it is, so an older app never throws away
 * what it can't read. `MID_MOST`: letters; a longer one is no save of ours. */
export const MID_MOST = 40000;
export function cleanMid(v) {
  return v && typeof v === "object" && !Array.isArray(v) && Number(v.f) >= 1 && typeof v.s === "string" && v.s.length <= MID_MOST ? v : null;
}
/** What's left in the save when a run ends: a mark with the time, so an older copy's saved run loses to it (merge.js). */
export const endedRun = (now = Date.now(), first = null) => ({ v: 1, over: true, at: now / 1000, ...(first ? { first } : {}) }); // (`first`, prototype adv_starts: the area that run started in, so the next one starts elsewhere; advstarts.js lastStart)
/** Two devices' saved runs: the newer one (a run isn't merged; the plan, 10). */
export function joinRuns(a, b) { // (as merge.js: the newer of the two, an ended run's mark included; null when that is an ended run)
  const ok = (v) => v && typeof v === "object" && !Array.isArray(v) && v.v === 1;
  const at = (v) => (Number.isFinite(Number(v.at)) ? Number(v.at) : 0);
  const w = !ok(a) ? (ok(b) ? b : null) : !ok(b) ? a : at(b) > at(a) ? b : a;
  return w ? cleanRun(w) : null;
}
