// Keepsake chests (prototype "daily_stamps"): one thing to own in each, of a rarity drawn at odds published in the game.
// Pure: no screen code (stamps-ui.js shows the opening).
//
// The owner's picks (2026-11-29): six rarities (rarity.js); no duplicates until every piece of that rarity is owned, then
// spools (decision 5 A); spools buy any chest piece at the spool shelf. Chests come from the daily stamps (stamps.js names
// them) and never from money: nothing sells a chest, a spool or better odds, and nothing in a chest helps in a battle.
//
// Saved: state.chests = {opened: {<chest name>: {t, r, i, s}}} (when it was opened, its rarity, the thing it gave or "",
// the spools it gave), and state.spoolsSpent (a number, kept per device in merge.js's tally like coins). Spools are
// worked out (everything the opened chests gave, minus what was spent), so two devices never count one chest twice:
// opened chests join by name (merge.js), and a chest already opened can't be opened again.
//
// Each chest's roll is fixed by its name and the player (chestRand): a chest opened on two devices before they synced
// gives the same thing on both, so joining them gives one piece, not two (the release check, 2026-11-30).

import { DECOR, ITEMS, itemById } from "./data.js";
import { COTTAGE_THINGS, EPIC, LEGENDARY, MYTHIC, RARITIES, itemTier } from "./rarity.js";
import { placeDecor } from "./rules.js";
import { MONTH_PIECES } from "./stamps.js"; // (the month pieces are earned on a month's 28th stamp, so never in a chest)

/** Each rarity's chance in a chest, Common first (they add up to 1). */
export const ODDS = [0.5, 0.29, 0.14, 0.05, 0.016, 0.004];
/** Pity: the 10th chest without an Epic or better is one; the 50th without a Legendary; the 150th without a Mythic. */
export const PITY = [{ tier: MYTHIC, every: 150 }, { tier: LEGENDARY, every: 50 }, { tier: EPIC, every: 10 }];
/** Spools: every chest's ribbon, a duplicate by its rarity, and a piece's price at the spool shelf. */
export const RIBBON = 2;
export const DUP = [3, 6, 12, 30, 75, 150];
export const PRICE = [10, 20, 40, 100, 250, 500];

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const NAME = /^[a-z]+:[0-9a-z:-]{1,24}$/;

/** state.chests made safe. */
export function cleanChests(v) {
  const s = obj(v) || {};
  const opened = {};
  for (const [k, e] of Object.entries(obj(s.opened) || {}).slice(-3000)) {
    if (!NAME.test(k) || !obj(e)) continue;
    const n = (x, max) => Math.max(0, Math.min(max, Math.floor(Number(x)) || 0));
    opened[k] = { t: n(e.t, 8.64e15), r: n(e.r, RARITIES.length - 1), i: typeof e.i === "string" ? e.i.slice(0, 60) : "", s: n(e.s, 1000) };
  }
  return { opened };
}
/** state.chests, made safe the first time it is needed (cleaned once: then the same object, so changes stick). */
const cleanOnce = new WeakSet();
const part = (state) => (cleanOnce.has(state.chests) ? state.chests : (state.chests = ((c) => { cleanOnce.add(c); return c; })(cleanChests(state.chests))));

/** Things a chest may give: things to wear, decorations and (with the cottage's decorating) its pieces, except what is
 * earned its own way (a colouring's prize, festival and story keepsakes, glyph chapter gifts, a thing that needs a badge,
 * the month pieces). */
export function pool({ cottage = false } = {}) {
  const months = new Set(Object.values(MONTH_PIECES));
  const ok = (it) => !it.prize && !it.requires && !it.chapter && !months.has(it.id);
  return [...ITEMS.filter(ok), ...DECOR.filter(ok), ...(cottage ? COTTAGE_THINGS.filter(ok) : [])];
}

