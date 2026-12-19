// Tamkeen for Netflix & Prime Video: saying what went wrong. The step the bar (panel.js) or the panel
// beside Prime Video (prime-panel.js) is stuck at, after how long it says so, and the text of "Copy
// details" (prototype "extension_details"): what the extension sees, for whoever helps. Copied only when
// the button is pressed, never sent, and never anything about the account, the title or what was watched.
// No page and no chrome.* here, so node can test it.
import { t } from "../i18n.js";

/** How long (ms) each step may take before the notes say it is stuck. */
export const PATIENCE = { player: 20000, video: 20000, subtitles: 30000 };
/** Seconds of Prime Video (or Disney+) played without one subtitle line read before its panel says so. */
export const SCREEN_PATIENCE = 60;

/** The step Netflix's bar is waiting at ("" = none), from the player's state `p` (netflix-player.js),
 * the lines it has (`n`) and the subtitles chosen (`want`). */
export function netflixStep(p, n, want) {
  if (!p || p.page !== "watch") return "player";
  if (p.error || p.prompt) return "";
  if (n) return "";
  if (!p.video) return "video";
  // (none chosen yet: Tamkeen is still switching Netflix to the language being learned)
  if (want ? !want.off && !want.image : !!p.subs && p.subs.status === "waiting") return "subtitles";
  return "";
}

/** What to say once a step has taken too long. `name`: the subtitles' language. */
export function stuckText(step, name = "") {
  if (step === "player") return t("Tamkeen can't reach Netflix's player. Reload this page.");
  if (step === "video") return t("The video hasn't started, so there are no words yet. Start it on Netflix's page, or reload the page.");
  if (step === "subtitles") return t("Netflix's {0} subtitles haven't arrived. If an ad is playing, wait for it to end. Otherwise, reload this page.", name);
  return "";
}

/** Which step, and since when: `at(step, now)` gives how long (ms) the same step has lasted. */
export function stepClock() {
  let step = "", since = 0;
  return { at(next, now) {
    if (next !== step) { step = next; since = now; }
    return step ? now - since : 0;
  } };
}

/** Counts the seconds of film played, from the player's times as they come (a jump isn't played time). */
export function playedClock() {
  let last = null, seconds = 0;
  return {
    get seconds() { return seconds; },
    reset() { last = null; seconds = 0; },
    see(time, paused) {
      if (typeof time !== "number" || !isFinite(time)) { last = null; return; }
      const step = last === null ? 0 : time - last;
      if (!paused && step > 0 && step <= 5) seconds += step;
      last = time;
    },
  };
}

/** Only the code in an error Netflix shows ("M7111-1331-5059"), never its words. */
export function errorCode(text) {
  const m = /\b(?:[A-Z]{1,4}\d{3,5}(?:-\d{1,10}){0,4}|[A-Z]{2,4}(?:-\d{1,6}){1,4})\b/.exec(String(text || ""));
  return m ? m[0] : "";
}

/** "Edge 149 on Windows": the browser and the system, not the whole of what the browser calls itself. */
export function browserName(ua) {
  const s = String(ua || "");
  const found = [["Edge", /\bEdg\/(\d+)/], ["Opera", /\bOPR\/(\d+)/], ["Firefox", /\bFirefox\/(\d+)/], ["Chrome", /\bChrome\/(\d+)/]]
    .map(([name, re]) => [name, re.exec(s)]).find(([, m]) => m);
  const system = /CrOS/.test(s) ? "ChromeOS" : /Windows/.test(s) ? "Windows" : /Android/.test(s) ? "Android"
    : /Mac OS X|Macintosh/.test(s) ? "Mac" : /Linux/.test(s) ? "Linux" : "";
  return [found ? `${found[0]} ${found[1][1]}` : "another browser", system].filter(Boolean).join(" on ");
}

const word = (v) => String(v === undefined || v === null || v === "" ? "-" : v).replace(/[^\w.:-]/g, "").slice(0, 24) || "-";
const count = (v) => Math.max(0, Math.round(Number(v) || 0));

/** The text of "Copy details" (not translated: it is for whoever helps). Every value is a number, a
 * yes or no, or a short word from a known list, so nothing else can slip in. */
export function detailsText({ version, byHand, ua, site, step, learning, error = "", facts = {} }) {
  const lines = [
    `Tamkeen extension ${word(version)} (${byHand ? "added by hand" : "from the store"})`,
    browserName(ua),
    `Site: ${["Netflix", "Prime Video", "Disney+"].includes(site) ? site : "-"}`,
    `Stuck at: ${word(step)}`,
    `Learning: ${word(learning)}`,
  ];
  if (errorCode(error)) lines.push(`Error: ${errorCode(error)}`);
  for (const [name, value] of Object.entries(facts)) {
    lines.push(`${name}: ${typeof value === "boolean" ? (value ? "yes" : "no") : typeof value === "number" ? count(value) : word(value)}`);
  }
  return lines.join("\n");
}
