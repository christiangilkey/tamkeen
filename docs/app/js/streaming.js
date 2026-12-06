// Movies/TV is a work in progress (the owner, 2026-12-04, for the next update: "I don't want anyone to use it and it to
// be bad"). Netflix, Prime Video and Disney+ are switched off for everyone until it is finished:
//   - the Movies/TV page (and its empty state) shows a centred banner in the brand blue, then three sections, Netflix,
//     Prime Video and Disney+, each "Coming soon" with its button greyed (pausedServices; pages/library.js);
//   - a Netflix title already saved stays in the list, greyed, and doesn't open (library.js renderStatus, player.js);
//   - the + sheet's Movies/TV choice is greyed and tagged and can't be chosen (components/addsheet.js);
//   - the Home map's Movies/TV bubble is tagged "Work in progress" instead of ringed (components/homemap.js).
// Set STREAMING_PAUSED to false to bring it all back as it was. (The browser extension people already have keeps
// working on Netflix's and Prime Video's own sites by itself: the app can't switch that off, a new extension version can.)
import { t } from "./i18n.js";
import { icon } from "./icons.js";

export const STREAMING_PAUSED = true;
export const streamingPaused = () => STREAMING_PAUSED;

// (text given here is already translated, t(): marked translate="no" so i18n.js's page watcher doesn't translate it
// again, as it would "In Arbeit" through "In {0}")
function el(tag, cls = "", text = null) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== null) { e.textContent = text; e.translate = false; }
  return e;
}

/** The banner: "Work in progress", and what that means here. */
export function wipBanner() {
  const box = el("div", "wip-banner");
  box.append(el("strong", "", t("Work in progress")),
    el("span", "", t("Movies/TV is still being built, so Netflix, Prime Video and Disney+ are switched off for now. Coming soon.")));
  return box;
}

/** The small tags: "Work in progress" (the + sheet, the Home map) and "Coming soon" (each service, a saved title). */
export const wipTag = () => el("span", "pill wip-tag", t("Work in progress"));
export const soonTag = () => el("span", "pill wip-tag", t("Coming soon"));

// (the services' own names are never translated)
const SERVICES = [
  { key: "netflix", name: "Netflix", icon: "film", text: () => t("Netflix shows and films with their subtitles as words you can tap."), open: () => t("Open Netflix") },
  { key: "prime", name: "Prime Video", icon: "tv", text: () => t("Prime Video's subtitles as words you can tap, with the Tamkeen extension."), open: () => t("Open Prime Video") },
  { key: "disney", name: "Disney+", icon: "film", text: () => t("Disney+'s subtitles as words you can tap, with the Tamkeen extension."), open: () => t("Open Disney+") },
];

/** The Movies/TV page's part while it is switched off: the banner, then Netflix, Prime Video and Disney+ side by side
 *  (stacked on a phone), each "Coming soon" with its button greyed. */
export function pausedServices() {
  const wrap = el("div", "wip-movies");
  const box = el("div", "mtv-services");
  for (const s of SERVICES) {
    const sec = el("section", `mtv-svc mtv-${s.key}`);
    const name = el("h2", "mtv-name");
    name.innerHTML = icon(s.icon, 18);
    name.append(" ", el("span", "", s.name), soonTag());
    const btn = el("button");
    btn.type = "button";
    btn.disabled = true;
    btn.translate = false;
    btn.innerHTML = icon(s.icon, 16);
    btn.append(" ", s.open());
    const row = el("div", "row");
    row.append(btn);
    sec.append(name, el("p", "small muted mtv-text", s.text()), row);
    box.append(sec);
  }
  wrap.append(wipBanner(), box);
  return wrap;
}
