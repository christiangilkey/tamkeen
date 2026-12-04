// learntamkeen.com/js/…: the web app lived at the top of the site until it moved to /app/ (2026-11-27). A page of that
// old app still open and never loaded again (the owner's Mac, 2026-12-04: a Chrome tab at learntamkeen.com/#/ still
// showed "the old habitat, the old vocab tab and everything") asks for its scripts here when it opens a screen it hadn't
// loaded yet (the flashcards, the game, YouTube…). webapp/publish-site.mjs puts this file at every such address, so
// that request sends the page to the current app, on the screen it was showing.
if (typeof location !== "undefined" && !location.pathname.startsWith("/app/")) location.replace("/app/" + location.hash);
