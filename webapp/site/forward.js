// learntamkeen.com's landing page: the web app used to be here (until it moved to /app/), so what still points
// here for the app goes on to the app, with its address's "?…" and "#…" kept:
// - the app as installed on a home screen before the move (its start address was this page),
// - "Share → Tamkeen" from another app on Android (?share_url=…),
// - old bookmarks and links into the app (#/library, #/episode/…),
// - Google sending someone back here mid sign-in (#id_token=… or #error=…), from a trip started before the move.
(function () {
  var hash = location.hash || "";
  var search = location.search || "";
  var standalone = false;
  try { standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { /* old browser */ }
  var shared = /[?&](share_url|share_text|share_title)=/.test(search);
  var intoApp = /^#\//.test(hash) || /^#(.*&)?(id_token|access_token|error|state)=/.test(hash);
  if (standalone || shared || intoApp) location.replace("app/" + search + hash);
})();
