// Tamkeen for Netflix, inside Netflix's own page (its "main world", where Netflix's player can be
// reached), after content/config.js, js/netflix-common.js and js/netflix-player.js. netflix-player.js
// does the work (the same script the computer's Netflix window runs): it hides Netflix's subtitles
// and, while a title plays, everything but the picture; chooses the soundtrack and subtitles in the
// language being learned; and answers state() / cmd(). This passes those to the extension's own part
// of the page (content/netflix.js) as page events, a few times a second:
//   "tamkeen:nf-state"   -> the player's state (JSON)
//   "tamkeen:nf-cmd"     <- play, pause, seek, rate, continue; audio, text: a soundtrack or subtitles
//                           chosen in the bar's menus, by Netflix's key for it (JSON {name, value})
//   "tamkeen:nf-config"  <- the language being learned (JSON {lang})
// They carry nothing private: where the player is and what it should do.
(function () {
  if (window.top !== window || window.__tamkeenExtMain) return;
  window.__tamkeenExtMain = true;
  var cfg = window.__tamkeenNetflixCfg = window.__tamkeenNetflixCfg || {};

  function read(e) {
    try { return typeof e.detail === "string" ? JSON.parse(e.detail) : null; } catch (x) { return null; }
  }
  function send() {
    var p = window.__tamkeenNetflixPlayer;
    if (!p || !/^\/watch\//.test(location.pathname)) return;
    var s;
    try { s = p.state(); } catch (x) { return; }
    document.dispatchEvent(new CustomEvent("tamkeen:nf-state", { detail: JSON.stringify(s) }));
  }
  document.addEventListener("tamkeen:nf-config", function (e) {
    var c = read(e);
    if (c && typeof c.lang === "string" && /^[a-z]{0,3}$/.test(c.lang)) cfg.lang = c.lang;
  });
  document.addEventListener("tamkeen:nf-cmd", function (e) {
    var c = read(e);
    var p = window.__tamkeenNetflixPlayer;
    if (!c || !p || ["play", "pause", "seek", "rate", "continue", "audio", "text"].indexOf(c.name) < 0) return;
    if (c.name === "audio" || c.name === "text") { // a track's key (plain text, as Netflix names it)
      p.cmd(c.name, String(c.value == null ? "" : c.value).slice(0, 200));
    } else {
      var v = Number(c.value);
      p.cmd(c.name, isFinite(v) ? v : 0);
    }
    send();
  });
  setInterval(send, 250);

  // ---------- the subtitles Netflix's page itself receives (only read: nothing is changed) ----------
  // Two ways in, besides the background part noticing the download (background.js), because each has
  // failed on its own: the page's own copy of each subtitle file it downloads (so no second download
  // and no guessing from how the server labels it), and the title's list of subtitles from Netflix's
  // manifest (read with JSON.parse in the page: the addresses of the files that are ready). Both go
  // to the extension's part of the page (content/netflix.js) as page events:
  //   "tamkeen:nf-file"    -> {url, text}: a subtitle file Netflix's player downloaded
  //   "tamkeen:nf-tracks"  -> the manifest's subtitle list, as Netflix sent it (trimmed: tracks only)
  // Netflix always gets its own values back untouched.
  var SUBS = new RegExp(cfg.subs || "(^|\\.)nflxvideo\\.net$");
  var MAX = 10 * 1024 * 1024;
  function subsHost(url) {
    try { var u = new URL(url, location.href); return /^https?:$/.test(u.protocol) && SUBS.test(u.hostname.toLowerCase()) && !/^\/range\//.test(u.pathname); } catch (x) { return false; }
  }
  function looksLike(text) {
    var head = String(text).slice(0, 2000).replace(/^﻿/, "").replace(/^\s+/, "");
    return /^WEBVTT(?:[ \t\r\n]|$)/.test(head) || (head.charAt(0) === "<" && /<(?:[\w-]+:)?tt[\s>]/.test(head));
  }
  // The last few, sent again when the extension's part of the page asks (it may start after Netflix got them).
  var recent = [];
  var lastTracks = "";
  function emit(type, detail) { document.dispatchEvent(new CustomEvent(type, { detail: detail })); }
  document.addEventListener("tamkeen:nf-replay", function () {
    if (lastTracks) emit("tamkeen:nf-tracks", lastTracks);
    for (var i = 0; i < recent.length; i++) emit("tamkeen:nf-file", recent[i]);
  });
  function gotFile(url, text) {
    if (typeof text !== "string" || text.length > MAX || !looksLike(text)) return;
    var detail = JSON.stringify({ url: String(url).slice(0, 2000), text: text });
    recent.push(detail);
    while (recent.length > 4) recent.shift();
    emit("tamkeen:nf-file", detail);
  }
  function bytesText(buf) { // a downloaded ArrayBuffer, read only when its first bytes look like a subtitle file
    try {
      if (!buf || buf.byteLength > MAX || buf.byteLength < 10) return "";
      var head = new TextDecoder("utf-8").decode(new Uint8Array(buf, 0, Math.min(200, buf.byteLength)));
      return looksLike(head) ? new TextDecoder("utf-8").decode(buf) : "";
    } catch (x) { return ""; }
  }
  try {
    var XHR = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
    var open = XHR && XHR.open;
    if (open) {
      XHR.open = function (method, url) {
        try {
          if (subsHost(url) && !this.__tamkeenWatch) {
            this.__tamkeenWatch = true;
            this.addEventListener("load", function () {
              try {
                if (this.status !== 200 || !subsHost(this.responseURL || url)) return;
                var r = this.responseType === "" || this.responseType === "text" ? this.responseText
                  : this.responseType === "arraybuffer" ? bytesText(this.response) : "";
                if (r) gotFile(this.responseURL || url, r);
              } catch (x) { /* not readable */ }
            });
          }
        } catch (x) { /* leave Netflix's request alone */ }
        return open.apply(this, arguments);
      };
    }
  } catch (x) { /* no XMLHttpRequest here */ }
  try {
    var fetch0 = window.fetch;
    if (typeof fetch0 === "function") {
      window.fetch = function (input, init) {
        var res = fetch0.apply(window, arguments);
        try {
          var url = typeof input === "string" ? input : input && input.url;
          if (url && subsHost(url)) {
            res.then(function (r) {
              var type = String(r.headers.get("content-type") || "").toLowerCase();
              if (!r.ok || /video|audio|image|mp4|json/.test(type) || Number(r.headers.get("content-length") || 0) > MAX) return;
              r.clone().arrayBuffer().then(function (b) { var t = bytesText(b); if (t) gotFile(r.url || url, t); }, function () {});
            }, function () {});
          }
        } catch (x) { /* leave Netflix's request alone */ }
        return res;
      };
    }
  } catch (x) { /* no fetch here */ }
  try {
    var parse = JSON.parse;
    var told = {};
    JSON.parse = function (text) {
      var value = parse.apply(this, arguments);
      try {
        if (typeof text === "string" && text.length > 100 && (text.indexOf("\"timedtexttracks\"") >= 0 || text.indexOf("\"textTracks\"") >= 0)) {
          var m = value && typeof value === "object" ? (value.result && typeof value.result === "object" ? value.result : value) : null;
          var list = m && (Array.isArray(m.timedtexttracks) ? m.timedtexttracks : Array.isArray(m.textTracks) ? m.textTracks : null);
          if (list) {
            var out = { result: { movieId: m.movieId || m.viewableId || "", textTracks: list.slice(0, 200) } };
            var detail = JSON.stringify(out);
            if (detail && detail.length < 4000000 && !told[detail]) {
              told = {}; told[detail] = true; // (the same list twice: once)
              lastTracks = detail;
              emit("tamkeen:nf-tracks", detail);
            }
          }
        }
      } catch (x) { /* not Netflix's manifest after all */ }
      return value;
    };
  } catch (x) { /* JSON.parse can't be watched here */ }
})();
