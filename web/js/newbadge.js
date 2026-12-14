// A small "New" badge on something just added or changed (first: the Battle tile on the Games tab, prototype
// "battle_new_badge"; the owner, 2026-12-14: "I want a 'new' icon on battles option in games tab").
// Each badge has an id ("battle-2026-12"). It shows until the player opens that thing once, then never again on that
// device (a "seen" mark in localStorage). A later "new" for the same place takes a new id, so it shows again.
//   newBadgeHtml(id)        the badge's HTML, or "" once seen
//   markNewSeen(id, el)     remember it was opened; takes the badge out of `el` (a tile) if given
import { lookup } from "./i18n.js";

const PREFIX = "tamkeenNewSeen:";
/** Its own key for translating: the plain "New" is already "new words" in several languages ("Nuevas", "新词"). */
export const BADGE_KEY = "New (a badge)";

function storage(s) {
  if (s) return s;
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** Not opened yet on this device? (No storage at all: shown, as nothing can be remembered.) */
export function isNew(id, s) {
  const st = storage(s);
  try { return !(st && st.getItem(PREFIX + id)); } catch { return true; }
}

/** Remember it was opened; the badge inside `el`, if there is one, goes at once. */
export function markNewSeen(id, el, s) {
  const st = storage(s);
  try { if (st) st.setItem(PREFIX + id, "1"); } catch { /* private mode: it shows again next time */ }
  if (el) for (const b of el.querySelectorAll(`.new-badge[data-new="${id}"]`)) b.remove();
}

/** The word on the badge, in the app's language. */
export const badgeWord = () => lookup(BADGE_KEY) || "New";

/** The badge (a small pill), or "" once seen. translate="no": the page translator would make it "new words". */
export function newBadgeHtml(id, s) {
  return isNew(id, s) ? `<span class="new-badge" data-new="${id}" translate="no">${badgeWord()}</span>` : "";
}
