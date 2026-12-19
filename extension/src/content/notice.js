// Tamkeen for Netflix & Prime Video, in the websites' pages, before content/netflix.js and content/prime.js:
// one small message over the page for when Tamkeen's own bar or panel can't be there to say it. Plain
// words and a close button, in a closed shadow root; no innerHTML, like every script in someone else's page.
(function () {
  if (window.top !== window || window.__tamkeenNotice) return;
  var host = null, closed = {};

  function hide() { if (host) { host.remove(); host = null; } }

  /** Shows `text` (one at a time; one that was closed doesn't come back on this page). */
  function show(text) {
    if (closed[text] || (host && host.__text === text)) return;
    hide();
    host = document.createElement("tamkeen-notice");
    host.__text = text;
    host.setAttribute("style", "all: initial; display: block; position: fixed; inset-inline-end: 16px; top: 88px; z-index: 2147483647;");
    host.setAttribute("role", "status");
    var root = host.attachShadow({ mode: "closed" });
    var box = document.createElement("div");
    // (the dark film colours of css/app.css: --media-3, --media-ink and --media-teal; the page has no tokens)
    box.setAttribute("style", "display: flex; align-items: center; gap: 12px; box-sizing: border-box; max-width: min(360px, calc(100vw - 32px));" +
      "padding: 12px 16px; border-radius: 20px; background: #242424; color: #f2f1ec; font: 400 14px/1.5 system-ui, sans-serif;");
    var words = document.createElement("span");
    words.textContent = text;
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.setAttribute("style", "all: unset; cursor: pointer; flex: none; min-height: 44px; padding: 0 8px; color: #2bb8c6; font: 600 14px/1.5 system-ui, sans-serif;");
    close.addEventListener("focus", function () { close.style.outline = "2px solid #2bb8c6"; });
    close.addEventListener("blur", function () { close.style.outline = ""; });
    close.addEventListener("click", function () { closed[text] = true; hide(); });
    box.appendChild(words);
    box.appendChild(close);
    root.appendChild(box);
    (document.fullscreenElement || document.documentElement).appendChild(host);
  }

  /** Was the extension updated, switched off or removed since this page opened? (This page's copy of it
   * can then no longer reach the rest of it.) */
  function gone() {
    try { return !(chrome.runtime && chrome.runtime.id); } catch (e) { return true; }
  }

  window.__tamkeenNotice = { show: show, hide: hide, gone: gone,
    STOPPED: "Tamkeen has stopped on this page. Reload the page to start it again.",
    NO_PLAYER: "Tamkeen can't find this player's subtitles. Reload the page. If it happens again, update the extension." };
})();
