// What the reel player does about an error a reel reports (web/js/pages/reels.js; the states come from reel-embed.js and
// reel-page.js in the phone apps, web-reels.js in the web app). Kept apart from the page so tests/js can run it.
// The owner, 2026-12-14: "Instagram won't play that reel any more" showed on many reels that were fine. Reels with a song
// from Instagram's music library have no video on their embed page (Instagram plays them only on its own site or app, or
// signed in), and a slow phone took longer than the 12 seconds the embed page was given: both were called broken.

/** What the player does about an error a reel reports (state `s` from reel-embed.js, reel-page.js or web-reels.js) when
 * the reel was opened on `where` ("embed" or "page") and its embed page said `embedSaid` ("novideo" for Instagram's "may
 * be broken" page, "" otherwise). Answers:
 *   "signin"  ask for an Instagram sign-in;              "again"  couldn't load just now: Try again / Next, no skip;
 *   "page"    try the reel's ordinary page (phones);      "music"  plays only on Instagram: say so, offer it there;
 *   "gone"    truly won't play: say so once and go on;    ""       not an error. */
export function reelErrorStep(s, where, embedSaid = "") {
  const error = (s && s.error) || "";
  if (!error || error === "video" || error === "blocked") return ""; // (a hiccup the reel recovers from, or a tap needed)
  if (error === "signin") return "signin";
  if (error === "unreachable") return "again";
  if (error === "music") return s.web ? "music" : "page";
  if (error !== "novideo") return "";
  if (s.web) return "gone"; // the web app reads only the embed page: no ordinary page to try
  if (where === "embed") return "page";
  return embedSaid === "novideo" ? "gone" : "again";
}