/** Whether thing `id` is owned (a cottage piece by its first copy). */
export const owns = (state, id) => (Array.isArray(state.owned) ? state.owned : []).some((u) => u === id || u.replace(/#\d+$/, "") === id);

/** Spools to spend: what the opened chests gave, minus what was spent. */
export function spools(state) {
  const got = Object.values(part(state).opened).reduce((n, e) => n + e.s, 0);
  return Math.max(0, got - Math.max(0, Number(state.spoolsSpent) || 0));
}

/** How many chests since the last of rarity `tier` or better (in the order they were opened). (A month piece already
 * owned, "p:<month>", is kept with them for its spools, but is no chest.) */
export function since(state, tier) {
  const list = Object.entries(part(state).opened).filter(([k]) => !k.startsWith("p:")).map(([, e]) => e).sort((a, b) => a.t - b.t);
  let n = 0;
  for (const e of list) n = e.r >= tier ? 0 : n + 1;
  return n;
}
/** Chests left until each pity is sure: {epic, legendary, mythic}. */
export function pityLeft(state) {
  const left = (p) => Math.max(1, p.every - since(state, p.tier));
  return { mythic: left(PITY[0]), legendary: left(PITY[1]), epic: left(PITY[2]) };
}

/** A rarity at the odds, never under `floor`: u in [0, 1). */
export function draw(u, floor = 0) {
  const total = ODDS.slice(floor).reduce((a, b) => a + b, 0);
  let x = u * total;
  for (let i = ODDS.length - 1; i > floor; i--) { if (x < ODDS[i]) return i; x -= ODDS[i]; }
  return floor;
}

/** Give thing `id`: a decoration goes into the habitat, something to wear into the bag; a cottage piece as its first copy. */
export function give(state, id) {
  if (!Array.isArray(state.owned)) state.owned = [];
  if (owns(state, id)) return false;
  state.owned.push(id);
  const it = itemById(id);
  if (it && it.slot === "decor") placeDecor(state, id, true);
  return true;
}

/** The player's own number for the rolls: the lowest seed of every creature hatched, kept or released (both only grow
 * when two copies join, so two devices that have synced agree on it). */
function playerSeed(state) {
  const seeds = [...(Array.isArray(state.roster) ? state.roster : []), ...(Array.isArray(state.idle && state.idle.released) ? state.idle.released : [])]
    .map((c) => (obj(c) && typeof c.seed === "number" ? c.seed : null)).filter((x) => x !== null);
  return seeds.length ? Math.min(...seeds) : 0;
}
/** Chest `name`'s own random numbers for this player (the same on every device): [0, 1) one after another. */
export function chestRand(state, name) {
  let h = 2166136261;
  for (const ch of `${playerSeed(state)}|${name}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { // (mulberry32)
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Open chest `name` (once: an opened one returns null). `floor`: the least rarity it may be (Rare for a 14th-stamp
 * chest and a welcome-back one). `cottage`: cottage pieces may come out (the decorating prototype is on).
 * Returns {name, tier, id ("" for a duplicate), spools, dup, pity}.
 */
export function openChest(state, name, { floor = 0, cottage = false, rand = null, now = Date.now() } = {}) {
  const c = part(state);
  if (!NAME.test(name) || c.opened[name]) return null;
  rand = rand || chestRand(state, name);
  let tier = draw(rand(), floor);
  let pity = false;
  for (const p of PITY) if (tier < p.tier && since(state, p.tier) + 1 >= p.every) { tier = Math.max(tier, p.tier); pity = true; }
  const all = pool({ cottage });
  // (a rarity with no pieces at all, Mythic until its pieces are drawn: the best rarity below it that has some)
  let shown = tier;
  while (shown > 0 && !all.some((it) => itemTier(it) === shown)) shown--;
  const free = all.filter((it) => itemTier(it) === shown && !owns(state, it.id));
  const it = free.length ? free[Math.floor(rand() * free.length)] : null;
  const dup = !it;
  if (it) give(state, it.id);
  const s = RIBBON + (dup ? DUP[shown] : 0);
  c.opened[name] = { t: now, r: tier, i: it ? it.id : "", s };
  return { name, tier: shown, rolled: tier, id: it ? it.id : "", spools: s, dup, pity };
}

/** Record a gift that gives spools without a chest (a month piece already owned): kept like an opened chest. */
export function spoolGift(state, name, n, now = Date.now()) {
  const c = part(state);
  if (!NAME.test(name) || c.opened[name]) return false;
  c.opened[name] = { t: now, r: 0, i: "", s: Math.max(0, Math.floor(n)) };
  return true;
}

/** What the spool shelf offers: chest pieces not owned, and past month pieces, with their prices, rarest first. */
export function shelf(state, { cottage = false, months = [] } = {}) {
  const list = [...pool({ cottage }), ...months.map((id) => itemById(id)).filter(Boolean)];
  return [...new Map(list.map((it) => [it.id, it])).values()].filter((it) => !owns(state, it.id))
    .map((it) => ({ id: it.id, name: it.name, tier: months.includes(it.id) ? EPIC : itemTier(it), price: PRICE[months.includes(it.id) ? EPIC : itemTier(it)] }))
    .sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name));
}

/** Buy `id` from the spool shelf. Returns "" when bought, or why not. */
export function buyWithSpools(state, id, opts = {}) {
  const row = shelf(state, opts).find((x) => x.id === id);
  if (!row) return owns(state, id) ? "You already have it." : "That isn't on the shelf.";
  if (spools(state) < row.price) return `You need ${row.price - spools(state)} more spools.`;
  state.spoolsSpent = Math.max(0, Number(state.spoolsSpent) || 0) + row.price;
  give(state, id);
  return "";
}

