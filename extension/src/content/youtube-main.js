// Tamkeen on YouTube (prototype "extension_youtube"), the part that runs as a script of YouTube's own page.
// It sees what the page already has: the list of captions the video offers (the player's own answer), and the
// captions file the player itself downloads when one of them is switched on. To get a file it switches that track on
// with the player's own controls, waits for the player's download, reads its text and puts the viewer's choice back.
// It asks YouTube's servers for nothing itself, copies no token, skips no advert and gets round no sign-in: where the
// page offers no captions there are none to hand over. Only for the video the viewer opened, when content/youtube.js
// (the part that can talk to the extension) asks: "tamkeen:yt-ask" and "tamkeen:yt-read", answered by
// "tamkeen:yt-info", "tamkeen:yt-state" and "tamkeen:yt-text", all with a JSON string.
(function () {
  if (window.top !== window || window.__tamkeenYouTube) return;
  window.__tamkeenYouTube = true;
  var MAX = 5 * 1024 * 1024, KEEP = 6;
  var kept = new Map(); // "video|language|kind" -> the file's text
  var refused = new Map(); // the same -> when YouTube's servers last answered the player "too many requests" for it

  /** Which captions a download address is for, or null (not captions, or a machine translation of them). */
  function about(address) {
    try {
      var u = new URL(String(address), location.href);
      if (u.pathname !== "/api/timedtext" || u.origin !== location.origin) return null;
      var q = u.searchParams;
      if (q.get("tlang") || !q.get("v") || !q.get("lang")) return null;
      return key(q.get("v"), q.get("lang"), q.get("kind") || "");
    } catch (e) { return null; }
  }
  function key(video, lang, kind) { return video + "|" + lang + "|" + (kind === "asr" ? "asr" : ""); }
  function keep(k, text) {
    if (typeof text !== "string" || text.length > MAX || text.charAt(0) !== "{") return;
    kept.delete(k);
    kept.set(k, text);
    while (kept.size > KEEP) kept.delete(kept.keys().next().value);
  }

  // The player's own downloads, read once they have arrived. Nothing is changed on their way.
  var open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, address) {
    var k = about(address);
    if (k) {
      this.addEventListener("load", function () {
        try {
          if (this.status === 429) { refused.set(k, Date.now()); return; }
          var type = this.responseType, r = this.response;
          if (type === "" || type === "text") keep(k, this.responseText);
          else if (type === "json") keep(k, JSON.stringify(r));
          else if (type === "arraybuffer") keep(k, new TextDecoder().decode(r));
        } catch (e) { /* not readable: as if it never came */ }
      });
    }
    return open.apply(this, arguments);
  };
  var fetchIt = window.fetch;
  if (typeof fetchIt === "function") {
    window.fetch = function (what) {
      var answer = fetchIt.apply(this, arguments);
      var k = about(what && typeof what === "object" && "url" in what ? what.url : what);
      if (k) answer.then(function (r) { if (r.status === 429) refused.set(k, Date.now()); return r.clone().text(); }).then(function (t) { keep(k, t); }, function () {});
      return answer;
    };
  }

  function watched() {
    try { return location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") || "" : ""; } catch (e) { return ""; }
  }
  function player() { return document.getElementById("movie_player"); }
  function adOn() { var p = player(); return !!(p && p.classList.contains("ad-showing")); }

  /** YouTube's own facts about the video this page shows, or null while it is still loading. */
  function facts() {
    var id = watched(), p = player(), list = [];
    try { if (p && p.getPlayerResponse) list.push(p.getPlayerResponse()); } catch (e) { /* not ready */ }
    list.push(window.ytInitialPlayerResponse);
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (id && r && r.videoDetails && r.videoDetails.videoId === id) return r;
    }
    // (a video that can't be shown may come without its details)
    var first = window.ytInitialPlayerResponse;
    if (id && first && first.playabilityStatus && !first.videoDetails && new URLSearchParams(location.search).get("v") === id) return first;
    return null;
  }

  /** The languages YouTube's machine voice speaks over this video, where nobody in it does ("auto-dubbed"). The
   * automatic captions in them are of that voice, so they are a machine translation, not the video's own words. */
  function dubbed(r) {
    var machine = {}, own = {};
    function add(id, auto) { var lang = String(id || "").split(".")[0].split("-")[0]; if (lang) (auto ? machine : own)[lang] = true; }
    (((r.captions || {}).playerCaptionsTracklistRenderer || {}).audioTracks || []).forEach(function (a) { add(a.audioTrackId, /\.10$/.test(a.audioTrackId || "")); });
    ((r.streamingData || {}).adaptiveFormats || []).forEach(function (f) { if (f.audioTrack) add(f.audioTrack.id, f.audioTrack.isAutoDubbed === true); });
    return Object.keys(machine).filter(function (lang) { return !own[lang]; });
  }

  function info() {
    var r = facts(), id = watched();
    if (!r) return { videoId: id, ready: false };
    var d = r.videoDetails || {}, status = r.playabilityStatus || {};
    var list = (((r.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks || []).slice(0, 200), voices = dubbed(r);
    return {
      videoId: id, ready: true, title: String(d.title || ""), channel: String(d.author || ""),
      duration: Number(d.lengthSeconds) || 0, live: d.isLive === true, status: String(status.status || ""), ad: adOn(),
      tracks: list.map(function (t) {
        return { languageCode: String(t.languageCode || ""), kind: t.kind === "asr" ? "asr" : "",
          dubbed: t.kind === "asr" && voices.indexOf(String(t.languageCode || "").split("-")[0]) >= 0,
          name: String((t.name && (t.name.simpleText || (t.name.runs && t.name.runs[0] && t.name.runs[0].text))) || "") };
      }).filter(function (t) { return t.languageCode; }),
    };
  }

  function say(type, detail) { document.dispatchEvent(new CustomEvent(type, { detail: JSON.stringify(detail) })); }
  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }
  function isTrack(t, lang, kind) { return !!t && t.languageCode === lang && (t.kind === "asr") === (kind === "asr"); }

  var turn = 0;
  async function read(want) {
    var mine = ++turn, k = key(want.video, want.lang, want.kind);
    var here = function () { return mine === turn && watched() === want.video; };
    var answer = function (text) { say("tamkeen:yt-text", { video: want.video, lang: want.lang, kind: want.kind, text: text || "", busy: busy() }); };
    var state = "", tell = function (s) { if (s !== state) { state = s; say("tamkeen:yt-state", { video: want.video, state: s }); } };
    var before = null, touched = false, askedAt = 0, again = false, p = null;
    var end = Date.now() + 5 * 60000, since = Date.now();
    var busy = function () { return !kept.has(k) && refused.get(k) >= since; }; // (asking again would only make it worse)
    try {
      while (here() && !kept.has(k) && !busy() && Date.now() < end) {
        p = player();
        if (adOn()) { tell("ad"); askedAt = 0; await wait(400); continue; } // (its controls act on the advert meanwhile)
        if (p && p.setOption && p.getOption && p.loadModule) {
          if (!askedAt) {
            var now = null;
            try { now = p.getOption("captions", "track"); } catch (e) { /* none */ }
            if (!touched) before = now;
            touched = true;
            try {
              p.loadModule("captions");
              // (Already on: the player downloads nothing when it is picked again. It came before this script could see
              // it, or an advert came in after it was picked. Off and on again.)
              if (isTrack(now, want.lang, want.kind)) { p.setOption("captions", "track", {}); await wait(100); }
              p.setOption("captions", "track", want.kind === "asr" ? { languageCode: want.lang, kind: "asr" } : { languageCode: want.lang });
            } catch (e) { /* tried again below */ }
            askedAt = Date.now();
            tell("wait");
          } else if (Date.now() - askedAt > 6000) {
            var playing = false;
            try { playing = p.getPlayerState() === 1; } catch (e) { /* unknown */ }
            if (!playing) { tell("play"); askedAt = Date.now() - 4000; again = false; }
            else if (again) break; // it plays, was asked twice, and nothing came
            else { again = true; askedAt = 0; }
          }
        }
        await wait(200);
      }
    } finally {
      if (touched && p && mine === turn && watched() === want.video && !adOn()) {
        try {
          var same = isTrack(before, want.lang, want.kind);
          if (!same) p.setOption("captions", "track", before && before.languageCode ? before : {});
        } catch (e) { /* left as it is */ }
      }
    }
    if (mine === turn) answer(here() ? kept.get(k) : "");
  }

  document.addEventListener("tamkeen:yt-ask", function () { say("tamkeen:yt-info", info()); });
  document.addEventListener("tamkeen:yt-read", function (e) {
    var want;
    try { want = JSON.parse(e.detail); } catch (err) { return; }
    if (!want || want.video !== watched() || typeof want.lang !== "string") return;
    read({ video: want.video, lang: want.lang, kind: want.kind === "asr" ? "asr" : "" });
  });
  document.addEventListener("tamkeen:yt-stop", function () { turn++; });
})();
