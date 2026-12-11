// Adventure mode, the run's rules (prototype "adventure"; the plan: game/ADVENTURE-PLAN.md). No screen code: numbers,
// costs, the items and how they stack, the fog clock, and the Item book kept in the game save. advbattle.js plays an
// area with these; adventure-ui.js shows it.
//
// The reward rules hold here (the owner's, and the plan's section 13): items belong to the run and are gone when it
// ends (only the Item book remembers them); nothing bought with money; real flashcards count when they are answered,
// right or wrong, never only "Remembered"; an answer given in under a second doesn't count (as card rolls); and cards
// never pay coins here (they pay what they always pay in the reviewer: glow, XP, rolls).

// ---------- the numbers ----------
export const WAYSTONE_CARDS = 5;        // real cards that wake a Waystone (the owner's pick)
export const SATCHEL_CARDS = 1;         // and a satchel (the owner, 2026-12-10: chests ask for cards too)
export const SATCHEL_LETTERS = 25;      // a satchel's letters at the start of a run; times fog^1.25 later
export const FAST_MS = 1000;            // an answer quicker than this doesn't count (loot.js FAST_MS_BY.cards)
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
// Phase 1: the 16 Commons (the plan, 5.3). `stack`: "add" (each copy adds the same), "less" (each copy adds less and
// never reaches 100%: 1 − 1 / (1 + k × copies)) or "mult" (each copy multiplies). `n` is the number per copy (or k).
// Every number is a starting point for the simulation (tools/game_sim/adventure-sim.mjs).
export const TIERS = { common: { name: "Common", colour: "#c7dcd0" } };
export const ITEMS = [
  { id: "pebble_charm", tier: "common", name: "Pebble charm", stack: "add", n: 0.06, text: "+6% attack", per: "+6% attack a copy" },
  { id: "thick_hide", tier: "common", name: "Thick hide", stack: "add", n: 0.08, text: "+8% health", per: "+8% health a copy" },
  { id: "quick_sandals", tier: "common", name: "Quick sandals", stack: "add", n: 0.07, text: "+7% walking speed", per: "+7% a copy" },
  { id: "lucky_feather", tier: "common", name: "Lucky feather", stack: "less", n: 0.11, text: "A chance to dodge a foe's attack", per: "less each copy, never every time" },
  { id: "whetstone", tier: "common", name: "Whetstone", stack: "less", n: 0.11, text: "Held (heavy) moves fill faster", per: "less each copy" },
  { id: "cooling_leaf", tier: "common", name: "Cooling leaf", stack: "mult", n: 0.94, text: "Moves are ready again sooner", per: "cooldowns × 0.94 a copy" },
  { id: "tinder_pouch", tier: "common", name: "Tinder pouch", stack: "add", n: 0.08, text: "8% chance a hit sets the foe burning", per: "+8% a copy" },
  { id: "tide_shell", tier: "common", name: "Tide shell", stack: "add", n: 0.1, text: "A creature stepping in gets a shield", per: "+10% of its health a copy" },
  { id: "moth_jar", tier: "common", name: "Moth jar", stack: "add", n: 0.01, text: "Picking up letters heals 1%", per: "+1% a copy" },
  { id: "muffle_scarf", tier: "common", name: "Muffle scarf", stack: "less", n: 0.18, text: "The first hit after 6 s untouched does less", per: "less each copy" },
  { id: "root_boots", tier: "common", name: "Root boots", stack: "add", n: 0.1, text: "Standing still for 1 s: +10% defence", per: "+10% a copy" },
  { id: "hint_pouch", tier: "common", name: "Hint pouch", stack: "add", n: 0.25, text: "Hint cards turn up more often", per: "+25% a copy" },
  { id: "ink_drop", tier: "common", name: "Ink drop", stack: "add", n: 0.05, text: "Foes you hit take +5% from you", per: "+5% a copy" },
  { id: "trail_map", tier: "common", name: "Trail map", stack: "add", n: 1, text: "The map shows satchels and the Waystone", per: "and the foes, from 2 copies" },
  { id: "kettle", tier: "common", name: "Kettle", stack: "add", n: 0.08, text: "Heal 8% after each foe you beat", per: "+8% a copy" },
  { id: "bright_button", tier: "common", name: "Bright button", stack: "less", n: 0.05, text: "Beaten foes sometimes drop an item", per: "less each copy" },
];
export const itemById = (id) => ITEMS.find((i) => i.id === id) || null;
export const ITEM_IDS = ITEMS.map((i) => i.id);

