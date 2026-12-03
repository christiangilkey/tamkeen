// Tamkeen for Netflix & Prime Video, in Disney+'s pages (prototype "disney_plus": the owner, 2026-12-03, "A":
// the light way, as for Prime Video). Not in the manifest's list: the background part (background.js
// followDisney) adds it to disneyplus.com only once the viewer has allowed the extension there
// (disney-setup.html). It runs after js/prime-common.js and js/disney-common.js and before content/prime.js,
// which does the work: it only READS the subtitle line, the title's name and the player's time off the
// screen, and shows Tamkeen's panel (disney.html) at the right edge. Nothing of Disney's is controlled,
// changed or downloaded.
(function () {
  if (window.top !== window || !window.__tamkeenDisneyLib) return;
  // The panel's box: clear of the player's own buttons at the top (back, title) and the bottom (controls).
  window.__tamkeenScreenSite = { lib: window.__tamkeenDisneyLib, panel: "disney.html", top: 84, bottom: 128 };
})();
