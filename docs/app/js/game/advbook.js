// Adventure mode's Item book (prototype "adventure"; game/ADVENTURE-PLAN.md sections 3 and 10). No screen code
// (advbook-ui.js shows it). The book is the only thing a run leaves behind besides the usual rewards: which items and
// relics have ever been found, how many times, and the deepest the player has gone. It lives in the game save
// (`state.adventure`), so it goes to Google Drive and other devices with the rest of the game, and two devices' books
// join without losing anything (joinBooks, for merge.js).
//
// What it never holds (the owner's rules): no creature ranks or grades (no pet rankings), no foe journal and no foe
// stories (decision 17 C: the places tell them), no coins, nothing that gives strength outside a run.

import { cleanChains } from "./advcombo.js";
import { ITEM_IDS, RELIC_IDS, ITEMS, RELICS, TIER_IDS, itemById, itemsOfTier, relicsInPlay } from "./advitems.js";

const count = (v) => Math.max(0, Math.min(1e6, Math.floor(Number(v) || 0)));
const plain = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** An empty book. items/relics: {id: times found}; seen: {id: 1} for items shown but not taken (a satchel's insides with
 * the Fog lantern, a cart's three); runs, wins (the Archive's Collector beaten), best (most areas cleared in one run),
 * at (seconds, the last change). */
export function newBook() {
  return { items: {}, relics: {}, seen: {}, runs: 0, wins: 0, best: 0, at: 0 };
}

/** A book read from the save (or from another device), with anything unknown or out of range dropped. */
export function cleanBook(v) {
  const o = plain(v);
  const book = newBook();
  const list = (src, ok) => { const out = {}; for (const [k, n] of Object.entries(plain(src))) if (ok(k) && count(n) > 0) out[k] = count(n); return out; };
  book.items = list(o.items, (k) => ITEM_IDS.includes(k));
  book.relics = list(o.relics, (k) => RELIC_IDS.includes(k));
  book.seen = {};
  for (const k of Object.keys(plain(o.seen))) if ((ITEM_IDS.includes(k) || RELIC_IDS.includes(k)) && !book.items[k] && !book.relics[k]) book.seen[k] = 1;
  book.runs = count(o.runs);
  book.wins = Math.min(book.runs, count(o.wins));
  book.best = count(o.best);
  book.at = Number.isFinite(Number(o.at)) ? Math.max(0, Number(o.at)) : 0;
  const chains = cleanChains(o.chains); // (prototype adv_combos: the chain effects found; no field until there is one, so a book without any is as it always was)
  if (Object.keys(chains).length) book.chains = chains;
  return book;
}

/** Item or relic `id` shown to the player but not taken: it shows in the book as seen (its name, a "?" for its card). */
export function markSeen(state, id, now = Date.now()) {
  const book = cleanBook(state.adventure);
  if ((ITEM_IDS.includes(id) || RELIC_IDS.includes(id)) && !book.items[id] && !book.relics[id] && !book.seen[id]) {
    book.seen[id] = 1;
    book.at = now / 1000;
  }
  state.adventure = book;
  return book;
}

/**
 * A finished run into the book: its items and relics found (`run.items` {id: copies}; `run.relics` [ids] or {id: n};
 * `run.found` {id: n} when the run counted pickups itself, since an Echo turns its partner's copies), the run counted,
 * a win when the Collector fell, and the deepest it went (`run.areas`: areas cleared). Returns the book.
 */
export function recordRun(state, run = {}, now = Date.now()) {
  const book = cleanBook(state.adventure);
  const add = (to, id, n) => { to[id] = Math.min(1e6, (to[id] || 0) + count(n)); delete book.seen[id]; };
  const found = plain(run.found && Object.keys(run.found).length ? run.found : run.items);
  for (const [id, n] of Object.entries(found)) if (ITEM_IDS.includes(id) && count(n)) add(book.items, id, n);
  const relics = Array.isArray(run.relics) ? Object.fromEntries(run.relics.map((id) => [id, 1])) : plain(run.relics);
  for (const [id, n] of Object.entries(relics)) if (RELIC_IDS.includes(id) && count(n)) add(book.relics, id, n);
  book.runs++;
  if (run.won && run.final) book.wins++;
  book.best = Math.max(book.best, count(run.areas));
  book.at = now / 1000;
  state.adventure = book;
  return book;
}

/** Chain effects set off ({id: 1} the first time in an area: adventure-ui.js), into the book at once: they are the
 * player's own discoveries, kept whether the run goes on or not. They give nothing. */
export function recordChains(state, chains, now = Date.now()) {
  const got = cleanChains(chains);
  if (!Object.keys(got).length) return cleanBook(state.adventure);
  const book = cleanBook(state.adventure), has = book.chains || {};
  for (const [id, n] of Object.entries(got)) has[id] = Math.min(1e6, (has[id] || 0) + n);
  book.chains = has;
  book.at = now / 1000;
  state.adventure = book;
  return book;
}

/** Two devices' books joined (merge.js): the most of each count, so nothing found on either is lost. */
export function joinBooks(a, b) {
  const x = cleanBook(a), y = cleanBook(b);
  const most = (p, q) => { const out = { ...p }; for (const [k, n] of Object.entries(q)) out[k] = Math.max(out[k] || 0, n); return out; };
  const items = most(x.items, y.items), relics = most(x.relics, y.relics);
  const seen = {};
  for (const k of [...Object.keys(x.seen), ...Object.keys(y.seen)]) if (!items[k] && !relics[k]) seen[k] = 1;
  const chains = most(x.chains || {}, y.chains || {});
  return { ...(Object.keys(chains).length ? { chains } : {}), items, relics, seen, runs: Math.max(x.runs, y.runs), wins: Math.max(x.wins, y.wins), best: Math.max(x.best, y.best), at: Math.max(x.at, y.at) };
}

/**
 * The book as the screen shows it: one page per tier (then the relics), every item in it with whether it has been
 * found (or only seen). Counts are "found N times", never a grade of anything. Totals for the top line.
 */
export function bookPages(v) {
  const book = cleanBook(v);
  const entry = (i, found) => ({ id: i.id, found: found[i.id] || 0, seen: !!book.seen[i.id] });
  const pages = TIER_IDS.map((tier) => ({ tier, entries: itemsOfTier(tier).map((i) => entry(i, book.items)) })); // (an item behind a prototype only while it is on)
  pages.push({ tier: "relic", entries: relicsInPlay().map((r) => entry(r, book.relics)) }); // (a relic behind a prototype only while it is on)
  const all = pages.flatMap((p) => p.entries);
  return { pages, found: all.filter((e) => e.found).length, total: all.length, runs: book.runs, wins: book.wins, best: book.best };
}

/** Whether item `id` has ever been found (the item card says "New!" the first time). */
export const isNew = (v, id) => { const b = cleanBook(v); return !(b.items[id] || b.relics[id]); };
/** (for the tests and the sim) the tier of an id. */
export const tierOf = (id) => (itemById(id) ? itemById(id).tier : RELIC_IDS.includes(id) ? "relic" : null);
