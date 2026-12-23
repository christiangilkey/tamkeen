// "Get the Tamkeen extension": the browser add-on that brings Tamkeen to Netflix's and Prime Video's own
// players (extension/, "Tamkeen for Netflix & Prime Video"), offered where Netflix is (the Library's
// Netflix heading, the + sheet's Netflix step). Prototype "prime_video" (web/js/prototype.js).
//   - On a computer (the desktop app, or the web app in a browser): what it does with Prime Video, and a
//     button to get it (its store page once it is in one, else the install page: netflix.js
//     extensionLink). The desktop app opens the link in the computer's own browser, where it is added.
//     In a browser that already has it: that it is there, and "Open Prime Video".
//   - On a phone: a plain note that it works on a computer in Chrome or Edge (phones can't add it, and
//     Prime Video only plays in Amazon's own app there).
//   - Prototype "disney_plus": a line on Disney+ (the same light way) and, in a browser with the extension, a
//     button to its page that allows it onto disneyplus.com (disneyplus.js disneySetupLink).
import { h } from "../app.js";
import { icon } from "../icons.js";
import { uiLanguage, t } from "../i18n.js";
import { extensionHere, extensionLink, extensionOld, extensionStore, extensionUpdateLink, storeButtonText } from "../netflix.js";
import { PRIME, primeNote } from "../primevideo.js";
import { disneyNote, disneySetupLink } from "../disneyplus.js";
import { feature } from "../prototype.js";

const PHONE_REASONS = ["web-phone", "android", "iphone"];

/** Is this a phone? From netflixSupport()'s answer ({reason}: netflix.js unavailableReason). */
export const onPhone = (support) => PHONE_REASONS.includes(support && support.reason);

/**
 * The add-on's box: {phone} from netflixSupport() (onPhone). `compact`: a smaller look for the Library's
 * heading. The box's words are translated as the page is.
 */
export function addOnBox(phone, { compact = false } = {}) {
  // (styled inline: no new rules in the shared app.css for two small boxes)
  const box = h(`<div class="addon-box" style="margin-top:${compact ? 8 : 14}px"><p class="small${compact ? " muted" : ""} addon-note" style="margin:0 0 8px"></p></div>`);
  box.querySelector(".addon-note").textContent = primeNote(phone);
  const disney = feature("disney_plus");
  if (disney) {
    const p = h(`<p class="small${compact ? " muted" : ""} addon-disney" style="margin:0 0 8px"></p>`);
    p.textContent = disneyNote(phone);
    box.append(p);
  }
  if (phone) return box;
  const row = h(`<div class="row addon-row" style="gap:10px;align-items:center;flex-wrap:wrap"></div>`);
  if (extensionOld()) { // (added by hand and never updated: its subtitles no longer come on Netflix)
    const old = h(`<span class="small muted"></span>`);
    old.textContent = t("Your Tamkeen extension is an old version, so subtitles may not show on Netflix. Download the new one to fix it.");
    const how = h(`<a class="btn primary" target="_blank" rel="noopener"></a>`);
    how.textContent = t("How to update");
    how.href = extensionUpdateLink(navigator.userAgent, uiLanguage());
    row.append(old, how);
  } else if (extensionHere()) {
    const here = h(`<span class="small muted"></span>`);
    here.textContent = t("The Tamkeen extension is in this browser.");
    const open = h(`<a class="btn" target="_blank" rel="noopener">${icon("film", 16)} Open Prime Video</a>`);
    open.href = PRIME;
    row.append(here, open);
    if (disney) {
      const setup = disneySetupLink();
      if (setup) {
        const allow = h(`<a class="btn" target="_blank" rel="noopener">${icon("film", 16)} <span></span></a>`);
        allow.querySelector("span").textContent = t("Use it on Disney+");
        allow.href = setup;
        row.append(allow);
      } else {
        const old = h(`<span class="small muted"></span>`);
        old.textContent = t("Update the Tamkeen extension to use it on Disney+.");
        row.append(old);
      }
    }
  } else {
    const store = extensionStore(navigator.userAgent);
    const get = store.url
      ? h(`<a class="btn primary" target="_blank" rel="noopener">${icon("puzzle", 16)} <span></span></a>`)
      : h(`<a class="btn primary" target="_blank" rel="noopener">${icon("puzzle", 16)} Get the Tamkeen extension</a>`);
    if (store.url) get.querySelector("span").textContent = storeButtonText(store.browser);
    get.href = extensionLink(navigator.userAgent, uiLanguage());
    row.append(get);
  }
  box.append(row);
  return box;
}
