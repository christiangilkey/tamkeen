// Disney+ in Tamkeen, the light way (the owner, 2026-12-03: "A", the same as Prime Video). Prototype
// "disney_plus" (web/js/prototype.js). In a computer's Chrome or Edge, the Tamkeen browser extension shows a
// panel beside Disney+'s own player with the subtitle line Disney+ is showing on screen as words you can tap;
// saved words come to the Vocab here, like Prime Video's.
//   - It only reads what is on the screen (web/js/disney-common.js): the subtitle line and the title's name.
//   - It never controls Disney's player or menus (the viewer turns subtitles on in Disney+'s own menu), never
//     downloads video, sound or subtitle files, and keeps only the lines watched (for that viewing) and the
//     words saved (sent to the Vocab with the title's name: Disney+ titles are not added to the Library).
//   - The extension only works on Disney+ after the viewer allows it there (the browser asks: an optional
//     permission, so nobody who doesn't use it is asked anything): extension/src/disney-setup.html.
// The lines watched are built as for Prime Video (primevideo.js watchedLines). Nothing here touches the page
// when the file loads (tests: tests/js/disneyplus.test.mjs).
import "./prime-common.js"; // (its text helpers, used by disney-common.js)
import "./disney-common.js"; // globalThis.__tamkeenDisneyLib: reading the player's screen
import { t } from "./i18n.js";

const lib = () => globalThis.__tamkeenDisneyLib;
export const readDisneyCaption = (doc) => lib().readCaption(doc);
export const readDisneyTitle = (doc) => lib().readTitle(doc);
export const disneyTitleId = (url) => lib().titleId(url);
export const isDisneyHost = (host) => lib().isHost(host);

export const DISNEY = "https://www.disneyplus.com";
export const DISNEY_NAME = "Disney+"; // (its name, never translated)

/** A Disney+ title's own id (as in its player's address), or "". */
export const cleanDisneyId = (v) => (/^[A-Za-z0-9-]{8,64}$/.test(String(v ?? "").trim()) ? String(v).trim() : "");

/** Where a word saved in Disney+ came from, for the Vocab page: "Disney+ · The Show · S1:E3 · Name". */
export function disneySource(title = "", episode = "") {
  const name = String(title || "").replace(/\s+/g, " ").trim();
  const ep = String(episode || "").replace(/\s+/g, " ").trim();
  const parts = lib().episodeParts(ep);
  const epText = parts ? [`S${parts.season}:E${parts.episode}`, parts.name].filter(Boolean).join(" · ") : ep;
  return [DISNEY_NAME, name, epText && epText !== name ? epText : ""].filter(Boolean).join(" · ").slice(0, 300);
}

/** The address of the extension's page that turns it on for Disney+ (the extension puts it on the web app's
 * page: content/webapp.js), or "" when the extension isn't here or is older than that. */
export function disneySetupLink(doc = typeof document !== "undefined" ? document : null) {
  const v = doc && doc.documentElement && doc.documentElement.dataset ? doc.documentElement.dataset.tamkeenDisney : "";
  return /^(chrome|moz|ms-browser|safari-web)-extension:\/\/[\w-]+\/disney-setup\.html$/.test(String(v || "")) ? String(v) : "";
}

/** What the Movies/TV notes say about Disney+. On a phone (`phone`): that it works on a computer. */
export function disneyNote(phone = false) {
  return phone
    ? t("Disney+ works with the Tamkeen browser extension on a computer, in Chrome or Edge, the same way as Prime Video.")
    : t("Disney+ works the same way: allow the Tamkeen extension on Disney+ once, open a title on disneyplus.com and turn on subtitles in Disney+'s own menu. The line on screen shows beside the player as words you can tap.");
}
