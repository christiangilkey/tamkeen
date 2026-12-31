// "Updated to version …": the notice the first time this device opens a new version, on the computer, the phones and
// the web app alike (it was the web app's only, in mobile/src/js/app.js, until 2026-11-29).
//
// The owner, 2026-11-29: it was too fleeting (it went by itself after 7 seconds, and a tap could lose it). Now:
//   - collapsed, it is one line, and a tap anywhere on it opens the full notes (web/js/whatsnew.js); it never closes;
//   - the close × shows only once it is open;
//   - it goes away only by that ×, or Escape on a computer once it is open. Nothing closes it by itself.
// Not on the very first run (nothing was updated), nor for test builds ("0.0.0…", "…-dev"), nor for a small release:
// only major ones are announced (the owner, 2026-12-24; whatsnew.js isMajor).

import { h } from "./app.js";
import { icon } from "./icons.js";
import { t } from "./i18n.js";
import { feature } from "./prototype.js";
import { majorSince, whatsNew } from "./whatsnew.js";

const KEY = "tamkeenWebVersion"; // (the web app's name for it, kept so nobody sees the notice twice)

/** Show the notice if `version` is new on this device. Returns the element, or null when there is nothing to say. */
export function versionBanner(version, { store = globalThis.localStorage } = {}) {
  if (!version || version.startsWith("0.0.0") || /-/.test(version)) return null; // a test build
  let last = null;
  try {
    last = store.getItem(KEY);
    store.setItem(KEY, version);
  } catch { return null; } // storage off: no way to tell what is new
  const card = feature("notes_card") ? (from) => { import("./notescard.js").then((m) => m.offerNotes(version, from, { store })).catch(() => {}); } : null;
  if (card && last && (last === version || !majorSince(last, version)) && store.getItem("tamkeenNotesCard")) card(null); // (the small card still waits for a calm moment: notescard.js)
  if (!last || last === version || !majorSince(last, version)) return null;
  if (card) { card(last); return null; }
  return showVersionBanner(version, whatsNew(last, version));
}

/** The notice itself, for `version` with its new features `lines` (none: a link to the release page instead). */
export function showVersionBanner(version, lines) {
  document.querySelector(".version-banner")?.remove();
  const el = h(`<div class="version-banner" role="status">
    <button type="button" class="version-banner-head" aria-expanded="false"><span class="version-banner-text"></span>
      <span class="version-banner-more">${t("What's new")} ${icon("chevron", 16)}</span></button>
    <button type="button" class="version-banner-close" aria-label="${t("Close")}" hidden>${icon("close", 16)}</button>
  </div>`);
  el.querySelector(".version-banner-text").textContent = t("Updated to version {0}", version);
  const head = el.querySelector(".version-banner-head");
  const close = el.querySelector(".version-banner-close");
  const bar = document.querySelector(".topbar");
  el.style.top = `${(bar ? bar.getBoundingClientRect().bottom : 0) + 8}px`;

  const onKey = (e) => { if (e.key === "Escape" && el.classList.contains("open")) { e.preventDefault(); go(); } };
  function go() {
    document.removeEventListener("keydown", onKey);
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 200);
  }
  function open() {
    if (el.classList.contains("open")) return; // (open stays open: only the × closes it)
    const before = el.getBoundingClientRect();
    el.classList.add("open");
    head.setAttribute("aria-expanded", "true");
    let body;
    if (lines.length) {
      body = document.createElement("ul");
      body.className = "version-banner-list";
      for (const line of lines) {
        const li = document.createElement("li");
        li.textContent = line;
        body.append(li);
      }
    } else {
      body = h(`<p class="version-banner-list"><a target="_blank" rel="noopener"></a></p>`);
      const a = body.querySelector("a");
      a.textContent = t("Read the release notes");
      a.href = `https://github.com/christiangilkey/tamkeen/releases/tag/v${encodeURIComponent(version)}`;
    }
    el.append(body);
    close.hidden = false;
    document.addEventListener("keydown", onKey);
    grow(before);
  }
  /** Open smoothly: the notice is uncovered from its collapsed size to its open one (no jump), unless the device
   * asks for less motion. */
  function grow(before) {
    if (typeof el.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const after = el.getBoundingClientRect();
    const across = Math.max(0, after.width - before.width), down = Math.max(0, after.height - before.height);
    const rtl = getComputedStyle(el).direction === "rtl";
    const from = rtl ? `inset(0 0 ${down}px ${across}px round ${before.height / 2}px)` : `inset(0 ${across}px ${down}px 0 round ${before.height / 2}px)`;
    el.animate([{ clipPath: from }, { clipPath: "inset(0 0 0 0 round 20px)" }], { duration: 220, easing: "ease-out" });
  }
  el.addEventListener("click", (e) => { if (!close.contains(e.target)) open(); }); // (anywhere on it, never a close)
  close.onclick = (e) => { e.stopPropagation(); go(); };
  document.body.append(el);
  return el;
}
