// The folders on the games' word card, with what is due and new in each by the flashcards' own count. No page is read here.

import { t } from "../i18n.js";
import { folderShows } from "../folderlang.js";
import { plan, reviewable, uidOf } from "./deck.js";
import { NONE } from "./folderpicks.js";

/** The folders to pick from, "" (every word) first and "Not in a folder" last: [{id, name, own, due, fresh, count, on}]. `now`: those in use. */
export function folderRows({ all, cards, folders, now = [], lang, today }) {
  const uids = (list) => new Set(list.map(uidOf)), whole = plan(all, cards, today, 1e9), due = uids(whole.due), fresh = uids(whole.fresh), by = new Map();
  const tally = (id, v) => { const f = by.get(id) || { due: 0, fresh: 0, count: 0 }, u = uidOf(v); f.count++; if (due.has(u)) f.due++; if (fresh.has(u)) f.fresh++; by.set(id, f); };
  for (const v of all) if (reviewable(v)) { tally("", v); for (const id of (v.folders || []).length ? v.folders : [NONE]) tally(id, v); }
  const entry = (id, name, own = false) => ({ id, name, own, ...by.get(id), on: id ? now.includes(id) : !now.length });
  return [entry("", t("All words")), ...folders.filter((f) => by.has(f.uid) && folderShows(f, lang)).map((f) => entry(f.uid, f.name, true)), ...(by.has(NONE) ? [entry(NONE, t("Not in a folder"))] : [])];
}
