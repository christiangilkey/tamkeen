// The favourite heart (prototype "favourites", favourites.js): in the players and readers' top rows, beside the other
// buttons, and (once the owner has chosen how it opens) in each Library item's own menu (favouriteAction). One tap
// marks the thing playing or being read as a favourite, another takes it out; the heart is filled while it is one.
// Shared by every version.

import { h, toast } from "../app.js";
import { icon } from "../icons.js";
import { feature } from "../prototype.js";
import { EVENT, isFavourite, toggleFavourite } from "../favourites.js";
import { t } from "../i18n.js";

// The filled heart while it is a favourite (the icons' "fill" shape, invisible until then). No colours: it takes the
// text's, like every line icon.
if (typeof document !== "undefined" && !document.getElementById("fav-style")) {
  const style = document.createElement("style");
  style.id = "fav-style";
  style.textContent = ".fav-btn[aria-pressed=\"true\"] .ic .fill{opacity:1}";
  document.head.append(style);
}

/** What the heart says, for item `on` or not. */
const labelOf = (on) => (on ? t("In your favourites. Tap to take it out") : t("Add to favourites"));

/** Says what changed, in a line. */
export function sayFavourite(on) {
  toast(on ? t("Added to Favourites. Find it in Content → Favourites.") : t("Taken out of Favourites."));
}

/** The heart button for the item whose id `idOf()` gives (a function: a reel player's item changes with Next), or
 *  null while the prototype is off. `cls` adds to its classes (the row it sits in may want "icon"). */
export function favButton(idOf, { size = 20, cls = "ghost icon" } = {}) {
  if (!feature("favourites")) return null;
  const get = typeof idOf === "function" ? idOf : () => idOf;
  const btn = h(`<button type="button" class="${cls} fav-btn">${icon("heart", size)}</button>`);
  const paint = () => {
    const id = get();
    btn.disabled = id == null || id === "";
    const on = !btn.disabled && isFavourite(id);
    btn.setAttribute("aria-pressed", String(on));
    btn.title = labelOf(on);
    btn.setAttribute("aria-label", labelOf(on));
  };
  btn.onclick = (e) => {
    e.stopPropagation();
    const id = get();
    if (id == null || id === "") return;
    sayFavourite(toggleFavourite(id));
    paint();
  };
  // Marked elsewhere (another device's sync, the same item's heart in another place): drawn again. Stops once the
  // button has left the page.
  const hear = () => { if (!btn.isConnected && btn.dataset.shown) { window.removeEventListener(EVENT, hear); return; } paint(); };
  window.addEventListener(EVENT, hear);
  requestAnimationFrame(() => { btn.dataset.shown = "1"; });
  btn.paint = paint; // (a player whose item changes draws it again: reels.js)
  paint();
  return btn;
}

/** The entry for an item's own menu (the owner's ⋯ button or press-and-hold, still to be chosen): {label, icon, run},
 *  or null while the prototype is off. */
export function favouriteAction(id) {
  if (!feature("favourites") || id == null) return null;
  const on = isFavourite(id);
  return { label: on ? t("Take out of favourites") : t("Add to favourites"), icon: "heart", on,
    run: () => sayFavourite(toggleFavourite(id)) };
}
