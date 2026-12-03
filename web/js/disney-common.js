// Disney+, read the light way (the owner, 2026-12-03: "A", the same as Prime Video): the rules the browser
// extension's part in Disney+'s pages (extension/src/content/prime.js, with content/disney.js) uses to read
// the subtitle line Disney+'s own player is showing on the screen, and the title's name. Plain script, put on
// window.__tamkeenDisneyLib (globalThis where there is no window), after js/prime-common.js (its text
// helpers: cleanCaption, episodeParts). Its other parts import it (web/js/disneyplus.js). Tests:
// tests/js/disneyplus.test.mjs, against sample markup written in the shape of the player
// (tests/js/fixtures/disneyplus/).
//
// THE LIGHT WAY: Tamkeen only READS what Disney+ already shows: the subtitle line on screen and the title's
// name. It never controls Disney's player (no play, pause, seek, track or subtitle choice: the viewer turns
// subtitles on in Disney+'s own menu), never changes Disney's page (its own panel is a separate frame beside
// it), and never downloads video, sound or subtitle files.
//
// Where Disney+'s web player draws its subtitles (as Firefox's own Picture-in-Picture reads them,
// browser/extensions/pictureinpicture/video-wrappers/disneyplus.js): the newer player one element per line,
// ".hive-subtitle-renderer-line" inside ".TimedTextOverlay"; the older one ".dss-subtitle-renderer-line";
// outside the US a Shaka player's ".shaka-text-container" with the lines in its spans. The class names are
// Disney's and may change: looser matches come after them.
(function () {
  var root = typeof window !== "undefined" ? window : globalThis;
  if (root.__tamkeenDisneyLib) return;
  var prime = root.__tamkeenPrimeLib; // (js/prime-common.js, loaded first)

  // Each line on its own element (read one by one and joined), then whole boxes (read as they show).
  var LINE_SEL = [".hive-subtitle-renderer-line", ".dss-subtitle-renderer-line", "[class*='subtitle-renderer-line']"];
  var BOX_SEL = [".shaka-text-container", ".TimedTextOverlay", "[class*='subtitle-renderer-cue-window']"];
  var TITLE_SEL = [".title-field", "[data-testid='title-field']", "[class*='title-field']"];
  var EPISODE_SEL = [".subtitle-field", "[data-testid='subtitle-field']", "[class*='subtitle-field']"];
  var PLAYER_SEL = ["disney-web-player", ".btm-media-player", "#hudson-wrapper", "[class*='btm-media-client']"];
  // (the player's own element may keep its parts in an open shadow root: looked into too)
  var HOSTS_SEL = "disney-web-player";

  function rootsOf(doc) {
    var roots = [doc];
    var hosts;
    try { hosts = doc.querySelectorAll(HOSTS_SEL); } catch (e) { hosts = []; }
    for (var i = 0; i < hosts.length; i++) if (hosts[i].shadowRoot) roots.push(hosts[i].shadowRoot);
    return roots;
  }

  function all(doc, sels) {
    var roots = rootsOf(doc);
    for (var i = 0; i < sels.length; i++) {
      for (var r = 0; r < roots.length; r++) {
        var found;
        try { found = roots[r].querySelectorAll(sels[i]); } catch (e) { continue; }
        if (found && found.length) return Array.prototype.slice.call(found);
      }
    }
    return [];
  }

  var oneLine = function (s) { return prime.oneLine(s); };

  /** An element's text, its line breaks (<br>, one box per line) kept as spaces. */
  function textOf(el) {
    if (!el) return "";
    var t = typeof el.innerText === "string" && el.innerText ? el.innerText : el.textContent;
    return oneLine(t);
  }

  /**
   * The subtitle line Disney+'s player shows now, from the page `doc`: {text, image} — text "" between
   * lines; image is always false (Disney+'s subtitles are text).
   */
  function readCaption(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return { text: "", image: false };
    var parts = all(doc, LINE_SEL).map(textOf).filter(Boolean);
    if (!parts.length) parts = all(doc, BOX_SEL).slice(0, 1).map(textOf).filter(Boolean);
    var seen = [];
    for (var i = 0; i < parts.length; i++) if (seen.indexOf(parts[i]) < 0) seen.push(parts[i]);
    return { text: prime.cleanCaption(seen.join(" ")), image: false };
  }

  /**
   * The title's name: {title, episode} — from the player's top bar, else the tab's name ("Watch The Show |
   * Disney+"); for a series the episode's line ("S1:E3 The Name"); "" what isn't shown.
   */
  function readTitle(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return { title: "", episode: "" };
    var t = all(doc, TITLE_SEL).map(textOf).filter(Boolean)[0] || "";
    var e = all(doc, EPISODE_SEL).map(textOf).filter(Boolean)[0] || "";
    if (!t && typeof doc.title === "string") {
      t = oneLine(doc.title).replace(/\s*[|·–-]\s*Disney\+?\s*$/i, "").replace(/^Watch\s+/i, "");
      if (/^Disney\+?$/i.test(t)) t = "";
    }
    return { title: t.slice(0, 200), episode: e === t ? "" : e.slice(0, 200) };
  }

  /** Is `url` a Disney+ player address (/play/<id>, /video/<id>, with or without a language part)? */
  function playerPath(url) {
    var path;
    try { path = new URL(String(url)).pathname; } catch (e) { return false; }
    return /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:play|video)\/[^/]+/i.test(path);
  }

  function videosIn(doc) {
    var boxes = all(doc, PLAYER_SEL);
    var out = [];
    for (var i = 0; i < boxes.length; i++) {
      var vids = boxes[i].querySelectorAll ? boxes[i].querySelectorAll("video") : [];
      for (var j = 0; j < vids.length; j++) out.push(vids[j]);
      var sr = boxes[i].shadowRoot;
      var more = sr ? sr.querySelectorAll("video") : [];
      for (var k = 0; k < more.length; k++) out.push(more[k]);
    }
    return out;
  }

  /** Is Disney+'s player open on the page (rather than its pages of titles)? */
  function playerOpen(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return false;
    if (videosIn(doc).length) return true;
    // (the player's boxes renamed: a video on a player address will do)
    var href = doc.location && doc.location.href;
    return !!(href && playerPath(href) && doc.querySelector("video"));
  }

  /** The playing title's <video> (the biggest one in the player), or null. */
  function playerVideo(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return null;
    var vids = videosIn(doc);
    if (!vids.length) vids = Array.prototype.slice.call(doc.querySelectorAll("video"));
    var best = null, area = -1;
    for (var i = 0; i < vids.length; i++) {
      var r = vids[i].getBoundingClientRect ? vids[i].getBoundingClientRect() : { width: 1, height: 1 };
      var a = (r.width || 0) * (r.height || 0);
      if (a > area) { area = a; best = vids[i]; }
    }
    return best;
  }

  /** The title's id in a Disney+ player address, or "": disneyplus.com/play/<id>, /video/<id>, /en-gb/play/<id>. */
  function titleId(url) {
    var path;
    try { path = new URL(String(url)).pathname; } catch (e) { return ""; }
    var m = path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:play|video)\/([A-Za-z0-9-]{8,64})(?:\/|$)/i);
    return m ? m[1] : "";
  }

  /** Is `host` Disney+'s website? */
  function isDisneyHost(host) {
    return /(^|\.)disneyplus\.com$/.test(String(host || "").toLowerCase());
  }

  root.__tamkeenDisneyLib = { oneLine: oneLine, cleanCaption: prime.cleanCaption, readCaption: readCaption, readTitle: readTitle,
    episodeParts: prime.episodeParts, playerOpen: playerOpen, playerVideo: playerVideo, titleId: titleId, isHost: isDisneyHost,
    playerPath: playerPath };
})();