/** What `copies` of an item add up to, by its stacking rule (0 for none). */
export function stacked(item, copies) {
  const k = Math.max(0, Math.floor(Number(copies) || 0));
  if (!item || !k) return item && item.stack === "mult" ? 1 : 0;
  if (item.stack === "add") return item.n * k;
  if (item.stack === "less") return 1 - 1 / (1 + item.n * k);
  if (item.stack === "mult") return item.n ** k;
  return 0;
}
/** The value of item `id` in `items` ({id: copies}). */
export const amount = (items, id) => stacked(itemById(id), items && items[id]);

/** A satchel's item (phase 1: the Commons only, all equally likely; Uncommons come with phase 2's big chests). */
export function rollItem(rand = Math.random) {
  const pool = ITEMS.filter((i) => i.tier === "common");
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))].id;
}

// ---------- real flashcards ----------
/**
 * A seal of real cards (a Waystone's 5, a satchel's 1): it fills on answers, right or wrong (never only on
 * "Remembered": the cards are self-graded, and paying for "Remembered" would teach players to lie), and an answer
 * given under FAST_MS after the last one (or after the cards opened) doesn't count. A practice answer (nothing due:
 * `again`) counts too: it is still study, and it never moves a schedule.
 */
export function newSeal(need, now = Date.now()) {
  return { need: Math.max(1, Math.floor(need)), got: 0, last: now, fast: 0 };
}
/** One answer told (review.js onAnswer's payload); returns true when the seal is full. A taken-back answer (`redo`) is
 * counted once, as the first time. */
export function sealAnswer(seal, answer, now = Date.now()) {
  if (!seal || seal.got >= seal.need) return !!seal;
  const quick = now - seal.last < FAST_MS;
  seal.last = now;
  if (answer && answer.redo) return seal.got >= seal.need;
  if (quick) { seal.fast++; return false; }
  seal.got++;
  return seal.got >= seal.need;
}

// ---------- the save: the Item book ----------
/** The Item book and the records (the game save's `adventure`): what has been found and met, never a ranking of
 * creatures (the owner's rule: no pet rankings). A run in the middle of an area is not saved (the plan, 10). */
export function newBook() {
  return { items: {}, foes: {}, runs: 0, wins: 0, best: 0, at: 0 };
}
const count = (v) => Math.max(0, Math.min(1e6, Math.floor(Number(v) || 0)));
export function cleanAdventure(v) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const book = newBook();
  const list = (src, ok) => { const out = {}; if (src && typeof src === "object") for (const [k, n] of Object.entries(src)) if (ok(k)) out[k] = count(n); return out; };
  book.items = list(o.items, (k) => ITEM_IDS.includes(k));
  book.foes = list(o.foes, (k) => /^[a-z_]{2,24}$/.test(k));
  book.runs = count(o.runs);
  book.wins = count(o.wins);
  book.best = count(o.best);
  book.at = Number.isFinite(Number(o.at)) ? Math.max(0, Number(o.at)) : 0;
  return book;
}
/** A finished run into the Item book: items seen, foes met, the run counted (and won). Returns the book. */
export function recordRun(state, run, now = Date.now()) {
  const book = cleanAdventure(state.adventure);
  for (const [id, n] of Object.entries(run.items || {})) if (ITEM_IDS.includes(id)) book.items[id] = (book.items[id] || 0) + count(n);
  for (const [id, n] of Object.entries(run.beaten || {})) book.foes[id] = (book.foes[id] || 0) + count(n);
  book.runs++;
  if (run.won) book.wins++;
  book.best = Math.max(book.best, count(run.areas));
  book.at = now / 1000;
  state.adventure = book;
  return book;
}
/** Two devices' books joined (merge.js): the most of each count, so nothing found on either is lost. */
export function joinBooks(a, b) {
  const x = cleanAdventure(a), y = cleanAdventure(b);
  const most = (p, q) => { const out = { ...p }; for (const [k, n] of Object.entries(q)) out[k] = Math.max(out[k] || 0, n); return out; };
  return { items: most(x.items, y.items), foes: most(x.foes, y.foes), runs: Math.max(x.runs, y.runs), wins: Math.max(x.wins, y.wins),
           best: Math.max(x.best, y.best), at: Math.max(x.at, y.at) };
}
